
# UniSphere Ansible Automation

Ansible provides automated configuration management
and application deployment for the UniSphere Azure VM.

## Features

- Azure VM connectivity verification
- Docker installation and configuration
- Docker Compose configuration
- Version-based application deployment
- Frontend, backend and MongoDB health checks
- Jenkins CD integration

## Requirements

- Linux or WSL Ansible control node
- Python 3
- Ansible
- Authorized Azure VM SSH credentials
- Existing deployment configuration

## Install collections

ansible-galaxy collection install -r requirements.yml

## Verify connectivity

ansible unisphere -m ping

## Validate playbook

ansible-playbook playbook.yml --syntax-check

## Configure Docker

ansible-playbook playbook.yml --tags docker

## Deploy application

ansible-playbook playbook.yml -e image_tag=build-50

## Verify application health

ansible-playbook playbook.yml --tags health

## Security

Private keys, environment variables and passwords
must not be committed to GitHub.
