---
status: active
owner: backend-api
last_verified: 2026-12-19
---

# API Kho học liệu TaiLieu Vault và Bài bổ trợ

## 1. Biên dịch và phạm vi dữ liệu

Biên dịch từ thư mục kho mã nguồn: `node scripts/build-tailieu-vault-index.mjs` (đầu vào mặc định chỉ đọc tại `<workspace-root>/TaiLieu`, đầu ra lưu tại thư mục bị Git bỏ qua `data/vault/`). Trình biên dịch quét đệ quy mọi tệp Markdown, tính vân tay byte gốc và sinh danh mục, bản sao Markdown bất biến và dữ liệu bài học chuẩn hóa. ID danh mục/tài liệu/bài học ổn định; khi nội dung bài thay đổi sẽ sinh ID mới để bảo toàn các lượt học cũ. Cần khởi động lại dịch vụ `learning` sau khi biên dịch lại.

Vault nằm hoàn toàn ngoài `apps/web/public` và gói bundle trình duyệt. Việc trích xuất môn/ngôn ngữ/cấp độ dựa trên quy tắc metadata (`inferredLevel: true` khi nguồn không khai báo cấp độ), không phải chứng nhận sư phạm độc lập. Tìm kiếm chỉ quét tiêu đề, tên nguồn và đoạn giới thiệu ngắn; toàn văn Markdown chỉ tải khi người học mở tài liệu.

## 2. Danh mục tuyến API qua Gateway

Mọi tuyến bên dưới yêu cầu phiên đăng nhập hợp lệ và trả `Cache-Control: private, no-store` (dịch vụ `learning` nhận cùng đường dẫn bỏ tiền tố `/api`):

| Tuyến API | Tham số yêu cầu | Phản hồi |
|---|---|---|
| `GET /api/v1/vault` | `q` ≤ 160 ký tự; danh sách ngăn cách dấu phẩy cho `language`, `level`, `category`, `skillTags`; tùy chọn `kind=document\|section`; `page` 1–100000, `pageSize` 1–100 (mặc định `20`) | `VaultPage`: `items`, `total`, `page`, `pageSize`, `pageCount`, `hasNextPage`, `revision`, `facets` |
| `GET /api/v1/vault/:id` | ID tài nguyên trong catalog | `VaultResourceDetail`: metadata + toàn văn Markdown + `revision` |
| `GET /api/v1/courses/:id/supplemental-lessons` | `page` ≥ 1, `pageSize` 1–50 (mặc định `8`) | `SupplementalLessonPage`: tóm tắt bài bổ trợ, trạng thái hoàn thành theo người dùng, `total`, `hasNextPage` |
| `GET /api/v1/courses/:id` | ID khóa học | Release và bài học chính kèm `supplementalLessonCount`, `supplementalLessons` (8 bài đầu) |
| `GET /api/v1/lessons/:id` | ID bài bổ trợ | Bài học công khai bình thường đã loại bỏ đáp án |
| `POST /api/v1/attempts` | `{lessonId, mode}` | Quy trình lượt học chuẩn (nộp bài, replay, lịch sử, revision) |

## 3. Bộ lọc, Bản địa hóa và Kiểm chứng

- Bộ lọc giao nhau giữa các nhóm (`AND`); bên trong `language`/`category`/`level` là `OR`, còn `skillTags` là `AND`. Từ khóa tìm kiếm tách từ theo `AND`, không phân biệt hoa thường/dấu. Bộ lọc không hợp lệ trả `400`; chưa biên dịch catalog trả `503 VAULT_UNAVAILABLE`; không tìm thấy tài nguyên trả `404`. Không chấp nhận đường dẫn ổ đĩa từ client và luôn sanitize Markdown khi hiển thị.
- Hằng số danh mục và nhóm trình độ khai báo tại `packages/contracts/vault.ts`. Các hàm client tại `apps/web/src/api.ts`: `searchVault`, `useVaultCatalog`, `getVaultResource`, `getSupplementalLessons`.
- Hoàn thành bài bổ trợ lưu riêng tại `vault_lesson_completions`, không làm phình tỷ lệ hoàn thành khóa bắt buộc hay điều kiện mở checkpoint.
- Kiểm chứng: `node --test tests/vault-index.test.mjs tests/vault-lessons.test.mjs`, `node --import tsx --test tests/vault.test.ts tests/vault-course.test.ts`, `node --import tsx tests/native/vault-corpus.mts`, `node scripts/verify-vault-output.mjs` và `npm run typecheck`.
