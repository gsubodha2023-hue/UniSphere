
variable "subscription_id" {
  description = "Azure subscription ID"
  type        = string
}

variable "resource_group_name" {
  description = "Existing Azure resource group"
  type        = string
  default     = "rg-unisphere-devops"
}

variable "vm_name" {
  description = "Existing Azure virtual machine"
  type        = string
  default     = "vm-unisphere-devops"
}

variable "admin_username" {
  description = "Azure VM administrator"
  type        = string
  default     = "azureuser"
}
