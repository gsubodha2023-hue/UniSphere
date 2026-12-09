
variable "subscription_id" {
  description = "Azure subscription ID"
  type        = string
}

variable "resource_group_name" {
  description = "Azure resource group name"
  type        = string
  default     = "rg-unisphere-devops"
}

variable "resource_group_location" {
  description = "Azure resource group region"
  type        = string
  default     = "eastasia"
}

variable "location" {
  description = "Azure infrastructure deployment region"
  type        = string
  default     = "indiasouthcentral"
}

variable "vm_name" {
  description = "Azure virtual machine name"
  type        = string
  default     = "vm-unisphere-devops"
}

variable "vm_size" {
  description = "Azure virtual machine size"
  type        = string
  default     = "Standard_B2als_v2"
}

variable "admin_username" {
  description = "Azure VM administrator"
  type        = string
  default     = "azureuser"
}

variable "vnet_name" {
  description = "Virtual network name"
  type        = string
  default     = "vnet-indiasouthcentral-1"
}

variable "vnet_address_space" {
  description = "Virtual network address space"
  type        = list(string)
  default     = ["172.16.0.0/16"]
}

variable "subnet_name" {
  description = "Subnet name"
  type        = string
  default     = "snet-indiasouthcentral-1"
}

variable "subnet_address_prefixes" {
  description = "Subnet address prefixes"
  type        = list(string)
  default     = ["172.16.0.0/24"]
}

variable "public_ip_name" {
  description = "Public IP resource name"
  type        = string
  default     = "vm-unisphere-devops-ip"
}

variable "nic_name" {
  description = "Network interface name"
  type        = string
  default     = "vm-unisphere-devops749"
}

variable "nsg_name" {
  description = "Network security group name"
  type        = string
  default     = "vm-unisphere-devops-nsg"
}

variable "ssh_key_name" {
  description = "Azure SSH public key resource name"
  type        = string
  default     = "vm-unisphere-devops_key"
}

variable "ssh_public_key" {
  description = "SSH public key used by the Azure VM"
  type        = string
}

variable "availability_zone" {
  description = "Azure availability zone"
  type        = string
  default     = "1"
}

variable "os_disk_size_gb" {
  description = "Operating system disk size"
  type        = number
  default     = 30
}

variable "tags" {
  description = "Azure resource tags"
  type        = map(string)

  default = {
    "Environment " = "Development"
    project        = "UniSphere"
    purpose        = "DevOps-Learning"
  }
}

variable "os_disk_name" {
  description = "Azure virtual machine OS disk name"
  type        = string
}

variable "private_ip_address" {
  description = "Existing private IP address of the network interface"
  type        = string
  default     = "172.16.0.4"
}

variable "allowed_source_ips" {
  description = "Approved source IP addresses for application access"
  type        = map(string)
}

variable "ssh_source_address_prefix" {
  description = "Allowed source address for SSH access"
  type        = string
  default     = "*"
}

variable "public_dns_label" {
  description = "DNS label for the UniSphere Azure public IP"
  type        = string
  default     = "unisphere-devops"

  validation {
    condition = can(regex(
      "^[a-z][a-z0-9-]{1,61}[a-z0-9]$",
      var.public_dns_label
    ))
    error_message = "DNS label must contain 3-63 lowercase letters, numbers or hyphens, start with a letter and end with a letter or number."
  }
}
