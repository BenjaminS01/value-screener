variable "admin_username" {
  description = "Login name of the ADMIN account (not secret). Set in terraform.tfvars (gitignored)."
  type        = string

  validation {
    # Same rules as the backend's AccountRegistry: not empty, no whitespace, '*' is reserved.
    condition     = can(regex("^[^\\s*]+$", var.admin_username))
    error_message = "admin_username must not be empty and must not contain whitespace or '*'."
  }
}

variable "domain_name" {
  description = "Apex domain (e.g. example.com). Set in terraform.tfvars (gitignored), never in the repo."
  type        = string

  validation {
    condition = (
      can(regex("^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$", var.domain_name))
      && !startswith(var.domain_name, "www.")
    )
    error_message = "domain_name must be a lowercase apex domain like example.com (no trailing dot, no www.)."
  }
}
