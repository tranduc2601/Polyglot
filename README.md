# Polyglot — nền tảng học ngoại ngữ

5 tiến trình API riêng, PostgreSQL theo domain và web React với giao diện Việt/Anh/Trung. Phần lõi hiện có 15 khóa mới/162 bài: Anh A1–C2 và Trung1–9, cộng 7 bài cũ được bảo toàn. Mỗi bài mới có mục tiêu, bài đọc, giải thích đa ngôn ngữ, ví dụ, câu hỏi, luyện viết/nói, mẫu và rubric tự kiểm tra. Có đầu vào/gợi ý học, lịch sử riêng, Pinyin→Hanzi bằng Space và hoạt họa nét chữ thật. Trung1–3 đã phát hành bản dịch đầy đủ ở version2 qua nâng cấp bảo toàn dữ liệu.

Đủ3.267 audio đã được verify với source/settings/checksum/WAV, phát qua giao diện thật23/23 và build ổn định. Bộ source sau review đạt118/118; các lỗi reviewer phát hiện đã sửa và kiểm tra lại. Xem [bàn giao phần lõi](docs/learning-core-delivery.md), [bằng chứng](docs/learning-core-report.md) và [đối chiếu yêu cầu](docs/learning-core-completion-audit.md). AI cloud/chấm phát âm, video/CC/dịch và xác minh tuổi vẫn thuộc phạm vi sản phẩm cần tích hợp/benchmark; không được suy thành đã ra mắt toàn nền tảng.

- [Báo cáo bàn giao và sửa review](docs/delivery-report.md)
- [Kiểm tra và sửa các luồng hiện có ngày03/10](docs/stabilization-report.md)
- [Kiến trúc và các quyết định](docs/architecture.md)
- [Kế hoạch thực hiện](docs/implementation-plan.md)
- [Bằng chứng và tiến độ](docs/progress.md)
- [Phạm vi và chất lượng giáo trình](docs/curriculum/core-coverage.md)
- [Âm thanh mẫu local](docs/local-audio.md), [nét chữ](docs/handwriting-practice.md), [Pinyin](docs/pinyin-input.md)
- [Ma trận yêu cầu và điều kiện ra mắt](docs/launch-readiness.md)
- [Vận hành, phục hồi và tích hợp](docs/operations.md)
- [Mở và chạy trong IntelliJ IDEA hoặc Antigravity](docs/ide-guide.md)
- [Đợt cải tiến trải nghiệm đang triển khai](docs/learner-experience-delivery.md), [ma trận kiểm chứng hiện tại](docs/learner-experience-audit.md)

## Chạy nhanh trên Windows

PowerShell, tại thư mục repo này; Node 24+.

```powershell
npm.cmd ci
npm.cmd run dev
```

Mở `http://localhost:5173`. Khi không cấu hình các URL database trong môi trường, mỗi service có PGlite riêng trong `.data/`; dữ liệu giữ qua khởi động lại và cách này không cần Docker. Đây là bộ dữ liệu riêng với PostgreSQL. Runner tự tạo `.env` với secret ngẫu nhiên, không commit. Không chạy nhiều bản PGlite trên cùng thư mục. Nhấn Ctrl+C để dừng các tiến trình do runner tạo.

## PostgreSQL local

Sau lần chạy đầu đã tạo `.env`, dừng runner rồi dùng Docker Desktop:

```powershell
docker compose --env-file .env -f infra/compose.yaml up -d
npm run dev -- --postgres
```

PostgreSQL bind `127.0.0.1:5448`. Các database `identity`, `learning`, `community`, `tutor` có role chủ sở hữu riêng. Password local dùng chung để tiện khởi động; production phải tách credentials và secret quản lý riêng.

## Quản trị

Đăng ký web chỉ tạo learner. Máy hiện tại đã tạo admin@polyglot.local cho DB PostgreSQL local; file mật khẩu nằm trong .data/admin-<UUID>.txt, không commit. Nếu tài khoản đã tồn tại, CLI không tự ghi đè mật khẩu hoặc nâng quyền tài khoản khác. CLI dành cho người có quyền truy cập máy tạo **tài khoản mới**:

```powershell
npm run admin:create -- --email=admin@polyglot.local --postgres
```

Mật khẩu ngẫu nhiên lưu trong `.data/admin-<UUID>.txt`, không in ra terminal hoặc commit. Đăng nhập tài khoản này để mở Quản trị. Chuyển mật khẩu sang nơi lưu riêng rồi xóa file credential. Với PGlite, bỏ `--postgres` và dừng identity trước khi chạy CLI.

## Docker toàn bộ ứng dụng

```powershell
docker compose --env-file .env -f infra/compose.yaml -f infra/compose.app.yaml up -d --build
```

Mở `http://localhost:8088`. Chỉ web và PostgreSQL local có host port; các API trong mạng Docker. Đây là cấu hình local HTTP. Trước production cần HTTPS, `NODE_ENV=production`, đúng `WEB_ORIGIN`, cookie Secure và hoàn thành các cổng kiểm chứng trong ma trận ra mắt. Không dùng cấu hình local làm chứng nhận an toàn production.

## Kiểm chứng

```powershell
npm test
npm run typecheck
npm run build
npm run db:check
npm run test:e2e
```

`db:check` cần PostgreSQL local, tạo schema scratch trong database `polyglot_test`, kiểm tra concurrent queue/submit rồi xóa riêng schema đó. E2E cần Chromium của Playwright hoặc `E2E_BROWSER_PATH` trỏ đến browser Chromium phù hợp. Trong môi trường này bản Brave đã được kiểm tra; không dùng profile/tab đang mở của người dùng.

```powershell
$env:E2E_BROWSER_PATH='C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'
npm run test:e2e
```

## Quy tắc dữ liệu

Người dùng hiện tự khai ngày sinh khi đăng ký; tài khoản cũ có thể bổ sung từ Thiết lập. Xác minh tuổi sẽ phát triển sau thanh toán theo lựa chọn ngày03/10. Ngày sinh không nâng trạng thái xác minh. Lỗi và validation hiển thị theo locale giao diện, tách khỏi ngôn ngữ môn học.

UI locale, ngôn ngữ giải thích, môn học và enrollment độc lập. Server phát/chấm đề theo snapshot phiên bản và thời hạn server; nộp lặp chỉ ghi side effect một lần. Kết quả viết tay hình học và trò chơi cục bộ không được dùng làm điểm xếp hạng hay kết luận năng lực. Xác minh tuổi chưa được thực hiện; camera/mic/recording mặc định tắt và chưa kết nối nhà cung cấp media. Report không tự tạo ban vĩnh viễn hay khóa tất cả người cùng IP.

Mỗi service có migration cộng thêm, checksum và khóa migration. Không sửa migration đã áp dụng. Các bài seed không ghi đè nội dung đã sửa. `docs/progress.md` là bản ghi triển khai ngắn để tiếp tục công việc; bản ghi yêu cầu gốc nằm ở thư mục outputs bên ngoài repo.
