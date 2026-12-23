---
status: active
owner: backend-learning
last_verified: 2026-12-19
---

# Learning Service (`apps/learning`)

- Cổng mặc định: `4102`
- Cơ sở dữ liệu: `learning` (63 bảng chính)
- Tệp nguồn lõi: `apps/learning/app.ts`, `repository.ts`, `content.ts`, `srs.ts`, `vault.ts`, `testbank.ts`, `mistake-clinic.ts`, `placement-four-skills.ts`, `checkpoint-repository.ts`, `adaptive-session.ts`, `recommender.ts`, `pet.ts`, `streak.ts`

## 1. Vai trò trong hệ thống

`apps/learning` là dịch vụ nghiệp vụ lớn nhất của Polyglot Platform (107 endpoint nội bộ `/v1/*`), sở hữu toàn bộ vòng đời học tập, kho ngữ liệu, đánh giá và gamification:

1. **Giáo trình, Khóa học & Phát hành phiên bản (`content.ts`, `curriculum/`, `curriculum-publication.ts`, `curriculum-releases.ts`, `curriculum-upgrades.ts`):**
   - Quản lý danh mục ngôn ngữ (`languages`), khóa học (`courses`), bài học (`lessons`) và lịch sử phiên bản bài học bất biến (`lesson_revisions`).
   - Hỗ trợ quy trình xuất bản theo phiên bản (`curriculum_releases`, `curriculum_heads`, `curriculum_release_lessons`), nâng cấp giáo trình có kiểm soát cho từng lượt ghi danh (`curriculum_upgrades`) và cơ chế rollback không làm mất lịch sử làm bài cũ.
   - Chống phá vỡ ranh giới module: các service khác (`apps/community/`, `apps/tutor/`) bị `scripts/ci-guardrails.mjs` cấm import trực tiếp `apps/learning/content.ts`.

2. **TaiLieu Vault (`vault.ts`, `vault-lessons.ts`, `vault-progress.ts`):**
   - Phân phối học liệu đọc hiểu, sách phân cấp (graded readers), bài giảng mở rộng từ kho TaiLieu Vault qua API `/v1/vault/*`.
   - Lưu tiến độ đọc, đánh dấu hoàn thành bài học mở rộng (`learning_vault_progress`, `vault_course_lessons`, `vault_lesson_completions`) và gợi ý học liệu tiếp theo (`/v1/vault/recommendations`). Xem chi tiết tại [TaiLieu Vault API](../../api/vault-api.md).

3. **Ôn tập giãn cách FSRS-5 (`srs.ts`):**
   - Triển khai thuật toán lặp lại ngắt quãng FSRS-5 với hồ sơ tham số riêng theo người học (`learning_fsrs_profiles`), hàng đợi thẻ (`learning_srs_cards`), nhật ký ôn tập (`learning_srs_review_log`) và lệnh idempotent (`learning_srs_commands`).
   - Hỗ trợ chấm thẻ (`/v1/srs/review`), hoàn tác lượt ôn (`/v1/srs/review/undo`), đổi trạng thái thẻ (`/v1/srs/cards/:itemId/state`) và đào thẻ trực tiếp từ câu/ngữ cảnh (`/v1/srs/cards/mine`).

4. **Trạm khắc phục lỗi sai — Mistake Clinic (`mistake-clinic.ts`):**
   - Tự động gom các lỗi sai lặp lại từ bài học, đánh giá và ôn tập để tạo danh sách khắc phục (`/v1/clinic/mistakes`) và Gói Giải Cứu 3 Phút.
   - Ghi nhận trạng thái xử lý theo tài khoản (`learning_clinic_accounts`, `learning_clinic_resolutions`), hỗ trợ xử lý hàng loạt (`/v1/clinic/mistakes/bulk-resolve`).

5. **Đánh giá đầu vào 4 kỹ năng — Placement (`placement-four-skills.ts`, `placement-evidence.ts`, `placement-integrity.ts`, `placement-pronunciation.ts`, `placement-timing.ts`):**
   - Đánh giá đầu vào 4 kỹ năng nghe, nói, đọc, viết với đề server cấp không kèm đáp án, thời hạn server-side và lưu bằng chứng từng phần (`learning_placement_evidence`, `learning_placement_evidence_commands`, `learning_placement_pronunciation_usage`).
   - Kiểm tra điều kiện vào khóa và mở quyền truy cập khóa học (`course_access_grants`). Xem chi tiết tại [Placement 4 kỹ năng API](../../api/placement-four-skills-api.md).

6. **Thi thử bấm giờ — Mock Exam (`testbank.ts`, `testbank-store.ts`, `mock-adaptive.ts`, `mock-subjective-rubric.ts`, `exam-devtools.ts`, `exam-observations.ts`):**
   - Cấp đề thi thử từ ngân hàng đề (`learning_mock_attempts`, `learning_mock_issue_commands`, `learning_mock_stage_commands`, `learning_mock_progress`), autosave đáp án theo cơ chế revision compare-and-swap và chấm điểm server-side.
   - Ghi nhận tín hiệu giám sát bài thi (`learning_exam_devtools_flags`) và rubric chấm phần tự luận (`mock-subjective-rubric.ts`). Xem chi tiết tại [Mock Exam API](../../api/mock-exam-api.md).

7. **Kiểm tra chuyển cấp — Checkpoint (`checkpoint-repository.ts`, `checkpoint-attempt.ts`, `checkpoint-bank.ts`, `checkpoint-form.ts`, `checkpoint-score.ts`, `checkpoint-progression.ts`):**
   - Kiểm tra điều kiện dự thi (`/v1/courses/:id/checkpoint/eligibility`), cấp lượt thi có biên lai idempotent (`checkpoint_issue_receipts`) và lưu bằng chứng kỹ năng (`checkpoint_skill_evidence`).
   - Toàn bộ trạng thái khóa dòng/giao dịch được kiểm chứng riêng trên PostgreSQL 18 native qua `tests/checkpoint-repository.test.ts`.

8. **Học thích ứng, Gợi ý tự tiến hóa, Chuỗi ngày học & Pet (`adaptive-session.ts`, `mastery.ts`, `recommender.ts`, `streak.ts`, `pet.ts`, `study-plan.ts`):**
   - Phiên học hằng ngày thích ứng (`/v1/adaptive/daily-session`), đồ thị nắm vững khái niệm (`learning_concept_mastery`), tín hiệu kỹ năng (`learning_skill_signals`) và bộ gợi ý tự tiến hóa (`learning_recommender_policy`, `learning_recommender_events`, `learning_recommender_cohort`).
   - Quản lý chuỗi ngày học theo múi giờ người học (`learning_streak_accounts`, `learning_streak_events`, `learning_streak_freezes`, `daily_credits`, `activity_events`).
   - Hệ thống thú cưng học tập (`learner_pets`, `learner_pet_collection`, `pet_food_inventory`, `pet_mission_progress`, `pet_activity_receipts`, `pet_commands`, `study_share_cards`).

## 2. An toàn dữ liệu, Đồng bộ & Bảo mật

- **Chế độ Dual-DB:** hoạt động nhất quán trên cả PGlite nhúng (`.data/`) ở môi trường local và PostgreSQL 18 ở môi trường production thông qua lớp trừu tượng `packages/runtime/database.ts`.
- **Khóa cạnh tranh và Idempotency:** mọi thao tác cấp lượt thi (`attempts`, `checkpoint`, `mock-attempts`), nộp bài, ôn thẻ SRS và nhận thưởng Pet đều dùng khóa hàng (`FOR UPDATE` / advisory lock) kết hợp bảng lệnh idempotent (`*_commands`, `*_receipts`) để tránh cộng điểm kép hoặc lỗi race condition.
- **Tách biệt quyền sở hữu và bài thi:** toàn bộ truy vấn lọc theo `principal.userId`; trong lúc có lượt thi/checkpoint đang mở, chế độ không gợi ý được thực thi nghiêm ngặt trên server.
- **Bộ nhớ đệm có giới hạn:** `audio-manifest-cache.ts` và `checkpoint-bank-registry.ts` sử dụng `BoundedLruCache` (`packages/runtime/runtime-safety.ts`) và tự vô hiệu hóa theo tag/generation khi admin cập nhật học liệu.

## 3. Tài liệu liên quan

- [Đặc tả API tổng thể](../../api/README.md) và [OpenAPI 3.1](../../api/openapi.yaml)
- [Schema vật lý `learning` (63 bảng)](../data/schema/learning.md), [Hợp đồng 60 cột JSONB](../data/jsonb-contracts.md) và [Nhất quán & Quản trị Dữ liệu](../data/consistency-and-governance.md)
- [Cổng Mô hình Dữ liệu](../data-model.md)
- [Sơ đồ luồng học bài + SRS](../diagrams/core-flows.md)
- [Quy trình biên dịch học liệu](../../features/learning/content-pipeline.md)
