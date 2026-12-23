---
status: active
owner: architecture
last_verified: 2026-12-19
---

# ADR-0007: Kiến trúc Idempotency 2 tầng (`api_idempotency_keys` và bảng `*_commands`/`*_receipts`)

- Trạng thái: Đang áp dụng
- Phạm vi: `packages/runtime/idempotency.ts`, [overview.md](../data/overview.md), `docs/api/openapi.yaml`, `apps/identity/`, `apps/learning/`, `apps/community/`

## Bối cảnh

Người học thường xuyên thao tác trên mạng di động chập chờn dẫn tới retry tự động hoặc bấm trùng nút nộp bài, ôn thẻ SRS, cấp đề thi thử hay điều khiển phòng media. Hệ thống hiện tồn tại đồng thời bảng hạ tầng dùng chung `runtime.api_idempotency_keys` và 12 bảng `*_commands` / `*_receipts` chuyên biệt trong các domain. Nếu không chốt ranh giới rõ ràng, đội ngũ sẽ tạo thêm bảng command dư thừa hoặc dùng sai tầng idempotency.

## Quyết định

Duy trì ranh giới **Idempotency 2 tầng** rõ ràng:
1. **Tầng 1 — HTTP Idempotency tổng quát (`runtime.api_idempotency_keys`, header `Idempotency-Key`):**
   - Áp dụng mặc định cho mọi endpoint ghi nhạy cảm cần chống gửi lặp HTTP mà không yêu cầu khóa ngoại chặt vào thực thể nghiệp vụ (`identity`, `learning`, đối chiếu hai chiều trong `docs/api/openapi.yaml`).
   - TTL mặc định 24 giờ, tự trả lại `status_code` + `response_body` kèm header `x-idempotent-replay: true`; khác `request_hash` trả `409`.
   - Lưu ý: cột `user_id` dùng kiểu `TEXT` để hỗ trợ khóa tổng quát, bắt buộc ép kiểu `$1::text` khi đối soát hoặc xóa tài khoản.
2. **Tầng 2 — Domain Command / Receipt Ledger (12 bảng `*_commands` / `*_receipts` hiện có):**
   - Chỉ sử dụng khi giao dịch nghiệp vụ cần gắn **khóa nguyên tử cùng transaction DB**, lưu `payload_hash`, lease xử lý (`lease_owner`/`lease_until`), hoặc cần `FOREIGN KEY` chặt vào thực thể miền (ví dụ `checkpoint_issue_receipts`, `learning_placement_evidence_commands`, `exam_observation_review_actions`).
   - **Quy tắc đóng băng mở rộng:** Không tạo thêm bảng `*_commands` mới nếu endpoint chỉ cần chống retry HTTP thông thường — ưu tiên dùng `handleIdempotentRequest` (`api_idempotency_keys`).

## Hệ quả

Tích cực:
- Tránh bùng nổ số bảng command khi mở rộng API mới.
- Giữ được tính nguyên tử và dấu vết kiểm toán chặt cho các luồng thi/checkpoint/media cốt lõi.

Đánh đổi:
- Phải vận hành retention cho cả hai tầng (`api_idempotency_keys` TTL 24h và các bảng `*_commands` 30 ngày trong `scripts/prune-expired-records.mjs`).
- `api_idempotency_keys.response_body` có thể chứa bản sao PII nên bắt buộc dọn trong Saga xóa tài khoản và giữ TTL ngắn.

## Phương án đã loại

- Gom toàn bộ 12 bảng `*_commands` vào `api_idempotency_keys`: mất ràng buộc khóa ngoại vào `attempt_id`/`work_id`, mất trigger bất biến trên `checkpoint_issue_receipts` và `exam_observation_review_actions`.
- Dùng bảng `*_commands` riêng cho mọi endpoint HTTP: làm phình schema hàng chục bảng trùng cấu trúc.
