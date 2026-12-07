# UniSphere - Ansible Automation

## Overview

Ansible provides automated configuration management,
version-based application deployment, and health
verification for the UniSphere application hosted
on a Microsoft Azure Ubuntu virtual machine.

The application uses Docker Compose to manage
the frontend, backend, and MongoDB services.

## Features

- Azure VM connectivity verification
- Ubuntu operating system validation
- Conditional Docker installation
- Docker service configuration
- Docker Compose plugin management
- Version-based application deployment
- Running container image verification
- Idempotent deployment behavior
- Frontend availability verification
- Backend API health verification
- MongoDB health verification

## Project Structure

```text
Ansible/
├── group_vars/
│   └── all.yml
├── tasks/
│   ├── docker.yml
│   ├── deploy.yml
│   └── health_check.yml
├── ansible.cfg
├── inventory.ini
├── playbook.yml
├── requirements.yml
├── .gitignore
├── .gitattributes
└── README.md
```

## Prerequisites

- Linux or WSL control node
- Python 3
- Ansible
- Ubuntu Azure virtual machine
- Authorized SSH credentials
- Verified SSH host key
- Existing deployment directory at /opt/unisphere
- Docker Compose configuration
- Deployment script and environment configuration
- Available Docker Hub application images

## Install Ansible

```bash
sudo apt update
sudo apt install -y ansible
```

## Configuration

Update inventory.ini with the authorized target
server information when necessary.

Application variables are maintained in:

```text
group_vars/all.yml
```

Set the path to an authorized private SSH key:

```bash
export SSH_KEY="$HOME/.ssh/your-private-key"
```

Private keys must remain outside the repository.

## Verify Connectivity

```bash
ansible unisphere -m ping --private-key "$SSH_KEY"
```

## Validate Playbook

```bash
ansible-playbook playbook.yml --syntax-check
ansible-playbook playbook.yml --list-tasks
ansible-playbook playbook.yml --list-tags
```

## Docker Configuration

Preview configuration changes:

```bash
ansible-playbook playbook.yml \
  --tags docker \
  --check \
  --private-key "$SSH_KEY"
```

Configure Docker:

```bash
ansible-playbook playbook.yml \
  --tags docker \
  --private-key "$SSH_KEY"
```

## Application Deployment

Execute the complete automation playbook:

```bash
ansible-playbook playbook.yml \
  -e "image_tag=build-50" \
  --private-key "$SSH_KEY"
```

Replace build-50 with an available and approved
Docker image version when deploying a new release.

## Deployment Workflow

1. Validate the requested image tag.
2. Verify required deployment files.
3. Read the recorded deployment version.
4. Inspect the running application containers.
5. Deploy when the requested version differs
   or the expected containers are not running.
6. Verify the deployed version.
7. Verify actual running container images.
8. Check application health.

## Health Verification

```bash
ansible-playbook playbook.yml \
  --tags health \
  --private-key "$SSH_KEY"
```

The playbook verifies frontend availability,
backend API health, and MongoDB health.

## Idempotency

When the requested version is already deployed
and the expected application containers are
running, the deployment task is skipped.

This avoids unnecessary container recreation
during repeated playbook executions.

## Validation Results

The existing Azure Ubuntu 24.04 virtual machine
was successfully verified using Ansible.

Docker configuration check:

```text
ok=5 changed=0 unreachable=0 failed=0 skipped=7
```

Full playbook execution:

```text
ok=27 changed=0 unreachable=0 failed=0 skipped=6
```

Verified application version: build-50.

Frontend, backend API, and MongoDB health checks
passed successfully.

## Security

- SSH host key verification is enabled.
- Private keys must not be committed.
- Environment files must not be committed.
- Passwords and access tokens must remain private.
- Privilege escalation is limited to required tasks.
- Git ignore rules exclude sensitive local files.

## Current Limitations

- Fresh VM installation has not yet been tested.
- Deployment requires existing server-side deployment files.
- Deployment of a different image version through Ansible
  requires further validation.
- Jenkins CD integration is planned but not yet verified.
- Full deployment check-mode support is not implemented.

## Planned CI/CD Integration

GitHub -> Jenkins CI -> Docker Hub ->
Jenkins CD -> Ansible -> Azure VM

Jenkins will provide the approved Docker image tag
to Ansible for automated deployment and verification.
