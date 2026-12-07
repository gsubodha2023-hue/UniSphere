#!/usr/bin/env bash

set -Eeuo pipefail
umask 077

DEPLOY_DIR="${1:?Deployment directory required}"
STAGING_DIR="${2:?Staging directory required}"

cd "$DEPLOY_DIR"

# Prevent synchronization during an active deployment.
exec 9>>"$DEPLOY_DIR/.deploy.lock"

if ! flock -n 9; then
    echo "ERROR: Another deployment operation is running."
    exit 1
fi

# Validate required files.
for file in deploy.sh docker-compose.yml .env .deployed-version; do
    if [[ ! -f "$file" || ! -r "$file" || ! -s "$file" ]]; then
        echo "ERROR: Missing required deployment file: $file"
        exit 1
    fi
done

for file in deploy.sh docker-compose.yml; do
    if [[ ! -f "$STAGING_DIR/$file" ]]; then
        echo "ERROR: Missing staged configuration: $file"
        exit 1
    fi
done

CURRENT_VERSION="$(cat .deployed-version)"

if [[ ! "$CURRENT_VERSION" =~ ^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$ ]]; then
    echo "ERROR: Invalid deployment version."
    exit 1
fi

mapfile -t ENV_TAGS < <(
    awk '/^IMAGE_TAG=/ {
        sub(/^IMAGE_TAG=/, "")
        print
    }' .env
)

if [[ "${#ENV_TAGS[@]}" -ne 1 ]] ||
   [[ "${ENV_TAGS[0]:-}" != "$CURRENT_VERSION" ]]; then
    echo "ERROR: Environment version mismatch."
    exit 1
fi

# Validate staged files without deploying containers.
bash -n "$STAGING_DIR/deploy.sh"

sudo -n env IMAGE_TAG="$CURRENT_VERSION" docker compose \
    --project-directory "$DEPLOY_DIR" \
    --env-file "$DEPLOY_DIR/.env" \
    -f "$STAGING_DIR/docker-compose.yml" \
    config --quiet

# Skip unchanged configuration.
if cmp -s deploy.sh "$STAGING_DIR/deploy.sh" &&
   cmp -s docker-compose.yml "$STAGING_DIR/docker-compose.yml" &&
   [[ "$(stat -c '%a' deploy.sh)" == "750" ]] &&
   [[ "$(stat -c '%a' docker-compose.yml)" == "640" ]]; then
    echo "SYNC_UNCHANGED"
    exit 0
fi

# Back up existing configuration.
BACKUP_DIR="$(mktemp -d "$DEPLOY_DIR/.config-backup.XXXXXX")"

cp -p deploy.sh docker-compose.yml "$BACKUP_DIR/"

restore_configuration() {
    echo "ERROR: Synchronization failed. Restoring configuration."

    if cp -p "$BACKUP_DIR/deploy.sh" "$DEPLOY_DIR/deploy.sh" &&
       cp -p "$BACKUP_DIR/docker-compose.yml" "$DEPLOY_DIR/docker-compose.yml"; then
        echo "Configuration restored."
    else
        echo "CRITICAL: Configuration restoration failed."
    fi
}

install_configuration() {
    install -m 750 "$STAGING_DIR/deploy.sh" \
        "$DEPLOY_DIR/deploy.sh.new" || return 1

    install -m 640 "$STAGING_DIR/docker-compose.yml" \
        "$DEPLOY_DIR/docker-compose.yml.new" || return 1

    mv "$DEPLOY_DIR/deploy.sh.new" \
        "$DEPLOY_DIR/deploy.sh" || return 1

    mv "$DEPLOY_DIR/docker-compose.yml.new" \
        "$DEPLOY_DIR/docker-compose.yml" || return 1

    cmp -s deploy.sh "$STAGING_DIR/deploy.sh" || return 1

    cmp -s docker-compose.yml \
        "$STAGING_DIR/docker-compose.yml" || return 1

    bash -n deploy.sh || return 1

    sudo -n env IMAGE_TAG="$CURRENT_VERSION" \
        docker compose config --quiet || return 1
}

if ! install_configuration; then
    restore_configuration
    exit 1
fi

echo "Backup location: $BACKUP_DIR"
echo "SYNC_CHANGED"
