
output "resource_group_name" {
  description = "Azure Resource Group"
  value       = azurerm_resource_group.unisphere.name
}

output "location" {
  description = "Azure resource location"
  value       = azurerm_resource_group.unisphere.location
}

output "vm_name" {
  description = "UniSphere virtual machine"
  value       = data.azurerm_virtual_machine.unisphere.name
}

output "vm_id" {
  description = "Azure virtual machine resource ID"
  value       = data.azurerm_virtual_machine.unisphere.id
}

output "public_ip_address" {
  description = "Azure VM public IP"
  value       = data.azurerm_virtual_machine.unisphere.public_ip_address
}
