---
status: active
owner: platform-ops
last_verified: 2026-12-19
---

# Sao lưu, Khôi phục, Xoay khóa và Rollback (Backup & Recovery)

Tài liệu này tổng hợp quy trình vận hành an toàn dữ liệu và khôi phục nhanh cho Polyglot Platform, gộp từ thực hành Five-Pillar Hardening và các script thực tế `scheduled-backup.mjs`, `db-backup.mjs`, `db-restore.mjs`, `backup-check.mjs` và `rollback.mjs`.

## 0. Mục tiêu RPO / RTO và Nhất quán khôi phục xuyên 4 DB (Cross-DB PITR)

Do kiến trúc Database-per-Service tách 4 DB độc lập (`identity`, `learning`, `community`, `tutor`) liên kết bằng `user_id` UUID (không có FK xuyên DB), việc khôi phục lệch mốc thời gian giữa các DB sẽ tạo bản ghi mồ côi.

| Cấp độ vận hành | Cơ chế sao lưu | Mục tiêu RPO (mất dữ liệu tối đa) | Mục tiêu RTO (thời gian khôi phục) |
|---|---|---|---|
| **Baseline hiện tại (`scheduled-backup.mjs`)** | `pg_dump -Fc` hằng ngày (02:00) + mã hóa `PGENC1` | **≤ 24 giờ** (giữa hai lượt dump) | **≤ 30 phút** (4 DB + verify checksum) |
| **Production HA (PostgreSQL 18 + WAL Archiving) `[Target — Chưa cấu hình trong infra/]`** | Base backup hằng ngày + continuous `archive_command` WAL (cần bổ sung `archive_mode=on` và `archive_command` khi lên production) | **≤ 5 phút** (PITR theo timestamp) | **≤ 15 phút** (promote standby hoặc PITR) |

**Quy tắc khôi phục đồng bộ xuyên 4 DB (Cross-DB Consistency):**
1. Khi khôi phục sự cố toàn hệ thống, **bắt buộc dừng toàn bộ 5 service trước** (`docker compose stop gateway identity learning community tutor`) rồi khôi phục cả 4 DB về cùng đợt sao lưu (hoặc cùng một `recovery_target_time` khi bật WAL PITR).
2. **Cảnh báo quan trọng về tính không nguyên tử của `scripts/scheduled-backup.mjs`:** Script baseline hiện chạy `pg_dump -Fc` **tuần tự lần lượt** theo mảng `["identity", "learning", "community", "tutor"]` trong lúc hệ thống vẫn đang nhận ghi. Vì `identity` bị dump **đầu tiên** ($T_0$) còn 3 DB sau dump tại $T_0 + \Delta t$, mọi tài khoản đăng ký trong cửa sổ lệch $\Delta t$ sẽ có bản ghi ở `learning`/`community`/`tutor` nhưng **không có trong bản dump `identity`**. Do đó, bản sao lưu `pg_dump` hằng ngày **KHÔNG phải snapshot nhất quán nguyên tử xuyên 4 DB** — sau bất kỳ lượt khôi phục nào từ `scheduled-backup.mjs`, **bắt buộc chạy bộ truy vấn đối soát `user_id` mồ côi tại [lifecycle-pii-retention.md §4](../architecture/data/lifecycle-pii-retention.md)** trước khi mở lại Gateway. *(Khuyến nghị cải tiến script: đảo thứ tự dump sang `tutor → community → learning → identity` để `identity` luôn ở mốc mới nhất hoặc bằng 3 DB còn lại; muốn nhất quán tuyệt đối xuyên 4 DB bắt buộc dùng WAL PITR cùng `recovery_target_time`.)*
3. Không khôi phục lẻ `identity` về mốc cũ hơn `learning`/`community`/`tutor` (sẽ làm phát sinh `user_id` mồ côi không đăng nhập được). Nếu buộc phải khôi phục lệch mốc, khôi phục `identity` ở mốc **mới nhất hoặc bằng** 3 DB còn lại, sau đó chạy bộ đối soát mồ côi tại [lifecycle-pii-retention.md §4](../architecture/data/lifecycle-pii-retention.md).

## 1. Sao lưu định kỳ 4 Database Domain (`npm run db:backup`)

`scripts/scheduled-backup.mjs` thực hiện `pg_dump -Fc` (định dạng custom nén) tuần tự lần lượt cho 4 cơ sở dữ liệu `identity`, `learning`, `community`, `tutor` trong container PostgreSQL (`POSTGRES_CONTAINER`, mặc định `polyglot-local-postgres-1`), sinh tệp kiểm tra toàn vẹn `.sha256` đi kèm và tự xóa các bản cũ quá hạn.

### Các lệnh vận hành chuẩn

```powershell
# 1. Xem trước kế hoạch sao lưu mà không ghi tệp
npm run db:backup -- --dry-run

# 2. Sao lưu chuẩn (giữ lại 14 ngày gần nhất trong thư mục backups/)
npm run db:backup

# 3. Sao lưu có mã hóa AES-256-GCM (PGENC1) + tự chạy kiểm thử restore
npm run db:backup -- --encrypt --verify-restore --keep-days=14 --dir=backups
```

Cơ chế mã hóa khi dùng `--encrypt`:
- Đọc khóa tối thiểu 32 ký tự từ `DATA_ENCRYPTION_KEY_FILE` (ưu tiên trước) hoặc `DATA_ENCRYPTION_KEY`.
- Dẫn xuất khóa 32 bytes bằng `HKDF-SHA256` (salt `"polyglot-backup-v1"`, info `"dump"`), mã hóa bằng `aes-256-gcm` với IV ngẫu nhiên 12 bytes, đóng gói header `PGENC1\0`, xóa bản `.dump` thô và ghi mã băm vào `<file>.dump.enc.sha256`.

### Lập lịch tự động (Cron / Windows Task Scheduler)

Lập lịch chạy trực tiếp lệnh chuẩn trong kho mã nguồn hằng ngày lúc `02:00` (giữ 14 ngày, mã hóa + tự kiểm thử restore):

```bash
# Cron (Linux / Docker host)
0 2 * * * cd /path/to/polyglot-platform && npm run db:backup -- --encrypt --verify-restore --keep-days=14 --dir=backups
```

## 2. Kiểm thử và Khôi phục Database (`scripts/db-restore.mjs`, `scripts/backup-check.mjs`)

Nguyên tắc bắt buộc: **bản sao lưu chưa kiểm thử restore không được tính là bản sao lưu hợp lệ**.

### 2.1. Kiểm thử nhanh toàn bộ chu trình `pg_dump` / `pg_restore`

```powershell
node scripts/backup-check.mjs
```

### 2.2. Xác minh tệp sao lưu trước khi khôi phục (không chạm DB đích)

```powershell
node scripts/db-restore.mjs --file=backups/identity-2026-12-19T020000-000Z.dump.enc --database=identity --verify-only
```

Lệnh này kiểm tra tệp `.sha256` đi kèm (`verifyChecksumSidecar`); nếu là tệp mã hóa `PGENC1\0` thì giải mã thử trong bộ nhớ bằng `DATA_ENCRYPTION_KEY_FILE` / `DATA_ENCRYPTION_KEY` và báo kích thước giải mã hợp lệ.

### 2.3. Khôi phục một database PostgreSQL 18 cụ thể

1. Dừng các service đang ghi vào database đích để tránh xung đột ghi trong lúc restore.
2. Kiểm tra trước bằng `--dry-run` và `--verify-only`.
3. Chạy khôi phục:

```powershell
node scripts/db-restore.mjs --file=backups/<ten-file>.dump.enc --database=<identity|learning|community|tutor>
```

4. Khởi động lại service (quá trình khởi động sẽ tự đối chiếu checksum SHA-256 của `schema_migrations` và dừng ngay nếu phát hiện lệch), sau đó đối chiếu sổ cái đã áp dụng bằng `npm run db:migrations:status`.

### 2.4. Khôi phục snapshot PGlite cục bộ

Với môi trường PGlite, `scripts/db-restore.mjs` cung cấp hàm `restorePgliteSnapshot(db, filePath, options)` xác minh checksum/giải mã định dạng `polyglot-pglite-snapshot-v1` và nạp lại toàn bộ bảng trong một transaction duy nhất. Luôn dừng `npm run dev` trước khi thao tác để không vi phạm single-writer trên `.data/`.

## 3. Quy trình Rollback bản phát hành (`npm run ops:rollback`)

`scripts/rollback.mjs` chuyển toàn bộ stack Docker (`infra/compose.yaml` + `infra/compose.app.yaml`) về một image tag ổn định trước đó (`--no-build`), sau đó tự động kiểm tra sức khỏe cho đến khi cả `/healthz` và `/api/v1/status` (`data.healthy === true`) đều xanh.

### Bước 1: Kiểm tra trước bằng `--dry-run`

```powershell
npm run ops:rollback -- --to-tag=<previous-stable-tag> --dry-run
```

Kiểm tra output JSON xem đúng `targetTag`, lệnh `docker compose` và danh sách `verifyEndpoints`.

### Bước 2: Thực thi rollback

```powershell
npm run ops:rollback -- --to-tag=<previous-stable-tag> --timeout-sec=90
```

Có thể truyền thêm `--verify-url=<edge-url>` nếu endpoint kiểm tra không phải cổng `8088` cục bộ.

### Bước 3: Quy tắc quyết định khi có thay đổi schema DB

- Nếu bản phát hành mới tuân thủ đúng quy tắc **Expand -> Backfill -> Switch** (chưa chạy bước Contract xóa cột cũ): chỉ cần chạy `npm run ops:rollback` để quay về image cũ, không cần restore DB.
- Nếu sự cố làm hỏng dữ liệu hoặc đã chạy bước thay đổi phá vỡ tương thích: dừng stack ứng dụng, khôi phục 4 DB từ bộ `.dump` / `.dump.enc` + `.sha256` đã kiểm chứng gần nhất trước khi chạy lại `ops:rollback`.

## 4. Xoay vòng Secret không gián đoạn và Bảo trì định kỳ

### 4.1. Xoay khóa Zero-Downtime (`packages/runtime/secrets.ts`)

Mọi service ưu tiên đọc tệp bí mật `<NAME>_FILE` (Docker/Kubernetes secret) trước biến môi trường `<NAME>`.

1. **Xoay `INTERNAL_SECRET`:**
   - Đặt `INTERNAL_SECRET=<khoa-moi>` và `INTERNAL_SECRET_PREVIOUS=<khoa-cu>`, rolling restart các service (`verifyAssertion` chấp nhận cả 2 khóa).
   - Sau 60 giây (hết hạn toàn bộ assertion cũ), gỡ bỏ `INTERNAL_SECRET_PREVIOUS`.
   - **Lưu ý tác động fingerprint (`apps/gateway/fingerprint.ts`):** `device_fingerprint`/`ip_fingerprint` và chữ ký cookie `polyglot_device` được tạo bằng `HMAC-SHA256` theo khóa bí mật của Gateway; khi xoay khóa, các cookie `polyglot_device` cũ sẽ tự phát hành mới và bản ghi cooldown đang hoạt động trong `matchmaking_device_cooldowns`/`matchmaking_ip_cooldowns` theo khóa cũ sẽ không còn khớp hash mới (nên xoay vào khung giờ thấp điểm).
2. **Xoay `JWT_SIGNING_KEY`:**
   - Đặt `JWT_SIGNING_KEY=<khoa-moi>`, cập nhật `JWT_SIGNING_KEY_ID` và giữ khóa cũ ở `JWT_PREVIOUS_KEY` cho đến khi toàn bộ Access JWT cũ hết hạn.
3. **Xoay `DATA_ENCRYPTION_KEY`:**
   - **Cho dữ liệu ứng dụng (`packages/runtime/crypto-at-rest.ts` — OAuth tokens & PKCE verifiers):** Đặt `DATA_ENCRYPTION_KEY=<khoa-moi>`, cập nhật `DATA_ENCRYPTION_KEY_ID` và giữ `DATA_ENCRYPTION_KEY_PREVIOUS=<khoa-cu>` trong suốt thời gian mã hóa lại bản ghi cũ (hàm giải mã tự fallback sang khóa cũ theo `keyId`).
   - **Cảnh báo với bản sao lưu `PGENC1` (`scripts/db-backup.mjs`, `scripts/db-restore.mjs`):** Hai script backup/restore **hiện chưa đọc `DATA_ENCRYPTION_KEY_PREVIOUS` hay `DATA_ENCRYPTION_KEY_ID`** — chúng chỉ đọc duy nhất `DATA_ENCRYPTION_KEY_FILE` (hoặc `DATA_ENCRYPTION_KEY`). Do đó, ngay sau khi xoay khóa bắt buộc: (a) chạy ngay 1 lượt `npm run db:backup -- --encrypt --verify-restore` bằng khóa mới để tạo điểm khôi phục sạch, và (b) lưu trữ riêng khóa cũ trong trình quản lý bí mật cho tới khi toàn bộ tệp `.dump.enc` cũ quá hạn 14 ngày (khi cần restore tệp cũ, truyền tường minh khóa cũ qua `DATA_ENCRYPTION_KEY_FILE`).

### 4.2. Tác vụ bảo trì định kỳ cơ sở dữ liệu

```powershell
# Dọn phiên hết hạn, command cũ và idempotency keys quá hạn
# Lưu ý: mỗi lần gọi chỉ xóa tối đa 1 lô (LIMIT 1000, không có vòng lặp nội bộ) — lập lịch chạy lặp hoặc vòng lặp đến khi candidates = 0
node scripts/prune-expired-records.mjs --apply

# Kiểm tra tình trạng migration trên cả 4 domain DB
npm run db:migrations:status

# Áp dụng index online không khóa ghi trên PostgreSQL 18 (phạm vi hiện hành xem Sổ cái Nợ Dữ liệu D-06 tại debt-and-readiness.md)
node scripts/apply-indexes-concurrently.mjs --apply
```

## 5. Sao lưu & Khôi phục Tài nguyên Phi-SQL (Object Storage, Audio & Assets ngoài Git)

`scripts/scheduled-backup.mjs` **chỉ sao lưu 4 database PostgreSQL**, không bao gồm hàng GB tệp nhị phân ngoài Git (audio gốc/nén Opus-AAC, mô hình 3D Pet `.glb`, bộ nhận dạng giọng nói ONNX/VAD và học liệu đa phương tiện). Quy trình DR bắt buộc bao phủ song song tầng lưu trữ nhị phân (xem [overview.md §4.2](../architecture/data/overview.md)):

1. **Nguồn kiểm toàn vẹn theo release:** Giữ nguyên phiên bản `config/assets-manifest.json` trong Git và `$POLYGLOT_AUDIO_DIR/manifest.json` (chứa mã băm SHA-256 của từng tệp) gắn với mỗi release tag.
2. **Nhân bản & Dự phòng ngoài Git:** Duy trì tối thiểu 2 bản sao độc lập cho kho tài nguyên nhị phân (ví dụ bucket phân phối chính trên Cloudflare R2 / CDN + kho lưu trữ dự phòng tier-2 như Backblaze B2 đồng bộ bằng `rclone` theo phiên bản bất biến).
3. **Quy trình khôi phục môi trường mới:**
   - Bước 1: Khôi phục 4 DB PostgreSQL về cùng mốc thời gian (mục §2).
   - Bước 2: Đồng bộ lại tệp tài nguyên nhị phân từ Object Storage vào `POLYGLOT_AUDIO_DIR` / `POLYGLOT_COMPRESSED_AUDIO_DIR` (hoặc đặt `POLYGLOT_ASSETS_BASE_URL` và chạy `npm run assets:sync`).
   - Bước 3: Xác minh toàn vẹn SHA-256 trước khi mở Gateway bằng `npm run audio:verify` để chắc chắn `audioManifestSha256` trong `learning.curriculum_releases` khớp 100% với tệp thực tế.
