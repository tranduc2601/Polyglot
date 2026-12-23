---
status: active
owner: platform-ops
last_verified: 2026-12-19
---

# Polyglot Platform — Quy trình xử lý sự cố Oncall (On-Call Triage)

## 1. Ma trận mức độ nghiêm trọng và mục tiêu phản hồi

| Mức độ | Tiêu chí | Thời gian tiếp nhận | Mục tiêu giảm thiểu |
|---|---|---|---|
| **SEV1** | Gián đoạn hoàn toàn đăng nhập/học tập, mất dữ liệu bài thi, lộ secret/JWT đang hoạt động, tốc độ đốt error-budget nhanh (`>14.4x`) | 5 phút | 30 phút |
| **SEV2** | Suy giảm một service domain, Circuit Breaker chuyển `open`, P99 `>1000ms` kéo dài, DB pool chờ `>3` | 15 phút | 2 giờ |
| **SEV3** | Tồn đọng DLQ (`>10`), tỷ lệ cache hit giảm, một phần provider AI/vùng chuyển sang fallback | Khung giờ làm việc kế tiếp | 1 ngày làm việc |
| **SEV4** | Lỗi hiển thị không khẩn cấp hoặc tinh chỉnh cảnh báo nhiễu | Backlog | Sprint kế tiếp |

Thao tác đầu tiên khi xảy ra bất kỳ sự cố nào: thu thập ảnh chụp đã ẩn thông tin nhạy cảm (`node scripts/collect-incident-bundle.mjs --url=http://127.0.0.1:4100`) và chạy `node scripts/check-slo-health.mjs --base-url=http://127.0.0.1:4100`.

## 2. Kịch bản xử lý theo chế độ lỗi

### Khóa DB hoặc cạn kiệt Connection Pool (`PolyglotDbPoolExhaustion`) {#db-lock-or-pool-exhaustion}
1. Kiểm tra `/metrics` trên service bị ảnh hưởng (`dbPool.total`, `dbPool.waiting`) và cảnh báo truy vấn chậm (`DB_SLOW_QUERY_MS=250`).
2. Kiểm tra khóa và truy vấn kéo dài trong PostgreSQL 18 (`pg_stat_activity` với `state <> 'idle'`). Xác minh `statement_timeout` (`10s`) và `idle_in_transaction_session_timeout` (`15s`) đang được bật.
3. Ngắt các PID bị kẹt ở trạng thái `idle in transaction` bằng `pg_terminate_backend(pid)` sau khi lưu lại bản xem trước câu truy vấn để phân tích postmortem; chỉ tăng `DB_POOL_MAX` trong ngưỡng `max_connections` an toàn của Postgres.

### Lộ khóa JWT hoặc khóa nội bộ (`SEC`)
1. Sinh mới secret 64-byte cho `JWT_SIGNING_KEY` (kèm `JWT_SIGNING_KEY_ID` mới) và/hoặc `INTERNAL_SECRET`.
2. Giữ khóa cũ ở `JWT_PREVIOUS_KEY` / `INTERNAL_SECRET_PREVIOUS` để xoay vòng zero-downtime nếu chưa bị lộ; nếu xác nhận đã bị đánh cắp, **bỏ trống** khóa cũ và thu hồi toàn bộ `refresh_token_families` ngay lập tức.
3. Khởi động lại cuốn chiếu (rolling-restart) các service, chạy `node scripts/audit-security-config.mjs` và xoay vòng `DATA_ENCRYPTION_KEY` theo tiền tố phiên bản khóa (`v2`).

### Đột biến lưu lượng DDoS / WAF / Rate-Limit
1. Kiểm tra log `waf_blocked`, `RATE_LIMITED` (`429`) tại Gateway và chỉ số `limit_req`/`limit_conn` của Nginx.
2. Xác minh `TRUST_PROXY_CIDRS` chỉ tin cậy dải CIDR thật của load balancer/nội bộ (không bao giờ tin `X-Forwarded-For` giả mạo).
3. Tạm thời siết ngưỡng burst/rate limit ở biên Nginx và kiểm tra xác nhận các luồng học tập ba ngôn ngữ hợp lệ không bị ảnh hưởng.

### Hiệu ứng dây chuyền Gateway 502/503 (`sev1-gateway-502-503-cascade`) {#sev1-gateway-502-503-cascade}
1. Kiểm tra `GET /api/v1/status` và `/health/ready` trên cả 4 service `identity`, `learning`, `community`, `tutor`.
2. Xem chỉ số `polyglot_circuit_breaker_state` (`2=open`) để cô lập dịch vụ hạ lưu đang lỗi.
3. Rollback bản phát hành nghi vấn bằng `node scripts/rollback.mjs` nếu sự cố xảy ra ngay sau deploy; xác nhận Circuit Breaker tự phục hồi (`half_open -> closed`).

### Diễn tập khôi phục bản sao lưu & Recovery
1. Xác minh toàn vẹn SHA-256 và AES-256-GCM mà không chạm vào DB đang chạy:
   `node scripts/db-restore.mjs --file=backups/<file>.dump.enc --database=<domain> --verify-only`
2. Thực hiện khôi phục vào DB tạm/standby, xác minh `SELECT count(*) FROM schema_migrations`, và nâng cấp standby (`pg_ctl promote`) nếu primary không thể phục hồi.

### Quá tải Heap / Backpressure (`heap-and-backpressure-overload`) {#heap-and-backpressure-overload}
1. Kiểm tra `polyglot_backpressure_shed_total`, `polyglot_process_heap_used_bytes` và `polyglot_event_loop_lag_ms`.
2. Thu thập gói chẩn đoán bằng `node scripts/collect-incident-bundle.mjs` và kiểm tra kích thước `BoundedLruCache` / chạy `audit-memory-gc.mjs`.
3. Khởi động lại sạch container worker đang quá tải (`stop_grace_period: 15s` xả hết request đang chạy) và phân tích handler chậm qua thông số `dbMs`/`dbQueries` trong header `Server-Timing`.
