---
status: active
owner: devex
last_verified: 2026-12-19
---

# Thuật ngữ dự án (Glossary)

Bảng thuật ngữ này thống nhất cách hiểu cho các khái niệm kiến trúc, sản phẩm và quy trình phát triển dùng xuyên suốt trong mã nguồn và tài liệu của Polyglot Platform.

## 1. Hệ thống ngôn ngữ và trình bày

| Thuật ngữ | Giải thích |
|---|---|
| System Languages (`vi`, `en`, `zh`) | 3 ngôn ngữ hệ thống của nền tảng: Tiếng Việt, Tiếng Anh và Tiếng Trung. |
| UI Locale / Explanation Locale / Course Language | 3 trục ngôn ngữ hoàn toàn độc lập: ngôn ngữ giao diện hiển thị (UI), ngôn ngữ dùng để giải thích bài học (Explanation) và ngôn ngữ người dùng đang học (Course). |
| Basic vs Cinematic3D | 2 chế độ trình bày giao diện: **Basic** dùng CSS thuần, nhẹ và tối ưu cho máy cấu hình thấp; **Cinematic3D** dựng cảnh 3D bằng Three.js. Cả hai độc lập hoàn toàn với chế độ màu Sáng / Tối / Theo hệ thống. |
| Icon-First, Zero-Text-Bloat | Quy chuẩn UI của `apps/web`: ưu tiên nút chỉ có icon (`<AppIcon />` hoặc `@phosphor-icons/react`) cho các hành động quen thuộc, bỏ nhãn chữ thừa nhưng luôn giữ `aria-label` và `title` đa ngữ cho truy cập bàn phím và trình đọc màn hình. |

## 2. Học tập, ôn tập và luyện kỹ năng

| Thuật ngữ | Giải thích |
|---|---|
| TaiLieu Vault (Vault) | Kho học liệu chuyên sâu được biên dịch từ nguồn `TaiLieu/` để hiển thị an toàn trong ứng dụng (`SafeMarkdown`) và phục vụ tra cứu nhanh hoặc ngữ cảnh cho trợ lý học tập. |
| Zone C | Vùng dữ liệu nguồn học liệu và ngân hàng đề được bảo vệ (`TaiLieu/` ngoài repo chính). Quy ước là chỉ đọc (read-only), không tự ý chỉnh sửa hoặc xóa trừ khi có yêu cầu rõ ràng. |
| FSRS-5 (`fsrs-lite-v1`) | Thuật toán lặp lại ngắt quãng (Spaced Repetition System, SRS) thế hệ mới dùng trong `apps/learning/srs.ts` để tính lịch ôn thẻ từ vựng và mẫu câu, có tương thích ngược với dữ liệu lịch sử `fsrs-lite-v1`. |
| Mistake Clinic (Trạm khắc phục lỗi sai) | Phân hệ trong `apps/learning/mistake-clinic.ts` gom các lỗi người học hay mắc và tạo bài luyện tập trung, kèm **Gói Giải Cứu 3 Phút** (micro-drill) để sửa lỗi nhanh. |
| Placement 4 kỹ năng | Bài đánh giá năng lực đầu vào bao phủ đủ 4 kỹ năng nghe, nói, đọc, viết (`apps/learning`), giúp xếp đúng cấp độ giáo trình ngay từ lần học đầu tiên. |
| Checkpoint | Bài kiểm tra mốc nằm giữa hoặc cuối các chặng của khóa học để xác nhận người học đã nắm vững kiến thức trước khi mở khóa chặng tiếp theo. |
| Exam Readiness Predictor | Công cụ ước lượng mức độ sẵn sàng đi thi dựa trên lịch sử làm bài thử và độ ổn định kiến thức (chỉ mang tính tham khảo tự học, `certifiedExamScore: false`). |
| MFA (Montreal Forced Aligner) | Dữ liệu căn chỉnh mốc thời gian chính xác đến từng từ (word-level timestamps) dạng JSON, dùng cho tính năng cắt đoạn nghe chép chính tả (Interactive Dictation Studio) và phân tích nhịp nói. |
| YIN Pitch & Pacing | Thuật toán phân tích cao độ giọng nói và nhịp đọc cục bộ cho bài luyện nói nhại (shadowing), đặc biệt hữu ích với thanh điệu tiếng Trung (`certifiedPronunciationGrade: false`). |
| Hanzi Writer & Stroke Shards | Thư viện `hanzi-writer` kết hợp dữ liệu nét chữ được chia nhỏ (sharded JSON tại `apps/web/public/strokes/`) để luyện viết tay chữ Hán tách biệt hoàn toàn với kỹ năng gõ phím Pinyin. |

## 3. Cộng đồng và trợ lý AI

| Thuật ngữ | Giải thích |
|---|---|
| Bilingual Cue Cards | Thẻ gợi ý hội thoại song ngữ (Icebreaker, Daily, Debate) xuất hiện trong phòng luyện nói 1:1 kèm đồng hồ hẹn giờ đổi vai 3 phút. |
| Anti-Churn (`apps/community/anti-churn.ts`) | Bộ quy tắc ngăn người dùng hủy ghép đôi liên tục hoặc thoát phòng đột ngột gây gián đoạn trải nghiệm luyện nói 1:1. |
| ICE `relay` Policy | Cấu hình WebRTC ép toàn bộ lưu lượng âm thanh/video đi qua máy chủ TURN trung gian thay vì kết nối ngang hàng trực tiếp, nhằm che giấu địa chỉ IP thật giữa hai người học. |
| PII Scrubbing (`scrubPiiForExternalAi`) | Bước lọc tự động xóa email, số điện thoại, đường dẫn cục bộ và token bí mật khỏi prompt trước khi gửi dữ liệu sang nhà cung cấp AI bên ngoài như Groq hoặc Gemini. |

## 4. Kiến trúc, lưu trữ và quy trình vận hành

| Thuật ngữ | Giải thích |
|---|---|
| PGlite (`@electric-sql/pglite`) | Phiên bản PostgreSQL chạy trực tiếp trong tiến trình Node.js/WASM và lưu dữ liệu xuống thư mục `.data/`. Giúp chạy local không cần Docker nhưng chỉ cho phép một tiến trình ghi tại một thời điểm. |
| Gateway Security Shield | Lớp bảo vệ tại `apps/gateway/shield.ts` gồm rate limit theo IP/token/tài khoản, kiểm tra CSP hash, chặn path traversal và giới hạn kích thước payload. |
| `x-internal-key` | Header chứa `INTERNAL_SECRET` dùng để xác thực các gọi nội bộ nhạy cảm (so sánh thời gian hằng) như `/metrics` và `/v1/auth/logout`. |
| `age_assurance = "verified"` | Trạng thái xác minh độ tuổi trong `apps/identity`: khi đã xác minh, ngày sinh bị khóa cứng (mọi yêu cầu sửa trả về `409 BIRTH_DATE_LOCKED`) và ghi vết vào `account_audit`. |
| Penthouse Workspace | Bố cục thư mục ngoài repo (`<workspace-root>/`): giữ mã nguồn Git sạch bên trong `outputs/polyglot-platform/`, tách riêng sổ theo dõi (`task_plan.md`, `findings.md`, `progress.md`), `TaiLieu/` và `polyglot-workspace/` ra bên ngoài. |
| Locked Baseline (`agent-bridge/locked-manifest.txt`) | Danh sách các đường dẫn mốc đã khóa ở cấp workspace để ngăn chỉnh sửa hoặc xóa nhầm dữ liệu kiểm chứng lịch sử. |
