---
status: active
owner: devex
last_verified: 2026-12-19
---

# Hướng dẫn bắt đầu (Getting Started)

Tài liệu này hướng dẫn dựng môi trường phát triển cục bộ cho Polyglot Platform từ đầu trên Windows PowerShell (tương thích tương tự trên Linux/macOS khi bỏ hậu tố `.cmd`).

## 1. Yêu cầu môi trường

1. Node.js `>= 24.0.0` (kiểm tra bằng `node -v`). Dự án sử dụng `loadEnvFile` và các API chuẩn của Node 24.
2. `npm` đi kèm Node 24.
3. Git đã cấu hình hook của repo để chạy kiểm tra tự động trước khi commit.
4. Tùy chọn: Docker Desktop (chỉ cần khi chạy PostgreSQL 18 hoặc chạy toàn bộ stack bằng container).
5. Tùy chọn: Python 3.12+ (chỉ cần khi dựng lại audio hoặc chạy nhận dạng giọng nói STT cục bộ; trên Windows x64 script `audio:prepare` có thể tự tải bộ Python nhúng vào `.data/tools/audio-python`).

## 2. Cài đặt nhanh trong 4 bước (Chế độ PGlite, không cần Docker)

Chế độ mặc định dùng PGlite (`@electric-sql/pglite`), lưu toàn bộ 4 cơ sở dữ liệu domain trực tiếp trong thư mục `.data/` cục bộ.

```powershell
Set-Location '<repo-root>'
npm ci
git config core.hooksPath .githooks
npm run assets:sync
npm run dev
```

Chi tiết những gì xảy ra khi chạy `npm run dev`:
1. `scripts/dev-preflight.ts` kiểm tra các cổng `4100` (gateway), `4101` (identity), `4102` (learning), `4103` (community), `4104` (tutor) và `5173` (web). Nếu toàn bộ dịch vụ của Polyglot đang chạy sẵn, lệnh sẽ tái sử dụng phiên hiện tại thay vì mở thêm một tiến trình trùng lặp.
2. Nếu chưa có `INTERNAL_SECRET` hoặc `LOCAL_DB_PASSWORD` (và 4 mật khẩu role `*_DB_PASSWORD`), `scripts/dev.mjs` tự tạo chuỗi ngẫu nhiên và ghi bổ sung vào `.env`.
3. Hệ thống khởi động 4 service domain trước, đợi `/health/ready` trả về OK, sau đó mới khởi động `gateway` và Vite dev server tại `http://localhost:5173`.

Các cờ tùy chọn hữu ích cho `npm run dev`:
- Chỉ chạy backend không bật Vite web: `npm run dev -- --no-web`
- Chỉ chạy một số service cụ thể: `npm run dev -- --services=identity,learning`
- Chạy cùng PostgreSQL 18 Docker thay cho PGlite: `npm run dev -- --postgres`

## 3. So sánh PGlite và PostgreSQL 18

| Tiêu chí | PGlite (mặc định local) | PostgreSQL 18 (Docker) |
|---|---|---|
| Cách khởi chạy | `npm run dev` | `docker compose --env-file .env -f infra/compose.yaml up -d` rồi `npm run dev -- --postgres` |
| Nơi lưu dữ liệu | Thư mục cục bộ `.data/` | Volume Docker `postgres_data` trên cổng `5448` |
| Phù hợp cho | Phát triển tính năng nhanh, chạy trên máy ít RAM | Kiểm thử migration thật, index concurrent, replication, backup/restore |
| Giới hạn chính | Tuyệt đối không chạy 2 tiến trình ghi cùng lúc vào `.data/` | Cần Docker Desktop đang chạy |

Tạo tài khoản quản trị viên đầu tiên (đăng ký qua giao diện web luôn tạo quyền người học):

```powershell
npm run admin:create -- --email=admin@polyglot.local
# Thêm cờ --postgres nếu đang dùng PostgreSQL 18 Docker
npm run admin:create -- --email=admin@polyglot.local --postgres
```

## 4. Chạy trên mạng LAN để test bằng điện thoại (`dev:lan`)

`scripts/dev-lan.ts` mở bản HTTPS cục bộ trên IP mạng nội bộ (192.168.x.x, 10.x.x.x hoặc 172.16-31.x.x) để trình duyệt điện thoại cấp quyền micro và camera cho bài luyện nói và WebRTC.

1. Chạy backend trước bằng `npm run dev` (cổng `4100` phải đang mở).
2. Mở terminal thứ hai và chạy:

```powershell
npm run dev:lan
# Hoặc chỉ định rõ IP LAN nếu máy có nhiều card mạng:
npm run dev:lan -- 192.168.1.50
```

3. Trên điện thoại cùng Wi-Fi, mở link tải chứng chỉ `http://<LAN_IP>:5444/polyglot-local-qa.cer`, cài đặt và tin cậy chứng chỉ cục bộ.
4. Truy cập ứng dụng tại `https://<LAN_IP>:5443`.

Lưu ý: `dev:lan` từ chối địa chỉ VPN hoặc IP công cộng và không chỉnh sửa firewall hay trust store của Windows.

## 5. Chuẩn bị tài nguyên học liệu (Assets, Nét chữ, Audio, Speech)

Phần lớn trường hợp chỉ cần chạy `npm run assets:sync` (tải sẵn khoảng 329 MiB gồm Vault, Testbank, Opus `.ogg` và MFA JSON từ GitHub Release). Chỉ chạy các lệnh dưới đây khi cần dựng lại dữ liệu từ nguồn:

1. `npm run prepare:strokes`: biên dịch dữ liệu nét chữ Hán từ `node_modules/hanzi-writer-data` thành các shard JSON tại `apps/web/public/strokes/`.
2. `npm run audio:prepare`: kiểm tra hoặc tự tải bộ Python 3.12.8 nhúng kèm `sherpa-onnx`, `numpy`, `onnx`, `onnxruntime`, `rapidfuzz` vào `.data/tools/audio-python` (có kiểm SHA-256) và chuẩn bị manifest âm thanh. Dùng `npm run audio:verify` để kiểm tra ở chế độ offline mà không tải lại.
3. `npm run speech:prepare`: cài các gói Python cần thiết cho nhận dạng giọng nói cục bộ (`sherpa-onnx`, `numpy`, `opencc-python-reimplemented`) và tải mô hình Whisper-base INT8 + Silero VAD đã ghim mã băm SHA-256. Cần chạy `audio:prepare` trước hoặc đặt biến `SPEECH_PYTHON`.

## 6. Tránh lỗi khóa `.data/` với PGlite

PGlite hoạt động theo cơ chế file-based single-writer. Nếu có 2 tiến trình cùng mở thư mục `.data/` cùng lúc (ví dụ vừa mở `npm run dev` vừa chạy `npm test` hoặc `db:check` dùng PGlite), cơ sở dữ liệu có thể bị khóa hoặc hỏng trạng thái.

Quy tắc an toàn:
1. Chỉ chạy một tiến trình ghi duy nhất vào `.data/` tại một thời điểm.
2. Dừng `npm run dev` trước khi chạy các lệnh CLI tác động trực tiếp lên PGlite (`db:check`, `admin:create` không có `--postgres`). *(Lưu ý: `npm run db:migrate` và `npm run db:migrations:status` chỉ là công cụ đọc sổ cái trên PostgreSQL 18, không hỗ trợ PGlite và không chạm vào `.data/`.)*
3. Nếu `npm run dev` báo lỗi `Ports 4100, ... are already in use`, kiểm tra tiến trình Node cũ đang chạy nền thay vì ép mở thêm tiến trình mới.
4. Khi cần chạy nhiều tiến trình đồng thời (dev server + test tích hợp + worker), chuyển sang PostgreSQL 18 bằng `npm run dev -- --postgres`.

## 7. Kiểm tra trước khi commit

Mọi thay đổi trong `outputs/polyglot-platform/` cần vượt qua 2 lệnh sau trước khi commit hoặc mở PR:

```powershell
npm run verify
npm run test:ci
```

`npm run verify` chạy tuần tự: `guardrails` -> `docs:check` -> `audit:security` -> `typecheck` -> `build:server` -> `build`.

## Tài liệu liên quan

- [Biến môi trường](env-variables.md)
- [Hướng dẫn IDE và Docker](ide-guide.md)
- [Thuật ngữ dự án](glossary.md)
- [Mục lục tài liệu](../README.md)
