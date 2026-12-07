#!/usr/bin/env bash

set -Eeuo pipefail

DEPLOY_DIR="/opt/unisphere"
VERSION="${1:-}"
HEALTH_URL="http://localhost:3000/api/health"
STATE_FILE="$DEPLOY_DIR/.deployed-version"

cd "$DEPLOY_DIR"

# Validate image version
if [[ ! "$VERSION" =~ ^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,127}$ ]]; then
    echo "ERROR: Invalid or missing image version."
    echo "Usage: ./deploy.sh <image-tag>"
    exit 1
fi

# Validate environment configuration
if [[ ! -f ".env" || ! -r ".env" || ! -s ".env" ]]; then
    echo "ERROR: Required environment file is missing or unreadable."
    exit 1
fi

# Prevent simultaneous deployments
exec 9>"$DEPLOY_DIR/.deploy.lock"

if ! flock -n 9; then
    echo "ERROR: Another deployment is running."
    exit 1
fi

# Read currently deployed version
if [[ ! -s "$STATE_FILE" ]]; then
    echo "ERROR: Deployment state is missing or empty."
    echo "Manual verification is required before deployment."
    exit 1
fi

PREVIOUS_VERSION="$(cat "$STATE_FILE")"

if [[ ! "$PREVIOUS_VERSION" =~ ^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,127}$ ]]; then
    echo "ERROR: Previous deployment version is invalid."
    exit 1
fi

compose() {
    local tag="$1"
    shift
    sudo -n env IMAGE_TAG="$tag" docker compose "$@"
}

health_check() {
    for ((i=1; i<=30; i++)); do
        if curl -fsS --max-time 5 "$HEALTH_URL" \
            | grep -Eq '"status"[[:space:]]*:[[:space:]]*"ok"' \
            && curl -fsS --max-time 5 \
                http://localhost:3000/ >/dev/null; then
            echo "Health checks passed."
            return 0
        fi

        echo "Waiting for application... ($i/30)"
        sleep 3
    done

    return 1
}

deploy_version() {
    compose "$1" up -d \
        --no-build \
        --force-recreate \
        --wait \
        --wait-timeout 120 \
        backend frontend || return 1

    health_check
}

save_version() {
    local tag="$1"

    # Preserve existing environment variables
    umask 077
    awk '!/^IMAGE_TAG=/' .env > .env.tmp || return 1
    printf '\nIMAGE_TAG=%s\n' "$tag" >> .env.tmp || return 1
    mv .env.tmp .env || return 1

    printf '%s\n' "$tag" > "$STATE_FILE.tmp" || return 1
    mv "$STATE_FILE.tmp" "$STATE_FILE"
}

echo "========================================"
echo "UniSphere Automated Deployment"
echo "Previous version: $PREVIOUS_VERSION"
echo "Target version:   $VERSION"
echo "========================================"

echo "[1/5] Validating Docker Compose..."
compose "$VERSION" config --quiet

# Avoid unnecessary recreation of healthy containers
if [[ "$VERSION" == "$PREVIOUS_VERSION" ]]; then
    CURRENT_FRONTEND="$(sudo -n docker inspect --format '{{.Config.Image}} {{.State.Running}}' unisphere-frontend 2>/dev/null || true)"

    CURRENT_BACKEND="$(sudo -n docker inspect --format '{{.Config.Image}} {{.State.Running}}' unisphere-backend 2>/dev/null || true)"

    if [[ "$CURRENT_FRONTEND" == "subodhatharuka/unisphere-frontend:$VERSION true" ]] && [[ "$CURRENT_BACKEND" == "subodhatharuka/unisphere-backend:$VERSION true" ]]; then

        if curl -fsS --max-time 5 "$HEALTH_URL" | grep -Eq '"status"[[:space:]]*:[[:space:]]*"ok"' && curl -fsS --max-time 5 http://localhost:3000/ >/dev/null && [[ "$(sudo -n docker inspect --format '{{.State.Health.Status}}' unisphere-mongodb 2>/dev/null || true)" == "healthy" ]]; then

            echo "Requested version is already running and healthy."
            echo "Deployment skipped: $VERSION"
            exit 0
        fi
    fi

    echo "Existing deployment requires reconciliation."
fi

echo "[2/5] Pulling Docker Hub images..."
compose "$VERSION" pull backend frontend

echo "[3/5] Deploying application containers..."

if deploy_version "$VERSION"; then
    echo "[4/5] Application health verified."

    if save_version "$VERSION"; then
        echo "[5/5] Deployment version saved."
        compose "$VERSION" ps

        echo "========================================"
        echo "DEPLOYMENT SUCCESSFUL: $VERSION"
        echo "========================================"
        exit 0
    fi

    echo "ERROR: Could not save deployment version."
fi

echo "ERROR: Deployment failed."
echo "Attempting rollback to $PREVIOUS_VERSION..."

if deploy_version "$PREVIOUS_VERSION" \
    && save_version "$PREVIOUS_VERSION"; then
    echo "ROLLBACK SUCCESSFUL: $PREVIOUS_VERSION"
else
    echo "CRITICAL: Rollback failed. Manual intervention required."
fi

# Return failure so Jenkins marks the build as failed
exit 1
