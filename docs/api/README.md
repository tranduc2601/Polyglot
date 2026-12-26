---
status: active
owner: backend-api
last_verified: 2026-12-19
---

# Đặc tả API tổng thể (5 Microservices)

Mọi request từ client đi qua **Gateway** (`/api/v1/*`, cổng `4100`). Gateway kiểm tra rate limit, giới hạn kích thước body (`256 KB`, riêng nhóm `media` là `1.4 MB`), gắn dấu vân tay thiết bị/IP và định tuyến nội bộ sang `/v1/*` của 4 dịch vụ domain kèm assertion đã ký (`x-internal-key`).

Xem thêm các tài liệu chuyên sâu:
- **[Đặc tả OpenAPI 3.1 máy đọc được (`openapi.yaml`)](openapi.yaml)** — dùng trực tiếp cho Swagger UI, Postman và kiểm chứng tự động khớp route Fastify qua `npm run docs:check`
- [Mã lỗi chuẩn và chiến lược Retry](error-codes.md)
- [Quy tắc quản lý Contracts và Runtime](contracts.md)
- [Mock Exam API](mock-exam-api.md), [Placement 4 kỹ năng API](placement-four-skills-api.md), [TaiLieu Vault API](vault-api.md), [Hợp đồng Media Backend](media-backend-contract.md)

## Quy ước chung

- Định dạng: `application/json; charset=utf-8`. Không hỗ trợ `content-encoding` nén ở request body (`415 INVALID_INPUT`).
- Phản hồi thành công thường bọc trong `{ "data": ... }`.
- Phản hồi lỗi bọc trong `{ "error": { "code", "message", "requestId", ... } }` và tự động bản địa hóa `message` theo header `Accept-Language` (`vi`, `en`, `zh`).
- Header hỗ trợ: `x-request-id` (truy vết), `Accept-Language` (ngôn ngữ thông báo lỗi), `Idempotency-Key` (chống gửi trùng trên 10 route ghi quan trọng; khi phát lại kết quả cache, server trả thêm header phản hồi `x-idempotent-replay: true`), `x-internal-key` (chỉ dùng nội bộ giữa các service).
- Cơ chế đánh dấu tuyến lỗi thời theo chuẩn RFC (`Deprecation: true`, `Sunset`, `Link: <...>; rel="successor-version"`) đã cài đặt sẵn trong `markRouteDeprecated` (`packages/runtime/http.ts`) — trạng thái hiện tại là **Library-Only (Unwired)** (`0` caller trong `apps/`).

## 1. Gateway & Health Probes (`apps/gateway` + 5 backend services)

| Method | Đường dẫn | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/health/live` | Công khai (mọi service) | Liveness probe kiểm tra tiến trình Node còn sống (nằm trong 185 operations của `openapi.yaml`). |
| `GET` | `/health/ready` | Công khai (mọi service) | Readiness probe kiểm tra kết nối DB, pool và migration; trả `503 NOT_READY` khi chưa sẵn sàng (alias `/health`, `/readyz` không tách riêng operation trong `openapi.yaml`, giải thích chênh lệch giữa tổng 189 lệnh đăng ký route Fastify trong `apps/` và 183+2=185 operations chuẩn hóa). |
| `GET` | `/api/v1/status` | Công khai | Kiểm tra trạng thái sẵn sàng của cả 4 service domain (`identity`, `learning`, `community`, `tutor`). |
| `GET` | `/api/v1/flags` | Công khai / Phiên | Trả danh sách feature flags đang bật cho frontend. |
| `GET` | `/api/v1/time` | Công khai | Trả mốc thời gian máy chủ để đồng bộ đồng hồ bài thi và kiểm tra lệch đồng hồ. |

## 2. Identity và Admin Tài khoản (`apps/identity`, qua `/api/v1/*`)

### Xác thực và phiên đăng nhập (nhóm rate limit `auth`)

| Method | Đường dẫn nội bộ | Quyền | Mô tả |
|---|---|---|---|
| `POST` | `/v1/auth/register` | Công khai | Đăng ký tài khoản người học mới (`role: "learner"`). |
| `POST` | `/v1/auth/login` | Công khai | Đăng nhập bằng email/mật khẩu, kiểm tra `auth_limits`, tạo session và cookie. |
| `POST` | `/v1/auth/session` | Phiên | Khởi tạo hoặc đồng bộ trạng thái phiên hiện hành. |
| `POST` | `/v1/auth/logout` | Phiên / Internal | Đăng xuất phiên hiện tại (có thể siết `x-internal-key` khi bật `IDENTITY_REQUIRE_INTERNAL_LOGOUT`). |
| `POST` | `/v1/auth/token/issue` | Phiên | Phát hành cặp Access JWT (`kid`) và Refresh Token (`familyId`). |
| `POST` | `/v1/auth/token/refresh` | Refresh Token | Xoay vòng Refresh Token trong `advisoryLock`; thu hồi cả family nếu phát hiện reuse. |
| `GET` | `/v1/auth/assertion` | Internal | Đọc và xác minh `Principal` nội bộ đã ký. |
| `GET` | `/v1/auth/oauth/providers` | Công khai | Liệt kê các nhà cung cấp OAuth đang bật (`OAUTH_ENABLED`). |
| `POST` | `/v1/auth/oauth/:provider/start` | Công khai | Tạo `oauth_states` và URL bắt đầu đăng nhập OAuth. |
| `POST` | `/v1/auth/oauth/:provider/callback` | Công khai | Đổi mã OAuth, mã hóa token bằng `EncryptionKeyRing` và liên kết tài khoản. |

### Hồ sơ cá nhân, phản hồi và quản trị

| Method | Đường dẫn nội bộ | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/v1/me` | Người học+ | Lấy thông tin tài khoản, `uiLocale`, `timezone`, `ageAssurance`, `themeMode`, `presentationMode`. |
| `PATCH` | `/v1/me/preferences` | Người học+ | Cập nhật tùy chọn cá nhân (khóa sửa ngày sinh nếu `age_assurance = "verified"` với `409 BIRTH_DATE_LOCKED`, cooldown đổi múi giờ). |
| `POST` | `/v1/me/password` | Người học+ | Đổi mật khẩu (nhóm rate limit `auth`). |
| `GET` | `/v1/me/sessions` | Người học+ | Liệt kê các phiên đăng nhập đang hoạt động. |
| `DELETE` | `/v1/me/sessions/:id` | Người học+ | Thu hồi một phiên đăng nhập cụ thể. |
| `POST` | `/v1/feedback` | Người học+ | Gửi góp ý sản phẩm (nhóm `forms`). |
| `GET` | `/v1/admin/accounts` | `admin` | Liệt kê danh sách tài khoản trong hệ thống. |
| `PATCH` | `/v1/admin/accounts/:id` | `admin` | Kích hoạt (`active`) hoặc vô hiệu hóa (`disabled`) tài khoản và ghi `account_audit`. |
| `GET` | `/v1/admin/feedback/:id` | `admin` | Xem chi tiết góp ý sản phẩm. |
| `POST` | `/v1/internal/audit` | Internal | Ghi nhật ký kiểm toán nội bộ vào `account_audit`. |

## 3. Learning, Đánh giá, SRS, Vault và Pet (`apps/learning`, qua `/api/v1/*`)

### Khóa học, bài học và lộ trình cá nhân

| Method | Đường dẫn nội bộ | Mô tả |
|---|---|---|
| `GET` | `/v1/dashboard`, `/v1/study-plan`, `/v1/analytics/study`, `/v1/history`, `/v1/learning-policy` | Tổng quan học tập, kế hoạch hằng ngày, thống kê và lịch sử học. |
| `GET` | `/v1/courses`, `/v1/courses/:id`, `/v1/courses/:id/skill-profile`, `/v1/courses/:id/supplemental-lessons` | Danh sách khóa học, hồ sơ kỹ năng và bài học bổ trợ. |
| `GET` | `/v1/lessons/:id`, `/v1/lessons/:id/versions/:version`, `/v1/lessons/search` | Nội dung bài học, lịch sử phiên bản và tìm kiếm toàn cục (`Ctrl+K`). |
| `GET` / `POST` / `PATCH` | `/v1/enrollments`, `/v1/enrollments/:id/preferences` | Đăng ký khóa học và tùy chỉnh ngôn ngữ giải thích/mục tiêu. |
| `GET` / `POST` | `/v1/enrollments/:id/curriculum-upgrade`, `/v1/enrollments/:id/curriculum-upgrade/history` | Kiểm tra và nâng cấp phiên bản giáo trình cho người học. |
| `GET` / `PUT` | `/v1/onboarding/profile`, `/v1/adaptive/preferences` (và alias `/v1/adaptive-preferences`) | Hồ sơ nhập môn và tùy chọn học thích ứng. |
| `GET` / `POST` | `/v1/adaptive/daily-session`, `/v1/adaptive/daily-session/complete`, `/v1/adaptive/mastery`, `/v1/adaptive/signals` | Phiên học thích ứng hằng ngày, đồ thị nắm vững và tín hiệu kỹ năng. |
| `GET` / `POST` | `/v1/recommendations/next`, `/v1/recommendations/feedback` | Gợi ý bài học tiếp theo và phản hồi chất lượng gợi ý. |
| `GET` / `PUT` / `DELETE` | `/v1/notes`, `/v1/notes/:targetKind/:targetId` | Ghi chú học tập cá nhân (có trần `429 NOTES_LIMIT_REACHED`). |
| `GET` / `POST` | `/v1/work`, `/v1/work/history`, `/v1/work/:id/feedback`, `/v1/me/export`, `/v1/streak/freeze` | Bài luyện tự do, xuất dữ liệu cá nhân và đóng băng chuỗi ngày học. |

### Ôn tập FSRS-5, Mistake Clinic, Vault và Pet

| Method | Đường dẫn nội bộ | Mô tả |
|---|---|---|
| `GET` / `POST` | `/v1/review`, `/v1/srs/deck`, `/v1/srs/review`, `/v1/srs/review/undo`, `/v1/srs/cards/mine`, `/v1/srs/cards/:itemId/state` | Hàng đợi ôn tập FSRS-5, chấm thẻ, hoàn tác lượt ôn và đào thẻ từ ngữ cảnh (sentence mining). |
| `GET` / `POST` | `/v1/clinic/mistakes`, `/v1/clinic/mistakes/:id`, `/v1/clinic/mistakes/:id/resolve`, `/v1/clinic/mistakes/bulk-resolve` | Trạm khắc phục lỗi sai và Gói Giải Cứu 3 Phút. |
| `GET` / `PUT` | `/v1/vault`, `/v1/vault/:id`, `/v1/vault/progress`, `/v1/vault/progress/:id`, `/v1/vault/recommendations` | Kho học liệu TaiLieu Vault (xem thêm [vault-api.md](vault-api.md)). |
| `GET` / `POST` | `/v1/pet`, `/v1/pet/adopt`, `/v1/pet/active`, `/v1/pet/feed`, `/v1/pet/activity`, `/v1/pet/missions/claim`, `/v1/pet/collection/adopt`, `/v1/pet/share` | Hệ thống thú cưng học tập, nhiệm vụ và thẻ chia sẻ tiến độ. |

### Placement 4 kỹ năng, Checkpoint, Mock Exam và Admin Giáo trình

| Method | Đường dẫn nội bộ | Mô tả |
|---|---|---|
| `GET` / `POST` / `PUT` | `/v1/placement/capabilities`, `/v1/placement`, `/v1/courses/:id/placement/preparation`, `/v1/courses/:id/placement-access` | Đánh giá đầu vào 4 kỹ năng (xem [placement-four-skills-api.md](placement-four-skills-api.md)). |
| `GET` / `POST` / `PUT` | `/v1/attempts`, `/v1/attempts/active`, `/v1/attempts/:id`, `/v1/attempts/:id/answers`, `/v1/attempts/:id/placement/:section`, `/v1/attempts/:id/placement/evidence`, `/v1/attempts/:id/practice-context/:questionId`, `/v1/attempts/:id/submit`, `/v1/attempts/:id/finish`, `/v1/attempts/:id/cancel`, `/v1/attempts/:id/abandon`, `/v1/attempts/:id/answer-review`, `/v1/attempts/:id/devtools-signal` | Vòng đời lượt làm bài, autosave, nộp bài, chấm điểm và tín hiệu giám sát DevTools. |
| `GET` / `POST` | `/v1/courses/:id/checkpoint/eligibility`, `/v1/courses/:id/checkpoint/attempts`, `/v1/courses/:id/checkpoint/receipts/:requestId` | Kiểm tra điều kiện và cấp lượt thi Checkpoint. |
| `GET` / `POST` / `PUT` | `/v1/mock-exams`, `/v1/mock-exams/:id`, `/v1/mock-exams/:id/attempts`, `/v1/mock-attempts`, `/v1/mock-attempts/:id`, `/v1/mock-attempts/:id/answers`, `/v1/mock-attempts/:id/advance`, `/v1/mock-attempts/:id/submit`, `/v1/mock-attempts/:id/rubric`, `/v1/mock-attempts/:id/devtools-signal` | Thi thử bấm giờ (xem [mock-exam-api.md](mock-exam-api.md)). |
| `POST` | `/v1/content-quality/report` | Người học báo lỗi nội dung học liệu (nhóm `forms`). |
| `GET` / `POST` / `PUT` | `/v1/admin/languages`, `/v1/admin/languages/:code/readiness`, `/v1/admin/languages/:code/publish`, `/v1/admin/courses`, `/v1/admin/courses/:id/releases`, `/v1/admin/courses/:id/releases/validate`, `/v1/admin/courses/:id/releases/rollback`, `/v1/admin/lessons/:id`, `/v1/admin/content-quality`, `/v1/admin/content-quality/:kind/:id/resolve` | Quản trị ngôn ngữ, khóa học, phát hành/rollback phiên bản giáo trình và xử lý báo lỗi học liệu (quyền `editor` / `admin`). |

## 4. Community, Ghép đôi 1:1, WebRTC và Xếp hạng (`apps/community`, qua `/api/v1/*`)

| Method | Đường dẫn nội bộ | Quyền | Mô tả |
|---|---|---|---|
| `GET` / `POST` | `/v1/matchmaking`, `/v1/matchmaking/policy`, `/v1/matchmaking/cancel` | Người học+ | Tham gia hàng đợi ghép đôi 1:1, xem chính sách và hủy ghép (áp dụng anti-churn 3 mức). |
| `GET` / `POST` | `/v1/matches/:id`, `/v1/matches/:id/ready`, `/v1/matches/:id/submit` | Thành viên phòng | Xem trạng thái trận ghép, xác nhận sẵn sàng và nộp kết quả. |
| `GET` / `POST` | `/v1/rooms/:id/messages`, `/v1/rooms/:id/events`, `/v1/rooms/:id/skip`, `/v1/rooms/:id/leave` | Thành viên phòng | Chat trong phòng, nhận sự kiện, đổi bạn luyện (`practice`) hoặc rời phòng. |
| `GET` / `PATCH` / `POST` | `/v1/media/capabilities`, `/v1/media/preferences`, `/v1/media/warning-ack` | Người học+ | Năng lực media, tùy chọn micro/camera và xác nhận cảnh báo an toàn trước khi gọi. |
| `GET` / `POST` | `/v1/rooms/:id/media/session`, `/v1/rooms/:id/media/session/close`, `/v1/rooms/:id/media/signals` | Thành viên phòng | Khởi tạo phiên WebRTC, lấy TURN/ICE, trao đổi SDP/ICE và đóng phiên (xem [media-backend-contract.md](media-backend-contract.md)). |
| `POST` | `/v1/rooms/:id/media/recordings/request`, `/v1/rooms/:id/media/recordings/decision`, `/v1/rooms/:id/media/recordings/start`, `/v1/rooms/:id/media/recordings/stop` | Thành viên phòng | Luồng xin đồng thuận hai chiều trước khi ghi âm/ghi hình trong phòng. |
| `GET` / `PUT` | `/v1/rankings`, `/v1/rankings/insights`, `/v1/rankings/preferences` | Người học+ | Bảng xếp hạng, thống kê và tùy chọn ẩn danh bảng xếp hạng. |
| `GET` / `POST` / `DELETE` | `/v1/blocks`, `/v1/blocks/:id`, `/v1/reports` | Người học+ | Chặn người dùng (tối đa theo `BLOCK_LIMIT_REACHED`) và báo cáo vi phạm (kích hoạt `freezeRoomSafety`). |
| `GET` / `PATCH` / `POST` | `/v1/admin/reports`, `/v1/admin/reports/:id`, `/v1/admin/restrictions` | `admin` | Xem, xử lý báo cáo vi phạm và áp dụng hạn chế tài khoản. |

## 5. Tutor, Trợ lý AI, Luyện nói và Thư viện (`apps/tutor`, qua `/api/v1/*`)

| Method | Đường dẫn nội bộ | Nhóm Shield | Mô tả |
|---|---|---|---|
| `GET` | `/v1/capabilities`, `/v1/tutor/product-help` | `ordinary` | Kiểm tra năng lực AI/STT đang bật và hướng dẫn sử dụng sản phẩm. |
| `POST` | `/v1/tutor/help`, `/v1/tutor/chat` | `ai` | Hỏi trợ lý trong bài học hoặc hội thoại trợ lý toàn cục (qua `FairScheduler`, lọc PII và kiểm trần ngày). |
| `GET` / `DELETE` | `/v1/tutor/history` | `ordinary` | Xem hoặc xóa lịch sử hỏi đáp AI Tutor của tài khoản. |
| `GET` / `POST` / `DELETE` | `/v1/tutor/threads/resolve`, `/v1/tutor/threads/:id` | `ordinary` | Khởi tạo/tìm luồng hội thoại trợ lý, xem chi tiết hoặc xóa thread. |
| `POST` / `GET` | `/v1/tutor/speaking`, `/v1/tutor/speaking/history`, `/v1/tutor/pronunciation` | `media` | Gửi bản thu âm luyện nói/chấm phát âm (`sherpa-onnx` local hoặc hybrid cloud) và xem lịch sử. |
| `GET` / `POST` / `DELETE` | `/v1/library`, `/v1/library/search`, `/v1/library/save`, `/v1/library/:id/download`, `/v1/library/:id` | `heavy` / `ordinary` | Tìm kiếm, lưu, tải về và xóa tài liệu học tập cá nhân (có rate limit `LIBRARY_RATE_LIMITED`). |
