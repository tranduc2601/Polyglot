variable "project_name" {
  type    = string
  default = "polyglot-platform"
}

variable "primary_region" {
  type    = string
  default = "ap-southeast-1"
}

variable "dr_region" {
  type    = string
  default = "ap-northeast-1"
}

variable "postgres_instance_class" {
  type    = string
  default = "db.t4g.medium"
}

variable "cdn_audio_bucket_name" {
  type    = string
  default = "polyglot-static-audio-vault"
}

variable "primary_origin_dns" {
  type    = string
  default = "primary.polyglot.example"
}

variable "passive_origin_dns" {
  type    = string
  default = "dr.polyglot.example"
}
