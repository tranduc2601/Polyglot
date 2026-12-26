---
status: active
owner: ops
last_verified: 2026-12-25
---

# Hướng dẫn Triển khai Production Gói Miễn phí ($0 Free Tier)

Tài liệu này mô tả kiến trúc triển khai production công khai ở mức chi phí **$0/tháng** cho Polyglot Platform, kết hợp ứng dụng gộp 1 tiến trình (`infra/Dockerfile.combined`), cơ sở dữ liệu PostgreSQL quản lý, CDN Cloudflare R2, bảo vệ chống bot Cloudflare Turnstile và sao lưu mã hóa ngoài máy chủ lên Backblaze B2 (`polyglot-tier2`).

## 1. Kiến trúc tổng thể gói $0

| Thành phần | Nhà cung cấp $0 khuyến nghị | Tệp cấu hình / Script |
|---|---|---|
| Ứng dụng hợp nhất (Gateway + 4 service + Web SPA) | Render Free (`512MB` RAM) / Fly.io (`512mb`) / Oracle Cloud Free | `infra/Dockerfile.combined`, `infra/render.yaml`, `infra/fly.toml` |
| Cơ sở dữ liệu PostgreSQL | Neon Free / Supabase Free (single-DB qua `DATABASE_URL`) | `scripts/migrate.mjs`, `scripts/serve-combined.ts` |
| CDN tĩnh (Opus audio + Pet 3D/2D) | Cloudflare R2 Public Bucket + Custom Domain (`VITE_CDN_BASE_URL`) | `scripts/upload-cdn-r2.mjs` |
| Edge HTTPS + Chống bot đăng ký | Cloudflare Free + Cloudflare Turnstile | `packages/runtime/turnstile.ts`, `infra/nginx.tls.conf.template` |
| Sao lưu mã hóa ngoài máy chủ | Backblaze B2 (`s3.us-east-005.backblazeb2.com`, bucket `polyglot-tier2`) | `scripts/scheduled-backup.mjs`, `scripts/upload-backup-s3.mjs` |

> **Giới hạn pháp lý & tài nguyên bắt buộc:** Luôn giữ `POLYGLOT_INTERNAL_CORPUS_ENABLED=false` trên mọi triển khai công khai (tắt Vault `/v1/vault` và Testbank `/v1/mock-exams` nguồn nội bộ, chỉ phục vụ giáo trình tự biên soạn), `DB_POOL_MAX=4`, `MAX_HEAP_MB=380`, `NODE_OPTIONS=--max-old-space-size=384` và `ADMIN_REQUIRE_MFA=true`.

## 2. Chuẩn bị biến môi trường

Sao chép mẫu `.env.production.example` (chỉ chứa placeholder an toàn, không có secret thật) và nạp các khóa ngẫu nhiên tối thiểu 32 ký tự cho `INTERNAL_SECRET`, `JWT_SIGNING_KEY`, `DATA_ENCRYPTION_KEY`. Tra cứu đầy đủ từng biến tại [Biến môi trường](../getting-started/env-variables.md).

## 3. Khởi tạo schema lần đầu (First-boot Migration)

Chạy lệnh di trú schema một lần trước khi mở lưu lượng người dùng (tự động nhận `DATABASE_URL` hoặc 4 biến `*_DATABASE_URL` riêng lẻ):

```bash
node scripts/migrate.mjs --migrate-only
node scripts/migrate.mjs --status
```

Nếu triển khai trên hạ tầng PostgreSQL tự quản trị nhiều role, áp dụng thêm nguyên tắc đặc quyền tối thiểu từ `infra/postgres-least-privilege.sql` theo [Bảo mật hệ thống](security.md).

## 4. Đồng bộ tài nguyên tĩnh lên Cloudflare R2 CDN

Đồng bộ `apps/web/public/audio-compressed/*.ogg`, `audio-compressed-manifest.json`, `audio/manifest.json` và `apps/web/public/pets/**` với header `Cache-Control: public, max-age=31536000, immutable` (và `public, max-age=300` cho manifest), tự động bỏ qua tệp chưa đổi qua sổ cái hash cục bộ (tùy chỉnh bằng cờ `--ledger=`):

```bash
node scripts/upload-cdn-r2.mjs --dry-run
node scripts/upload-cdn-r2.mjs --concurrency=8
```

Đặt `VITE_CDN_BASE_URL=https://cdn.polyglot.example.com` khi build frontend để trình duyệt tải audio nén và tài nguyên Pet trực tiếp từ R2 thay vì tốn băng thông app container.

## 5. Triển khai ứng dụng (`Dockerfile.combined`)

- **Render Free:** Kết nối kho mã với blueprint `infra/render.yaml` (`plan: free`, `healthCheckPath: /health/live`, cổng `4100`, ngân sách RAM `512MB`). Điền các biến `sync: false` trong Render Dashboard.
- **Fly.io:** Dùng `infra/fly.toml` (`memory = "512mb"`, `internal_port = 4100`, `force_https = true`, healthcheck `/health/live`) và nạp secret qua `fly secrets set`.
- **Nginx TLS Edge (Oracle Free / VPS tự quản trị):** Render `infra/nginx.tls.conf.template` bằng `envsubst`. Mặc định CSP giữ nghiêm ngặt `script-src 'self'`. Chỉ khi bật Cloudflare Turnstile (`TURNSTILE_ENABLED=true` và `VITE_TURNSTILE_SITE_KEY` khác rỗng) mới xuất thêm 3 biến edge sau trước `envsubst`:
  - `POLYGLOT_CSP_TURNSTILE_SCRIPT=" https://challenges.cloudflare.com"`
  - `POLYGLOT_CSP_TURNSTILE_CONNECT=" https://challenges.cloudflare.com"`
  - `POLYGLOT_CSP_TURNSTILE_FRAME=" frame-src 'self' https://challenges.cloudflare.com;"`

## 6. Sao lưu mã hóa ngoài máy chủ lên Backblaze B2 & Diễn tập khôi phục

Tạo bản sao lưu mã hóa AES-256-GCM (`PGENC1`) kèm sidecar `.sha256` và đẩy trực tiếp lên Backblaze B2 (`polyglot-tier2`) không cần thêm thư viện npm ngoài:

```bash
node scripts/upload-backup-s3.mjs --dry-run --dir=backups
node scripts/scheduled-backup.mjs --encrypt --upload-s3 --keep-days=14
```

Kiểm thử toàn vẹn và diễn tập khôi phục định kỳ theo [Sao lưu, Khôi phục và Rollback](backup-and-recovery.md):

```bash
node scripts/db-restore.mjs --file=backups/learning-<timestamp>.dump.enc --database=learning --verify-only
```
