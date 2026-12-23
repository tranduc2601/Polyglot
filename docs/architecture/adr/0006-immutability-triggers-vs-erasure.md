---
status: active
owner: architecture
last_verified: 2026-12-19
---

# ADR-0006: Xung đột giữa Immutability Triggers và Quyền xóa dữ liệu (Per-User Tombstone & Hold)

- Trạng thái: Đang áp dụng (Thiết kế mục tiêu cho Saga xóa tài khoản)
- Phạm vi: [lifecycle-pii-retention.md](../data/lifecycle-pii-retention.md), [consistency-and-governance.md](../data/consistency-and-governance.md), `apps/learning/`, `apps/community/`, `packages/runtime/observation-*.ts`

## Bối cảnh

Hệ thống cài đặt **14 trigger PL/pgSQL** (trong đó có 9 bảng chứa UUID người dùng/biên tập viên gắn `BEFORE DELETE OR UPDATE`, gồm `community.match_safety_events`, 6 bảng học thuật/biên tập của `learning` và 2 bảng giám sát thi của `runtime`) để bảo vệ tính toàn vẹn học thuật, bằng chứng an toàn phòng 1:1 và lịch sử xuất bản. Tuy nhiên, khi triển khai quyền xóa tài khoản (GDPR Art. 17 / VN PDPL), lệnh `DELETE` trực tiếp vào các bảng này sẽ bị PostgreSQL chặn và rollback toàn bộ transaction. Ngoài ra, nếu thay `user_id` trong các bảng thi đấu chung (`matches`, `ranked_results`, `match_submissions`, `room_messages`) bằng một sentinel UUID cố định dùng chung (như `00000000-...`), hệ thống sẽ nổ lỗi `23505 unique_violation` khi cả 2 người chơi cùng trận đều xóa tài khoản.

## Quyết định

Áp dụng mô hình **3 lớp xử lý dữ liệu khi xóa tài khoản**:
1. **Xóa cứng (`DELETE` theo thứ tự bảng con → cha):** áp dụng cho toàn bộ bảng mutable riêng tư của người dùng (`sessions`, `refresh_tokens`, `oauth_accounts`, `tutor.*`, `learning_srs_*`, `pet_*`, `ranking_preferences`, `api_idempotency_keys` với `user_id::text`, …).
2. **Ẩn danh bằng Per-User Tombstone UUID (`UUIDv4` sinh riêng mỗi phiên Saga, không lưu bảng ánh xạ ngược):** áp dụng cho bảng chia sẻ 2 người trong `community` (`matches` ngoài Legal Hold, `ranked_results`, `ranking_standings`, `room_messages`, `match_endings`, `match_submissions`, `community_room_recording_requests`) để bảo toàn tính duy nhất của `PRIMARY KEY (match_id, user_id)` và giữ phép đối soát ledger `ranking_standings` ↔ `ranked_results` luôn trả `0` dòng lệch.
3. **Legal / Academic / Audit Hold + Tách danh tính:** giữ nguyên bản ghi trên các bảng gắn trigger `BEFORE DELETE` (và `identity.account_audit`, `learning.content_audit`, `learning.content_quality_flags.reviewed_by`), đồng thời xóa trắng toàn bộ Direct PII tại `identity.users` (`email`, `name`, `date_of_birth`, `password_hash`, `status = 'deleted'`). Lưu ý: `match_safety_events.snapshot` (`apps/community/safety.ts:13`) chỉ đóng băng **metadata sự kiện** (`id`, `user_id`, `client_id`, `created_at` của tối đa 1.024 tin nhắn cùng `sessions`/`signalReceipts` — **không lưu nội dung `room_messages.text`**); toàn bộ cụm Legal Hold chỉ được truy cập dưới quyền moderation có audit log và bị xóa vật lý bởi quy trình admin có biên bản sau 180 ngày hết hạn.

## Hệ quả

Tích cực:
- Không phá vỡ bất biến học thuật, bằng chứng phòng chống quấy rối và ràng buộc khóa chính của trận đấu 2 người.
- Giữ phép đối soát ledger nội miền luôn chính xác mà không làm lộ danh tính người dùng đã xóa.

Đánh đổi:
- Truy vấn đối soát `user_id` mồ côi xuyên 4 DB cần gắn cờ `is_erased` (hoặc sổ đăng ký `tombstone_uuid` không gắn PII) khi hiện thực hóa Saga để phân biệt dữ liệu đã ẩn danh hợp lệ với bản ghi mồ côi do restore lệch mốc.
- Cần quy trình admin định kỳ dọn vật lý cụm Legal Hold sau 180 ngày bằng cách tạm vô hiệu trigger có ghi vết `account_audit`.

## Phương án đã loại

- Dùng `ON DELETE CASCADE` toàn hệ thống và bỏ trigger bất biến: làm mất khả năng chống sửa/xóa bằng chứng gian lận và bằng chứng quấy rối phòng 1:1.
- Dùng 1 sentinel UUID duy nhất cho mọi tài khoản đã xóa: gây lỗi `23505 unique_violation` trên `PK (match_id, user_id)` và `UNIQUE (match_id, user_id, client_id)`.
