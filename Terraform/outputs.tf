
output "resource_group_name" {
  description = "Azure resource group name"
  value       = azurerm_resource_group.unisphere.name
}

output "resource_group_location" {
  description = "Azure resource group region"
  value       = azurerm_resource_group.unisphere.location
}

output "location" {
  description = "Azure virtual machine deployment region"
  value       = azurerm_linux_virtual_machine.unisphere.location
}

output "vm_name" {
  description = "UniSphere virtual machine name"
  value       = azurerm_linux_virtual_machine.unisphere.name
}

output "vm_id" {
  description = "Azure virtual machine resource ID"
  value       = azurerm_linux_virtual_machine.unisphere.id
}

output "public_ip_address" {
  description = "Azure public IP address"
  value       = azurerm_public_ip.unisphere.ip_address
}

output "private_ip_address" {
  description = "Azure VM private IP address"
  value       = azurerm_network_interface.unisphere.private_ip_address
}

output "application_url" {
  description = "UniSphere application URL"
  value       = "http://${azurerm_public_ip.unisphere.ip_address}:3000"
}

output "public_dns_hostname" {
  description = "Azure public DNS hostname for UniSphere"
  value       = azurerm_public_ip.unisphere.fqdn
}
