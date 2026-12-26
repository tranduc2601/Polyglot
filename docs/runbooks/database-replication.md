---
status: active
owner: platform-ops
last_verified: 2026-12-19
---

# Runbook: Xử lý sự cố PostgreSQL 18 Streaming Replication

Áp dụng cho cụm PostgreSQL 18 triển khai theo `infra/compose.yaml` + `infra/compose.replication.yaml` (Primary tại `127.0.0.1:5448`, Read Replica tại `127.0.0.1:5449`, replication slot `polyglot_replica_1`).

> **Trạng thái định tuyến truy vấn thực tế (`Pool-Wired / Query-Unwired`):** `packages/runtime/database.ts` đã khởi tạo pool replica và hàm `db.queryRead()` (`createReadWriteRouter`), nhưng **hiện chưa có tệp nào trong `apps/` gọi `db.queryRead()`** (100% truy vấn đọc/ghi vẫn đi qua `db.query()` trực tiếp tới Primary). Việc cấu hình `<SVC>_READ_DATABASE_URL` / `READ_DATABASE_URL` chỉ mở kết nối sẵn sàng sang replica và **chưa tự giảm tải đọc cho Primary** cho tới khi các truy vấn đọc chịu được eventual consistency được chuyển sang `db.queryRead()`. Runbook này áp dụng cho việc vận hành cụm streaming replication (hot standby / DR) và sẵn sàng khi bật `queryRead`.

## 1. Dấu hiệu nhận biết

- Container `postgres-replica` ở trạng thái `unhealthy` (healthcheck `pg_is_in_recovery()` không trả về `t`) hoặc liên tục restart.
- Truy vấn đọc qua `<SVC>_READ_DATABASE_URL` (ưu tiên trước trong `scripts/service.ts`: `IDENTITY_READ_DATABASE_URL`, `LEARNING_READ_DATABASE_URL`, `COMMUNITY_READ_DATABASE_URL`, `TUTOR_READ_DATABASE_URL`) hoặc `READ_DATABASE_URL` trả dữ liệu cũ (replication lag cao) hoặc báo lỗi mất kết nối `503 SERVICE_UNAVAILABLE`.
- Ổ đĩa trên `postgres` primary tăng nhanh bất thường do WAL tích tụ vì slot `polyglot_replica_1` bị `active = false`.
- Cảnh báo `PolyglotDbPoolExhaustion` hoặc `PolyglotHighP99Latency` tăng mạnh trên các route đọc.

## 2. Chẩn đoán nhanh

1. Kiểm tra trạng thái replication từ phía Primary (`postgres`):

```powershell
docker exec polyglot-local-postgres-1 psql -U postgres -c "SELECT client_addr, state, sync_state, pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) AS replay_lag_bytes FROM pg_stat_replication;"
```

2. Kiểm tra tình trạng replication slot (đặc biệt khi ổ đĩa WAL tăng nhanh):

```powershell
docker exec polyglot-local-postgres-1 psql -U postgres -c "SELECT slot_name, active, pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn) AS retained_wal_bytes FROM pg_replication_slots;"
```

3. Kiểm tra phía Replica (`postgres-replica`):

```powershell
docker compose -f infra/compose.yaml -f infra/compose.replication.yaml exec postgres-replica psql -U postgres -c "SELECT pg_is_in_recovery(), now() - pg_last_xact_replay_timestamp() AS replication_delay;"
```

## 3. Cô lập ngay ảnh hưởng tới người dùng (Ưu tiên số 1)

Nếu replica lỗi hoặc lag vượt ngưỡng chịu đựng (ví dụ > 30 giây hoặc lỗi kết nối):
1. **Cắt ngay lưu lượng đọc khỏi replica:** gỡ tạm **cả** biến ghi đè theo dịch vụ (`IDENTITY_READ_DATABASE_URL`, `LEARNING_READ_DATABASE_URL`, `COMMUNITY_READ_DATABASE_URL`, `TUTOR_READ_DATABASE_URL` — vốn được ưu tiên đọc trước trong `scripts/service.ts`) **lẫn** biến dùng chung `READ_DATABASE_URL` rồi rolling restart các service đang dùng replica. Khi gỡ biến, `packages/runtime/database.ts` sẽ tự động dùng lại `primaryPool` sẵn có. **Tuyệt đối không trỏ `*_READ_DATABASE_URL` ngược về Primary (`5448`)**, vì mỗi pod sẽ mở đồng thời cả `primaryPool` lẫn `readPool` vào cùng instance Primary, làm gấp đôi số kết nối (tới `700` kết nối ở đỉnh HPA — xem [consistency-and-governance.md §5](../architecture/data/consistency-and-governance.md)).
2. Theo dõi `polyglot_db_pool_connections{state="waiting"}` trên Primary để chắc chắn Primary đủ tải trong thời gian sửa replica.

## 4. Khôi phục Replica theo nguyên nhân

### Trường hợp A: Replica chỉ tạm mất kết nối, WAL trên Primary vẫn còn đủ

```powershell
docker compose --env-file .env -f infra/compose.yaml -f infra/compose.replication.yaml restart postgres-replica
```

Theo dõi lại `pg_stat_replication` trong 1 đến 2 phút xem `replay_lag_bytes` có giảm về `0` hay không.

### Trường hợp B: Replica lệch timeline, mất WAL hoặc dữ liệu replica hỏng

Cần dựng lại sạch từ `pg_basebackup` (entrypoint của `infra/compose.replication.yaml` tự chạy `pg_basebackup -S polyglot_replica_1 -C` khi volume trống; **lưu ý hai chi tiết quan trọng của PostgreSQL 18:** (1) `infra/compose.replication.yaml` bắt buộc khai báo tường minh `PGDATA: /var/lib/postgresql/data` cho `postgres-replica` vì từ PostgreSQL 18 image đổi `PGDATA` mặc định thành `/var/lib/postgresql/18/docker` — khác với Primary vốn mount `postgres_data:/var/lib/postgresql`; nếu bỏ biến `PGDATA`, replica sẽ bỏ qua thư mục vừa `pg_basebackup` và boot sai trạng thái; (2) entrypoint có nhánh fallback `|| pg_basebackup` không gắn slot, nên nếu slot cũ chưa xóa thì replica có thể âm thầm chạy **không có slot** — bắt buộc kiểm tra lại `pg_replication_slots` ở §5):

1. Dừng riêng container replica:

```powershell
docker compose -f infra/compose.yaml -f infra/compose.replication.yaml stop postgres-replica
docker compose -f infra/compose.yaml -f infra/compose.replication.yaml rm -f postgres-replica
```

2. Xóa slot cũ đang kẹt trên Primary (nếu `active = false`) để giải phóng WAL đang bị giữ:

```powershell
docker exec polyglot-local-postgres-1 psql -U postgres -c "SELECT pg_drop_replication_slot('polyglot_replica_1');"
```

3. Xóa volume cũ của **replica** (tuyệt đối không chạm volume `postgres_data` của Primary):

```powershell
docker volume rm <project_prefix>_postgres_replica_data
```

4. Khởi động lại replica để tự đồng bộ lại từ đầu:

```powershell
docker compose --env-file .env -f infra/compose.yaml -f infra/compose.replication.yaml up -d postgres-replica
```

## 5. Xác minh trước khi mở lại `*_READ_DATABASE_URL` / `READ_DATABASE_URL`

1. `postgres-replica` đạt trạng thái `healthy` (`pg_is_in_recovery()` trả `t`).
2. `pg_stat_replication` trên Primary hiển thị `state = 'streaming'` và `replay_lag_bytes` tiến về `0`.
3. `pg_replication_slots` hiển thị `polyglot_replica_1` có `active = true` (xác nhận replica không rơi vào nhánh fallback không slot).
4. Bật lại `<SVC>_READ_DATABASE_URL` hoặc `READ_DATABASE_URL` trỏ về cổng `5449` và xác nhận `node scripts/check-slo-health.mjs` trả `ok: true`.

## 6. Chuyển đổi dự phòng khi Primary sập (Failover, Standby Promotion & Fencing)

> **Lưu ý hạ tầng:** Baseline Docker Compose (`infra/compose.replication.yaml`) cung cấp streaming replication thủ công (**chưa cài đặt auto-failover** như Patroni/repmgr). Khi triển khai production yêu cầu HA tự động, nên dùng Managed PostgreSQL (Cloud SQL / RDS Multi-AZ) hoặc cụm Patroni + etcd.

Khi Primary (`5448`) chết hẳn không thể khởi động lại trong khung RTO và buộc phải nâng cấp Replica (`5449`) lên làm Primary mới:

1. **Cô lập Primary cũ (Fencing / Chống Split-Brain — Bắt buộc làm trước):**
   - Đảm bảo container/node Primary cũ đã dừng hoàn toàn (`docker compose stop postgres`) và chặn kết nối ghi từ toàn bộ 5 service (`gateway`, `identity`, `learning`, `community`, `tutor`) để tránh hai Primary cùng nhận ghi.
2. **Kiểm tra LSN cuối cùng trên Replica:**
   ```powershell
   docker compose -f infra/compose.yaml -f infra/compose.replication.yaml exec postgres-replica psql -U postgres -c "SELECT pg_last_wal_receive_lsn(), pg_last_wal_replay_lsn(), pg_last_xact_replay_timestamp();"
   ```
3. **Thăng cấp Replica thành Primary mới (`pg_promote`):**
   ```powershell
   docker compose -f infra/compose.yaml -f infra/compose.replication.yaml exec postgres-replica psql -U postgres -c "SELECT pg_promote(true, 60);"
   ```
   Xác minh `SELECT pg_is_in_recovery();` trả về `f` (false — đã sẵn sàng nhận ghi).
4. **Chuyển lưu lượng ghi & xác minh:**
   - Cập nhật cả 4 biến kết nối ghi theo domain (`IDENTITY_DATABASE_URL`, `LEARNING_DATABASE_URL`, `COMMUNITY_DATABASE_URL`, `TUTOR_DATABASE_URL`) trỏ sang host/port của Primary mới, tạm gỡ toàn bộ `*_READ_DATABASE_URL` và `READ_DATABASE_URL`, rồi khởi động lại các service.
   - Kiểm tra sổ cái migration đã áp dụng bằng `npm run db:migrations:status` (xác nhận cả 4 domain đều `configured: true`, `appliedCount > 0` và `latestVersion` khớp bản phát hành), sau đó xác minh dịch vụ đã khởi động không có lỗi `Migration checksum mismatch` và chạy `node scripts/check-slo-health.mjs`.
5. **Dựng lại Primary cũ thành Replica (sau khi sự cố ổn định):**
   - Với cấu hình baseline `infra/compose.replication.yaml` hiện tại (**chưa bật `wal_log_hints = on` và chưa bật `data_checksums`**), **`pg_rewind` sẽ không chạy được** — bắt buộc dựng sạch lại từ `pg_basebackup` trỏ về Primary mới (chỉ dùng `pg_rewind` trên cụm production đã bật sẵn `wal_log_hints = on` hoặc `data_checksums`). Tuyệt đối không bật lại Primary cũ nhận ghi trực tiếp.
