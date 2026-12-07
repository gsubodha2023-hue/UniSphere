# UniSphere - Terraform Infrastructure

## Overview

Terraform manages the Microsoft Azure infrastructure
used to host the UniSphere application.

The infrastructure is defined using Infrastructure
as Code (IaC), parameterized configuration, and
centralized remote state management.

## Managed Azure Resources

1. Resource Group
2. Linux Virtual Machine
3. Virtual Network
4. Subnet
5. Public IP Address
6. Network Interface
7. Network Security Group
8. Network Interface and NSG Association
9. SSH Public Key

## Project Structure

| File | Purpose |
|---|---|
| backend.tf | Azure remote state configuration |
| providers.tf | Terraform provider configuration |
| main.tf | Resource group configuration |
| compute.tf | Virtual machine configuration |
| network.tf | Network infrastructure |
| security.tf | Network security and SSH configuration |
| variables.tf | Input variable definitions |
| outputs.tf | Infrastructure output values |
| imports.tf | Existing resource import definitions |
| terraform.tfvars.example | Example variable configuration |
| .terraform.lock.hcl | Provider dependency lock file |
| .gitignore | Excludes sensitive and generated files |

## Remote State Management

Terraform state is stored in Azure Blob Storage
using Microsoft Entra ID authentication.

The remote backend supports:

- Azure RBAC authorization
- Disabled anonymous blob access
- State locking
- Blob versioning
- Blob soft delete
- Container soft delete
- State backup and recovery

The backend storage infrastructure was
bootstrapped separately.

## Prerequisites

- Terraform CLI
- Azure CLI
- Git
- Authorized Azure subscription
- Required Azure RBAC permissions

## Usage

Authenticate with Azure:

```bash
az login
```

Copy terraform.tfvars.example to terraform.tfvars
and replace the placeholder values with the
correct environment-specific configuration.

Alternatively, use a local terraform.tfvars.json
file containing the required input variables.

Initialize Terraform:

```bash
terraform init
```

Validate the configuration:

```bash
terraform validate
```

Review infrastructure changes:

```bash
terraform plan
```

Apply infrastructure changes only after reviewing
and approving the execution plan.

## Security

The following files must not be committed:

- Terraform state files
- Saved execution plans
- Local variable files
- Private SSH keys
- Environment files
- Terraform working directories

## Verification Results

- Nine existing Azure resources imported.
- Remote state storage verified.
- State locking acquisition and release verified.
- State backup and recovery verified.
- Persistent local variables verified.
- Terraform configuration validation passed.
- Zero-change infrastructure plan verified.
- Application API health check passed.

## Limitations

This configuration manages an existing Azure
deployment. Fresh infrastructure provisioning
has not yet been tested.

Existing import definitions must be reviewed
before provisioning a separate environment.

SSH access restrictions and automated Jenkins
authentication require further configuration.

## Project

UniSphere - DevOps Mini Project
Faculty of Engineering
University of Ruhuna
