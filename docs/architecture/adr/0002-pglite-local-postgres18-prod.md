---
status: active
owner: architecture
last_verified: 2026-12-19
---

# ADR-0002: Hệ lưu trữ kép PGlite cho local và PostgreSQL 18 theo domain cho production

- Trạng thái: Đang áp dụng
- Phạm vi: `packages/runtime/database.ts`, `scripts/dev.mjs`, `scripts/migrate.mjs`, `infra/compose.yaml`, `infra/postgres-least-privilege.sql`

## Bối cảnh

Dự án có 4 cơ sở dữ liệu tách biệt (`identity`, `learning`, `community`, `tutor`) sử dụng nhiều tính năng đặc thù của PostgreSQL như `TIMESTAMPTZ`, `JSONB`, trigger PL/pgSQL (ví dụ `immutable_match_safety_event`), `pg_advisory_xact_lock` và `CREATE INDEX CONCURRENTLY`. Tuy nhiên, ép mọi người cộng tác phải cài và bật Docker Desktop mỗi lần muốn chạy `npm run dev` làm chậm bước nhập môn và tốn RAM trên laptop phát triển.

## Quyết định

Sử dụng lớp trừu tượng chung trong `packages/runtime/database.ts` hỗ trợ hai engine cùng phương ngữ PostgreSQL:
1. Local mặc định: **PGlite** (`@electric-sql/pglite`), chạy PostgreSQL WASM nhúng trực tiếp trong Node.js và lưu xuống thư mục `.data/`.
2. Production và kiểm thử tích hợp sâu: **PostgreSQL 18** (`pg`), chạy 4 database độc lập kèm blueprint phân quyền tối thiểu (`infra/postgres-least-privilege.sql` định nghĩa 2 group role `NOLOGIN ... NOINHERIT` là `polyglot_migrator` và `polyglot_app` để gán cho các `LOGIN` role riêng theo từng domain `<svc>_migrator`/`<svc>_app`; lưu ý cần `SET ROLE polyglot_migrator;` hoặc `ALTER DEFAULT PRIVILEGES FOR ROLE <svc>_migrator` khi chạy DDL, xem [security.md](../../operations/security.md)), bật bằng cờ `npm run dev -- --postgres` hoặc Docker Compose (`infra/compose.yaml`).

Mọi migration đều ghi mã băm SHA-256 vào bảng `schema_migrations` ở cả hai chế độ để đảm bảo schema giống nhau tuyệt đối. Nếu tệp `.data/` cục bộ của PGlite báo lỗi khóa hoặc `Migration checksum mismatch` khi chuyển nhánh, xem [runbooks/pglite-data-lock.md](../../runbooks/pglite-data-lock.md).

## Hệ quả

Tích cực:
- Người mới clone repo chỉ cần chạy `npm ci`, `npm run assets:sync`, `npm run dev` là chạy được 100% tính năng không cần Docker.
- Không bị lệch cú pháp SQL giữa dev và prod như khi dùng SQLite local + PostgreSQL prod.

Đánh đổi:
- PGlite là mô hình single-writer trên tệp cục bộ: cấm tuyệt đối chạy hai tiến trình ghi đồng thời vào `.data/`.
- Các tính năng đặc thù vận hành như `CREATE INDEX CONCURRENTLY`, replication hoặc `pg_dump`/`pg_restore` vẫn phải kiểm thử trên PostgreSQL 18 Docker.

### Ma trận tương đương & rủi ro lệch hành vi (PGlite vs PostgreSQL 18)

| Khía cạnh dữ liệu | PGlite (Local `.data/`) | PostgreSQL 18 (Staging/Prod) | Rủi ro cần kiểm thử riêng trên PG18 |
|---|---|---|---|
| **Ghi đồng thời & Lock** | Single-writer tuần tự trong 1 tiến trình Node.js | Multi-writer MVCC, deadlock, `FOR UPDATE SKIP LOCKED` | Lỗi race condition và lock contention không lộ ra trên PGlite |
| **Connection Pooling** | Không có pool mạng (in-process WASM) | `pg.Pool` qua TCP, giới hạn `max_connections` | Cạn pool (`PolyglotDbPoolExhaustion`) chỉ xảy ra trên PG18 |
| **Advisory Lock** | Mô phỏng tuần tự trong transaction đơn | `pg_advisory_xact_lock` xuyên nhiều connection/replica | Cần kiểm thử migration song song trên cụm đa container |
| **Online Index** | Không hỗ trợ `CREATE INDEX CONCURRENTLY` thực sự | Hỗ trợ qua `scripts/apply-indexes-concurrently.mjs` | Phải chạy verify index trên PG18 trước release |
| **Partitioning & Replication** | Không có streaming replication; chưa bật partition | Hỗ trợ `PARTITION BY RANGE` (`packages/runtime/partitioning.ts`) và Streaming Replication | Mọi kịch bản lag, failover và partition pruning chỉ kiểm chứng được trên PG18 |

## Phương án đã loại

- SQLite cho local + PostgreSQL cho prod: phải duy trì hai nhánh SQL khác nhau, không hỗ trợ trigger PL/pgSQL, `JSONB` và `TIMESTAMPTZ` đồng nhất.
- Bắt buộc Docker cho mọi môi trường dev: tăng ma sát khởi động và tiêu tốn tài nguyên máy phát triển không cần thiết.
