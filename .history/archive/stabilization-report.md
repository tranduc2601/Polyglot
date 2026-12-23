# Kiểm tra và sửa các luồng hiện có — 03/10/2026

Người dùng báo đăng ký bị chặn và validation tiếng Việt khi UI đang English. Mục tiêu là kiểm tra kỹ những chức năng đã triển khai trước bàn giao. Lựa chọn mới: người dùng tự khai tuổi, không xác minh hiện tại; xác minh chỉ phát triển sau thanh toán. Bản nền vẫn có giới hạn nội dung/provider trong [ma trận ra mắt](launch-readiness.md); không phải toàn bộ sản phẩm hoàn chỉnh.

## Các lỗi đã tái hiện và sửa

| Vấn đề | Thay đổi và bằng chứng |
|---|---|
| Đăng ký tại127.0.0.1 bị403 | Gateway cho hai hostname loopback trong dev, đúng protocol và port. Domain lạ/null/sai port vẫn403; production không thêm alias. Service và browser signup regression |
| Lỗi API tiếng Việt trong UI English | Catalog lỗi VI/EN/ZH dùng chung; Accept-Language qua gateway/domain. UI giữ mã lỗi và dịch lúc render; đổi ngôn ngữ đổi cả lỗi đang hiện. Tests cả ba locale |
| Popup validation theo ngôn ngữ trình duyệt | Auth/Settings và các form dùng validation ứng dụng. Test trình duyệt vi-VN + UI English/中文, Tutor rỗng, mật khẩu ngắn và ngày sinh tương lai |
| Thiếu ngày sinh, tài khoản cũ không bổ sung được | Migration identity-003 cộng cột civil date nullable; public signup yêu cầu ngày hợp lệ; Settings chỉnh được. Không suy tuổi từ IP hoặc gán verified. Test leap/future/invalid, tự khai và tài khoản cũ qua reload |
| Lựa chọn học ghi đè trường khác | PATCH chỉ gửi trường thay đổi, SQL cập nhật riêng. Test cập nhật ngôn ngữ giải thích + pinyin đồng thời giữ cả hai và goals, kiểm quyền sở hữu; kiểm cả PGlite và PostgreSQL |
| Đổi UI nhanh rồi reload nhận lựa chọn cũ | Ghi locale theo thứ tự thao tác, giao diện vẫn đổi ngay. Regression trì hoãn lần lưu đầu rồi reload |
| Poll cũ mở lại phòng đã rời | Abort/invalidate poll trước mutation, chỉ commit lượt đọc mới nhất, đóng khi unmount. Browser giữ phản hồi cũ rồi thả sau Leave để kiểm chứng |
| Hủy ranked thất bại khóa nút mãi | AttemptForm giải phóng busy trong finally. Fixture leave503 vẫn cho Submit/Stop retry |
| Search cũ thay kết quả ngôn ngữ mới | Hủy lượt cũ, bỏ kết quả/catch/finally của lượt đã hủy. Browser giữ English rồi cho Chinese trả trước |
| Hủy sau headers bị báo lỗi dịch vụ | Giữ AbortError cả lúc đọc JSON. Regression bằng HTTP stream thật, abort giữa body; không giả JSON response |
| Chọn ngôn ngữ phòng khó xác định bằng nhãn | Accessible name rõ cho select; browser chọn Trung qua label và chạy trọn luồng phòng |
| Thi Trung yêu cầu đáp án Anh | Bộ câu hỏi ranked Trung riêng, snapshot chung, không answer/feedback trong API. Unit + hai browser tài khoản hoàn thành cùng đề, khác UI, server chấm100/0 |
| Speech unavailable bị mất thông báo | Hiển thị capability unavailable khi không có provider; lỗi tải có Alert theo locale. Không mô phỏng chấm phát âm |

Reviewer độc lập đọc mã và tái hiện bốn lỗi Important về preferences/poll/cancel/search, cùng vấn đề form và DOB cũ. Tác giả sửa và chạy regressions; chưa có một lượt reviewer approval sau sửa. Không phát hiện auth bypass trong phạm vi review này.

## Kiểm chứng

- Service/API regressions:39tests, bao gồm HTTP stream cancellation, real SQL, origin/auth/roles, deadline/idempotency, placement/progress, tutor/library và ownership.
- TypeScript typecheck và web build pass; Docker rebuilt từ mã cuối.
- PostgreSQL scratch schema:12enqueue→1ticket;12placementissue→1attempt;12submit→1activity/credit; concurrent leave/block/submit→2rankedresults; independent preferences giữ cả hai; course question identity/retired IDs được bảo vệ. Script chỉ xóa schema scratch đã xác minh.
- Full browser suite19/19 tại127.0.0.1:5173 và localhost:8088: signup VI/EN/ZH, duplicate email, self-declared DOB, login/logout, legacy DOB, validation, học/đầu vào/history/draft/deadline, admin, drawing/librarydownload, privacy/mic cleanup, chat/report/block, ranked và response ordering. Bốn ca request-order dùng API fixtures để điều khiển race; các workflow chính dùng API/SQL thật. Không gọi AI/speech trả phí.
- Docker images rebuilt từ mã mới, bảy containers chạy và nămAPI healthy. PostgreSQL dùng volume cũ; có backup identity trước migration. Không xóa/reset dữ liệu người dùng hoặc commit credentials/backups.

Các regression quan trọng được chạy RED trước sửa rồi GREEN. Có lỗi ở lượt kiểm chứng trung gian: full browser đầu làm Vite Windows thoát3221226505 khi chạy đồng thời với PGlite; lượt sau phòng test mắc label exact và đã sửa. Kết quả thất bại không được tính là pass.

## Cách chạy và giới hạn thực tế

Trong terminal PowerShell của Antigravity, tạiD:\Desktop\t-i-2\outputs\polyglot-platform:

```powershell
docker compose --env-file .env -f infra/compose.yaml up -d
npm run dev -- --postgres
```

Mở http://localhost:5173, Ctrl+C để dừng. Không mở runner thứ hai trên cùng port. Docker toàn bộ ứng dụng ở http://localhost:8088; hướng dẫn đầy đủ tại[IDE guide](ide-guide.md).

Sau kiểm chứng, runner native do Codex tạo đã dừng để bạn khởi chạy tại terminal IDE; bản Docker8088 giữ chạy. Ảnh mobile auth cập nhật theo thông báo tự khai tuổi; các ảnh workflow cũ giữ nguyên, không coi ảnh là thay thế cho kết quả E2E.

Vite native crash đã quan sát dưới áp lực kiểm chứng đồng thời chưa có root cause; default browser workers2/CI1, service workers2 giảm áp lực máy. Không tuyên bố đã sửa bug native hoặc đạt tải production. Core workflows được kiểm chứng theo các ca trên, không phải bảo đảm phần mềm không còn mọi bug.

Giáo trình vẫn7bài khởi đầu, placement đọc/gõ chưa adaptive toàn kỹ năng, speech/cloud AI chưa benchmark thật; video/CC/dịch realtime, thanh toán, xác minh tuổi sau thanh toán và production vận hành chưa hoàn thành. Các phần này có trạng thái rõ trong ma trận, không được tính vào kết quả “luồng đã chạy đúng”.
