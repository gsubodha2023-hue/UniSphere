resource "azurerm_linux_virtual_machine" "unisphere" {

  lifecycle {
    prevent_destroy = true
  }

  admin_password                                         = null # sensitive
  admin_username                                         = var.admin_username
  allow_extension_operations                             = true
  availability_set_id                                    = null
  bypass_platform_safety_checks_on_user_schedule_enabled = false
  capacity_reservation_group_id                          = null
  computer_name                                          = var.vm_name
  custom_data                                            = null # sensitive
  dedicated_host_group_id                                = null
  dedicated_host_id                                      = null
  disable_password_authentication                        = true
  disk_controller_type                                   = "SCSI"
  edge_zone                                              = null
  encryption_at_host_enabled                             = false
  eviction_policy                                        = null
  extensions_time_budget                                 = "PT1H30M"
  license_type                                           = null
  location                                               = var.location
  max_bid_price                                          = -1
  name                                                   = var.vm_name
  network_interface_ids                                  = [azurerm_network_interface.unisphere.id]
  patch_assessment_mode                                  = "ImageDefault"
  patch_mode                                             = "ImageDefault"
  priority                                               = "Regular"
  provision_vm_agent                                     = true
  proximity_placement_group_id                           = null
  reboot_setting                                         = null
  resource_group_name                                    = azurerm_resource_group.unisphere.name
  secure_boot_enabled                                    = true
  size                                                   = var.vm_size
  source_image_id                                        = null
  tags                                                   = var.tags
  user_data                                              = null
  virtual_machine_scale_set_id                           = null
  vtpm_enabled                                           = true
  zone                                                   = var.availability_zone
  additional_capabilities {
    hibernation_enabled = false
    ultra_ssd_enabled   = false
  }
  admin_ssh_key {
    public_key = var.ssh_public_key
    username   = var.admin_username
  }
  boot_diagnostics {
    storage_account_uri = null
  }
  os_disk {
    caching                          = "ReadWrite"
    disk_encryption_set_id           = null
    disk_size_gb                     = var.os_disk_size_gb
    name                             = var.os_disk_name
    secure_vm_disk_encryption_set_id = null
    security_encryption_type         = null
    storage_account_type             = "StandardSSD_ZRS"
    write_accelerator_enabled        = false
  }
  source_image_reference {
    offer     = "ubuntu-24_04-lts"
    publisher = "canonical"
    sku       = "server"
    version   = "latest"
  }
}
