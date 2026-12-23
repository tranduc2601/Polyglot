---
status: active
owner: architecture
last_verified: 2026-12-19
---

# ADR-0008: Ranh giới trạng thái In-Process (Single-Replica Baseline) và Điều kiện Scale ngang

- Trạng thái: Đang áp dụng
- Phạm vi: `packages/runtime/cache.ts`, `packages/runtime/runtime-safety.ts`, `packages/runtime/realtime-webhooks.ts`, `apps/gateway/shield.ts`, `apps/tutor/scheduler.ts`, [consistency-and-governance.md](../data/consistency-and-governance.md), [deployment.md](../../operations/deployment.md)

## Bối cảnh

Trong giai đoạn baseline, hệ thống ưu tiên đơn giản hóa vận hành và không phụ thuộc thêm Redis/Kafka bên ngoài: `learning` dùng `BoundedLruCache` trong RAM, `gateway` dùng token bucket trong RAM (`rate_limit_buckets` ở DB đang `Table Unwired`), `community` dùng `createRealtimeHub` WebSocket/SSE trong RAM, và `tutor` dùng `FairScheduler` + circuit breaker trong RAM. Trong khi đó, `infra/helm/polyglot/values-prod.yaml` lại khai báo `2..12` replica cho mục tiêu dài hạn, dễ gây hiểu nhầm rằng có thể bật scale ngang ngay lập tức.

## Quyết định

Chốt chính thức mô hình **Single-Replica cho các service có in-process state ở giai đoạn baseline**, và đặt **5 cổng điều kiện bắt buộc** trước khi cho phép scale `> 1` replica trên production:
1. **`learning`:** Nối `createEventBus` (PostgreSQL `LISTEN/NOTIFY`) hoặc adapter `CacheStoreAdapter` dùng chung (Redis/Valkey với `CACHE_BACKEND=external`) để đồng bộ `invalidateTag`/`invalidatePrefix` giữa các pod khi xuất bản giáo trình/audio manifest mới.
2. **`gateway`:** Chuyển giới hạn biên sang Nginx/Ingress (`limit_req_zone`) hoặc nối `rate_limit_buckets`/Redis để tránh nhân trần rate-limit lên `N × limit` theo số pod.
3. **`community`:** Bật sticky session theo `roomId` kết hợp pub/sub broker cho `createRealtimeHub` để 2 người học trong cùng phòng nối vào 2 pod khác nhau không bị rơi sự kiện WebSocket/SSE.
4. **`tutor`:** Chuyển `FairScheduler` và giới hạn concurrency/budget sang hàng đợi/store dùng chung thay vì RAM cục bộ của từng tiến trình.
5. **Tầng Connection Pool PostgreSQL 18:** Triển khai **PgBouncer** (`transaction` pooling) hoặc tính lại ngân sách `max_connections` + `DB_POOL_MAX` **trên từng instance PostgreSQL** (ở đỉnh HPA của `values-prod.yaml` gồm `34` pod DB-backed: `identity` `8` + `learning` `12` + `community` `8` + `tutor` `6`, cần `34 × 10 + 20 = 360` kết nối trên instance Primary và `34 × 10 + 20 = 360` kết nối riêng trên instance Read Replica nếu dùng chung 1 máy chủ PostgreSQL cho 4 DB — hoặc tối đa `140` kết nối trên DB `learning` nếu tách 4 máy chủ DB độc lập; chỉ cộng dồn `700` kết nối lên Primary nếu cấu hình sai trỏ `*_READ_DATABASE_URL` ngược về Primary — tất cả đều vượt trần mặc định `100` của PostgreSQL 18; xem [consistency-and-governance.md §5](../data/consistency-and-governance.md)).

Trong thời gian chưa hoàn tất 5 điều kiện trên, triển khai production bắt buộc giữ `replicas = 1` cho `learning`, `community`, `tutor` (và cấu hình Nginx rate-limit nếu nhân bản `gateway`).

## Hệ quả

Tích cực:
- Loại bỏ hoàn toàn rủi ro lệch cache giáo trình, đứt sự kiện phòng chat và vượt trần rate-limit âm thầm khi vận hành giai đoạn đầu.
- Không phải gánh chi phí vận hành và độ phức tạp của Redis/broker khi tải chưa vượt ngưỡng 1 node.

Đánh đổi:
- Không đạt Zero-Downtime multi-pod đồng thời cho `community`/`learning`/`tutor` cho tới khi nối shared state (chỉ dựa vào `RollingUpdate` với `maxUnavailable: 0` và graceful drain).

## Phương án đã loại

- Bật scale ngang `2..12` pod ngay trên nền RAM cục bộ: gây lỗi nhất quán dữ liệu nghiêm trọng (stale curriculum, rớt tin nhắn realtime giữa 2 pod, hổng rate-limit).
- Bắt buộc triển khai Redis Cluster ngay từ baseline local/staging: tăng ma sát phát triển và chi phí hạ tầng trước khi có tải thực tế.
