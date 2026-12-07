# UniSphere - Deployment Automation

## Overview

This directory contains the version-controlled
deployment configuration for UniSphere hosted
on a Microsoft Azure Ubuntu virtual machine.

Docker Compose manages the frontend, backend,
and MongoDB services.

## Architecture

- Frontend: React application served through Nginx
- Backend: Node.js and Express API
- Database: MongoDB 7
- Container registry: Docker Hub
- Deployment platform: Microsoft Azure
- Configuration management: Ansible
- CI/CD orchestration: Jenkins

## Files

| File | Purpose |
| --- | --- |
| docker-compose.yml | Container orchestration |
| deploy.sh | Version-based deployment automation |
| .env.example | Environment configuration template |
| .gitignore | Sensitive file exclusions |
| .gitattributes | Linux-compatible line endings |

## Prerequisites

- Ubuntu virtual machine
- Docker Engine
- Docker Compose plugin
- Bash, curl, awk and flock
- Authorized SSH access
- Required sudo permissions
- Available Docker Hub application images

## Server Deployment Directory

The existing deployment uses:

```text
/opt/unisphere/
```

The directory contains:

```text
docker-compose.yml
deploy.sh
.env
.deployed-version
.deploy.lock
```

Environment credentials and runtime state files
must not be committed to GitHub.

## Environment Configuration

For a new environment, create a private .env file
using .env.example as a template.

Configure secure MongoDB credentials, a random JWT
secret, the application URL and an approved image tag.

Never overwrite an existing production .env file.

## Deployment Workflow

1. Validate the requested image tag.
2. Acquire an exclusive deployment lock.
3. Read the previously deployed version.
4. Validate Docker Compose configuration.
5. Pull versioned application images.
6. Recreate frontend and backend containers.
7. Verify application availability.
8. Save the successful deployment version.
9. Attempt rollback if deployment fails.

## Deploy an Approved Version

On the configured Azure server:

```bash
cd /opt/unisphere
./deploy.sh build-50
```

Replace build-50 with the approved release tag.

## Health Verification

```bash
curl --fail --max-time 10 \
  http://localhost:3000/api/health
```

```bash
sudo docker compose ps
```

## Data Persistence

MongoDB data is stored in a named Docker volume.

Application deployments do not intentionally
remove the database volume.

## Network Configuration

- Frontend: published on port 3000
- Backend: internal port 5000
- MongoDB: internal port 27017

Backend and MongoDB ports are not directly
published to the host.

## Security

- Credentials are stored outside version control.
- Environment files require restricted permissions.
- Application images use explicit release tags
  during scripted deployments.
- Deployment locking prevents concurrent script runs.
- Health checks verify application availability.

## Validation Status

The existing Azure deployment was verified
with application version build-50.

- Deployment script syntax: passed
- Frontend availability: passed
- Backend API health: passed
- MongoDB health: passed

## Current Limitations

- Rollback logic exists but a post-deployment
  failure rollback test remains pending.
- Deployments may cause temporary downtime.
- Fresh server provisioning requires further testing.
- The current configuration uses HTTP.
- Deployment requires an existing valid release
  state. Initial server bootstrap is a separate
  controlled procedure.
- Image tags are validated but image digests are
  not pinned.
- Environment and deployment state updates are
  not a single atomic transaction.
- Automated synchronization of deployment files
  through Ansible remains pending.

## CI/CD Integration

The intended release workflow is:

GitHub -> Jenkins CI -> Docker Hub ->
Jenkins CD -> Ansible -> Azure VM


## Deployment Safety Improvements

- Explicit image tags are required.
- Missing or invalid deployment state is rejected.
- Required environment variables are enforced.
- Healthy same-version deployments are skipped.
- Runtime image mismatches stop deployment.
- Environment and saved deployment versions must agree.
- Previous release images must exist locally before deployment.
- Existing application and MongoDB health are verified.
- Application deployments do not recreate MongoDB dependencies.
- Runtime image tags are verified after deployment and rollback.
- Environment variables are preserved during version updates.
- Concurrent deployment attempts are rejected.
- Jenkins CD has no default release tag.

## Automated Testing

Run the isolated deployment test suite:

    python3 tests/run_tests.py

The tests simulate successful deployments, invalid
inputs, image pull failures, rollback behavior and
concurrent deployment attempts.

See tests/README.md for test coverage and limitations.


The automated mock test suite contains 18 test cases.
All 18 tests passed during local WSL validation.

An inconsistent or unhealthy existing deployment requires
manual verification before another release is attempted.
