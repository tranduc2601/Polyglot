---
status: active
owner: architecture
last_verified: 2026-12-19
---

# ADR-0005: Ranh giới sử dụng JSONB và bảng quan hệ chuẩn hóa

- Trạng thái: Đang áp dụng
- Phạm vi: [jsonb-contracts.md](../data/jsonb-contracts.md), `apps/learning/`, `apps/community/`, `apps/tutor/`, `packages/runtime/`, `scripts/docs-check.mjs`

## Bối cảnh

Hệ thống hiện có **60 cột JSONB** phân bố trên 4 domain (`learning` 40, `community` 8, `tutor` 5, `runtime` 7). Trong giai đoạn phát triển nhanh, JSONB giúp đóng băng snapshot đề bài/bài học/phản hồi idempotent mà không cần tạo hàng chục bảng nối, nhưng cũng để lại 3 rủi ro lớn: (1) 51/60 cột cũ chưa có `CHECK (jsonb_typeof(...))`, (2) các bảng ghi đè JSONB liên tục dễ phát sinh TOAST và dead-tuple bloat trên PostgreSQL 18, và (3) nếu thay đổi khóa JSONB được trích xuất trong expression index (`content->>'courseId'`, `content->>'sourceHash'`) sẽ làm hỏng truy vấn.

## Quyết định

Chốt ranh giới thiết kế giữa cột quan hệ chuẩn hóa và cột `JSONB` cho toàn bộ migration hiện tại và tương lai:
1. **Chỉ dùng `JSONB` cho 3 nhóm dữ liệu:**
   - Snapshot bất biến theo phiên bản (`curriculum_releases.content`, `lesson_revisions.content`, `learning_attempts.content`, `match_safety_events.snapshot`).
   - Phản hồi idempotent lưu nguyên trạng (`*_commands.result`, `api_idempotency_keys.response_body`).
   - Cấu trúc bán cấu trúc có hình dạng đa hình theo loại bài/kỹ năng (`learning_work.feedback`, `learning_placement_evidence.evidence`, `learning_recommender_policy.policy_json`).
2. **Bắt buộc tách cột quan hệ (không nhét vào JSONB)** cho mọi trường dùng làm khóa ngoại, lọc quyền sở hữu (`user_id`), lọc trạng thái/thời hạn, sắp xếp phân trang hoặc tính tổng/đối soát tài chính/điểm số.
3. **Ràng buộc bắt buộc cho mọi cột `JSONB` mới:**
   - Gắn `CHECK (jsonb_typeof(<col>) = 'object' | 'array')` ngay trong DDL.
   - Định nghĩa interface TypeScript chuẩn tại `packages/contracts/` và cập nhật đầy đủ khóa bắt buộc vào [jsonb-contracts.md](../data/jsonb-contracts.md).
   - Mọi thay đổi khóa bên trong JSONB phải tuân thủ additive-only; cấm đổi tên/kiểu các khóa đang gắn expression index mà không qua chu trình Expand → Backfill → Switch → Contract.

## Hệ quả

Tích cực:
- Giữ được tốc độ phát triển cho học liệu đa dạng cấu trúc và snapshot bất biến.
- Chặn lỗi dữ liệu sai kiểu gốc lọt vào DB và tránh làm hỏng expression index.

Đánh đổi:
- Không thể truy vấn phân tích sâu bên trong cột JSONB nhanh như cột quan hệ nếu không thêm expression/GIN index.
- **`[Target / Not Yet Applied — xem D-19]`**: 4 bảng ghi đè JSONB liên tục (`learning_attempts`, `learning_mock_attempts`, `learning_srs_cards`, `learning_recommender_policy`) cần được tinh chỉnh `fillfactor = 80` và `autovacuum_vacuum_scale_factor = 0.05` trên PostgreSQL 18 (hiện **0 dòng** áp dụng trong migration/`infra/`, theo dõi tại [debt-and-readiness.md](../data/debt-and-readiness.md)).

## Phương án đã loại

- Chuẩn hóa 100% mọi câu hỏi, rubric và snapshot thành bảng quan hệ: làm phình gấp đôi số bảng, tăng chi phí join khi dựng đề và phá vỡ tính đóng băng snapshot theo từng lượt thi.
- Dùng `JSONB` tự do không `CHECK` và không contract: dễ gây drift giữa frontend/backend và hỏng âm thầm khi đọc bản ghi lịch sử.
