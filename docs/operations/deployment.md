---
status: active
owner: platform-ops
last_verified: 2026-12-19
---

# Hướng dẫn Triển khai Hạ tầng (Deployment Guide)

Tài liệu này hướng dẫn triển khai Polyglot Platform bằng toàn bộ cấu hình sẵn có trong `infra/`: Docker Compose, PostgreSQL 18 Streaming Replication, Nginx + TLS (Blue-Green / Canary), Kubernetes (Kustomize), Helm Chart và Terraform IaC.

## 1. Kiểm tra bắt buộc trước khi triển khai

Chạy tuần tự các bước kiểm định tại `outputs\polyglot-platform` trước khi build hoặc đẩy bản phát hành mới:

```powershell
npm run verify
node scripts/audit-infra-blueprints.mjs
node scripts/audit-security-config.mjs
npx tsx scripts/introspect-schema.ts
npm run db:migrations:status
```

> **Lưu ý về `scripts/migrate.mjs`:** CLI này chỉ là công cụ kiểm tra sổ cái `schema_migrations` chỉ đọc (read-only) trên PostgreSQL 18 — không áp dụng DDL và không đối chiếu checksum với mã nguồn. Checksum SHA-256 chỉ được xác minh thực sự khi từng service khởi động (`db.migrate`) hoặc trong bộ test tích hợp `postgres-18-native`.

Đảm bảo các biến production trong `.env` (hoặc Secret Manager / `<NAME>_FILE`) đã thay toàn bộ giá trị mẫu:
- `NODE_ENV=production`, `ENABLE_HTTPS=1`, `SECURE_COOKIES=1`, `DATABASE_SSL=require`
- `WEB_ORIGIN` và `CORS_ALLOWED_ORIGINS` khớp chính xác domain production (không dùng `*`)
- `INTERNAL_SECRET`, `JWT_SIGNING_KEY`, `DATA_ENCRYPTION_KEY` đủ từ 32 ký tự trở lên
- 4 mật khẩu role riêng (`IDENTITY_DB_PASSWORD`, `LEARNING_DB_PASSWORD`, `COMMUNITY_DB_PASSWORD`, `TUTOR_DB_PASSWORD`)

## 2. Triển khai bằng Docker Compose (Multi-Stage)

Hạ tầng Docker chia thành 3 tệp cấu hình có thể ghép nối:
- `infra/compose.yaml`: PostgreSQL 18 (`postgres:18-alpine`, cổng `127.0.0.1:5448`), tự chạy `infra/init-databases.sh` để tạo 4 DB (`identity`, `learning`, `community`, `tutor`) và 4 role chủ sở hữu riêng cho môi trường Compose cục bộ. **Lưu ý production:** `infra/compose.yaml` chưa tự chạy `infra/postgres-least-privilege.sql`; trước khi mở production cần tách role `migrator` (DDL) và `app` (chỉ DML) và thu hồi quyền `OWNER` theo hướng dẫn tại [security.md](security.md).
- `infra/compose.app.yaml`: 5 microservices build từ `infra/Dockerfile.service` (chạy non-root `USER node`, `read_only: true`, `cap_drop: ALL`) và frontend Nginx từ `infra/Dockerfile.web` (`nginx-unprivileged`, cổng `127.0.0.1:8088`).
- `infra/compose.replication.yaml`: overlay tùy chọn bật PostgreSQL 18 Streaming Replication (read replica tại `127.0.0.1:5449`).

### 2.1. Chạy toàn bộ stack đơn node

```powershell
docker compose --env-file .env -f infra/compose.yaml -f infra/compose.app.yaml up -d --build
```

Xác minh sau khi khởi động:
1. Kiểm tra trạng thái container: `docker compose -f infra/compose.yaml -f infra/compose.app.yaml ps`
2. Áp dụng index không khóa ghi: `node scripts/apply-indexes-concurrently.mjs --apply` *(Lưu ý: script hiện chỉ bao phủ **89/128** non-constraint index trong catalog và còn chứa index của bảng Unwired — xem phạm vi đầy đủ tại [migrations-and-indexes.md §1.2](../architecture/data/migrations-and-indexes.md))*
3. Kiểm tra ngưỡng SLO trên gateway/web: `node scripts/check-slo-health.mjs`

### 2.2. Bật PostgreSQL 18 Streaming Replication

```powershell
docker compose --env-file .env -f infra/compose.yaml -f infra/compose.replication.yaml up -d
```

Cấu hình áp dụng trên primary (`127.0.0.1:5448`):
- `wal_level=replica`, `max_wal_senders=6`, `max_replication_slots=6`, `hot_standby=on`, `wal_keep_size=256MB`
- `log_min_duration_statement=500`, `log_lock_waits=on`, `shared_buffers=256MB`

Container `postgres-replica` (`127.0.0.1:5449`) khai báo tường minh `PGDATA: /var/lib/postgresql/data` (khớp với mount volume `postgres_replica_data:/var/lib/postgresql/data` — tránh lỗi PostgreSQL 18 khởi động sai thư mục mặc định `/var/lib/postgresql/18/docker` sau `pg_basebackup`) và tự chạy `pg_basebackup` với slot `polyglot_replica_1` khi volume còn trống. Healthcheck xác nhận đồng thời `pg_isready` và `SELECT pg_is_in_recovery()` trả về `t`. **Lưu ý (`Pool-Wired / Query-Unwired`):** cấu hình `<SVC>_READ_DATABASE_URL` hoặc `READ_DATABASE_URL` trỏ tới cổng `5449` mới chỉ khởi tạo pool dự phòng sang replica — hiện có **`0` caller trong `apps/` gọi `db.queryRead()`**, nên 100% truy vấn đọc vẫn đi vào Primary cho tới khi định tuyến tường minh (xem [database-replication.md](../runbooks/database-replication.md)).

## 3. Cấu hình Nginx, TLS, Blue-Green và Canary

Thư mục `infra/` cung cấp 4 cấu hình Nginx:
1. `infra/nginx.conf`: cấu hình reverse proxy chuẩn cho container `web`, phục vụ `/healthz`, `/audio-compressed/` (cache `immutable` 1 năm, `Vary: Accept-Encoding`), `index.html` và `sw.js` (`no-cache, must-revalidate`, `CDN-Cache-Control: no-store`), đồng thời **gỡ bỏ header `X-Internal-Key`** từ bên ngoài trước khi chuyển vào Gateway.
2. `infra/nginx.tls.conf.template`: mẫu cấu hình TLS termination (HTTPS + HSTS `max-age=31536000; includeSubDomains` khi `SECURE_COOKIES=1` hoặc có `X-Forwarded-Proto: https`). Đặt lớp TLS termination này phía trước cổng `8088` ở production.
3. `infra/nginx/blue-green.upstream.conf.template`: mẫu chuyển đổi lưu lượng 100% giữa cụm `blue` và `green` khi nâng cấp bản phát hành không gián đoạn.
4. `infra/nginx/canary.upstream.conf.template`: mẫu chia tỷ lệ lưu lượng thử nghiệm (canary) sang phiên bản mới trước khi mở rộng toàn bộ.

Quy trình reload Nginx không ngắt kết nối sau khi render template:

```bash
nginx -t && nginx -s reload
```

## 4. Triển khai trên Kubernetes (Kustomize và Helm)

### 4.1. Kustomize bảo mật và scaling nền (`infra/k8s/`)

`infra/k8s/kustomization.yaml` triển khai `base-security-scaling.yaml` vào namespace `polyglot` (chính sách bảo mật pod, giới hạn tài nguyên và quy tắc scaling).

```powershell
kubectl apply -k infra/k8s/
kubectl -n polyglot get pods,hpa,pdb
```

### 4.2. Helm Chart (`infra/helm/polyglot/`)

Chart gồm `Chart.yaml`, `templates/_helpers.tpl`, `templates/workloads.yaml`, `values.yaml` (mặc định) và `values-prod.yaml` (ghi đè quy mô production).

> **Cảnh báo chặn Production (Multi-Replica Data Coherence Blocker — `D-01`, `D-02`):** `values-prod.yaml` khai báo `2..12` replica làm cấu hình đích (target), nhưng **ở baseline hiện tại KHÔNG ĐƯỢC scale `> 1` replica cho `learning`, `community`, `tutor` (và lưu ý `gateway`)**. Đầy đủ 5 điều kiện chặn (in-process `BoundedLruCache`, rate-limit RAM, `createRealtimeHub`, `FairScheduler`/circuit breaker, và bài toán `max_connections` `360`/`700`/`140`) được quản lý tập trung tại SSOT: [debt-and-readiness.md (`D-01`, `D-02`)](../architecture/data/debt-and-readiness.md), [consistency-and-governance.md §2 & §5](../architecture/data/consistency-and-governance.md) và [ADR-0008](../architecture/adr/0008-single-replica-in-process-state.md).
>
> Khi khởi chạy giai đoạn đầu, ghi đè `--set services.learning.replicas=1 --set services.community.replicas=1 --set services.tutor.replicas=1` (hoặc giữ `minReplicas: 1` cho đến khi nối xong shared state và PgBouncer).

So sánh thông số replica và tài nguyên mặc định so với cấu hình đích production:

| Thành phần | Cổng | `values.yaml` (min/max) | `values-prod.yaml` (replicas/max) | CPU (req / limit) | RAM (req / limit) | Probe |
|---|---:|---|---|---|---|---|
| `gateway` | `4100` | `2` (`2..8`) | `3` (max `12`) | `150m` / `1000m` | `256Mi` / `768Mi` | `/health/live`, `/health/ready` |
| `identity` | `4101` | `2` (`2..6`) | `2` (max `8`) | `100m` / `1000m` | `256Mi` / `768Mi` | `/health/live`, `/health/ready` |
| `learning` | `4102` | `2` (`2..8`) | `3` (max `12`) | `150m` / `1000m` | `384Mi` / `1024Mi` | `/health/live`, `/health/ready` |
| `community` | `4103` | `2` (`2..6`) | `2` (max `8`) | `100m` / `1000m` | `256Mi` / `768Mi` | `/health/live`, `/health/ready` |
| `tutor` | `4104` | `1` (`1..4`) | `2` (max `6`) | `150m` / `1500m` | `384Mi` / `1536Mi` | `/health/live`, `/health/ready` |
| `web` | `8080` | `2` (`2..6`) | `3` (max `10`) | `50m` / `500m` | `64Mi` / `256Mi` | `/healthz` |

Lệnh kiểm tra template và triển khai Helm:

```powershell
# Kiểm tra manifest trước khi apply
helm template polyglot infra/helm/polyglot -f infra/helm/polyglot/values.yaml -f infra/helm/polyglot/values-prod.yaml

# Cài đặt hoặc nâng cấp lên cluster production
helm upgrade --install polyglot infra/helm/polyglot `
  --namespace polyglot --create-namespace `
  -f infra/helm/polyglot/values.yaml `
  -f infra/helm/polyglot/values-prod.yaml `
  --set image.tag=<release-tag> `
  --atomic --timeout 5m
```

Lưu ý: Ingress mặc định sử dụng TLS secret `polyglot-tls` (`ingress.tlsSecretName`) và chế độ khám phá dịch vụ `serviceDiscoveryMode: k8s`.

## 5. Bản thiết kế Topology Cloud bằng Terraform (`infra/terraform/` — Blueprint / Stub)

> **Trạng thái thực tế (`Topology Blueprint / Stub — 0 provider, 0 resource`):** `infra/terraform/main.tf` và `infra/terraform/modules/multi-region/main.tf` hiện **chỉ khai báo `variable`, `locals` và `output`** để chốt hợp đồng tham số topology đa vùng — **chưa chứa bất kỳ khối `provider` hay `resource` cloud nào**. Chạy `terraform apply` trên thư mục hiện tại **không** cấp phát VPC, PostgreSQL, Object Storage hay DNS thật.

Yêu cầu Terraform `>= 1.6.0` để kiểm tra cú pháp và xuất sơ đồ tham số chuẩn:
- Tham số mạng mục tiêu: VPC `10.20.0.0/16` (2 private subnet `10.20.1.0/24`, `10.20.2.0/24` và 2 public subnet `10.20.10.0/24`, `10.20.11.0/24`).
- Vùng chính (`primary_region`, mặc định `ap-southeast-1`) và vùng dự phòng DR (`dr_region`, mặc định `ap-northeast-1`).
- Quy cách cơ sở dữ liệu đích: `postgres-18` (mặc định `postgres_instance_class = "db.t4g.medium"`).
- Tên bucket mẫu trong blueprint: `cdn_audio_bucket_name` (mặc định `polyglot-static-audio-vault`; khi triển khai thật cần nối provider tương ứng với Object Storage sử dụng ngoài Git như Cloudflare R2 / Backblaze B2 / S3).
- Tham số DNS failover giữa `primary_origin_dns` và `passive_origin_dns`.

Kiểm tra cú pháp blueprint cục bộ (chỉ validate/plan metadata, không phải lệnh cấp phát production):

```powershell
Set-Location infra/terraform
terraform init -backend=false
terraform validate
terraform plan -var="primary_origin_dns=<primary-domain>" -var="passive_origin_dns=<dr-domain>"
```

Trước khi dùng Terraform để cấp phát production thật, bắt buộc bổ sung khối `provider`, remote state backend có lock và các `resource` cụ thể cho nhà cung cấp cloud đã chọn.

## Tài liệu liên quan

- [Biến môi trường](../getting-started/env-variables.md)
- [Giám sát và Cảnh báo](observability.md)
- [Sao lưu, Khôi phục và Rollback](backup-and-recovery.md)
- [CI/CD và Cổng PR](ci-cd.md)
