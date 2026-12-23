---
status: active
owner: architecture
last_verified: 2026-12-19
---

# Nhất quán giao dịch, Cache Coherence, Đối soát miền & Ngữ nghĩa cột

> Quay lại: [Tổng quan Kiến trúc Dữ liệu](overview.md) | [Cổng Data Model](../data-model.md)

Tài liệu này bổ sung 4 trụ cột kiến trúc dữ liệu vận hành ngoài DDL vật lý: **Ma trận cô lập & đồng thời (Isolation & Concurrency)**, **Nhất quán bộ nhớ đệm đa replica (Cache Coherence)**, **Đối soát toàn vẹn dữ liệu nội miền (Domain Reconciliation)** và **Từ điển ngữ nghĩa cột dễ nhầm lẫn (Semantic Dictionary)**.

## 1. Ma trận Cô lập giao dịch & Điều khiển đồng thời (Isolation & Concurrency)

| Lớp / Cơ chế | Cấu hình thực tế trong mã nguồn | Hành vi trên PGlite vs PostgreSQL 18 | Rủi ro & Biện pháp kiểm soát |
|---|---|---|---|
| **Mức cô lập mặc định** | PostgreSQL default **`READ COMMITTED`** (không có lệnh `SET TRANSACTION ISOLATION LEVEL SERIALIZABLE` trong `packages/runtime/database.ts`) | Giống nhau về ngữ nghĩa câu lệnh đơn; PGlite chạy tuần tự 1 writer nên không lộ tranh chấp `READ COMMITTED` | Mọi luồng đọc-kiểm-tra-ghi (check-then-act) bắt buộc dùng `FOR UPDATE`, `UNIQUE` constraint, hoặc `withDistributedLock` — không dựa vào isolation level. |
| **Retry tranh chấp (`withTransaction`)** | **Partial (4 tệp trong `apps/`):** `packages/runtime/concurrency.ts` tự retry tối đa 3 lần (backoff mũ + jitter) cho SQLSTATE `40P01` (`deadlock_detected`), `40001` (`serialization_failure`), `55P03` (`lock_not_available`). Hiện mới được gắn tại `apps/community/repository.ts`, `apps/identity/repository.ts`, `apps/learning/srs.ts`, `apps/learning/testbank.ts`; các đường nóng khác (`apps/learning/repository.ts`, `apps/learning/checkpoint-repository.ts`, `apps/tutor/*`) vẫn dùng `db.transaction()` trần không tự retry. | Chỉ xảy ra thật trên PostgreSQL 18 multi-connection | Mọi callback truyền vào `withTransaction` phải **thuần DB (không gọi HTTP/LLM bên trong transaction)** để retry an toàn và không giữ kết nối pool lâu. Cần mở rộng `withTransaction` sang `apps/learning/repository.ts` và `checkpoint-repository.ts` trước khi mở tải đa kết nối lớn. |
| **Khóa Advisory & Chống deadlock (`orderLockKeys`, `withDistributedLock`)** | **`orderLockKeys` & `withDistributedLock` hiện là Library-Only / Unwired trong `apps/` (`0` caller trực tiếp trong `apps/`):** `withDistributedLock` mới chỉ được gọi nội bộ bởi `packages/runtime/idempotency.ts` (và các module unwired `outbox-saga`/`leader-election`/`queue-pubsub-cron`). Thực tế trong `apps/`, 5 tệp dùng `advisoryLock()` (`apps/identity/tokens.ts`, `apps/learning/{app,content-telemetry,pet}.ts`, `apps/tutor/app.ts`) và **9 tệp gọi thẳng `SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`** (`apps/community/{media,repository}.ts`, `apps/identity/product-feedback.ts`, `apps/learning/{curriculum-publication,curriculum-upgrades,enrollment-state,testbank}.ts`, `apps/tutor/{app,library}.ts`). | PG18 dùng `pg_advisory_xact_lock` theo transaction; PGlite dùng `WeakMap` async mutex trong RAM | Quy tắc đích: không gọi nhiều `pg_advisory_xact_lock` lồng nhau theo thứ tự tùy ý — bất kỳ luồng nào lấy ≥ 2 khóa cùng lúc bắt buộc chuẩn hóa qua `orderLockKeys`. Lưu ý: khóa migration cố định `pg_advisory_xact_lock(734510)` và khóa matchmaking toàn domain là điểm nghẽn cổ chai khi tăng tải lớn — cần chuyển sang khóa theo `(language, ruleset)` khi > 1.000 người xếp hàng đồng thời. |
| **Khóa lạc quan (Optimistic Locking)** | Cột `revision` / `*_revision` (`INTEGER`) trên 13 bảng: `users.timezone_revision`, `product_feedback.revision`, `enrollments.curriculum_revision`, `curriculum_heads.revision`, `learning_attempts.answer_revision`, `learning_mock_attempts.answer_revision`, `learning_streak_accounts.revision`, `learning_work.revision`, `ranking_preferences.revision`, `community_media_preferences.revision`, `community_room_media.consent_revision`, `community_room_recording_requests.revision`, `exam_observation_reviews.revision` | Kiểm tra `WHERE <col> = $expected` và tăng `+ 1` | Xung đột trả `409`; client bắt buộc tải lại bản ghi mới nhất trước khi ghi đè. |

## 2. Nhất quán Bộ nhớ đệm & Giới hạn Đa Replica (Cache Coherence)

Hệ thống hiện sử dụng **`BoundedLruCache` trong RAM của từng tiến trình (`packages/runtime/runtime-safety.ts`, được bọc bởi `MemoryCacheStore` tại `packages/runtime/cache.ts`)** kết hợp HTTP `ETag` / `CDN-Cache-Control` tại `apps/gateway`, và **chưa nối Pub/Sub (`packages/runtime/queue-pubsub-cron.ts`) hay Redis** vào đường chạy sản phẩm.

| Thành phần cache | Phạm vi hiện tại | Hệ quả khi scale `>= 2` replica | Điều kiện bắt buộc trước khi scale ngang |
|---|---|---|---|
| **Catalog giáo trình / Audio manifest (`apps/learning`)** | `BoundedLruCache` in-process + `invalidateTag`/`Prefix` cục bộ | Khi `editor`/`admin` publish giáo trình mới trên Replica A, Replica B vẫn phục vụ bản cũ cho tới khi hết TTL cục bộ | Bắt buộc nối `createEventBus` (PostgreSQL `LISTEN/NOTIFY`) hoặc cache dùng chung (Redis) để phát sự kiện `invalidateTag` sang toàn bộ replica, hoặc giữ TTL đủ ngắn và dùng `release_id` bất biến trong URL/payload. |
| **Gateway Rate Limit & Concurrency (`apps/gateway/shield.ts`)** | Token bucket trong RAM (`rate_limit_buckets` trong DB đang `Table Unwired`) | Giới hạn mỗi IP/user bị nhân lên theo số lượng replica Gateway (`N` replica = `N × limit`) | Chấp nhận giới hạn biên ở Nginx (`limit_req_zone`) cho single-edge, hoặc nối `rate_limit_buckets` / Redis trước khi chạy nhiều node Gateway độc lập. |
| **Read Replica (`READ_DATABASE_URL`)** | `Pool-Wired / Query-Unwired` (`0` caller gọi `db.queryRead()` trong `apps/`) | Chưa phát sinh lỗi Read-After-Write stale read vì 100% query vẫn vào Primary | Khi bắt đầu chuyển `SELECT` sang `db.queryRead()`, **cấm tuyệt đối** dùng `queryRead()` cho auth/session check, grading, matchmaking, hoặc ngay sau lệnh ghi của chính user đó (chỉ dùng cho bảng xếp hạng công khai, thống kê, hoặc lịch sử đọc chậm). |

### 2.1. Ma trận Lỗi bán phần xuyên DB hiện tại (As-Is Cross-DB Partial Failure Matrix — chưa có Outbox)

Vì `transactional_outbox` đang là **`Library-Only (Unwired)`**, mọi luồng phối hợp chéo 4 DB hiện chạy qua HTTP đồng bộ hoặc đọc lười (lazy sync) mà **không có giao dịch phân tán 2PC/Saga**. Bảng dưới đây chốt hành vi thực tế khi bước thứ 2 thất bại:

| Luồng nghiệp vụ chéo DB | DB ghi/đọc bước 1 | DB ghi/đọc bước 2 | Hệ quả nếu bước 2 lỗi | Cơ chế tự phục hồi hiện tại |
|---|---|---|---|---|
| **Đồng bộ múi giờ (`timezone`)** | `identity.users.timezone` (`+ timezone_revision`) | `learning.learner_timezones` / `learning_streak_accounts.timezone` | `learning` tạm thời giữ múi giờ cũ cho tới lần đồng bộ tiếp theo; bản ghi lịch sử (`learning_attempts`, `learning_streak_events`) giữ snapshot cũ bất biến. | Đọc lại từ `identity` qua HTTP khi khởi tạo/cập nhật streak; chưa có event đẩy tức thời. |
| **Xác thực qua Gateway → domain** | `identity.sessions` (kiểm tra session & phát assertion `x-internal-key`) | `learning` / `community` / `tutor` xử lý nghiệp vụ | Domain fail-fast trả `5xx`/`408`; không làm bẩn `identity.sessions`. Với thao tác ghi, client dùng lại `Idempotency-Key` trên 10 route hỗ trợ. | Retry có kiểm soát ở phía client (`Idempotency-Key` hoặc `requestId` trong `*_commands`). |
| **Khóa/hạn chế tài khoản (`community.restrictions` vs `identity.sessions`)** | `community.restrictions` hoặc `identity.users.status = 'disabled'` | Phiên WebRTC/room đang mở ở `community.community_room_media_sessions` (`auth_session_id`) | Khi `identity` thu hồi phiên, media session cũ vẫn có thể tồn tại trong DB `community` tới khi hết `lease_until` hoặc phòng đóng. | Đối soát `community_room_media_sessions WHERE closed = false AND lease_until > now()` ([lifecycle-pii-retention.md §4](lifecycle-pii-retention.md)). |
| **Xóa tài khoản & Xuất dữ liệu (`/me/export`)** | `identity` (chưa có Saga xóa) | `learning` / `community` / `tutor` | Hiện chưa có luồng xóa xuyên 4 DB (`D-04`); `/me/export` chỉ đọc riêng `learning` (`D-05`). | Chặn bởi cổng P0 `D-04` và `D-05` trong [debt-and-readiness.md](debt-and-readiness.md). |

## 3. Truy vấn Đối soát Toàn vẹn Dữ liệu Nội miền (Domain Reconciliation)

Bên cạnh đối soát `user_id` mồ côi xuyên 4 DB ([lifecycle-pii-retention.md §4](lifecycle-pii-retention.md)), chạy định kỳ hoặc sau sự cố 3 truy vấn đối soát nội miền sau trên PostgreSQL 18 để phát hiện lệch giữa bảng nguồn chân lý (SSOT) và projection dẫn xuất:

### 3.1. `community`: Đối soát `ranking_standings` với ledger `ranked_results`

```sql
-- Phải trả về 0 dòng: mọi lệch điểm hoặc số trận giữa projection và ledger bất biến đều là bug
WITH ledger AS (
  SELECT language, ruleset, user_id,
         SUM(points)::bigint AS expected_points,
         COUNT(*)::bigint AS expected_matches
  FROM ranked_results
  GROUP BY language, ruleset, user_id
)
SELECT COALESCE(s.language, l.language) AS language,
       COALESCE(s.ruleset, l.ruleset) AS ruleset,
       COALESCE(s.user_id, l.user_id) AS user_id,
       s.points AS actual_points, l.expected_points,
       s.matches AS actual_matches, l.expected_matches
FROM ranking_standings s
FULL OUTER JOIN ledger l
  ON s.language = l.language AND s.ruleset = l.ruleset AND s.user_id = l.user_id
WHERE COALESCE(s.points, -1) <> COALESCE(l.expected_points, -1)
   OR COALESCE(s.matches, -1) <> COALESCE(l.expected_matches, -1);
```

> **Lưu ý nhất quán với Saga xóa tài khoản:** Khi triển khai Saga ([lifecycle-pii-retention.md §3.1](lifecycle-pii-retention.md)), `ranking_standings` giữ dòng `tombstone_uuid` tương ứng với `ranked_results` (ẩn khỏi bảng xếp hạng công khai do đã xóa `ranking_preferences`) để phép đối soát ledger trên luôn trả về `0` dòng mà không phát sinh báo động giả.

### 3.2. `learning`: Đối soát lượt thi/luyện đã nộp nhưng thiếu kết quả (`learning_attempts` vs `learning_results`)

```sql
-- Phải trả về 0 dòng: mọi attempt đã nộp (submitted_at IS NOT NULL) và không bị hủy bắt buộc có bản ghi tương ứng trong learning_results
-- Lưu ý: learning_attempts không có cột state; trạng thái được suy ra từ submitted_at, cancelled_at và expires_at
SELECT a.id AS attempt_id, a.user_id, a.course_id, a.scope, a.submitted_at, a.created_at
FROM learning_attempts a
LEFT JOIN learning_results r ON r.attempt_id = a.id
WHERE a.submitted_at IS NOT NULL
  AND a.cancelled_at IS NULL
  AND r.attempt_id IS NULL;
```

### 3.3. `identity`: Đối soát toàn vẹn thu hồi `refresh_token_families` với `refresh_tokens` và `sessions`

> **Lưu ý hành vi thực tế trong `apps/identity/`:** Các luồng `logout`, `revokeSession`, `changePassword` và `disableAccount` trong `apps/identity/repository.ts` chỉ cập nhật `sessions.revoked_at` (không cập nhật `refresh_token_families.revoked_at`; hàm `rotateRefreshToken` trong `apps/identity/tokens.ts` chặn refresh bằng cách `JOIN sessions` kiểm tra `s.revoked_at IS NOT NULL`). Do đó trạng thái `s.revoked_at IS NOT NULL AND f.revoked_at IS NULL` là **hành vi bình thường**, không phải lỗi. Bất biến nguyên tử bắt buộc là chiều ngược lại: khi `refresh_token_families` đã bị thu hồi (ví dụ phát hiện reuse token), **toàn bộ `refresh_tokens` và `sessions` thuộc family đó phải có `revoked_at IS NOT NULL`**.

```sql
-- Phải trả về 0 dòng: family đã bị revoke nhưng còn refresh_token chưa bị revoke hoặc session gốc vẫn đang mở
SELECT f.id AS family_id, f.session_id, f.user_id, f.revoked_at AS family_revoked_at,
       s.revoked_at AS session_revoked_at,
       COUNT(rt.id) FILTER (WHERE rt.revoked_at IS NULL) AS unrevoked_tokens
FROM refresh_token_families f
JOIN sessions s ON s.id = f.session_id
LEFT JOIN refresh_tokens rt ON rt.family_id = f.id
WHERE f.revoked_at IS NOT NULL
GROUP BY f.id, f.session_id, f.user_id, f.revoked_at, s.revoked_at
HAVING s.revoked_at IS NULL
    OR COUNT(rt.id) FILTER (WHERE rt.revoked_at IS NULL) > 0;
```

## 4. Từ điển Ngữ nghĩa Cột dễ gây nhầm lẫn (Semantic Dictionary)

5 tệp trong `schema/*.md` sinh tự động từ catalog chỉ phản ánh kiểu vật lý. Bảng dưới đây chốt ngữ nghĩa nghiệp vụ cho các cụm cột dễ bị hiểu sai:

| Domain.Bảng | Cột | Ngữ nghĩa nghiệp vụ & Phân biệt bắt buộc |
|---|---|---|
| Toàn hệ thống (27 cột `*revision*`) | Optimistic Lock (`INTEGER`) vs Snapshot/Base Reference (`INTEGER`) vs Catalog Version (`TEXT`) | **Phân tách 3 nhóm không được dùng lẫn:** (1) **13 cột Optimistic Locking (`INTEGER`)** liệt kê ở §1 dùng kiểm tra `WHERE <col> = $expected` rồi tăng `+1` (`409` khi xung đột); (2) **Cột tham chiếu/snapshot `INTEGER`** không dùng làm lock hiện tại: `community_room_recording_requests.{base_revision, decision_base_revision, start_base_revision}`, `learning_attempts.streak_timezone_revision`, `curriculum_upgrades.{before_revision, after_revision}`, `curriculum_releases.revision`, `learning_work_feedback.revision`, `exam_observation_review_actions.revision`; (3) **Cột phiên bản học liệu/chính sách (`TEXT`)**: `checkpoint_skill_evidence.{bank_revision, blueprint_revision, policy_revision}`, `course_access_grants.policy_revision`, `learning_mock_attempts.form_revision`, `assistant_threads.scope_revision`. |
| `learning.learning_attempts` | `submitted_at`, `cancelled_at`, `expires_at` | Bảng **không có cột `state`**: trạng thái lượt làm bài được suy ra từ 3 mốc thời gian (`cancelled_at IS NOT NULL` = đã hủy; `submitted_at IS NOT NULL` = đã nộp/chấm; còn lại là đang mở hoặc hết hạn theo `expires_at`). |
| `learning.learning_attempts` | `saved_answers`, `lesson_submitted_answers`, `submitted_answers` | **3 cột khác luồng, không dùng lẫn:** `saved_answers` là bản nháp autosave đang làm dở (ghi đè liên tục); `lesson_submitted_answers` lưu bài nộp cuối cùng của bài luyện thường (`lesson`); `submitted_answers` (cột `ALTER TABLE` từ `checkpoint-migration.ts`) chỉ lưu bài nộp của lượt `checkpoint`/`placement`. Cột nào không thuộc loại lượt đó sẽ là `NULL`. |
| `learning.learning_attempts` | `exam_integrity`, `observation_answered_ids` | Chỉ có giá trị (`NOT NULL`) với lượt thi có bật giám sát (`EXAM_OBSERVATIONS_ENABLED=1`) sau khi nộp/chấm; `NULL` với bài luyện thường. |
| `learning.learning_placement_evidence_commands` | `lease_owner` (`UUID`) | **Không phải `user_id`:** là UUID ngẫu nhiên ngắn hạn (`randomUUID()`) đại diện cho request/worker đang giữ lease xử lý bằng chứng placement (đi kèm `lease_until`). Không đưa vào truy vấn đối soát `user_id` mồ côi. |
| `learning.learning_srs_cards` | `card`, `previous_card` | `card` giữ trạng thái FSRS-5 hiện hành (`stability`, `difficulty`, `intervalDays`, `lapses`); `previous_card` là `NULL` với thẻ mới tạo và chỉ giữ đúng **1 snapshot liền trước** để hỗ trợ thao tác undo gần nhất. |
| `learning.learning_skill_signals` | `accuracy` | Số thực chuẩn hóa trong đoạn **`[0.0, 1.0]`** (không phải phần trăm `0..100`); partial index `learning_signals_weak_idx` lọc `accuracy < 0.7` (tức dưới 70%). |
| `community.ranking_ratings` | `rating`, `rd` | Hệ số Glicko/Elo nguyên: mặc định khởi tạo `rating = 1200`, độ lệch tin cậy `rd = 200` (càng nhiều trận `rd` càng giảm). |
| `identity.users` | `date_of_birth` vs `age_assurance` | `date_of_birth` là ngày sinh **tự khai** (`YYYY-MM-DD`, lưu `TEXT`, có thể `NULL`, đã có `CHECK` regex và `<= CURRENT_DATE`); `age_assurance` (`unverified` \| `verified`) phản ánh trạng thái xác minh độc lập — có `date_of_birth` **không** tự chuyển `age_assurance` sang `verified`. |
| `runtime.api_idempotency_keys` | `user_id` (`TEXT`) | Khác với toàn bộ 4 DB domain dùng `UUID`, cột này có kiểu `TEXT` để hỗ trợ khóa tổng quát; mọi câu SQL đối soát/xóa bắt buộc ép kiểu tường minh `$1::text`. |

## 5. Quản trị Connection Pooling, Timeout Budget & Ngân sách `max_connections`

Toàn bộ cấu hình pool kết nối PostgreSQL 18 được chuẩn hóa tập trung tại `buildPgPoolConfig` (`packages/runtime/database.ts:155-187`):

| Tham số `pg.Pool` | Giá trị mặc định & Biên clamp | Tác dụng & Rủi ro khi lệch cấu hình |
|---|---|---|
| `max` (`DB_POOL_MAX`) | Mặc định **`10`**, clamp `1..50` / pool / service | Mỗi service mở 1 pool Primary; nếu cấu hình `READ_DATABASE_URL`, mở thêm 1 pool cho mỗi URL replica. |
| `statement_timeout` (`DB_STATEMENT_TIMEOUT_MS`) | Mặc định **`10.000 ms`**, clamp `1.000..60.000 ms` | Cắt câu SQL chạy quá hạn ở tầng PostgreSQL; phải luôn lớn hơn ngưỡng cảnh báo `log_min_duration_statement=500ms` (`infra/compose.yaml`). |
| `query_timeout` | `statement_timeout + 2.000 ms` (`12.000 ms`) | Bảo vệ tầng client Node.js nếu kết nối mạng treo sau khi PostgreSQL hết hạn. |
| `lock_timeout` | **`5.000 ms`** | Chặn xếp hàng đợi khóa vô hạn khi có DDL/migration hoặc tranh chấp hàng nóng (`55P03`). |
| `idle_in_transaction_session_timeout` | **`15.000 ms`** | Tự hủy transaction bị treo quên `COMMIT`/`ROLLBACK` (ngăn chặn nghẽn `autovacuum` và giữ khóa lâu). |
| `connectionTimeoutMillis` | **`5.000 ms`** | Fail-fast khi cạn pool (`PolyglotDbPoolExhaustion`) thay vì treo toàn bộ event loop Fastify. |
| `idleTimeoutMillis` / `maxUses` | **`30.000 ms`** / **`7.500`** lượt dùng | Tự xoay vòng kết nối định kỳ chống rò rỉ bộ nhớ phía backend PostgreSQL. |

### Ngân sách `max_connections` theo từng Instance PostgreSQL khi mở rộng đa Replica (Chặn sập cụm)

Vì **Primary** và **Read Replica** là hai instance PostgreSQL độc lập với trần `max_connections` riêng, ngân sách kết nối phải được tính **trên mỗi instance PostgreSQL** (không cộng gộp Primary + Replica vào chung một trần):

$$\text{Kết nối đỉnh trên 1 instance Primary} = \sum_{i \in \text{domain trên instance}} (\text{replicas}_i \times \text{DB\_POOL\_MAX}_i) + \text{Admin/Backup/Migration (20)}$$

- **Baseline Single-Replica (`1` pod/service, 4 DB chung 1 instance PG18 như `infra/compose.yaml`):** `4 × 1 × 10 + 20 = 60` kết nối trên Primary (nằm gọn dưới `max_connections = 100`). Nếu bật 1 Read Replica, Replica cũng có trần riêng tối đa `4 × 1 × 10 + 20 = 60` kết nối.
- **Đỉnh HPA theo `infra/helm/polyglot/values-prod.yaml` (`34` pod DB-backed: `identity` `8` + `learning` `12` + `community` `8` + `tutor` `6`; `gateway` và `web` stateless không mở pool DB):**
  - **Mô hình 4 DB chung 1 instance PG18 (shared server):** Primary cần **`34 × 10 + 20 = 360` kết nối**; nếu bật 1 Read Replica độc lập thì Replica cần riêng **`360` kết nối** (tổng toàn cụm = `700` kết nối chia đều cho 2 server). **Cảnh báo bẫy failover:** tuyệt đối **không** trỏ `*_READ_DATABASE_URL` ngược về Primary khi replica lỗi (sẽ mở 2 pool/pod và dồn **`680 + 20 = 700` kết nối** vào một mình Primary) — phải **gỡ bỏ** biến `*_READ_DATABASE_URL` (xem [database-replication.md §3](../../runbooks/database-replication.md)).
  - **Mô hình 4 instance PG18 vật lý riêng biệt theo domain:** instance nặng nhất là `learning` (`12 × 10 + 20 = 140` kết nối), vẫn vượt trần mặc định `max_connections = 100`.
- **Yêu cầu bắt buộc trước khi scale `> 2` pod/service:** Triển khai **PgBouncer** chế độ `transaction` pooling (lưu ý: `pg_advisory_xact_lock` an toàn trong transaction pooling, **không** dùng session-level `pg_advisory_lock` hoặc `LISTEN/NOTIFY` qua cùng pool transaction) hoặc tăng `max_connections` có tính toán lại `work_mem` / RAM đồng thời hạ `DB_POOL_MAX` theo công thức trên (xem [ADR-0008](../adr/0008-single-replica-in-process-state.md)).

## 6. Ranh giới OLTP vs Read-Replica Routing & Slow-Query Governance

Hiện tại **100% truy vấn đọc và ghi đều đi vào Primary** (`db.queryRead()` có `0` caller trong `apps/`), khiến cả truy vấn OLTP nóng lẫn truy vấn quản trị/thống kê/export nặng chia sẻ chung I/O và CPU Primary.

### 6.1. Danh sách truy vấn ứng viên chuyển sang `db.queryRead()` (Target)

| Domain | Nhóm truy vấn đọc ứng viên | Độ trễ replication tối đa chấp nhận | Cấm chuyển sang `queryRead()` |
|---|---|---|---|
| `community` | Bảng xếp hạng công khai (`ranking_standings`, `ranking_ratings`), lịch sử trận đã kết thúc | `≤ 5 giây` | Kiểm tra `blocks`, `restrictions`, `cooldowns`, hàng đợi `queue_tickets`, settle trận đấu. |
| `learning` | Xuất dữ liệu `/v1/me/export`, thống kê lịch sử học, hàng đợi kiểm duyệt chất lượng (`content_quality_flags`), báo cáo tiến độ | `≤ 10 giây` | Cấp đề/chấm điểm `learning_attempts`, `learning_mock_attempts`, `learning_srs_cards` ngay sau ôn tập, `curriculum_releases` khi publish. |
| `identity` | Danh sách `product_feedback` quản trị, thống kê `account_audit` | `≤ 10 giây` | Mọi luồng auth, `sessions`, `refresh_tokens`, `users.status`/`role` (bắt buộc đọc Primary fail-closed). |
| `tutor` | Tra cứu `tutor_history` cũ, thư viện `saved_resources` | `≤ 5 giây` | Kiểm tra hạn mức `tutor_*_usage` và `assistant_daily_requests`. |

### 6.2. Giám sát truy vấn chậm (`pg_stat_statements` & `log_min_duration_statement`)

- **Cấu hình hiện tại:** `infra/compose.yaml` đã bật `log_min_duration_statement = 500` ms và `log_lock_waits = on`; tuy nhiên `pg_stat_statements` và `postgres_exporter` vẫn thuộc hạng mục **[Target — Chưa cài đặt trong `infra/`]**.
- **Ngưỡng vận hành chuẩn cho Production:**
  1. Bật `shared_preload_libraries = 'pg_stat_statements'` và `CREATE EXTENSION IF NOT EXISTS pg_stat_statements;` trên cả 4 DB domain.
  2. Mọi truy vấn OLTP đường nóng (auth, matchmaking, SRS review, autosave) phải đạt `p95 < 50 ms`; mọi truy vấn vượt `500 ms` xuất hiện trong log phải có `EXPLAIN (ANALYZE, BUFFERS)` và index tương ứng trước khi mở rộng tải.
  3. Chạy các truy vấn đối soát (§3) và đối soát mồ côi ([lifecycle-pii-retention.md §4](lifecycle-pii-retention.md)) ưu tiên trên Read Replica để không gây áp lực I/O lên Primary.

### 6.3. Ranh giới OLTP → Analytics / BI (Target Architecture)

- **Cấm chạy truy vấn phân tích/BI nặng trực tiếp trên Primary OLTP:** Các phân tích cohort, tỷ lệ giữ chân, hiệu quả bộ gợi ý (`activity_events`, `learning_srs_review_log`, `learning_recommender_events`, `learning_skill_signals`, `ranked_results`) chỉ được phép đọc từ **Read Replica** (giai đoạn đầu) hoặc trích xuất theo lô/CDC ẩn danh sang kho phân tích tách biệt (Analytical Store / Parquet / DuckDB / Warehouse).
- **Quy tắc ẩn danh hóa biên (Edge Anonymization):** Mọi luồng xuất dữ liệu sang tầng phân tích chỉ mang định danh giả danh (`user_id` hoặc hash theo salt phân tích), tuyệt đối không trích xuất `identity.users.{email, name, date_of_birth}`, `ranking_preferences.display_name`, `room_messages.text`, `product_feedback.message` hay `api_idempotency_keys.response_body`.
- **Tiền điều kiện CDC / Incremental Extract:** Để tránh full-table scan khi trích xuất tăng dần theo watermark thời gian, bắt buộc xử lý nợ `D-17` (bổ sung `created_at`/`updated_at` cho các bảng nghiệp vụ đang thiếu cột thời gian) và `D-07` (bổ sung `PRIMARY KEY` cho 2 bảng `community` phục vụ Logical Replication).
