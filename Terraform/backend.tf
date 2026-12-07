terraform {
  backend "azurerm" {
    resource_group_name  = "rg-unisphere-tfstate"
    storage_account_name = "stunisphere67741004"
    container_name       = "tfstate"
    key                  = "unisphere.tfstate"

    use_azuread_auth = true
    use_cli          = true
  }
}
