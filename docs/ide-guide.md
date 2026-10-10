# Mở và chạy Polyglot trong IntelliJ IDEA hoặc Antigravity

Hướng dẫn cho Windows/PowerShell, cập nhật 03/10/2026. Máy hiện tại có IntelliJ IDEA 2026.1.2, Node 24.16.0, npm 11.13.0 và Docker Desktop; người dùng đang dùng Antigravity. Đã chạy và kiểm tra native PostgreSQL tại5173 và Docker tại8088 từ terminal Codex. Chưa thao tác GUI hoặc khởi chạy từ terminal IDE của người dùng.

## 1. Mở đúng thư mục

Trong **Antigravity**, chọn File → Open Folder → `D:\Desktop\t-i-2\outputs\polyglot-platform`, rồi Terminal → New Terminal → PowerShell. Với dữ liệu PostgreSQL hiện có, mở Docker Desktop và chạy từng dòng:

```powershell
cd "D:\Desktop\t-i-2\outputs\polyglot-platform"
docker compose --env-file .env -f infra/compose.yaml up -d
npm.cmd run dev -- --postgres
```

Mở http://localhost:5173; giữ terminal đang chạy, Ctrl+C để dừng. `npm.cmd` dùng trực tiếp trên PowerShell để tránh chính sách chặn npm.ps1. Repo hiện đã có dependencies; khi cài mới hoặc package-lock thay đổi, chạy `npm.cmd ci` trước lệnh dev. Frontend tự cập nhật; sửa backend cần dừng và khởi chạy runner lại. Nếu port đang có runner, dùng terminal của runner đó để Ctrl+C trước khi mở bản mới.

Mở IntelliJ → File → Open → chọn `D:\Desktop\t-i-2\outputs\polyglot-platform`. Chờ IDE lập chỉ mục. Thư mục mở phải có `package.json`, `apps`, `packages`, `scripts` và `infra`.

Đây là Node.js/TypeScript + React. Runtime chạy ứng dụng là Node.js; không cần tạo Maven/Gradle project hoặc chọn Java main class. IDE dùng để đọc/sửa code, chạy lệnh và xem log. Runner `scripts/dev.mjs` khởi động các API và web thay bạn.

Mở Terminal bằng View → Tool Windows → Terminal hoặc Alt+F12. Chọn shell PowerShell. Nếu terminal mở sai thư mục, chạy:

```powershell
Set-Location 'D:\Desktop\t-i-2\outputs\polyglot-platform'
```

Nguồn thao tác IDE: [Terminal của IntelliJ](https://www.jetbrains.com/help/idea/terminal-emulator.html).

## 2. Chạy để xem ứng dụng: Docker

Mở Docker Desktop, chờ engine sẵn sàng. Tại terminal IDE chạy:

```powershell
docker compose --env-file .env -f infra/compose.yaml -f infra/compose.app.yaml up -d --build
```

Mở http://localhost:8088. Terminal có thể trả về sau khi containers khởi động; kiểm tra trạng thái và log nếu web chưa sẵn sàng:

```powershell
docker compose --env-file .env -f infra/compose.yaml -f infra/compose.app.yaml ps
docker compose --env-file .env -f infra/compose.yaml -f infra/compose.app.yaml logs --tail 80 gateway
```

Sau khi sửa code, chạy lại lệnh `up -d --build` để cập nhật Docker. Khi muốn dừng stack và giữ dữ liệu:

```powershell
docker compose --env-file .env -f infra/compose.yaml -f infra/compose.app.yaml stop
```

PostgreSQL lưu dữ liệu trong Docker volume. Không dùng `down -v` khi muốn giữ tài khoản/tiến độ: tùy chọn `-v` xóa volume.

## 3. Chạy để sửa code: Node trên máy + PostgreSQL Docker

Dùng cách này để tiếp tục với tài khoản và tiến độ PostgreSQL đã có. Mở Docker Desktop trước. Dừng sáu containers ứng dụng, giữ database, rồi chạy runner native. Các lệnh chạy lần lượt trong PowerShell tại root repo:

```powershell
docker compose --env-file .env -f infra/compose.yaml -f infra/compose.app.yaml stop identity learning community tutor gateway web
docker compose --env-file .env -f infra/compose.yaml -f infra/compose.app.yaml up -d postgres
npm run dev -- --postgres
```

Mở http://localhost:5173. Terminal này phải giữ mở; Ctrl+C dừng runner. Chờ log `identity`, `learning`, `community`, `tutor` và `gateway` ready. Trạng thái API nằm tại http://localhost:4100/api/v1/status; các dịch vụ phải có giá trị `ready`. Nếu bất kỳ dịch vụ nào báo lỗi, đọc log tương ứng thay vì bỏ qua.

Máy này đã có `node_modules` và `.env`. Với checkout mới hoặc khi dependencies thay đổi, chạy `npm ci` trước runner. Nếu PowerShell chặn `npm.ps1`, dùng `npm.cmd ci` / `npm.cmd run dev -- --postgres`; không cần nới execution policy để chạy dự án.

Vite cập nhật giao diện khi sửa/lưu file trong `apps/web/src`. API runner hiện chưa có chế độ tự restart khi code backend thay đổi: Ctrl+C rồi chạy lại `npm run dev -- --postgres` sau khi sửa API hoặc runtime.

Khi quay lại bản Docker, dừng runner bằng Ctrl+C trước rồi chạy lệnh Docker ở mục 2. Bản Docker dùng cổng 8088; bản phát triển dùng 5173. Cookie đăng nhập cùng hostname có thể được chia sẻ giữa các cổng; nếu đổi chế độ, đăng nhập lại khi cần.

Nếu Docker chưa khởi động được và muốn chạy bản local với PGlite, dùng PowerShell:

```powershell
Set-Location 'D:\Desktop\t-i-2\outputs\polyglot-platform'
npm.cmd run dev
```

Mở http://localhost:5173. Khi không cấu hình URL database riêng trong môi trường,
`npm run dev` không có `--postgres` dùng bộ PGlite trong `.data`, khác bộ PostgreSQL
hiện có. Không thấy tài khoản PostgreSQL ở chế độ này không có nghĩa là mất dữ liệu;
không tự chuyển tài khoản giữa hai bộ. Nếu đang có runner, dừng chính runner đó
bằng Ctrl+C trước, không mở hai bản trên cùng dữ liệu PGlite. Các cập nhật giáo
trình được seed khi API khởi động; cần chạy lại runner sau khi đổi code backend.

## 4. Tạo nút Run nếu IntelliJ hỗ trợ npm

Run → Edit Configurations → dấu + → npm. Thiết lập:

| Trường | Giá trị |
|---|---|
| Name | Polyglot — Dev PostgreSQL |
| package.json | `D:\Desktop\t-i-2\outputs\polyglot-platform\package.json` |
| Command | `run` / `run-script` |
| Scripts | `dev` |
| Arguments | `-- --postgres` |
| Node runtime | `D:\NodeJS\node.exe` |
| Package manager | npm đang cài trên máy |

Apply → OK. Lệnh trong Run console cần tương đương `npm run dev -- --postgres`; log mỗi domain cần báo `(postgres)`. Sau hai lệnh chuẩn bị Docker ở mục 3, chọn cấu hình này và bấm Run. Đây là cách chạy cùng runner với terminal, không tự cấu hình breakpoint cho từng API con. Không chạy thêm runner terminal trong lúc cấu hình này đang chạy.

Hỗ trợ Node.js/debug chuyên dụng của IntelliJ cần plugin và Ultimate subscription theo [tài liệu JetBrains](https://www.jetbrains.com/help/idea/running-and-debugging-node-js.html). Chưa kiểm tra entitlement/plugin trong IDE trên máy này. Nếu menu npm không có, terminal ở mục 2/3 vẫn dùng được. Không cần mua gì để làm theo hướng dẫn terminal. [Các trường của cấu hình npm](https://www.jetbrains.com/help/idea/run-debug-configuration-npm.html).

## 5. Đọc code ở đâu?

| Thư mục/file | Vai trò |
|---|---|
| `apps/web/src` | Giao diện React |
| `apps/gateway` | Cổng API cho web |
| `apps/identity` | Tài khoản, phiên đăng nhập, quyền |
| `apps/learning` | Khóa học, bài học, đầu vào, tiến độ |
| `apps/community` | Luyện cùng, ghép trận, bảng xếp hạng |
| `apps/tutor` | Trợ giúp học tập, tích hợp AI, thư viện |
| `packages` | Contracts và runtime dùng chung |
| `infra` | Docker, PostgreSQL và cấu hình chạy |
| `scripts/dev.mjs` | Khởi động/dừng các tiến trình phát triển |

Có thể bắt đầu bằng thay đổi nhỏ trong giao diện, lưu file và xem tại 5173. Dùng terminal thứ hai để kiểm tra code:

```powershell
npm run typecheck
npm test
```

Nếu cổng 5173 hoặc 4100–4104 đã bị chiếm, tìm cửa sổ runner cũ của chính dự án và dừng bằng Ctrl+C. Không tắt hàng loạt các tiến trình Node của máy. `.env` và `.data/admin-<UUID>.txt` chứa thông tin local riêng, không đưa lên Git. Xem [README](../README.md) cho quản trị và [operations](operations.md) cho vận hành/khôi phục.
