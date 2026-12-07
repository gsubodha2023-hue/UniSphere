# Azure Resource Group
import {
  to = azurerm_resource_group.unisphere
  id = "/subscriptions/${var.subscription_id}/resourceGroups/${var.resource_group_name}"
}

# Virtual Network
import {
  to = azurerm_virtual_network.unisphere
  id = "/subscriptions/${var.subscription_id}/resourceGroups/${var.resource_group_name}/providers/Microsoft.Network/virtualNetworks/${var.vnet_name}"
}

# Subnet
import {
  to = azurerm_subnet.unisphere
  id = "/subscriptions/${var.subscription_id}/resourceGroups/${var.resource_group_name}/providers/Microsoft.Network/virtualNetworks/${var.vnet_name}/subnets/${var.subnet_name}"
}

# Public IP Address
import {
  to = azurerm_public_ip.unisphere
  id = "/subscriptions/${var.subscription_id}/resourceGroups/${var.resource_group_name}/providers/Microsoft.Network/publicIPAddresses/${var.public_ip_name}"
}

# Network Security Group
import {
  to = azurerm_network_security_group.unisphere
  id = "/subscriptions/${var.subscription_id}/resourceGroups/${var.resource_group_name}/providers/Microsoft.Network/networkSecurityGroups/${var.nsg_name}"
}

# Network Interface
import {
  to = azurerm_network_interface.unisphere
  id = "/subscriptions/${var.subscription_id}/resourceGroups/${var.resource_group_name}/providers/Microsoft.Network/networkInterfaces/${var.nic_name}"
}

# SSH Public Key
import {
  to = azurerm_ssh_public_key.unisphere
  id = "/subscriptions/${var.subscription_id}/resourceGroups/${var.resource_group_name}/providers/Microsoft.Compute/sshPublicKeys/${var.ssh_key_name}"
}

# Linux Virtual Machine
import {
  to = azurerm_linux_virtual_machine.unisphere
  id = "/subscriptions/${var.subscription_id}/resourceGroups/${var.resource_group_name}/providers/Microsoft.Compute/virtualMachines/${var.vm_name}"
}
# Network Interface Security Group Association
import {
  to = azurerm_network_interface_security_group_association.unisphere
  id = "/subscriptions/${var.subscription_id}/resourceGroups/${var.resource_group_name}/providers/Microsoft.Network/networkInterfaces/${var.nic_name}|/subscriptions/${var.subscription_id}/resourceGroups/${var.resource_group_name}/providers/Microsoft.Network/networkSecurityGroups/${var.nsg_name}"
}
