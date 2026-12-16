output "topology_summary" {
  value = module.multi_region_failover.failover_endpoints
}

output "cdn_origin_bucket" {
  value = var.cdn_audio_bucket_name
}
