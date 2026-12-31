---
status: active
owner: architecture
last_verified: 2026-12-19
---

# Vòng đời dữ liệu, Retention, Phân loại PII & Xóa tài khoản

> Quay lại: [Tổng quan Kiến trúc Dữ liệu](overview.md) | [Cổng Data Model](../data-model.md)

## 1. Chính sách Retention và TTL (As-Is vs Target)

### 1.1. 25 bảng đã tự động hóa dọn dẹp (`scripts/prune-expired-records.mjs`)

Chạy theo lô nhỏ (`LIMIT $1`, mặc định `1000` dòng/lượt, trần cứng `5000`, `statement_timeout = 30s`, mặc định `--dry-run`; truyền `--apply` để xóa thật).

> **Cảnh báo vận hành (Single-Batch Cap — Không có vòng lặp):** `runRetentionPrune()` trong `scripts/prune-expired-records.mjs` chỉ thực thi đúng **1 lệnh `DELETE ... LIMIT $1` mỗi bảng cho mỗi lần gọi** (không lặp `while`). Nếu bất kỳ bảng nóng nào (`community_room_media_signals`, `api_idempotency_keys`, `refresh_tokens`, `sessions`) phát sinh trên `1.000` dòng hết hạn/ngày mà cron chỉ gọi 1 lần/ngày thì dữ liệu rác sẽ tích tụ vô hạn. Lịch cron bắt buộc chạy lặp nhiều lần/ngày (ví dụ mỗi 15–30 phút) hoặc bọc vòng lặp kiểm tra `candidates > 0` cho đến khi cạn.

| Domain | Bảng | Tên job trong script | Ngưỡng giữ dữ liệu thực tế | Ghi chú vận hành |
|---|---|---|---|---|
| `identity` | `refresh_tokens` | `expired_refresh_tokens` | **30 ngày** theo `sessions.expires_at`/`revoked_at` | Chạy **trước** `refresh_token_families` để tuân thủ FK `refresh_tokens(family_id) -> refresh_token_families(id)` (`NO ACTION`). |
| `identity` | `refresh_token_families` | `expired_refresh_token_families` | **30 ngày** theo `sessions.expires_at`/`revoked_at` | Chạy **trước** `sessions` với điều kiện `NOT EXISTS (refresh_tokens)` để tránh lỗi FK `23503`. |
| `identity` | `sessions` | `expired_sessions` | **30 ngày** sau `expires_at` hoặc `revoked_at` | Chỉ xóa các phiên đã hết hạn/thu hồi và không còn `refresh_token_families` tham chiếu (`NOT EXISTS`), chống vỡ FK `23503` kể cả khi batch trước chưa rút cạn. |
| `identity` | `auth_limits` | `stale_auth_limits` | **7 ngày** sau `window_start` | Cửa sổ khóa brute-force ngắn hạn |
| `identity` | `oauth_states` | `expired_oauth_states` | **1 giờ** sau `expires_at` | Trạng thái PKCE/state OAuth đã hết hạn |
| `identity` | `api_idempotency_keys` | `expired_idempotency_keys` | **1 ngày** sau `expires_at` | Dọn khóa idempotency hết hạn (có `response_body`) trên DB `identity` |
| `identity` | `product_feedback` | `old_product_feedback` | **365 ngày** sau `created_at` | Góp ý sản phẩm vượt ngưỡng retention mặc định |
| `learning` | `api_idempotency_keys` | `expired_idempotency_keys` | **1 ngày** sau `expires_at` | Dọn khóa idempotency đã hết hạn trên DB `learning` |
| `learning` | `learning_srs_commands` | `old_srs_commands` | **30 ngày** sau `created_at` | Bảng idempotency theo `request_id` |
| `learning` | `pet_commands` | `old_pet_commands` | **30 ngày** sau `created_at` | Bảng idempotency theo `request_id` |
| `learning` | `learning_mock_issue_commands` | `old_mock_issue_commands` | **30 ngày** sau `created_at` | Bảng idempotency theo `request_id` |
| `learning` | `learning_work_commands` | `old_work_commands` | **30 ngày** sau `created_at` | Bảng idempotency bài luyện viết theo `request_id` |
| `learning` | `learning_placement_evidence_commands` | `old_placement_evidence_commands` | **30 ngày** theo `learning_attempts.created_at` đã kết thúc | Bảng idempotency bằng chứng đầu vào đã đóng |
| `learning` | `learning_mock_stage_commands` | `old_mock_stage_commands` | **30 ngày** theo `learning_mock_attempts.expires_at` | Bảng idempotency chuyển chặng đề thi thử |
| `community` | `cooldowns` | `expired_cooldowns` | **30 ngày** sau `until_at` | Cửa sổ chống churn theo user |
| `community` | `matchmaking_device_cooldowns` | `expired_device_cooldowns` | **30 ngày** sau `until_at` | Cửa sổ chống churn theo thiết bị |
| `community` | `matchmaking_ip_cooldowns` | `expired_ip_cooldowns` | **30 ngày** sau `until_at` | Cửa sổ chống churn theo IP |
| `community` | `community_room_media_signals` | `expired_media_signals` | **7 ngày** sau `expires_at` | SDP/ICE signaling ngắn hạn |
| `community` | `community_room_media_signal_receipts` | `expired_media_signal_receipts` | **7 ngày** sau `expires_at` | Biên nhận signaling media đã hết hạn |
| `community` | `community_media_commands` | `old_media_commands` | **30 ngày** sau `created_at` | Bảng idempotency media phòng học |
| `community` | `cancellations` | `old_cancellations` | **30 ngày** sau `created_at` | Lịch sử hủy ghép cặp quá hạn |
| `community` | `purged_chat_usage` | `old_purged_chat_usage` | **30 ngày** sau `created_at` | Bộ đếm chống spam tin nhắn phòng thực hành |
| `community` | `room_messages` | `old_room_messages` | **90 ngày** sau `created_at` (bỏ qua phòng có `match_safety_events` hoặc `reports` đang mở) | Bảo toàn Legal Hold và trigger bất biến |
| `tutor` | `tutor_help_rate` | `old_tutor_help_rate` | **30 ngày** sau `bucket` | Cửa sổ giới hạn tần suất trợ giảng |
| `tutor` | `tutor_speaking_rate` | `old_tutor_speaking_rate` | **30 ngày** sau `bucket` | Cửa sổ giới hạn tần suất luyện nói |
| `tutor` | `assistant_daily_requests` | `old_assistant_daily_requests` | **90 ngày** sau `day` | Bộ đếm lượt hỏi trợ lý theo ngày |

### 1.2. Các bảng tăng trưởng chưa có job dọn tự động (Target Backlog)

| Domain | Bảng | Trạng thái hiện tại | Mục tiêu Retention & Khoảng trống |
|---|---|---|---|
| `identity` | `product_feedback`, `oauth_states`, `api_idempotency_keys` | Đã bổ sung vào `scripts/prune-expired-records.mjs` (`old_product_feedback`, `expired_oauth_states`, `expired_idempotency_keys`) | Vận hành qua lịch cron lặp nhiều lần/ngày để rút cạn lô lớn. |
| `learning` & `community` | `exam_observation_events`, `exam_observation_epochs`, `exam_observation_retained_summaries` | Logic cắt 90 ngày trong `packages/runtime/observation-store.ts` | Sự kiện thô có chính sách `raw-90-days-v1`; bản tóm tắt giữ lại tại `exam_observation_retained_summaries` bảo vệ bằng trigger bất biến. |
| `learning`, `tutor` | `curriculum_publication_commands`, `checkpoint_issue_receipts`, `pet_activity_receipts`, `tutor_*_usage` | Chưa có job dọn tự động (các bảng audit/biên nhận giữ lại theo chính sách toàn vẹn) | `learning_work_commands`, `learning_placement_evidence_commands`, `learning_mock_stage_commands`, `community_media_commands`, `community_room_media_signal_receipts`, `room_messages`, `cancellations`, `purged_chat_usage`, `tutor_help_rate`, `tutor_speaking_rate`, `assistant_daily_requests` đã được đưa vào `prune-expired-records.mjs`. |
| `runtime` | `transactional_outbox`, `runtime_jobs` | Library-Only (Unwired) | Khi bật worker nền: dọn `dispatched`/`completed` sau 14 ngày, giữ `dead_letter` 90 ngày. |

## 2. Phân loại dữ liệu & Ma trận Mã hóa tại nghỉ (Data Classification & Encryption)

| Mức phân loại | Ví dụ bảng / cột thực tế | Cơ chế bảo vệ tại nghỉ hiện tại | Khoảng trống cần khắc phục |
|---|---|---|---|
| **Restricted Auth Secrets** | `users.password_hash`, `sessions.token_hash`, `refresh_tokens.token_hash`, `oauth_accounts.access_token_enc`, `oauth_accounts.refresh_token_enc`, `oauth_states.code_verifier_enc` | Password băm `scrypt (N=32768, r=8, p=1)`; session/refresh token lưu SHA-256; OAuth token & PKCE verifier mã hóa **AES-256-GCM** (`DATA_ENCRYPTION_KEY`) | Đạt chuẩn. Bắt buộc xoay khóa theo [backup-and-recovery.md](../../operations/backup-and-recovery.md). |
| **Restricted Direct PII** | `identity.users` (`email`, `name`, `date_of_birth`), `community.ranking_preferences` (`display_name`) | Lưu **plaintext `TEXT`** trong DB (bảo vệ bởi disk/volume encryption + `PGENC1` backup) | **Nợ kỹ thuật:** `date_of_birth` lưu `TEXT` chưa mã hóa ở tầng ứng dụng; `ranking_preferences.display_name` chứa bản sao tên hiển thị ở DB `community` → bắt buộc xóa/ẩn danh trong Saga xóa tài khoản. Trong tổng số **7 cột ngày dạng `TEXT`**, hiện đã có **2 cột gắn `CHECK` regex `YYYY-MM-DD`** (`identity.users.date_of_birth` kèm `<= CURRENT_DATE`, và `learning.learning_streak_events.credit_day`); còn **5 cột chưa có `CHECK` regex** (`daily_credits.day`, `learner_pet_collection.last_recovery_day`, `learning_streak_freezes.last_used_day`, `study_share_cards.share_day`, `community_media_warning_ack.day`) — cần bổ sung `CHECK` regex hoặc chuẩn hóa sang kiểu `DATE` và tách bảng PII trước khi mở public EU/VN PDPL. |
| **Client-Side Voice Biometric & Drafts (Trình duyệt)** | IndexedDB `polyglot.local-speaking` (ghi âm giọng nói thô `Blob`), `polyglot-offline-srs`, 30+ khóa `localStorage`/`sessionStorage` (xem [client-storage.md](client-storage.md)) | Lưu cục bộ trong sandbox trình duyệt của người dùng (không tự upload lên server trừ khi người học gửi đánh giá nói) | **Nợ kỹ thuật (P0 thiết bị dùng chung):** `handleLogout` (`apps/web/src/main.tsx`) hiện **chưa xóa 2 IndexedDB và phần lớn khóa `localStorage`** khi đăng xuất. Bắt buộc bổ sung dọn dữ liệu theo `owner` khi logout/đổi tài khoản trước khi mở trên máy tính công cộng/lớp học. |
| **Confidential User Content & Signals** | `assistant_messages`, `tutor_history`, `tutor_speaking`, `room_messages`, `learning_notes`, `learning_work`, `product_feedback`, `api_idempotency_keys.response_body`, `identity.auth_limits` (`key`), `community.queue_tickets` (`device_fingerprint`, `ip_fingerprint`), `cancellations` (`device_fingerprint`, `ip_fingerprint`), `matchmaking_*_cooldowns` | `device_fingerprint`/`ip_fingerprint` (`apps/gateway/fingerprint.ts`) và `identity.auth_limits.key` (`apps/identity/repository.ts`) đều được băm bằng **`HMAC-SHA256`** có khóa bí mật (64-hex); nội dung chữ lưu plaintext có lọc ownership + `scrubPiiForExternalAi()` trước khi gửi LLM (**cảnh báo giới hạn tại §2.1 bên dưới**) | `api_idempotency_keys.response_body` có thể chứa bản sao PII (email/profile) → đã xóa trong Saga `DELETE /api/v1/me` (`user_id = $1::text`) và dọn định kỳ TTL 24h trên cả DB `identity` lẫn `learning` trong `prune-expired-records.mjs`. Lưu ý vận hành: xoay khóa HMAC của Gateway/Identity sẽ làm mới bộ đếm `auth_limits`/`matchmaking_*_cooldowns` đang hoạt động và cookie `polyglot_device` (xem [backup-and-recovery.md](../../operations/backup-and-recovery.md)). |
| **Legal-Hold / Safety Evidence (Metadata sự kiện phiên — không chứa text chat)** | `community.match_safety_events` (`actor`, `snapshot` — đóng băng **metadata** `id, user_id, client_id, created_at` của tối đa **1.024 sự kiện tin nhắn** trong `room_messages` cùng `sessions` và tối đa `4.096` `signalReceipts`, **không lưu cột `room_messages.text`**; `apps/community/safety.ts:13,53`), `community.reports` (`reason`), `community.restrictions` (`reason`), `community.moderation_audit` | Bảo vệ bằng trigger bất biến `immutable_match_safety_event` (`BEFORE DELETE OR UPDATE`); nội dung `room_messages` của phòng `practice` bị xóa vật lý ngay khi đóng băng (`safety.ts:53`) | `match_safety_events.snapshot` chỉ chứa định danh pseudonymous (UUID) và dấu thời gian — không chứa nội dung tin nhắn chat thô; tuy nhiên `reports.reason` / `restrictions.reason` do người dùng hoặc moderator nhập có thể chứa PII tự do. Bắt buộc giới hạn quyền đọc cụm này chỉ cho role moderation có audit log, và thiết lập quy trình admin purge vật lý sau khi hết hạn Legal Hold (180 ngày) bằng biên bản kiểm toán. |
| **Academic / Audit Immutability** | `identity.account_audit`, `learning` (`checkpoint_issue_receipts`, `checkpoint_skill_evidence`, `course_access_grants`, `curriculum_upgrades`, `learning_results`, `lesson_revisions`), `runtime` (`exam_observation_retained_summaries`, `exam_observation_review_actions`) | **8 bảng còn lại chứa UUID người dùng/biên tập viên** được bảo vệ bởi trigger `BEFORE DELETE OR UPDATE` bất biến (6 ở `learning` gồm cả `lesson_revisions.actor`, 2 ở `runtime`; tổng 9 bảng bất biến nếu tính cả `match_safety_events`) | Không thể `DELETE` trực tiếp trong Saga (PostgreSQL sẽ báo lỗi và rollback). Áp dụng **Academic/Compliance Hold & Pseudonymization** sau khi ẩn danh `identity.users` (xem mục §3.1 và §3.2). |
| **Pseudonymous Telemetry & Progress** | `enrollments`, `learning_attempts`, `learning_srs_*`, `learner_pet*`, `ranking_standings`, `ranking_ratings`, `ranked_results` | Chỉ liên kết bằng `user_id` UUID | Xóa hoặc ẩn danh bằng **per-user tombstone UUID** (không dùng chung 1 sentinel UUID) khi xóa tài khoản. |
| **Logs, Metrics & Incident Bundles** | Pino JSON logs (`packages/runtime/observability.ts`), Prometheus metrics, incident bundles | Redaction tự động password/cookie/authorization/question/audio; không gắn `email`/`user_id` vào nhãn Prometheus | Giữ log vận hành ≤ 30 ngày; cấm đính kèm dump DB thô hoặc `room_messages` vào incident bundle chia sẻ ngoài phạm vi oncall. |

### 2.1. Giới hạn thực tế của `scrubPiiForExternalAi()` (`D-20`)

Hàm `scrubPiiForExternalAi()` tại `apps/tutor/ai-security.ts:67-76` hiện **chỉ là lớp lọc regex tối thiểu, KHÔNG phải bộ ẩn danh PII đạt chuẩn GDPR/VN PDPL**:
- **Những gì hàm thực sự lọc (đúng 5 biểu thức regex):** Bearer token, API key (`sk-`/`gsk_`/`AIza`), địa chỉ email, đường dẫn file Windows/Unix cục bộ, và chuỗi 9–17 chữ số điện thoại.
- **Những gì hàm KHÔNG lọc:** họ tên thật (`identity.users.name`), ngày sinh (`YYYY-MM-DD`), số CCCD/CMND/hộ chiếu, địa chỉ nhà, hoặc thông tin định danh cá nhân tự do người học gõ trong `assistant_messages` / `tutor_speaking`.
- **Phạm vi gọi hiện tại:** chỉ được gọi tại **3 tệp** (`apps/tutor/ai-security.ts`, `caption-providers.ts`, `hybrid-tutor-provider.ts`). Trước khi mở public cho người dùng EU/VN với nhà cung cấp LLM bên ngoài (`api.openai.com`, `api.groq.com`, `generativelanguage.googleapis.com`, `api.cloudflare.com`), bắt buộc phải (a) bổ sung thông báo/consent rõ ràng không nhập dữ liệu nhạy cảm vào khung chat AI, (b) kiểm chứng hợp đồng DPA/zero-retention phía nhà cung cấp, và (c) mở rộng bộ lọc PII/NER hoặc cấm gửi trường `name`/`date_of_birth` vào context prompt (theo dõi tại `D-20` trong [debt-and-readiness.md](debt-and-readiness.md)).

## 3. Ma trận PII & Thiết kế Xóa tài khoản xuyên 4 DB (Target Design)

> **Trạng thái triển khai:** Toàn bộ danh mục bảng/cột dưới đây đối chiếu 100% từ PostgreSQL catalog. **Quy trình xóa tài khoản tự động xuyên 4 DB (§3.2) đã được triển khai đồng bộ tại `DELETE /api/v1/me` (`apps/gateway/app.ts`) cùng các endpoint nội bộ `/v1/internal/users/:userId` trên `identity`, `learning`, `community`, `tutor` và migration `identity-erasure-v1`.**

### 3.1. Ma trận xử lý xóa tài khoản theo từng domain (Đầy đủ 100% bảng gắn `user_id` / `actor` / `retained_by`)

| Domain | Nhóm bảng | Hướng xử lý mục tiêu |
|---|---|---|
| `identity` | `users` | Ẩn danh cứng: `email = 'deleted-' \|\| id \|\| '@redacted.invalid'`, `name = 'Deleted User'`, `date_of_birth = NULL`, vô hiệu hóa `password_hash`, `status = 'deleted'` (sau migration mở rộng `CHECK` constraint). |
| `identity` | `oauth_accounts`, `refresh_tokens`, `refresh_token_families`, `sessions`, `product_feedback`, `api_idempotency_keys` (`user_id::text`) | **DELETE** bắt buộc đúng thứ tự bảng con → bảng cha (`refresh_tokens` → `refresh_token_families` → `sessions`, do không có `ON DELETE CASCADE` từ `sessions`). |
| `identity` | `account_audit` (`actor`, `target`) | Giữ bản ghi kiểm toán bảo mật (không chứa email/tên), ghi thêm 1 dòng `action = 'account_erased'`. |
| `tutor` | `assistant_messages`, `assistant_threads`, `tutor_history`, `tutor_history_generation`, `tutor_speaking`, `saved_resources`, `assistant_daily_requests`, `tutor_ai_user_daily_usage`, `tutor_help_rate`, `tutor_speaking_rate` | **DELETE** toàn bộ bản ghi theo `user_id` (`assistant_messages` trước `assistant_threads` hoặc rely vào `ON DELETE CASCADE`). |
| `community` | `queue_tickets`, `blocks` (`user_id` hoặc `target_id`), `cooldowns`, `cancellations`, `purged_chat_usage`, `practice_skips`, `ranking_preferences` (chứa Direct PII `display_name`), `ranking_ratings`, `community_media_commands`, `community_media_preferences`, `community_media_warning_ack`, `community_room_media_signal_receipts` (`sender_id`), `community_room_media_signals` (`sender_id` hoặc `recipient_id`), `community_room_media_sessions`, `community_room_media_epochs`, `match_safety_pairs` (`user_low` hoặc `user_high`) | **DELETE** theo đúng thứ tự bảng con → bảng cha (`signal_receipts`/`sessions` trước `epochs`; lưu ý `matchmaking_device_cooldowns` và `matchmaking_ip_cooldowns` lưu theo `HMAC-SHA256` thiết bị/IP không gắn `user_id` và tự hết hạn sau 30 ngày). |
| `community` | `matches` (`user_a`, `user_b`, **trừ các trận đang thuộc Legal Hold**), `ranked_results` (`PRIMARY KEY (match_id, user_id)`), `ranking_standings` (`PRIMARY KEY (language, ruleset, user_id)`), `room_messages` (`UNIQUE (match_id, user_id, client_id)`), `match_endings`, `match_submissions` (`PRIMARY KEY (match_id, user_id)`), `community_room_recording_requests` (`requester_id` và mảng JSONB `participants`) | Thay UUID người dùng bằng **per-user tombstone UUID** sinh ngẫu nhiên (`UUIDv4` riêng cho từng tài khoản bị xóa trong phiên Saga và không lưu bảng ánh xạ ngược — **TUYỆT ĐỐI KHÔNG dùng chung 1 sentinel UUID cố định** như `00000000-0000-0000-0000-000000000000`, vì khi cả 2 người chơi trong cùng 1 trận đều xóa tài khoản sẽ nổ lỗi `23505 unique_violation` trên `PK (match_id, user_id)` của `ranked_results`/`match_submissions` và `UNIQUE (match_id, user_id, client_id)` của `room_messages`). **Giữ đồng bộ `ranking_standings` theo cùng `tombstone_uuid`** (đã ẩn khỏi leaderboard công khai vì `ranking_preferences` bị xóa) để truy vấn đối soát ledger tại [consistency-and-governance.md §3.1](consistency-and-governance.md) luôn trả `0` dòng thay vì báo lệch giả. Xóa trắng `room_messages.text` nếu trận không có report/safety event đang giữ; thay phần tử tương ứng trong mảng JSONB `participants` (độ dài luôn = 2) bằng đúng `tombstone_uuid` đó. |
| `community` (Legal Hold) | `reports` (`reporter`, `target_id`), `restrictions` (`user_id`, `actor`), `moderation_audit` (`actor`), `match_safety_events` (`actor`, `snapshot`), và các dòng `matches` bị tham chiếu trực tiếp bởi `match_safety_events` hoặc `reports` còn mở | **Xử lý xung đột Trigger bất biến (`immutable_match_safety_event`) & giữ nhất quán tham chiếu:** Với các trận đang thuộc Legal Hold, **không** đổi `matches.user_a`/`user_b` sang `tombstone_uuid` khác với `match_safety_events.actor` / `reports.reporter` / `reports.target_id` (để không làm đứt liên kết điều tra trên cùng `match_id`). Toàn bộ cụm này giữ nguyên UUID đã tách danh tính (do `identity.users` đã xóa trắng PII; `match_safety_events.snapshot` chỉ chứa metadata sự kiện `id/user_id/client_id/created_at` và `signalReceipts`, không lưu `room_messages.text`) trong thời hạn Legal Hold (180 ngày) dưới quyền đọc moderation có audit log, sau đó xóa vật lý toàn bộ cụm bằng quy trình admin tạm vô hiệu trigger có biên bản kiểm toán. |
| `learning` (Mutable) | `learning_srs_review_log`, `learning_srs_cards`, `learning_srs_commands`, `learning_srs_accounts`, `learning_fsrs_profiles`, `pet_activity_receipts`, `pet_commands`, `pet_mission_progress`, `pet_food_inventory`, `learner_pet_collection`, `learner_pets`, `study_share_cards`, `learning_work_feedback`, `learning_work_commands`, `learning_work`, `learning_work_accounts`, `learning_clinic_resolutions`, `learning_clinic_accounts`, `learning_streak_events`, `learning_streak_freezes`, `learning_streak_accounts`, `daily_credits`, `activity_events`, `learner_timezones`, `learning_notes`, `user_study_doc_attempts`, `user_study_documents`, `learning_onboarding_profiles`, `learning_adaptive_preferences`, `learning_concept_mastery`, `learning_skill_signals`, `learning_recommender_events`, `learning_recommender_policy`, `learning_vault_progress`, `vault_lesson_completions`, `content_quality_user_reports`, `review_items`, `learning_mock_stage_commands`, `learning_mock_issue_commands`, `learning_mock_progress`, `learning_mock_attempts`, `learning_placement_evidence_commands`, `learning_placement_evidence`, `learning_exam_devtools_flags`, `learning_attempts` (chỉ các dòng không bị FK từ bảng bất biến), `enrollments` (xem lưu ý `ON DELETE CASCADE` với bảng nâng cấp giáo trình ở dòng dưới), `api_idempotency_keys` (`user_id::text`) | **DELETE** theo thứ tự bảng con → bảng cha (xem Physical FK Graph tại [schema/learning.md §4](schema/learning.md)). |
| `learning` (Editorial / Audit `actor` / `reviewed_by`) | `content_audit` (`actor UUID NN`), `content_quality_flags` (`reviewed_by UUID`), `curriculum_publication_commands` (`actor UUID NN`), `lesson_revisions` (`actor UUID` — có trigger bất biến) | Khi tài khoản thuộc nhóm `editor`/`admin` yêu cầu xóa: giữ nguyên dòng lịch sử xuất bản/biên tập/duyệt chất lượng theo chế độ **Audit Hold & Pseudonymization** (không chứa email/tên thật, `identity.users` đã ẩn danh hóa hoàn toàn); tuyệt đối không `DELETE` `lesson_revisions` do ràng buộc trigger bất biến và FK từ giáo trình. |
| `learning` & `runtime` (Trigger-Protected / Immutable) | **5 bảng `learning` gắn trigger `BEFORE DELETE OR UPDATE` theo người học:** `checkpoint_issue_receipts` (`immutable_checkpoint_receipt`), `checkpoint_skill_evidence` (`immutable_checkpoint_evidence`), `course_access_grants` (`immutable_checkpoint_grant`), `curriculum_upgrades` (`immutable_curriculum_upgrade`), `learning_results` (`immutable_checkpoint_result`). **2 bảng `runtime` gắn trigger `BEFORE DELETE OR UPDATE`:** `exam_observation_retained_summaries` (`immutable_retained_observation`, gồm cả cột `retained_by` của editor/admin), `exam_observation_review_actions` (`immutable_observation_review_history`, gồm cả cột `actor_id` của learner/editor/admin). Kèm bảng cha FK nếu còn tham chiếu: `exam_observation_reviews`, `exam_observation_subjects`, `learning_attempts` (checkpoint), `enrollments` (nếu áp dụng Academic Hold cho `curriculum_upgrades`). | **BẮT BUỘC KHÔNG `DELETE` TRỰC TIẾP TRONG SAGA** (PostgreSQL sẽ ném exception từ trigger và rollback toàn bộ transaction). **Lưu ý ngoại lệ `ON DELETE CASCADE` của `curriculum_upgrades` (`apps/learning/curriculum-upgrades.ts:27,37`):** trigger `protect_curriculum_upgrade` cho phép `DELETE` khi `NOT EXISTS (SELECT 1 FROM enrollments WHERE id = OLD.enrollment_id)` — nghĩa là `DELETE FROM enrollments` sẽ **tự động CASCADE xóa sạch `curriculum_upgrades`** mà không ném lỗi. Nếu chính sách yêu cầu giữ `curriculum_upgrades` theo Academic Hold, Saga **phải loại trừ dòng `enrollments` có upgrade** (hoặc gỡ `ON DELETE CASCADE`); ngược lại nếu cho phép xóa lịch sử upgrade cùng enrollment thì chỉ cần xóa `enrollments` mà không cần giữ dòng mồ côi. Với 4 bảng `learning` và 2 bảng `runtime` còn lại, áp dụng **Academic/Compliance Hold & Pseudonymization**: xóa trước các bảng con mutable (`exam_observation_events`, `exam_observation_epochs`), giữ nguyên bản ghi bất biến đã tách danh tính (do `identity.users` đã ẩn danh hóa hoàn toàn); chỉ xóa vật lý sau thời hạn kiểm toán bằng quy trình admin tạm vô hiệu trigger có ghi nhận trong `account_audit`. |

### 3.2. Trình tự Saga xóa tài khoản mục tiêu (Tiền điều kiện DDL)

> **Tiền điều kiện bắt buộc:** Mở rộng constraint `users.status` từ `CHECK(status IN ('active','disabled'))` sang `CHECK(status IN ('active','disabled','deleting','deleted'))` trước khi lập trình Saga.

1. **Bước 1 (`identity`):** Đặt `users.status = 'deleting'`, thu hồi toàn bộ `sessions` và `refresh_token_families` trong 1 transaction (Gateway/Identity chặn ngay mọi request mới) và sinh 1 `tombstone_uuid` ngẫu nhiên riêng cho phiên Saga này (chỉ giữ trong bộ nhớ tiến trình Saga, hủy sau Bước 5).
2. **Bước 2 (`tutor`):** Xóa toàn bộ 10 bảng gắn `user_id` trong `tutor` (idempotent: 0 dòng vẫn thành công).
3. **Bước 3 (`community`):** Đóng phiên media; xóa nhóm bảng phiên/chặn/hủy/media/`ranking_preferences`/`ranking_ratings` theo thứ tự con → cha; thay UUID người dùng trên `matches` (trừ trận có Legal Hold), `ranked_results`, `ranking_standings`, `room_messages`, `match_endings`, `match_submissions` và `community_room_recording_requests` (`requester_id` + phần tử trong JSONB `participants`) bằng `tombstone_uuid` riêng của user đó (tránh đụng `PK (match_id, user_id)` và giữ nhất quán đối soát ledger); giữ nguyên liên kết UUID đồng nhất cho cụm Legal Hold (`match_safety_events`/`reports`/`restrictions`/`moderation_audit` cùng `matches` bị tham chiếu).
4. **Bước 4 (`learning` & `runtime`):** Xóa nhóm bảng mutable (`learning_srs_*`, `pet_*`, `learning_work_*`, `learning_mock_*`, `learning_notes`, `exam_observation_events`, `exam_observation_epochs`, `api_idempotency_keys` với `user_id = $1::text`) theo thứ tự bảng con → bảng cha; **bỏ qua các bảng gắn trigger `BEFORE DELETE`** (`checkpoint_*`, `course_access_grants`, `curriculum_upgrades`, `learning_results`, `lesson_revisions`, `exam_observation_retained_summaries`, `exam_observation_review_actions` cùng bảng cha FK trực tiếp của chúng nếu còn dòng tham chiếu) và các bảng audit biên tập (`content_audit`, `content_quality_flags`, `curriculum_publication_commands`) để giữ theo chế độ Academic/Compliance Hold & Pseudonymization.
5. **Bước 5 (`identity`):** Xóa đúng thứ tự khóa ngoại: `oauth_accounts` → `refresh_tokens` → `refresh_token_families` → `sessions` → `product_feedback` → `api_idempotency_keys` (`user_id = $1::text`); ghi `account_audit` (`action = 'account_erased'`); cập nhật `users` sang `status = 'deleted'` và xóa trắng toàn bộ PII.

### 3.3. Quyền xuất dữ liệu cá nhân (`GET /api/v1/me/export` — 4-DB Parity)

> **Trạng thái triển khai:** Endpoint `GET /api/v1/me/export` (`apps/gateway/app.ts`) tổng hợp đủ 4 domain DB (`learning`, `identity`, `community`, `tutor`) song song qua các endpoint nội bộ `/v1/internal/users/:userId/export`, giữ nguyên tương thích ngược toàn bộ trường học tập cấp cao (`enrollments`, `history`, `notes`, `srsCards`, `pet`), loại bỏ trần cắt ngầm `LIMIT 200`/`LIMIT 2000` (`truncated: false`), đồng thời bổ sung đầy đủ `identity` (đã loại bỏ `password_hash`, `token_hash`, token OAuth mã hóa), `community` và `tutor`.

**Lộ trình nâng cấp tải lớn (tùy chọn):** Khi quy mô người dùng có lịch sử rất lớn, chuyển phần đóng gói sang async export job tạo gói JSON/ZIP có link tải giới hạn thời gian.

## 4. Truy vấn đối soát dữ liệu mồ côi xuyên 4 DB (Cross-DB Orphan Reconciliation)

Khi buộc phải khôi phục lệch mốc thời gian giữa các DB (xem [backup-and-recovery.md](../../operations/backup-and-recovery.md)), chạy quy trình đối soát động trên **toàn bộ 4 DB** (`identity`, `learning`, `community`, `tutor`) trước khi mở lại traffic. Truy vấn dưới đây tự quét `information_schema.columns` (tránh bỏ sót bảng khi schema mở rộng), tự xử lý cột `TEXT` của `api_idempotency_keys`, kiểm tra nội bộ `identity.account_audit` (không có FK sang `users`), và bóc tách 2 cột JSONB chứa UUID trong `community` (`community_room_recording_requests.participants` và `match_safety_events.snapshot`):

```bash
# Bước 1: Xuất danh sách toàn bộ user_id tồn tại trong DB identity (gồm cả tài khoản status='deleted' nếu vẫn giữ dòng users)
psql "$IDENTITY_DATABASE_URL" -Atc "SELECT id FROM users;" > /tmp/valid_users.txt

# Bước 1b: Kiểm tra nội bộ DB identity cho account_audit (actor/target không có FK sang users)
psql "$IDENTITY_DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
SELECT 'account_audit' AS table_name, 'actor' AS column_name, count(*) AS orphan_rows
FROM account_audit a LEFT JOIN users u ON u.id = a.actor WHERE u.id IS NULL
UNION ALL
SELECT 'account_audit', 'target', count(*)
FROM account_audit a LEFT JOIN users u ON u.id = a.target WHERE u.id IS NULL;
SQL

# Bước 2: Chạy khối đối soát động cho từng DB đích (lặp lần lượt cho LEARNING, COMMUNITY, TUTOR)
for DB_URL in "$LEARNING_DATABASE_URL" "$COMMUNITY_DATABASE_URL" "$TUTOR_DATABASE_URL"; do
  psql "$DB_URL" -v ON_ERROR_STOP=1 <<'SQL'
CREATE TEMP TABLE tmp_valid_users (id UUID PRIMARY KEY);
\copy tmp_valid_users FROM '/tmp/valid_users.txt'

CREATE TEMP TABLE tmp_orphan_report (table_name TEXT, column_name TEXT, orphan_rows BIGINT);

DO $$
DECLARE
  rec RECORD;
  cnt BIGINT;
BEGIN
  FOR rec IN
    SELECT table_name, column_name, data_type
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND column_name IN (
        'user_id', 'user_a', 'user_b', 'actor', 'actor_id',
        'target', 'target_id', 'reporter', 'sender_id',
        'recipient_id', 'requester_id', 'user_low', 'user_high', 'retained_by', 'reviewed_by'
      )
      AND (data_type = 'uuid' OR (table_name = 'api_idempotency_keys' AND column_name = 'user_id'))
    ORDER BY table_name, column_name
  LOOP
    IF rec.data_type = 'uuid' THEN
      EXECUTE format(
        'SELECT count(*) FROM %I t LEFT JOIN tmp_valid_users u ON u.id = t.%I WHERE t.%I IS NOT NULL AND u.id IS NULL',
        rec.table_name, rec.column_name, rec.column_name
      ) INTO cnt;
    ELSE
      EXECUTE format(
        'SELECT count(*) FROM %I t LEFT JOIN tmp_valid_users u ON u.id::text = t.%I WHERE t.%I IS NOT NULL AND u.id IS NULL',
        rec.table_name, rec.column_name, rec.column_name
      ) INTO cnt;
    END IF;
    IF cnt > 0 THEN
      INSERT INTO tmp_orphan_report VALUES (rec.table_name, rec.column_name, cnt);
    END IF;
  END LOOP;
END $$;

SELECT * FROM tmp_orphan_report ORDER BY orphan_rows DESC, table_name, column_name;
SQL
done

# Bước 3: Đối soát 2 cột JSONB chứa UUID người dùng trong DB community
psql "$COMMUNITY_DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
CREATE TEMP TABLE tmp_valid_users (id UUID PRIMARY KEY);
\copy tmp_valid_users FROM '/tmp/valid_users.txt'

SELECT 'community_room_recording_requests' AS table_name, 'participants(jsonb)' AS column_name, count(*) AS orphan_refs
FROM community_room_recording_requests r, LATERAL jsonb_array_elements_text(r.participants) AS p(uid)
LEFT JOIN tmp_valid_users u ON u.id = p.uid::uuid
WHERE u.id IS NULL
UNION ALL
-- Lưu ý: apps/community/safety.ts:18 ghi snapshot.match bằng camelCase (userA, userB)
SELECT 'match_safety_events', 'snapshot.match.userA/B(jsonb)', count(*)
FROM match_safety_events s, LATERAL (VALUES (s.snapshot->'match'->>'userA'), (s.snapshot->'match'->>'userB')) AS v(uid)
LEFT JOIN tmp_valid_users u ON u.id::text = v.uid
WHERE v.uid IS NOT NULL AND u.id IS NULL
UNION ALL
SELECT 'match_safety_events', 'snapshot.events[].user_id(jsonb)', count(*)
FROM match_safety_events s, LATERAL jsonb_array_elements(COALESCE(s.snapshot->'events', '[]'::jsonb)) AS e(ev)
LEFT JOIN tmp_valid_users u ON u.id::text = (e.ev->>'user_id')
WHERE (e.ev->>'user_id') IS NOT NULL AND u.id IS NULL
UNION ALL
SELECT 'match_safety_events', 'snapshot.sessions[].user_id(jsonb)', count(*)
FROM match_safety_events s, LATERAL jsonb_array_elements(COALESCE(s.snapshot->'sessions', '[]'::jsonb)) AS se(sess)
LEFT JOIN tmp_valid_users u ON u.id::text = (se.sess->>'user_id')
WHERE (se.sess->>'user_id') IS NOT NULL AND u.id IS NULL
UNION ALL
SELECT 'match_safety_events', 'snapshot.signalReceipts[].sender_id(jsonb)', count(*)
FROM match_safety_events s, LATERAL jsonb_array_elements(COALESCE(s.snapshot->'signalReceipts', '[]'::jsonb)) AS sr(rcpt)
LEFT JOIN tmp_valid_users u ON u.id::text = (sr.rcpt->>'sender_id')
WHERE (sr.rcpt->>'sender_id') IS NOT NULL AND u.id IS NULL;
SQL
```

> **Lưu ý khi đã triển khai Saga xóa tài khoản (§3.2):** Các dòng `community` đã thay bằng `tombstone_uuid` ngẫu nhiên sẽ xuất hiện trong `tmp_orphan_report` nếu không gắn cờ nhận diện; khi hiện thực hóa Saga, cần bổ sung cột `is_erased BOOLEAN` (hoặc lưu danh sách `tombstone_uuid` không gắn PII) để bộ đối soát phân biệt chính xác dữ liệu ẩn danh hợp lệ với bản ghi mồ côi do restore lệch mốc.

> **Lưu ý tham chiếu phiên xuyên DB (`auth_session_id`):** Ngoài `user_id`, bảng `community.community_room_media_sessions` còn lưu cột `auth_session_id UUID NOT NULL` tham chiếu logic tới `identity.sessions(id)`. Khi thu hồi hoặc dọn phiên `identity.sessions`, các phiên media đang mở có thể còn dòng cũ cho đến khi hết `lease_until` hoặc bị đóng trong luồng phòng; kiểm tra `community_room_media_sessions WHERE closed = false AND lease_until > now()` nếu restore lệch mốc `identity` vs `community`.

Mọi kết quả `orphan_rows > 0` ngoài tập đã ẩn danh hợp lệ phải được cô lập hoặc khôi phục lại bộ snapshot đồng bộ trước khi mở Gateway.
