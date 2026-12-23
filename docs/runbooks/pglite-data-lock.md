---
status: active
owner: platform-ops
last_verified: 2026-12-19
---

# Runbook: Xử lý lỗi khóa `.data/` và kẹt cổng với PGlite

## 1. Dấu hiệu nhận biết

- `npm run dev` dừng ngay với thông báo từ `scripts/dev-preflight.ts`:
  `Ports 4100, 4101, ... are already in use. Check the existing app before starting another instance.`
- Một trong 4 service domain (`identity`, `learning`, `community`, `tutor`) crash hoặc treo lúc khởi động khi mở thư mục `.data/` bằng `@electric-sql/pglite` (lỗi lock file, `EBUSY`, `EPERM` hoặc lỗi khởi tạo WASM DB).
- Các lệnh CLI chạm vào PGlite (`db:check`, `admin:create` không có `--postgres`) treo vô hạn hoặc báo lỗi đọc/ghi `.data/` trong lúc `npm run dev` đang chạy nền.

## 2. Nguyên nhân phổ biến

PGlite là cơ sở dữ liệu nhúng theo mô hình **single-writer** trên hệ thống tệp cục bộ. Khi có từ 2 tiến trình Node.js trở lên cùng truy cập `.data/` (ví dụ: một cửa sổ `npm run dev` cũ chưa tắt hẳn, hoặc chạy `npm test` / `db:check` song song với `npm run dev`), tiến trình thứ hai sẽ bị chặn khóa hoặc làm lệch trạng thái file WAL của PGlite. *(Lưu ý: `db:migrate` và `db:migrations:status` chỉ là công cụ đọc sổ cái trên PostgreSQL 18, không hỗ trợ PGlite.)*

## 3. Chẩn đoán nhanh (Windows PowerShell)

1. Kiểm tra các tiến trình đang giữ cổng `4100` đến `4104` và `5173`:

```powershell
Get-NetTCPConnection -LocalPort 4100,4101,4102,4103,4104,5173 -ErrorAction SilentlyContinue |
  Select-Object LocalAddress, LocalPort, State, OwningProcess |
  Format-Table -AutoSize
```

2. Xem dòng lệnh của các tiến trình Node đang chạy để tránh tắt nhầm ứng dụng khác:

```powershell
Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
  Select-Object ProcessId, CommandLine |
  Format-Table -Wrap
```

## 4. Các bước xử lý an toàn (không mất dữ liệu)

1. **Tắt đúng các tiến trình Polyglot bị treo:** gửi tín hiệu dừng bằng `Ctrl+C` ở terminal gốc trước; nếu tiến trình nền đã mất terminal, dừng đích danh theo PID vừa tìm thấy:

```powershell
Stop-Process -Id <PID_1>,<PID_2> -Force
```

2. **Chờ 2 giây** để hệ điều hành nhả hoàn toàn tay cầm tệp (file handle) trong `.data/`.
3. **Kiểm tra trạng thái DB trước khi bật lại dev server:**

```powershell
Set-Location '<repo-root>'
npm run db:check
```

4. **Khởi động lại một phiên duy nhất:**

```powershell
npm run dev
```

5. **Nếu `.data/` bị hỏng nặng không thể mở lại:**
   - Sao chép dự phòng thư mục `.data/` ra ngoài (ví dụ `polyglot-workspace\scratch\data-broken-<date>`) để giữ lại bằng chứng.
   - Khôi phục từ bản snapshot PGlite hợp lệ gần nhất bằng `restorePgliteSnapshot` trong `scripts/db-restore.mjs` (xem [backup-and-recovery.md](../operations/backup-and-recovery.md)).
   - Chỉ xóa thư mục con `.data/<domain>` để dựng lại DB trống khi xác nhận không cần dữ liệu thử nghiệm cục bộ.

## 5. Xác minh sau khi khắc phục

- `GET /api/v1/status` trên cổng `4100` trả về cả 4 service `identity`, `learning`, `community`, `tutor` ở trạng thái `"ready"`.
- Không còn tiến trình `node.exe` trùng lặp chiếm cùng cổng.

## 6. Phòng ngừa

- Luôn dừng `npm run dev` trước khi chạy `db:check`, `admin:create` ở chế độ PGlite.
- Khi cần chạy song song dev server + test tích hợp + worker, chuyển sang PostgreSQL 18 Docker bằng `docker compose --env-file .env -f infra/compose.yaml up -d` và `npm run dev -- --postgres`.
