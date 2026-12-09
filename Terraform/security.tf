resource "azurerm_ssh_public_key" "unisphere" {
  location            = var.location
  name                = var.ssh_key_name
  public_key          = var.ssh_public_key
  resource_group_name = azurerm_resource_group.unisphere.name
  tags                = {}
}

resource "azurerm_network_security_group" "unisphere" {
  location            = var.location
  name                = var.nsg_name
  resource_group_name = azurerm_resource_group.unisphere.name
  security_rule = [{
    access                                     = "Allow"
    description                                = ""
    destination_address_prefix                 = "*"
    destination_address_prefixes               = []
    destination_application_security_group_ids = []
    destination_port_range                     = "22"
    destination_port_ranges                    = []
    direction                                  = "Inbound"
    name                                       = "SSH"
    priority                                   = 300
    protocol                                   = "Tcp"
    source_address_prefix                      = var.ssh_source_address_prefix
    source_address_prefixes                    = []
    source_application_security_group_ids      = []
    source_port_range                          = "*"
    source_port_ranges                         = []
    }, {
    access                                     = "Allow"
    description                                = ""
    destination_address_prefix                 = "*"
    destination_address_prefixes               = []
    destination_application_security_group_ids = []
    destination_port_range                     = "3000"
    destination_port_ranges                    = []
    direction                                  = "Inbound"
    name                                       = "Allow-UniSphere-Demo"
    priority                                   = 1040
    protocol                                   = "Tcp"
    source_address_prefix                      = var.allowed_source_ips["Allow-UniSphere-Demo"]
    source_address_prefixes                    = []
    source_application_security_group_ids      = []
    source_port_range                          = "*"
    source_port_ranges                         = []
    }, {
    access                                     = "Allow"
    description                                = ""
    destination_address_prefix                 = "*"
    destination_address_prefixes               = []
    destination_application_security_group_ids = []
    destination_port_range                     = "3000"
    destination_port_ranges                    = []
    direction                                  = "Inbound"
    name                                       = "Allow-UniSphere-Dialog"
    priority                                   = 1030
    protocol                                   = "Tcp"
    source_address_prefix                      = var.allowed_source_ips["Allow-UniSphere-Dialog"]
    source_address_prefixes                    = []
    source_application_security_group_ids      = []
    source_port_range                          = "*"
    source_port_ranges                         = []
    }, {
    access                                     = "Allow"
    description                                = ""
    destination_address_prefix                 = "*"
    destination_address_prefixes               = []
    destination_application_security_group_ids = []
    destination_port_range                     = "3000"
    destination_port_ranges                    = []
    direction                                  = "Inbound"
    name                                       = "Allow-UniSphere-Personal-New"
    priority                                   = 1020
    protocol                                   = "Tcp"
    source_address_prefix                      = var.allowed_source_ips["Allow-UniSphere-Personal-New"]
    source_address_prefixes                    = []
    source_application_security_group_ids      = []
    source_port_range                          = "*"
    source_port_ranges                         = []
    }, {
    access                                     = "Allow"
    description                                = "Allow UniSphere access from university network"
    destination_address_prefix                 = "*"
    destination_address_prefixes               = []
    destination_application_security_group_ids = []
    destination_port_range                     = "3000"
    destination_port_ranges                    = []
    direction                                  = "Inbound"
    name                                       = "Allow-UniSphere-University"
    priority                                   = 1010
    protocol                                   = "Tcp"
    source_address_prefix                      = var.allowed_source_ips["Allow-UniSphere-University"]
    source_address_prefixes                    = []
    source_application_security_group_ids      = []
    source_port_range                          = "*"
    source_port_ranges                         = []
    }, {
    access                                     = "Allow"
    description                                = "Allow UniSphere application testing"
    destination_address_prefix                 = "*"
    destination_address_prefixes               = []
    destination_application_security_group_ids = []
    destination_port_range                     = "3000"
    destination_port_ranges                    = []
    direction                                  = "Inbound"
    name                                       = "Allow-UniSphere-3000"
    priority                                   = 1000
    protocol                                   = "Tcp"
    source_address_prefix                      = var.allowed_source_ips["Allow-UniSphere-3000"]
    source_address_prefixes                    = []
    source_application_security_group_ids      = []
    source_port_range                          = "*"
    source_port_ranges                         = []
    }, {
    access                                     = "Allow"
    description                                = "Allow public UniSphere web traffic"
    destination_address_prefix                 = "*"
    destination_address_prefixes               = []
    destination_application_security_group_ids = []
    destination_port_range                     = "80"
    destination_port_ranges                    = []
    direction                                  = "Inbound"
    name                                       = "Allow-UniSphere-HTTP"
    priority                                   = 400
    protocol                                   = "Tcp"
    source_address_prefix                      = "Internet"
    source_address_prefixes                    = []
    source_application_security_group_ids      = []
    source_port_range                          = "*"
    source_port_ranges                         = []
    }, {
    access                                     = "Allow"
    description                                = "Allow public UniSphere web traffic"
    destination_address_prefix                 = "*"
    destination_address_prefixes               = []
    destination_application_security_group_ids = []
    destination_port_range                     = "443"
    destination_port_ranges                    = []
    direction                                  = "Inbound"
    name                                       = "Allow-UniSphere-HTTPS"
    priority                                   = 410
    protocol                                   = "Tcp"
    source_address_prefix                      = "Internet"
    source_address_prefixes                    = []
    source_application_security_group_ids      = []
    source_port_range                          = "*"
    source_port_ranges                         = []
  }]
  tags = var.tags
}

resource "azurerm_network_interface_security_group_association" "unisphere" {
  network_interface_id      = azurerm_network_interface.unisphere.id
  network_security_group_id = azurerm_network_security_group.unisphere.id
}
