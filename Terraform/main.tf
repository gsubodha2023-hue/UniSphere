
# Existing Azure Resource Group

resource "azurerm_resource_group" "unisphere" {
  name     = var.resource_group_name
  location = "southcentralindia"

  lifecycle {
    prevent_destroy = true
  }
}

# Existing Azure Virtual Machine

data "azurerm_virtual_machine" "unisphere" {
  name                = var.vm_name
  resource_group_name = azurerm_resource_group.unisphere.name
}
