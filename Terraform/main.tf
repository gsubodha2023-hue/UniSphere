resource "azurerm_resource_group" "unisphere" {
  name     = var.resource_group_name
  location = var.resource_group_location

  lifecycle {
    prevent_destroy = true
  }
}
