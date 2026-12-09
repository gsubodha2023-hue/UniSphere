resource "azurerm_public_ip" "unisphere" {

  lifecycle {
    prevent_destroy = true
  }

  allocation_method       = "Static"
  ddos_protection_mode    = "VirtualNetworkInherited"
  ddos_protection_plan_id = null
  domain_name_label       = var.public_dns_label
  domain_name_label_scope = null
  edge_zone               = null
  idle_timeout_in_minutes = 4
  ip_tags                 = {}
  ip_version              = "IPv4"
  location                = var.location
  name                    = var.public_ip_name
  public_ip_prefix_id     = null
  resource_group_name     = azurerm_resource_group.unisphere.name
  reverse_fqdn            = null
  sku                     = "Standard"
  sku_tier                = "Regional"
  tags                    = var.tags
  zones                   = [var.availability_zone]
}

resource "azurerm_virtual_network" "unisphere" {
  address_space                  = var.vnet_address_space
  bgp_community                  = null
  dns_servers                    = []
  edge_zone                      = null
  location                       = var.location
  name                           = var.vnet_name
  private_endpoint_vnet_policies = "Disabled"
  resource_group_name            = azurerm_resource_group.unisphere.name

  tags = {}
}

resource "azurerm_subnet" "unisphere" {
  address_prefixes                              = var.subnet_address_prefixes
  default_outbound_access_enabled               = true
  name                                          = var.subnet_name
  private_endpoint_network_policies             = "Disabled"
  private_link_service_network_policies_enabled = true
  resource_group_name                           = azurerm_resource_group.unisphere.name
  service_endpoint_policy_ids                   = []
  service_endpoints                             = []
  sharing_scope                                 = null
  virtual_network_name                          = azurerm_virtual_network.unisphere.name
}

resource "azurerm_network_interface" "unisphere" {
  accelerated_networking_enabled = false
  auxiliary_mode                 = null
  auxiliary_sku                  = null
  dns_servers                    = []
  edge_zone                      = null
  internal_dns_name_label        = null
  ip_forwarding_enabled          = false
  location                       = var.location
  name                           = var.nic_name
  resource_group_name            = azurerm_resource_group.unisphere.name
  tags                           = var.tags
  ip_configuration {
    name                          = "ipconfig1"
    primary                       = true
    private_ip_address            = var.private_ip_address
    private_ip_address_allocation = "Dynamic"
    private_ip_address_version    = "IPv4"
    public_ip_address_id          = azurerm_public_ip.unisphere.id
    subnet_id                     = azurerm_subnet.unisphere.id
  }
}
