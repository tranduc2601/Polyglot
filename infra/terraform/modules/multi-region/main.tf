variable "project_name" { type = string }
variable "primary_region" { type = string }
variable "dr_region" { type = string }
variable "primary_origin_dns" { type = string }
variable "passive_origin_dns" { type = string }
variable "audio_bucket_name" { type = string }
variable "db_instance_class" { type = string }
variable "db_engine_version" { type = string }

locals {
  active_passive_topology = {
    primary = {
      region          = var.primary_region
      origin_dns      = var.primary_origin_dns
      postgres_mode   = "read_write_primary"
      engine          = var.db_engine_version
      instance_class  = var.db_instance_class
      waf_policy      = "edge_rate_limit_and_tls13"
    }
    standby = {
      region          = var.dr_region
      origin_dns      = var.passive_origin_dns
      postgres_mode   = "cross_region_read_replica_promotable"
      engine          = var.db_engine_version
      instance_class  = var.db_instance_class
      health_probe    = "/health/ready"
    }
    object_storage_cdn = {
      bucket               = var.audio_bucket_name
      cross_region_replica = true
      prefixes             = ["audio/", "audio-compressed/", "vault/", "testbank/"]
    }
  }
}

output "failover_endpoints" {
  value = local.active_passive_topology
}
