---
status: active
owner: architecture
last_verified: 2026-12-19
---

# Quy trình Migration, Danh mục Index, Triggers & Outbox Contract

> Quay lại: [Tổng quan Kiến trúc Dữ liệu](overview.md) | [Cổng Data Model](../data-model.md)

## 1. Cơ chế Migration thực tế (Sổ cái `schema_migrations`)

### 1.1. Nơi thực thi migration thực tế
- **Thực thi tự động khi khởi động service:** Toàn bộ migration domain được thực thi qua `db.migrate(version, sql)` (`packages/runtime/database.ts`) ngay trong hàm khởi tạo của từng service (`createIdentityApp`, `createLearningApp`, `createCommunityApp`, `createTutorApp`).
- **Chống race condition và chống sửa đổi lịch sử:** Mỗi lời gọi `db.migrate(version, sql)` tính mã băm **SHA-256** của nội dung `sql`, chạy trong transaction có khóa `pg_advisory_xact_lock(734510)` (PostgreSQL 18) hoặc transaction tuần tự (PGlite). Nếu `version` đã tồn tại trong `schema_migrations` nhưng mã băm khác, tiến trình dừng ngay (`Migration checksum mismatch`).
- **Lưu ý phân quyền PostgreSQL 18 (`infra/postgres-least-privilege.sql`):** Blueprint hiện **mới chỉ tạo 2 group role `NOLOGIN ... NOINHERIT`** (`polyglot_migrator` có quyền `USAGE, CREATE` và `polyglot_app` chỉ có quyền DML). **Hai lỗi/bẫy bắt buộc xử lý trước khi dùng trên production (`D-10`):** (1) Dòng tiêu đề tệp SQL hướng dẫn truyền `-v svc=... -v app_pass=... -v migrator_pass=...`, nhưng **phần thân SQL chưa hề dùng 3 biến này và chưa tạo `LOGIN` role `<svc>_migrator`/`<svc>_app`** — phải hoàn thiện bước tạo login role (lưu ý: vì `polyglot_app` là `NOINHERIT`, login role `<svc>_app` bắt buộc tạo với thuộc tính `INHERIT` khi `GRANT polyglot_app TO <svc>_app`, nếu không mọi truy vấn runtime sẽ lỗi `permission denied`); (2) Do `ALTER DEFAULT PRIVILEGES FOR ROLE polyglot_migrator` chỉ có tác dụng khi owner của bảng mới tạo chính là `polyglot_migrator`, tài khoản `<svc>_migrator` **bắt buộc chạy `SET ROLE polyglot_migrator;` trước khi thực thi DDL** (hoặc bổ sung `ALTER DEFAULT PRIVILEGES FOR ROLE <svc>_migrator ...`). Ngoài ra, vì DDL hiện chạy lồng trong `create*App()` lúc boot còn `scripts/migrate.mjs` chỉ là công cụ chỉ đọc, cần bổ sung CLI `--migrate-only` chạy bằng `<svc>_migrator` trước khi khóa runtime xuống `<svc>_app`.

### 1.2. Phạm vi thực tế của CLI `scripts/migrate.mjs` và `scripts/apply-indexes-concurrently.mjs`

> **Cảnh báo vận hành quan trọng:**
> - `scripts/migrate.mjs` (`npm run db:migrate`, `npm run db:migrations:status`) hiện là **công cụ kiểm tra sổ cái chỉ đọc (read-only ledger inspector) cho PostgreSQL 18** — **KHÔNG áp dụng DDL mới, KHÔNG đối chiếu lại checksum với mã nguồn, và KHÔNG hỗ trợ PGlite cục bộ**.
> - `scripts/apply-indexes-concurrently.mjs` hiện chứa **96 lệnh `CREATE INDEX CONCURRENTLY`** tương ứng **89/128 tên non-constraint index duy nhất** trong catalog (7 lệnh lặp xuyên nhiều DB cho `api_idempotency_keys_expires_idx` ×4, `transactional_outbox_pending_idx` ×3, `exam_observation_epochs_*` ×2; còn thiếu **39 index**, gồm cả các partial unique index quan trọng như `queue_one_active`, `checkpoint_active_owner_course`, `learning_attempts_one_open_lesson_idx`, `mock_one_active_form`), đồng thời vẫn chứa index cho bảng Unwired (`transactional_outbox_pending_idx`) và `api_idempotency_keys_expires_idx` trên `community`/`tutor`. Cần đồng bộ đầy đủ với catalog trước khi dùng làm nguồn duy nhất cho online index rollout.

```bash
# Xem danh sách các phiên bản đã áp dụng trong schema_migrations trên PostgreSQL 18
npm run db:migrations:status

# Kiểm tra cấu hình kết nối & trạng thái bảng schema_migrations (dry-run mặc định)
node scripts/migrate.mjs --dry-run --service=learning

# Tạo index online không khóa ghi trên PostgreSQL 18 (hỗ trợ --dry-run mặc định, --apply để chạy thật; phạm vi 89/128 index)
node scripts/apply-indexes-concurrently.mjs --apply
```

Để kiểm tra toàn vẹn schema và checksum thực tế trước phát hành:
1. Chạy `npx tsx scripts/introspect-schema.ts` để xác minh toàn bộ 129 bảng, 60 cột JSONB và 128 index khởi tạo sạch trên PGlite.
2. Chạy `npm run test:ci` và job `postgres-18-native` trên CI để xác minh migration và checksum trên PostgreSQL 18 thật.

### 1.3. Quy tắc Zero-Downtime (Expand → Backfill → Switch → Contract)

1. **Expand:** Chỉ thêm bảng mới, thêm cột cho phép `NULL` hoặc có giá trị `DEFAULT` tương thích ngược; tạo index lớn bằng `CREATE INDEX CONCURRENTLY IF NOT EXISTS` qua `scripts/apply-indexes-concurrently.mjs`.
2. **Backfill:** Cập nhật dữ liệu cũ theo lô nhỏ có `LIMIT`, keyset pagination và `statement_timeout`, đảm bảo idempotent khi chạy lại.
3. **Switch:** Triển khai phiên bản code mới đọc/ghi trên cấu trúc mới (dual-write nếu cần tương thích với container cũ đang drain).
4. **Contract:** Chỉ xóa cột/index/bảng cũ (ví dụ `learner_pets`, `review_items`) ở một bản phát hành sau khi toàn bộ container cũ đã dừng và bản sao lưu mới nhất đã kiểm thử restore.

### 1.4. Quy tắc thiết kế DDL bắt buộc cho mọi Migration mới (Mandatory DDL Standards)

Để chặn phát sinh thêm nợ kỹ thuật như danh sách kiểm toán ở §2.1–§2.3 và [jsonb-contracts.md §3](jsonb-contracts.md), mọi migration thêm bảng hoặc cột mới bắt buộc tuân thủ **8 nguyên tắc sau**:
1. **Bắt buộc có `PRIMARY KEY`:** Cấm tạo bảng mới không có `PRIMARY KEY` (tránh lặp lại nợ của `community.cancellations` và `community.purged_chat_usage`, đảm bảo tương thích PostgreSQL Logical Replication).
2. **Bắt buộc có Index dẫn đầu cho mọi `FOREIGN KEY` mới:** PostgreSQL không tự tạo index cho cột FK; mọi bảng con mới thêm FK bắt buộc đi kèm index có prefix trùng cột FK (trừ khi PK đã bao phủ prefix đó).
3. **Bắt buộc gắn `CHECK (jsonb_typeof(<col>) = 'object' | 'array')` cho mọi cột `JSONB` mới:** Không tạo cột `JSONB` trần không ràng buộc kiểu gốc, và bắt buộc ghi rõ cấu trúc khóa vào [jsonb-contracts.md](jsonb-contracts.md) kèm interface tại `packages/contracts/`.
4. **Cấm lưu ngày/giờ bằng `TEXT`:** Dùng `TIMESTAMPTZ` cho mốc thời gian và `DATE` cho ngày dương lịch (không tạo thêm cột `day`/`date` kiểu `TEXT` không có `CHECK`).
5. **Thống nhất kiểu `UUID` cho mọi định danh người dùng (`user_id`, `actor`, `reviewed_by`…):** Không lưu định danh người dùng bằng `TEXT` (ngoại lệ duy nhất hiện có là `runtime.api_idempotency_keys.user_id`), và nếu thêm cột UUID người dùng mới có tên cột khác bộ hiện hành thì bắt buộc bổ sung ngay vào danh sách đối soát mồ côi tại [lifecycle-pii-retention.md §4](lifecycle-pii-retention.md).
6. **Chính sách `ON DELETE` tường minh cho mọi `FOREIGN KEY` mới:** Catalog hiện tại có **54/57 FK** để mặc định `NO ACTION` (chỉ 3/57 có `ON DELETE CASCADE`), gây lỗi `23503` khi dọn dữ liệu quá hạn (như `sessions → refresh_token_families`). Mọi FK mới bắt buộc chọn tường minh một trong 3 hành động: `ON DELETE CASCADE` (cho bảng con phụ thuộc vòng đời như token/draft/session), `ON DELETE RESTRICT` (cho bảng audit/học thuật bất biến), hoặc `ON DELETE SET NULL` (cho tham chiếu tùy chọn).
7. **Quy chuẩn đồng hồ `now()` vs `clock_timestamp()`:** Không trộn lẫn tùy tiện trong cùng một luồng nghiệp vụ. Dùng `now()` (cố định theo đầu transaction) cho toàn bộ bảng giao dịch cần dấu thời gian nhất quán trong cùng 1 transaction (`created_at`/`updated_at`); chỉ dùng `clock_timestamp()` (thời gian thực tại từng câu lệnh) cho bảng kiểm toán/giám sát/rate-limit/TTL cần phản ánh chính xác thời điểm thực thi từng bước bên trong transaction dài.
8. **Bắt buộc có cột dấu thời gian (`created_at`, và `updated_at` cho bảng mutable):** Catalog hiện tại có **24/129 bảng không có bất kỳ cột `TIMESTAMPTZ`/`DATE` nào** (xem nợ `D-17`, gồm cả `community.ranked_results`, `community.ranking_standings`, `community.ranking_preferences`, `learning.learning_work_feedback`, `learning.learning_placement_evidence`, `runtime.exam_observation_subjects`), làm mất khả năng audit sự cố, áp retention theo tuổi dòng và trích xuất tăng dần (CDC/BI). Mọi bảng mới bắt buộc có `created_at TIMESTAMPTZ NOT NULL DEFAULT now()` (và `updated_at` nếu cho phép `UPDATE`).

## 2. Tổng hợp 128 Non-Constraint Index (Tự sinh từ PostgreSQL Catalog)

Toàn bộ danh mục chi tiết **128 non-constraint index** (giữ nguyên biểu thức cột đầy đủ, cột `INCLUDE` và mệnh đề lọc `WHERE` của partial index — không cắt cụt) nằm tại 5 tệp schema tự sinh:

| Domain | Số non-constraint index | Hot-path truy vấn chính | Tệp chi tiết (đầy đủ biểu thức & `WHERE`) |
|---|---:|---|---|
| `identity` | 13 | Phiên hoạt động (`WHERE revoked_at IS NULL`), thu hồi refresh token theo `family_id`, tra cứu OAuth, hàng đợi `product_feedback` | [Schema `identity` §2](schema/identity.md) |
| `learning` | 58 | Lượt học/thi đang mở (partial unique index), thẻ đến hạn FSRS-5 (`WHERE state = 'active'`), biểu thức JSONB (`content->>'courseId'`, `content->>'sourceHash'`), lịch sử & streak | [Schema `learning` §2](schema/learning.md) |
| `community` | 36 | Hàng đợi ghép đôi (`queue_one_active` partial unique), trận đấu đang mở (`WHERE state IN ('offered','active')`), cặp ranked (`LEAST/GREATEST`), covering index `ranking_preferences_optin_idx INCLUDE (...)` | [Schema `community` §2](schema/community.md) |
| `tutor` | 13 | Lịch sử hội thoại (`WHERE response IS NOT NULL`), replay idempotency (`WHERE request_id IS NOT NULL`), luyện nói & rate limit | [Schema `tutor` §2](schema/tutor.md) |
| `runtime` | 8 | Hết hạn `api_idempotency_keys`, quét `runtime_jobs` / `transactional_outbox` (`WHERE status IN ('pending','failed')`), tra cứu giám sát thi | [Schema `runtime` §2](schema/runtime.md) |

### 2.1. Kiểm toán Index trùng lặp & Khoảng trống cần tối ưu (Index Audit Backlog)

Các cụm index chồng lấn/còn thiếu đã được phát hiện qua đối chiếu catalog cần xử lý ở đợt Contract sau khi xác nhận `pg_stat_user_indexes.idx_scan` trên PostgreSQL 18:

| Domain | Bảng | Phát hiện | Hành động đề xuất |
|---|---|---|---|
| `learning` | `learning_srs_cards` | 4 index B-Tree chồng lấn (`learning_srs_cards_active_due_idx`, `learning_srs_cards_user_due_idx`, `learning_srs_cards_user_course_due_idx`, `learning_srs_owner_due`) trên bảng có tần suất ghi đè JSONB cao (nhạy cảm bloat). | Theo dõi `idx_scan`; hợp nhất hoặc gỡ bớt 1–2 index không dùng bằng `DROP INDEX CONCURRENTLY` để giảm write amplification. |
| `learning` | `learning_mock_attempts` | `mock_attempt_owner (user_id, created_at DESC, id)` và `mock_attempt_owner_desc_idx (user_id, created_at DESC, id DESC)` gần như trùng nhau. | Gộp về 1 index duy nhất khớp thứ tự `ORDER BY` thực tế của query. |
| `learning` | `enrollments` | `enrollments_owner_created_idx (user_id, created_at DESC, id)` chồng lấn trực tiếp với `enrollments_user_created_idx (user_id, created_at)`. | Kiểm tra `idx_scan` và gỡ index dư bằng `DROP INDEX CONCURRENTLY`. |
| `learning` | `learning_skill_signals` | `learning_signals_user_lang_idx (user_id, language, created_at DESC)` trùng hệt 3 cột với partial index `learning_signals_weak_idx (user_id, language, created_at DESC) WHERE accuracy < 0.7`. | Đánh giá tỷ lệ selectivity của `accuracy < 0.7` qua `idx_scan`; gỡ partial index nếu bảng nhỏ hoặc full index đã đủ nhanh. |
| `identity` | `product_feedback` | `product_feedback_recent_idx (created_at DESC, id DESC)` bao phủ hoàn toàn `product_feedback_retention (created_at)` (PostgreSQL hỗ trợ backward index scan). | Gỡ `product_feedback_retention` ở đợt Contract sau khi xác minh query retention dùng `product_feedback_recent_idx`. |
| `identity` | `account_audit` | Chỉ có `account_audit_actor_idx (actor, created_at DESC)`, **thiếu index trên cột `target`**. | Bổ sung `account_audit_target_idx (target, created_at DESC)` bằng `CREATE INDEX CONCURRENTLY` để tra cứu lịch sử audit theo tài khoản bị tác động không bị full-table scan. |

### 2.2. Kiểm toán Khóa ngoại thiếu Index (18 FK trắng index / 20 FK chưa khớp đủ bộ cột) & Bảng thiếu Index dẫn đầu `user_id` (15 bảng)

PostgreSQL **không tự tạo index trên cột Foreign Key** của bảng con; khi `DELETE` dòng ở bảng cha (như `prune-expired-records.mjs` hoặc Saga xóa tài khoản), bảng con sẽ bị **Sequential Scan**. Tổng cộng có **20/57 FK** chưa có index bao phủ đầy đủ bộ cột FK, trong đó **2 FK đã có khóa chính (PK) làm prefix duy nhất 1 dòng** nên không gây Sequential Scan (`community.community_room_media_sessions(room_id, user_id, session_epoch)` có PK `(room_id, user_id)`; `learning.checkpoint_skill_evidence(attempt_id, user_id, course_id)` có PK `(attempt_id)`), còn lại **18 FK hoàn toàn không có index dẫn đầu**. Ngoài ra, các bảng có `user_id` đứng sau trong composite PK cũng sẽ bị full-table scan khi chạy `WHERE user_id = $1`:

| Mức ưu tiên | Nhóm phát hiện | Danh sách bảng / cột cụ thể | Tác hại & Hành động đề xuất |
|---|---|---|---|
| **P0 (Khẩn cấp)** | **FK & `user_id` hoàn toàn trắng index trên `identity`** | `identity.refresh_token_families(session_id)` → `sessions(id)`; `identity.refresh_token_families(user_id)` → `users(id)` | `prune-expired-records.mjs` xóa `sessions` và Saga xóa tài khoản đều gây **Sequential Scan** toàn bảng `refresh_token_families`. Bắt buộc bổ sung 2 index bằng `CREATE INDEX CONCURRENTLY`. |
| **P1 (Trước khi bật Saga xóa tài khoản)** | **14 bảng còn lại có `user_id` không có index dẫn đầu** | `community`: `community_room_media_epochs`, `community_room_media_sessions`, `match_endings`, `match_submissions`, `practice_skips`, `ranked_results`, `ranking_ratings`, `ranking_standings`; `runtime`: cả 6 bảng `exam_observation_*` (`subjects`, `epochs`, `events`, `retained_summaries`, `reviews`, `review_actions`) | Saga xóa tài khoản ([lifecycle-pii-retention.md §3.2](lifecycle-pii-retention.md)) và truy vấn đối soát mồ côi (`§4`) phải quét toàn bảng trên 14 bảng này. Đánh giá thêm index `(user_id)` (hoặc chạy đối soát trên Read Replica) trước khi mở public. |
| **P2 (Backlog FK `learning`)** | **16 FK khác thiếu index cột con trên `learning`** | `checkpoint_issue_receipts(attempt_id, user_id)`, `checkpoint_skill_evidence(release_id, course_id)`, `course_access_grants(source_attempt_id, user_id, source_course_id)` / `(source_course_id)` / `(target_course_id)`, `courses(language)`, `curriculum_heads(release_id, course_id)`, `curriculum_upgrades(from_release_id)` / `(to_release_id)`, `daily_credits(activity_id)`, `enrollments(release_id, course_id)` / `(course_id)`, `learning_attempts(checkpoint_release_id, course_id)`, `learning_mock_issue_commands(attempt_id)`, `learning_placement_evidence_commands(attempt_id)`, `vault_lesson_completions(lesson_id, lesson_version)` | Ưu tiên thêm index cho các bảng bị xóa trong Saga (`daily_credits(activity_id)`, `learning_mock_issue_commands(attempt_id)`, `learning_placement_evidence_commands(attempt_id)`). Các bảng tham chiếu catalog tĩnh (`courses`, `curriculum_releases`, `lesson_revisions`) ít xóa cha nên giữ mức ưu tiên thấp. |

### 2.3. Bảng thiếu `PRIMARY KEY` (Nợ kỹ thuật DDL)

Hiện có **2 bảng** trong catalog không có `PRIMARY KEY`:
- `community.cancellations` (`user_id`, `created_at`, `device_fingerprint`, `ip_fingerprint`)
- `community.purged_chat_usage` (`user_id`, `created_at`)

**Tác hại:** Làm hỏng **Logical Replication** (PostgreSQL từ chối `UPDATE`/`DELETE` với `REPLICA IDENTITY DEFAULT` trên bảng không PK), không thể prune theo lô bằng keyset cursor, và không phân biệt được hai bản ghi trùng timestamp. **Hướng xử lý (Expand):** Bổ sung cột `id UUID PRIMARY KEY DEFAULT gen_random_uuid()` cho cả 2 bảng trước khi nâng cấp major hoặc bật logical replication.

## 3. Danh mục 14 Trigger PL/pgSQL trong hệ thống

Hệ thống định nghĩa **14 trigger** bảo vệ tính bất biến (immutability) và toàn vẹn nghiệp vụ ở tầng DB (xem định nghĩa `pg_get_triggerdef` đầy đủ trong từng tệp `schema/*.md`):

| Domain | Số trigger | Mục đích bảo vệ chính | Tệp chi tiết |
|---|---:|---|---|
| `learning` | 10 | Bảo vệ tính bất biến (`BEFORE DELETE OR UPDATE`) của `checkpoint_issue_receipts`, `checkpoint_skill_evidence`, `course_access_grants`, `curriculum_releases`, `curriculum_release_lessons`, `curriculum_upgrades`, `learning_results`, `lesson_revisions` và bảo vệ chuyển trạng thái/suy luận scope trên `learning_attempts` | [Schema `learning` §3](schema/learning.md) |
| `community` | 1 | `immutable_match_safety_event` trên `match_safety_events` — chặn tuyệt đối `UPDATE`/`DELETE` bằng chứng an toàn phòng 1:1 | [Schema `community` §3](schema/community.md) |
| `runtime` | 3 | `immutable_retained_observation` trên `exam_observation_retained_summaries` (cấm sửa/xóa bản tóm tắt lưu giữ), `immutable_observation_review_history` trên `exam_observation_review_actions` (cấm sửa/xóa lịch sử thao tác khiếu nại), và `protected_observation_review_case` trên `exam_observation_reviews` (`BEFORE UPDATE`). Lưu ý: bảng sự kiện thô `exam_observation_events` **không gắn trigger** để cho phép cắt dữ liệu quá hạn 90 ngày. | [Schema `runtime` §3](schema/runtime.md) |

## 4. Hợp đồng Event & Transactional Outbox (Target Architecture — Chưa kích hoạt)

> **Trạng thái triển khai:** **Library-Only (Unwired).** Module `packages/runtime/outbox-saga.ts` đã cài đặt bảng `transactional_outbox` và các hàm `enqueueOutboxEvent` / `dispatchOutboxBatch` / `executeSaga` kèm unit test, nhưng **chưa có service nào trong `apps/` phát hoặc tiêu thụ các event này**. Hệ thống baseline hiện giao tiếp đồng bộ qua HTTP/Gateway.

### 4.1. Cơ chế bảng `transactional_outbox`
- **Ghi nguyên tử cùng nghiệp vụ:** `enqueueOutboxEvent(tx, { aggregateType, aggregateId, eventType, payload, maxAttempts })`.
- **Vòng đời bản ghi:** `pending` → `dispatched` hoặc `failed` (backoff `min(3600, 2^attempts)` giây) → `dead_letter` (khi `attempts >= max_attempts`, mặc định `5`).
- **Chống tranh chấp đa worker:** `dispatchOutboxBatch` dùng `withDistributedLock(db, "outbox-dispatch")` + `FOR UPDATE SKIP LOCKED` trên PostgreSQL 18.

### 4.2. Danh mục Event Contract dự kiến (Proposed)

| `event_type` | `aggregate_type` | Producer dự kiến | Consumer dự kiến | Payload JSONB tối thiểu | Cơ chế Idempotency tại Consumer |
|---|---|---|---|---|---|
| `learning.attempt.graded` | `learning_attempt` | `learning` | `community` | `{ eventId, userId, courseId, attemptId, score, passed, gradedAt }` | Khóa duy nhất theo `eventId` hoặc `attemptId` |
| `learning.checkpoint.passed` | `checkpoint` | `learning` | `community` | `{ eventId, userId, courseId, languageCode, level, passedAt }` | Upsert theo `(userId, courseId, level)` |
| `community.match.settled` | `match` | `community` | `learning` | `{ eventId, matchId, languageCode, ruleset, participants, scores, settledAt }` | `UNIQUE (match_id)` / `attempt_id` |
| `community.restriction.applied` | `restriction` | `community` | `identity`, `gateway` | `{ eventId, userId, scope, reason, expiresAt, moderatorId }` | Khóa theo `restrictionId` |
| `identity.user.erasure_requested` | `user` | `identity` | `learning`, `community`, `tutor` | `{ eventId, userId, requestedAt, correlationId }` | Mọi bước xóa idempotent (0 rows affected = thành công) |
