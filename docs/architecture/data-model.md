---
status: active
owner: architecture
last_verified: 2026-12-19
---

# Cổng Kiến trúc Dữ liệu (Data Architecture Hub)

Tài liệu này là điểm vào chính của toàn bộ kiến trúc dữ liệu Polyglot Platform (**4 DB domain độc lập** gồm **116 bảng domain** + **13 bảng hạ tầng `packages/runtime/`** = **129 bảng**, **60 cột JSONB**, **128 non-constraint index**, **14 trigger PL/pgSQL**).

Toàn bộ Physical Schema (cột, kiểu, ràng buộc, index đầy đủ `WHERE` predicate và trigger) được **sinh tự động 100% từ PostgreSQL/PGlite catalog** bằng `npx tsx scripts/introspect-schema.ts --write-docs` và đối chiếu tự động trong `npm run docs:check`.

## 1. Bản đồ tài liệu Kiến trúc Dữ liệu (`docs/architecture/data/`)

| Tài liệu | Nội dung chính |
|---|---|
| [Tổng quan Kiến trúc Dữ liệu](data/overview.md) | Phân quyền 4 DB + 13 bảng runtime (`Active` vs `Library-Only`), Domain Conceptual ERD, Ma trận SSOT & Legacy Deprecation (`timezone`, `learner_pets`, `review_items`, `api_idempotency_keys` vs `*_commands`), Data Lineage và Mô hình Dung lượng/Bloat. |
| [Hợp đồng 60 cột JSONB](data/jsonb-contracts.md) | Danh mục đầy đủ 60 cột JSONB (kèm 4 cột `ALTER TABLE`), tệp định kiểu TypeScript và kỷ luật tiến hóa schema. |
| [Vòng đời, Retention, PII & Xóa tài khoản](data/lifecycle-pii-retention.md) | 12 job dọn tự động (`prune-expired-records.mjs`, dọn theo thứ tự FK `refresh_tokens → refresh_token_families → sessions`), bảng tăng trưởng tồn đọng, Ma trận Phân loại & Mã hóa tại nghỉ, Thiết kế Saga xóa tài khoản xuyên 4 DB (kèm xử lý Legal Hold cho trigger `immutable_match_safety_event`) và SQL đối soát `user_id` mồ côi (gồm cả `account_audit` và cột JSONB). |
| [Migration, Index, Triggers & Outbox](data/migrations-and-indexes.md) | Cơ chế thực thi migration thực tế (startup advisory-lock + phạm vi read-only của `scripts/migrate.mjs`), quy tắc Zero-Downtime, 8 chuẩn DDL bắt buộc (gồm bắt buộc cột timestamp), tổng hợp 128 index (kèm kiểm toán 18 FK thiếu index & 2 bảng thiếu PK), 14 trigger và Outbox Event Contract (Target — Unwired). |
| [Nhất quán giao dịch, Cache Coherence, Pooling & Đối soát](data/consistency-and-governance.md) | Ma trận Isolation/Concurrency, giới hạn `BoundedLruCache` đa replica, 3 truy vấn SQL đối soát nội miền, từ điển ngữ nghĩa cột, **ngân sách Connection Pooling/`max_connections`** (`360` kết nối/instance đỉnh HPA) và **ranh giới OLTP vs Read-Replica / Analytics BI / `pg_stat_statements`**. |
| [Kiến trúc Dữ liệu phía Client](data/client-storage.md) | Danh mục 2 IndexedDB (`polyglot.local-speaking` chứa voice PII, `polyglot-offline-srs`), Service Worker `CacheStorage`, toàn bộ khóa `localStorage`/`sessionStorage` (cả tiền tố `polyglot.*` & `polyglot_*`), hợp đồng đồng bộ offline và khoảng trống xóa dữ liệu khi logout trên thiết bị dùng chung. |
| [Object Storage, Dữ liệu Tĩnh & Telemetry](data/object-storage-and-static-contracts.md) | Hợp đồng tài sản nhị phân ngoài Git (R2/B2, `assets-manifest.json`, `prune-orphan-assets.mjs`, DR), hợp đồng dữ liệu tĩnh đã biên dịch (`curriculum`, `vault`, `testbank`, `checkpoint-banks`, `pinyin`, `strokes`) và phân loại sự kiện Telemetry/Analytics. |
| [Sổ cái Nợ Dữ liệu & Sẵn sàng Production](data/debt-and-readiness.md) | Nguồn sự thật duy nhất (SSOT) cho 18 hạng mục nợ kỹ thuật tầng dữ liệu (`D-01`–`D-18`, P0/P1/P2) và điều kiện đóng trước khi mở rộng production. |

## 2. Physical Schema tự sinh theo từng Domain (`docs/architecture/data/schema/`)

| Domain | Số bảng | Cột JSONB | Non-constraint Index | Triggers | Liên kết |
|---|---:|---:|---:|---:|---|
| `identity` | 9 | 0 | 13 | 0 | [schema/identity.md](data/schema/identity.md) |
| `learning` | 63 | 40 | 58 | 10 | [schema/learning.md](data/schema/learning.md) |
| `community` | 30 | 8 | 36 | 1 | [schema/community.md](data/schema/community.md) |
| `tutor` | 14 | 5 | 13 | 0 | [schema/tutor.md](data/schema/tutor.md) |
| `runtime` | 13 | 7 | 8 | 3 | [schema/runtime.md](data/schema/runtime.md) |
| **Tổng cộng** | **129** | **60** | **128** | **14** | Sinh bởi `scripts/introspect-schema.ts` |

## 3. Lệnh tái tạo & kiểm định tự động

```bash
# Sinh lại toàn bộ 5 tệp Physical Schema trực tiếp từ PGlite catalog
npx tsx scripts/introspect-schema.ts --write-docs

# Chạy cổng kiểm tra toàn vẹn tài liệu (bảng, cột ALTER theo từng bảng, 60 JSONB, index, links)
npm run docs:check
```
