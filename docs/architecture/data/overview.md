---
status: active
owner: architecture
last_verified: 2026-12-19
---

# Tổng quan Kiến trúc Dữ liệu (Data Architecture Overview)

Polyglot Platform áp dụng mô hình **Database-per-Service**: 4 dịch vụ domain (`identity`, `learning`, `community`, `tutor`) sở hữu **116 bảng domain** trên 4 cơ sở dữ liệu PostgreSQL độc lập, kết hợp **13 bảng hạ tầng** từ `packages/runtime/` (tổng **129 bảng**, **60 cột JSONB**, **128 non-constraint index**, **14 trigger PL/pgSQL**). `gateway` là stateless và không sở hữu DB.

Không có foreign key hay join xuyên database. Liên kết liên miền dùng 3 định danh UUID bất biến: `user_id` (từ `identity.users`), `auth_session_id` (từ `identity.sessions`, được `community.community_room_media_sessions` tham chiếu logic để trói phiên media vào phiên đăng nhập hiện hành), và `match_id` (từ `community.matches`).

## 1. Phân quyền sở hữu 4 DB Domain & 13 bảng `packages/runtime/`

### 1.1. 4 Database Domain (116 bảng)

| Service | Database | Bảng domain | Cột JSONB | Index | Trigger | Schema chi tiết (tự sinh từ catalog) |
|---|---|---:|---:|---:|---:|---|
| `gateway` | Không | 0 | 0 | 0 | 0 | Stateless (token bucket & concurrency counter trong RAM) |
| `identity` | `identity` | 9 | 0 | 13 | 0 | [Physical Schema: `identity`](schema/identity.md) |
| `learning` | `learning` | 63 | 40 | 58 | 10 | [Physical Schema: `learning`](schema/learning.md) |
| `community` | `community` | 30 | 8 | 36 | 1 | [Physical Schema: `community`](schema/community.md) |
| `tutor` | `tutor` | 14 | 5 | 13 | 0 | [Physical Schema: `tutor`](schema/tutor.md) |
| **Tổng domain** | **4 DB** | **116** | **53** | **120** | **11** | — |

### 1.2. Trạng thái thực tế của 13 bảng hạ tầng `packages/runtime/`

Tách bạch tuyệt đối giữa **đang chạy mặc định trong runtime** và **mã thư viện sẵn sàng nhưng chưa gắn vào service (Library-Only / Unwired)**:

| Bảng hạ tầng | Module nguồn | Trạng thái module TS trong `apps/` | DB thực tế khởi tạo bảng | Trạng thái bảng DB |
|---|---|---|---|---|
| `schema_migrations` | `packages/runtime/database.ts` | Active (4 service domain) | Cả 4 DB (`identity`, `learning`, `community`, `tutor`) | **Active (Default)** |
| `api_idempotency_keys` | `packages/runtime/idempotency.ts` | Active (`identity`, `learning`) | `identity`, `learning` | **Active (Default)** |
| `exam_observation_subjects`, `exam_observation_epochs`, `exam_observation_events`, `exam_observation_retained_summaries` | `packages/runtime/observation-store.ts` | Active (`learning`, `community`) | `learning`, `community` (khi bật `EXAM_OBSERVATIONS_ENABLED=1`) | **Active (Feature-gated)** |
| `exam_observation_reviews`, `exam_observation_review_actions` | `packages/runtime/observation-review.ts` | Active (`learning`, `community`) | `learning`, `community` (khi bật `EXAM_OBSERVATIONS_ENABLED=1`) | **Active (Feature-gated)** |
| `runtime_feature_flags` | `packages/runtime/feature-flags.ts` | Active ở `apps/gateway` (env-only, không DB) & `apps/community` (truyền `{ db }`) | `community` (opt-in qua DB, mặc định đọc `FEATURE_KILL_*`) | **Opt-in (`community`)** |
| `rate_limit_buckets` | `packages/runtime/rate-limit.ts` | Wired in-memory trong `apps/gateway/shield.ts` | Không khởi tạo trong DB nào | **Table Unwired** |
| `leader_leases` | `packages/runtime/leader-election.ts` | Chưa gọi từ `apps/` | Không | **Library-Only (Unwired)** |
| `runtime_jobs` | `packages/runtime/queue-pubsub-cron.ts` | Chưa gọi từ `apps/` | Không | **Library-Only (Unwired)** |
| `transactional_outbox` | `packages/runtime/outbox-saga.ts` | Chưa gọi từ `apps/` | Không | **Library-Only (Unwired)** |

Xem định nghĩa đầy đủ 13 bảng tại [Physical Schema: `runtime`](schema/runtime.md).

> **Lưu ý lệch kiểu định danh `user_id` (`TEXT` vs `UUID`):** Toàn bộ 4 DB domain lưu `user_id` bằng kiểu `UUID`, riêng bảng hạ tầng `runtime.api_idempotency_keys.user_id` dùng kiểu `TEXT` (để hỗ trợ khóa idempotency tổng quát không phụ thuộc UUID). Mọi truy vấn đối soát hoặc xóa tài khoản chạm `api_idempotency_keys` bắt buộc ép kiểu tường minh (`user_id = $1::text`) để tránh lỗi type mismatch hoặc mất index scan.

## 2. Sơ đồ quan hệ mức miền & Phân hệ con (Domain & Sub-domain Conceptual ERD)

Sơ đồ dưới đây gồm 2 tầng: (2.1) bản đồ liên kết xuyên 4 DB domain và (2.2) sơ đồ phân hệ con cho miền phức tạp nhất `learning` (63 bảng). Để xem cây phụ thuộc **Foreign Key vật lý 1:1** phục vụ thứ tự insert/delete, xem mục `§4` trong từng tệp [schema/identity.md](schema/identity.md), [schema/learning.md](schema/learning.md), [schema/community.md](schema/community.md), [schema/tutor.md](schema/tutor.md), [schema/runtime.md](schema/runtime.md).

### 2.1. Bản đồ tổng thể xuyên 4 DB Domain

```mermaid
erDiagram
    IDENTITY_USERS ||--o{ IDENTITY_SESSIONS : "1:N"
    IDENTITY_SESSIONS ||--o{ IDENTITY_REFRESH_FAMILIES : "1:N"
    IDENTITY_USERS ||--o{ IDENTITY_OAUTH : "1:N"
    IDENTITY_USERS ||--o{ IDENTITY_AUDIT : "1:N"

    COMMUNITY_QUEUE ||--o| COMMUNITY_MATCHES : "pairs"
    COMMUNITY_MATCHES ||--o{ COMMUNITY_MESSAGES : "1:N"
    COMMUNITY_MATCHES ||--o| COMMUNITY_MEDIA : "WebRTC"
    COMMUNITY_MATCHES ||--o| COMMUNITY_SAFETY : "immutable"
    COMMUNITY_MATCHES ||--o{ COMMUNITY_RANKED_RESULTS : "ledger"
    COMMUNITY_RANKED_RESULTS ||..o{ COMMUNITY_RANKING_PROJECTIONS : "standings/ratings"

    TUTOR_THREADS ||--o{ TUTOR_MESSAGES : "1:N"
    TUTOR_USERS ||--o{ TUTOR_HISTORY_AND_SAVED : "1:N"

    IDENTITY_USERS ||..o{ LEARNING_ENROLLMENTS : "user_id (logical)"
    IDENTITY_USERS ||..o{ COMMUNITY_MATCHES : "user_a / user_b (logical)"
    IDENTITY_USERS ||..o{ TUTOR_THREADS : "user_id (logical)"
```

### 2.2. Phân hệ con trong Domain `learning` (63 bảng)

```mermaid
erDiagram
    LANGUAGES ||--o{ COURSES : "1:N"
    COURSES ||--o{ LESSONS : "1:N"
    COURSES ||--o{ CURRICULUM_RELEASES : "immutable versions"
    CURRICULUM_RELEASES ||--o{ LESSON_REVISIONS : "release_lessons"
    CURRICULUM_RELEASES ||--o{ ENROLLMENTS : "pinned release"
    ENROLLMENTS ||--o{ CURRICULUM_UPGRADES : "immutable upgrades"

    ENROLLMENTS ||--o{ LEARNING_ATTEMPTS : "lesson / placement / checkpoint"
    LEARNING_ATTEMPTS ||--o| LEARNING_RESULTS : "immutable grade"
    LEARNING_ATTEMPTS ||--o{ PLACEMENT_EVIDENCE : "speaking / handwriting"
    LEARNING_ATTEMPTS ||--o{ CHECKPOINT_SKILL_EVIDENCE : "immutable"
    LEARNING_ATTEMPTS ||..o{ EXAM_OBSERVATION_SUBJECTS : "runtime feature-gated"
    LEARNING_MOCK_ATTEMPTS ||--o{ LEARNING_MOCK_PROGRESS : "testbank"

    LEARNING_SRS_ACCOUNTS ||--o{ LEARNING_SRS_CARDS : "FSRS-5"
    LEARNING_SRS_CARDS ||--o{ LEARNING_SRS_REVIEW_LOG : "append-only"
    LEARNING_WORK_ACCOUNTS ||--o{ LEARNING_WORK : "productive work"
    LEARNING_WORK ||--o{ LEARNING_WORK_FEEDBACK : "rubric history"
    LEARNING_STREAK_ACCOUNTS ||--o{ LEARNING_STREAK_EVENTS : "daily_credits"
    LEARNER_PET_COLLECTION ||--o{ PET_MISSION_PROGRESS : "multi-pet"
    LEARNING_CONCEPT_MASTERY ||..o{ LEARNING_RECOMMENDER_EVENTS : "bandit policy"
    VAULT_PROGRESS ||..o{ VAULT_LESSON_COMPLETIONS : "TaiLieu Vault"
```

## 3. Ma trận Nguồn chân lý (SSOT) cho dữ liệu nhân bản & Bảng Legacy

Các vùng dữ liệu bị nhân bản hoặc tồn tại song song giữa bảng cũ và bảng mới được chốt ranh giới rõ ràng:

| Thực thể / Khái niệm | Bảng Canonical (SSOT) | Bảng bản sao / Legacy đang tồn tại | Quy tắc đồng bộ & Kế hoạch dọn dẹp |
|---|---|---|---|
| **Múi giờ người dùng (`timezone`)** | `identity.users.timezone` (+ `timezone_revision`, `timezone_changed_at`, giới hạn đổi 1 lần/720h) | `learning.learner_timezones`, `learning.learning_streak_accounts.timezone`, `learning.learning_attempts.streak_timezone`, `learning.learning_streak_events.timezone`, `community.community_media_warning_ack.timezone` | `learning` & `community` đọc từ `identity` qua HTTP khi khởi tạo/cập nhật; cột `timezone` trên `learning_attempts` và `learning_streak_events` là **historical snapshot bất biến** tại thời điểm phát sinh sự kiện (không cập nhật ngược khi đổi múi giờ). `learner_timezones` là cache cục bộ để tính streak, sẽ hợp nhất vào `learning_streak_accounts` ở đợt Contract. |
| **Thú cưng học tập (Pet)** | `learning.learner_pet_collection` (multi-pet, 4 loài gồm `dark_emperor_dragon`, có `affinity`, `locked_until`, `recovery_streak_*`) | `learning.learner_pets` (legacy single-pet, PK `user_id`, chỉ 3 loài) | `learner_pets` giữ lại để tương thích ngược dữ liệu cũ trước v8; mọi tính năng mới đọc/ghi `learner_pet_collection`. Lộ trình Contract: backfill 100% dòng `learner_pets` sang `learner_pet_collection` rồi ngừng ghi bảng cũ. |
| **Ôn tập giãn cách (SRS)** | `learning.learning_srs_cards` + `learning.learning_srs_review_log` (thuật toán FSRS-5 đầy đủ) | `learning.review_items` (hàng đợi câu hỏi sai cơ bản của v1) | `learning_srs_cards` là động cơ SRS chính; `review_items` chỉ phục vụ luồng ôn nhanh theo câu hỏi sai cũ. Không thêm tính năng mới vào `review_items`. |
| **Idempotency giao dịch** | `runtime.api_idempotency_keys` (idempotency HTTP tổng quát theo header `Idempotency-Key`) | 12 bảng `*_commands` / `*_receipts` chuyên biệt (`learning_srs_commands`, `learning_work_commands`, `pet_commands`, `learning_mock_issue_commands`, `learning_mock_stage_commands`, `learning_placement_evidence_commands`, `curriculum_publication_commands`, `checkpoint_issue_receipts`, `pet_activity_receipts`, `community_media_commands`, `community_room_media_signal_receipts`, `exam_observation_review_actions`) | **Quy tắc phân biệt:** Dùng `api_idempotency_keys` cho endpoint HTTP chung; chỉ dùng bảng `*_commands`/`*_receipts` khi cần khóa nguyên tử cùng transaction nghiệp vụ kèm `payload_hash` và TTL/audit riêng theo domain. Không tạo thêm bảng command mới trừ khi cần FK chặt vào bảng domain. |
| **Xếp hạng cộng đồng** | `community.ranked_results` (bảng kết quả trận đấu — **hiện chưa có trigger bất biến, chưa có `FK -> matches(id)` và chưa có cột `settled_at`**, xem `D-16`) | `community.ranking_standings` (điểm tích lũy), `community.ranking_ratings` (Glicko/Elo + `recent_form`) | `ranking_standings` và `ranking_ratings` là **projection dẫn xuất** cập nhật cùng transaction khi settle trận đấu. Hiện chỉ tái tính trực tiếp được `ranking_standings` (`SUM/COUNT` không phụ thuộc thứ tự); **chưa thể tái tính `ranking_ratings` theo thứ tự thời gian** cho tới khi bổ sung `settled_at TIMESTAMPTZ` cho `ranked_results` (`D-16`). |

## 4. Sơ đồ dòng chảy dữ liệu (Data Lineage & Flow)

```mermaid
flowchart LR
    subgraph StaticSources["Nguồn dữ liệu tĩnh (Repo / File-Based Catalog)"]
        Cur["apps/learning/curriculum/"]
        CP["apps/learning/checkpoint-banks/\n& placement/writing JSON"]
        TB["data/testbank/ &\ndata/testbank-errata/"]
        Vault["data/vault/ &\ndata/pinyin/"]
        Audio["apps/web/public/audio/ &\nconfig/assets-manifest.json"]
    end

    subgraph RuntimeDBs["4 PostgreSQL 18 / PGlite DBs"]
        IDB[("identity DB\n9 bảng")]
        LDB[("learning DB\n63 bảng")]
        CDB[("community DB\n30 bảng")]
        TDB[("tutor DB\n14 bảng")]
    end

    subgraph Edge["Gateway & Caches"]
        GW["Gateway :4100\nETag / Rate Limit / Auth"]
        LRU["BoundedLruCache\n(in-process)"]
    end

    subgraph External["Nhà cung cấp ngoài (Opt-in)"]
        AI["LLM / Speech / Caption\n(PII-scrubbed)"]
        TURN["WebRTC TURN/ICE"]
    end

    Cur & CP & TB & Vault --> LDB
    LDB --> LRU --> GW
    IDB & CDB & TDB --> GW
    Audio --> GW
    TDB -->|"scrubPiiForExternalAi()"| AI
    CDB --> TURN
```

### 4.1. Danh mục Nguồn Dữ liệu Tĩnh (Static / File-Based Data Catalog)

Ngoài 129 bảng PostgreSQL, runtime phụ thuộc trực tiếp vào các nguồn dữ liệu file tĩnh được version trong Git (hoặc đồng bộ qua `npm run assets:sync`):

| Nguồn dữ liệu tĩnh | Định dạng & Phiên bản hóa | Service tiêu thụ | Cơ chế kiểm toàn vẹn & Cache |
|---|---|---|---|
| `apps/learning/curriculum/` | 31 tệp TypeScript + `expansion/` (15 khóa lõi EN A1–C2 & ZH 1–9, 3 khóa A0/Survival `en-a0-survival`, `vi-a0-survival`, `zh-hsk0-survival`, 3 tệp `*-renditions.ts` và các module ngữ âm/nét chữ/`seed-revisions.ts`/`provenance.ts`) | `learning` | Nạp vào `courses`/`lessons`/`lesson_revisions` qua seed/publication; kiểm tra release checksum. |
| `apps/learning/checkpoint-banks/` | 17 tệp JSON đề checkpoint (`en-*`, `zh-*`, gồm `en-everyday.json`, `zh-foundations.json`) + `history/` (`schemaVersion`) | `learning` | Đọc qua `checkpoint-bank-registry.ts` với `BoundedLruCache` trong RAM. |
| `apps/learning/placement-options.json`, `apps/learning/writing-character-index.json` | JSON tĩnh cho cấu hình placement & chỉ mục nét chữ Hán | `learning` | Nạp read-only lúc khởi động; kiểm định bằng bộ test `placement`/`writing`. |
| `data/testbank/` & `data/testbank-errata/` | JSON kho đề thi thử + bản đính chính errata (`schemaVersion`, `sourceHash`) | `learning` | `testbank-store.ts` tính `sourceHash` nhúng vào `learning_mock_attempts.content` (có expression index). |
| `data/vault/` | JSON catalog (`.vault-index-v2.json`, `catalog.json`, `lessons.json`) + thư mục bài đọc `documents/` | `learning` | Đọc qua `vault.ts`/`vault-lessons.ts`; chỉ lưu tiến độ người học trong `learning_vault_progress` và `vault_lesson_completions`. |
| `data/pinyin/` & `apps/web/public/pinyin/` | Nguồn nén gzip (`cedict.txt.gz`, `jieba.txt.gz`) và đầu ra đã biên dịch cho web (`lexicon.tsv`, `manifest.json`) | `learning`, `web` | Giải nén/đọc read-only cho tách từ và chú thích phiên âm Hán ngữ (biên dịch bởi `scripts/compile-curriculum-dictionary.py`). |
| `apps/web/public/strokes/v2.0.1/` | Dữ liệu nét chữ Hán JSON phân mảnh (biên dịch từ `hanzi-writer-data`) | `web` | Sinh bởi `npm run prepare:strokes`; xác thực đường dẫn SVG `M` và tọa độ `medians` trước khi ghi đĩa. |
| `apps/web/public/audio/manifest.json`, `audio-compressed-manifest.json` & `config/assets-manifest.json` | JSON manifest tài nguyên audio gốc/nén Opus-AAC & 3D/Pet assets (kèm SHA-256) | `learning`, `web`, `gateway` | Đồng bộ qua `npm run assets:sync`; `audio-manifest-cache.ts` dùng `BoundedLruCache` + ETag tại Gateway. |

### 4.2. Kiến trúc dữ liệu Phi-SQL & Object Storage (Binary Assets ngoài Git)

Toàn bộ tệp nhị phân dung lượng lớn (audio gốc/nén Opus-AAC, mô hình 3D Pet `.glb`, bộ dữ liệu speech ONNX/VAD và gói học liệu đa phương tiện — quy mô nhiều GB) **không lưu trong Git và không lưu trong PostgreSQL** để tránh phình repo và TOAST bloat. Quy tắc manifest SHA-256, phân tầng cloud R2/B2 và quy trình khôi phục (DR) được chuẩn hóa tại duy nhất 2 nguồn SSOT:
- Manifest, đồng bộ tài sản tĩnh & DR Object Storage: [object-storage-and-static-contracts.md §1](object-storage-and-static-contracts.md).
- Backup/restore 4 DB PostgreSQL (`scheduled-backup.mjs`, không kèm binary assets): [backup-and-recovery.md](../../operations/backup-and-recovery.md).
- Sổ cái nợ kỹ thuật dữ liệu: [debt-and-readiness.md](debt-and-readiness.md).

## 5. Mô hình Dung lượng, Tăng trưởng & Quản trị Bloat (Capacity & Vacuum)

### 5.1. Ước lượng tăng trưởng thực tế (PostgreSQL 18 — Chưa đo baseline thực nghiệm)

> **Cảnh báo độ tin cậy:** Các con số `KB/dòng` và `GB/năm` dưới đây là **ước lượng lý thuyết (back-of-envelope)** theo giả định lưu lượng người học hoạt động hằng ngày (365 ngày/năm), **chưa có số đo baseline thực nghiệm** từ `pg_total_relation_size()` trên dataset PostgreSQL 18 production. Trước khi chốt ngân sách đĩa hoặc kích hoạt partition (`D-13`), bắt buộc đo thực tế bằng truy vấn baseline ở cuối mục §5.2.

| Nhóm bảng nóng | Giả định lưu lượng / DAU / ngày | Kích thước TB/dòng (Heap+TOAST) | 1.000 DAU / năm | 10.000 DAU / năm | 100.000 DAU / năm | Hành động kỹ thuật bắt buộc |
|---|---:|---:|---:|---:|---:|---|
| `learning_srs_review_log`, `activity_events`, `learning_recommender_events` | **30 dòng** (~20 review FSRS-5 + 10 event) | ~0.5 KB | **~5.5 GB** (~11M dòng) | **~55 GB** (~110M dòng) | **~550 GB** (~1.1B dòng) | Ngưỡng **5 triệu dòng / 2 GB** để bật partition sẽ bị chạm trong **< 6 tháng ở 1.000 DAU** và **< 2 tuần ở 10.000 DAU**. Thực hiện **Expand → Dual-Write → Backfill → Swap** sang `PARTITION BY RANGE` theo tháng (**PG18 không hỗ trợ `ALTER TABLE ... PARTITION BY` tại chỗ**). Lưu ý tên cột thời gian khác nhau theo bảng (`reviewed_at`, `server_time`, `created_at`). Module `packages/runtime/partitioning.ts` hiện là **Library-Only (Unwired)**, hardcode `created_at` và sinh DDL theo `new Date()` trong `db.migrate()` (sẽ gây `Migration checksum mismatch` khi sang tháng mới) — bắt buộc tách bước tạo bảng cha cố định khỏi `ensureUpcomingMonthlyPartitions` trước khi dùng production. |
| `learning_attempts`, `learning_mock_attempts` (JSONB `content`/`answers`) | **1.5 lượt** (bài học + thi thử) | ~16 KB (8–25 KB) | **~8.8 GB** | **~88 GB** | **~880 GB** | Bắt buộc tách `content` snapshot sang tham chiếu `release_id`/`form_revision` thay vì nhân bản đề JSONB trên từng lượt làm bài ngay khi vượt **1.000–2.000 DAU**. |
| `room_messages`, `exam_observation_events` | **15 dòng** (chat + sự kiện thi) | ~0.8 KB | **~4.4 GB** | **~44 GB** | **~440 GB** | **Target Backlog (`D-14`):** `room_messages` hiện **chưa có** trong `prune-expired-records.mjs` (cần bổ sung job 90 ngày không có report mở); `exam_observation_events` cắt/nén về `exam_observation_retained_summaries` sau 90 ngày qua `packages/runtime/observation-store.ts` (chưa gắn cron độc lập). |
| `assistant_messages`, `tutor_history`, `tutor_speaking` | **3 lượt** hỏi đáp/nói | ~4.5 KB (3–6 KB) | **~4.9 GB** | **~49 GB** | **~490 GB** | Áp retention 180 ngày cho lịch sử không ghim và tận dụng nén TOAST (`EXTENDED`). |
| **Tổng cộng Heap+TOAST (chưa trừ retention)** | — | — | **~23.6 GB** | **~236 GB** | **~2.36 TB** | — |
| **Tổng dung lượng đĩa thực tế (gồm ~1.8× cho 128 index + PK/UNIQUE + WAL + 14 ngày backup nén)** | — | — | **~55–70 GB** | **~550–700 GB** | **~5.5–7 TB** | Cấp phát tối thiểu **2× dung lượng dự kiến** cho headroom `VACUUM FULL` / `REINDEX CONCURRENTLY` và ổ đĩa WAL riêng biệt. |

### 5.2. Chống TOAST & Dead-Tuple Bloat cho bảng JSONB ghi đè nhiều

Các bảng cập nhật JSONB liên tục trong cùng một dòng (`learning_attempts.saved_answers`, `learning_mock_attempts.answers`, `learning_srs_cards.card`, `learning_recommender_policy.policy_json`) dễ phát sinh MVCC dead tuples và TOAST bloat trên PostgreSQL 18:
- **`[Target / Not Yet Applied — xem D-19]`:** Hiện chưa có dòng `fillfactor = 80` hay `autovacuum_vacuum_scale_factor = 0.05` nào trong migration/`infra/`. Khi mở rộng production PostgreSQL 18, cần tạo migration `ALTER TABLE ... SET (fillfactor = 80, autovacuum_vacuum_scale_factor = 0.05)` cho 4 bảng trên.
- **Truy vấn đo baseline dung lượng thực tế (chạy trên từng DB PostgreSQL 18 qua `psql` vì `postgres_exporter` chưa cài trong `infra/`):**

```sql
SELECT relname AS table_name,
       n_live_tup, n_dead_tup,
       pg_size_pretty(pg_relation_size(relid)) AS heap_size,
       pg_size_pretty(pg_total_relation_size(relid) - pg_relation_size(relid)) AS idx_and_toast_size,
       pg_size_pretty(pg_total_relation_size(relid)) AS total_size
FROM pg_stat_user_tables
ORDER BY pg_total_relation_size(relid) DESC
LIMIT 20;
```

- Chỉ xem xét sharding theo `user_id` khi tổng dung lượng 1 domain DB vượt **100 GB** hoặc write IOPS chạm trần single primary. Lưu ý: `packages/runtime/sharding.ts` hiện là **Library-Only (Unwired)** và mới chỉ cài đặt bộ định tuyến hash-ring trả tên shard (`route(key): string`), chưa có connection pool routing, cross-shard fan-out hay công cụ resharding dữ liệu.

## Tài liệu liên quan

- [Cổng Data Model](../data-model.md)
- [Hợp đồng 60 cột JSONB](jsonb-contracts.md)
- [Vòng đời dữ liệu, Retention, PII & Xóa tài khoản](lifecycle-pii-retention.md)
- [Quy trình Migration, Index & Triggers](migrations-and-indexes.md)
- [Nhất quán giao dịch, Pooling, Cache Coherence & Đối soát miền](consistency-and-governance.md)
- [Kiến trúc Dữ liệu phía Client & Offline Sync](client-storage.md)
