terraform {
  required_version = ">= 1.6.0"
}

locals {
  vpc_cidr             = "10.20.0.0/16"
  private_subnet_cidrs = ["10.20.1.0/24", "10.20.2.0/24"]
  public_subnet_cidrs  = ["10.20.10.0/24", "10.20.11.0/24"]
  postgres_engine      = "postgres-18"
}

module "multi_region_failover" {
  source = "./modules/multi-region"

  project_name       = var.project_name
  primary_region     = var.primary_region
  dr_region          = var.dr_region
  primary_origin_dns = var.primary_origin_dns
  passive_origin_dns = var.passive_origin_dns
  audio_bucket_name  = var.cdn_audio_bucket_name
  db_instance_class  = var.postgres_instance_class
  db_engine_version  = local.postgres_engine
}
