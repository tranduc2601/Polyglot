---
status: active
owner: platform-ops
last_verified: 2026-12-19
---

# Giám sát, Log, Metrics và Cảnh báo (Observability)

Tài liệu này mô tả cách đọc log cấu trúc, thu thập metrics Prometheus, nhập dashboard Grafana, thiết lập 8 luật cảnh báo SLO trong `infra/observability/` và dùng các script chẩn đoán nhanh khi có sự cố.

## 1. Hệ thống Log cấu trúc (Pino JSON)

Mọi dịch vụ khởi tạo qua `createService` (`packages/runtime/http.ts`) và `buildLoggerConfig` (`packages/runtime/observability.ts`) đều xuất log dạng JSON:
- Luôn gắn nhãn `service`, `requestId` (`x-request-id`), `traceId` và `spanId` (trích xuất từ W3C `traceparent` / `tracestate`).
- Tự động che (redact) toàn bộ trường nhạy cảm: `*.password`, `*.token`, `*.sessionToken`, `*.apiKey`, `*.secret`, `*.email`.
- Điều chỉnh độ chi tiết bằng biến `LOG_LEVEL` (`debug`, `info`, `warn`, `error`).

Các sự kiện log cần theo dõi ưu tiên:
- `http_app_error`: tự động ghi mức `warn` khi `AppError` trả mã `429` hoặc `5xx` (kèm `status`, `code`, `route`, `requestId`).
- `http_slow_request`: cảnh báo khi request vượt ngưỡng `SLOW_REQUEST_MS`.
- `db_slow_query`: cảnh báo khi truy vấn SQL vượt ngưỡng `DB_SLOW_QUERY_MS` (trên PostgreSQL 18 còn ghi thêm câu lệnh vượt `500ms` qua `log_min_duration_statement=500`).

## 2. Health Probes và Endpoint giám sát

| Endpoint | Dịch vụ | Ý nghĩa |
|---|---|---|
| `GET /health/live` | 5 backend services | Kiểm tra tiến trình Node còn sống (dùng cho liveness probe). |
| `GET /health/ready` (alias `/health`, `/readyz`) | 5 backend services | Kiểm tra kết nối DB, độ trễ và trạng thái pool; trả `503 NOT_READY` khi chưa sẵn sàng. |
| `GET /api/v1/status` | Gateway (`4100`) | Tổng hợp trạng thái sống, độ trễ từng service và danh sách `degraded`. |
| `GET /healthz` | Nginx (`web`) | Kiểm tra lớp biên Nginx đang nhận lưu lượng. |
| `GET /metrics` | 5 backend services | Trả JSON mặc định; thêm `?format=prometheus` để xuất định dạng Prometheus text. Yêu cầu header `x-internal-key` khi `METRICS_REQUIRE_INTERNAL_KEY=1`. |

## 3. Cấu hình Prometheus (`infra/observability/prometheus.yml`)

- Chu kỳ thu thập (`scrape_interval`) và đánh giá luật (`evaluation_interval`): `15s`; `scrape_timeout: 5s`.
- Job `polyglot-services` gọi `/metrics?format=prometheus` trên cả 5 target:
  `gateway:4100`, `identity:4101`, `learning:4102`, `community:4103`, `tutor:4104` (nhãn `platform: polyglot`).
- Trên production, bỏ comment mục `authorization.credentials_file` trong `prometheus.yml` và mount tệp bí mật `/run/secrets/internal_metrics_key` chứa `INTERNAL_SECRET`.
- Để xuất OpenTelemetry traces/metrics ra collector ngoài, cấu hình biến `OTEL_EXPORTER_OTLP_ENDPOINT`.
- **Khoảng trống giám sát mức PostgreSQL (`postgres_exporter` chưa triển khai):** `infra/observability/prometheus.yml` và `grafana-dashboard.json` hiện chỉ scrape ứng dụng Node (`polyglot-services`), **chưa có target `postgres_exporter`**. Do đó 4 nhóm chỉ số DB cốt lõi (`pg_stat_user_tables.n_dead_tup`, `pg_total_relation_size`, `replay_lag_bytes`, `retained_wal_bytes`) chưa có trên Prometheus/Grafana và phải kiểm tra thủ công qua `psql` cho đến khi bổ sung `postgres_exporter`.

## 4. Danh mục 8 Luật Cảnh báo SLO (`infra/observability/alerts.yml`)

Hệ thống đặt 2 SLO cốt lõi: **Availability 99.9%/tháng** (ngân sách lỗi  cho phép `0.1%`) và **P99 Latency <= 1000ms**.

### 4.1. Recording rules

- `job:polyglot_http_errors:ratio5m`: tỷ lệ `polyglot_http_errors_total` trên `polyglot_http_requests_total` cửa sổ 5 phút theo từng `service`.
- `job:polyglot_http_errors:ratio1h`: tỷ lệ lỗi cửa sổ 1 giờ theo từng `service`.

### 4.2. Bảng cảnh báo chi tiết

| Tên Alert | Mức độ | Trạng thái runtime | Điều kiện kích hoạt | Duy trì (`for`) | Runbook xử lý |
|---|---|---|---|---|---|
| `PolyglotErrorBudgetFastBurn` | `critical` | Active | `ratio5m > 0.0144` và `ratio1h > 0.0144` (đốt >14.4x ngân sách lỗi) | `2m` | [oncall-triage.md](../runbooks/oncall-triage.md#sev1-gateway-502-503-cascade) |
| `PolyglotErrorBudgetSlowBurn` | `warning` | Active | Tỷ lệ lỗi 30 phút `> 0.006` (đốt 6x ngân sách lỗi) | `15m` | [oncall-triage.md](../runbooks/oncall-triage.md) |
| `PolyglotHighP99Latency` | `warning` | Active | P99 của `polyglot_http_request_duration_ms_bucket` (5m) `> 1000ms` | `5m` | [oncall-triage.md](../runbooks/oncall-triage.md#db-lock-or-pool-exhaustion) |
| `PolyglotDbPoolExhaustion` | `critical` | Active | `polyglot_db_pool_connections{state="waiting"} > 3` | `1m` | [oncall-triage.md](../runbooks/oncall-triage.md#db-lock-or-pool-exhaustion) |
| `PolyglotCircuitBreakerOpen` | `critical` | Active | `polyglot_circuit_breaker_state >= 2` (OPEN) | `1m` | [oncall-triage.md](../runbooks/oncall-triage.md#sev1-gateway-502-503-cascade) |
| `PolyglotDlqDepthHigh` | `warning` | **Library-Only (Unwired)** | `polyglot_queue_depth{status="dead_letter"} > 10` (chỉ có dữ liệu khi gắn `runtime_jobs`/`transactional_outbox` vào `apps/`) | `5m` | Kiểm tra worker/outbox và log lỗi xử lý hàng đợi |
| `PolyglotEventLoopLagHigh` | `warning` | Active | `polyglot_event_loop_lag_ms > 1000` | `2m` | [oncall-triage.md](../runbooks/oncall-triage.md#heap-and-backpressure-overload) |
| `PolyglotBackpressureSheddingActive` | `warning` | Active | `rate(polyglot_backpressure_shed_total[2m]) > 0` (đang trả `503 SERVICE_OVERLOADED`) | `1m` | [oncall-triage.md](../runbooks/oncall-triage.md#heap-and-backpressure-overload) |

## 5. Dashboard Grafana (`infra/observability/grafana-dashboard.json`)

1. Trong Grafana, vào **Dashboards -> Import -> Upload JSON file**.
2. Chọn tệp `infra/observability/grafana-dashboard.json` và gắn nguồn dữ liệu Prometheus đang scrape `polyglot-services`.
3. Kiểm tra các nhóm biểu đồ: tỷ lệ lỗi  theo service, độ trễ P99, hàng đợi kết nối DB (`waiting`), trạng thái circuit breaker, event-loop lag và bộ nhớ heap/backpressure.

## 6. Công cụ CLI kiểm tra SLO và thu thập gói chẩn đoán sự cố

### 6.1. Kiểm tra nhanh SLO (`scripts/check-slo-health.mjs`)

Đánh giá đồng thời `/health/live`, `/health/ready` và `/metrics` với ngưỡng mặc định `maxErrorRatio <= 0.01` và `maxP99Ms <= 1000`:

```powershell
# Tự kiểm tra cục bộ (self-check)
node scripts/check-slo-health.mjs
```

Script trả JSON gồm `ok`, `liveOk`, `readyOk`, `metricsOk`, `totalRequests`, `totalErrors`, `errorRatio`, `worstP99Ms` và mảng `breaches`.

### 6.2. Thu thập gói chẩn đoán sạch không lộ secret (`scripts/collect-incident-bundle.mjs`)

Khi xảy ra sự cố, chạy script này để gom nhanh thông tin phiên bản Node, uptime, mức dùng bộ nhớ (`heapUsed`, `heapTotal`, `rss`), 12 biến môi trường an toàn (`SAFE_ENV_FLAGS`) và trạng thái `/health/ready` + `/metrics`:

```powershell
node scripts/collect-incident-bundle.mjs > incident-bundle.json
```

Mọi khóa khớp `secret|password|token|api_key|private_key|encryption_key|authorization|cookie|database_url|pgpassword|credential|salt|dsn` và mật khẩu trong chuỗi kết nối đều tự động thay bằng `[REDACTED]` trước khi xuất ra tệp.
