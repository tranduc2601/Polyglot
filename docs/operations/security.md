---
status: active
owner: platform-ops
last_verified: 2026-12-19
---

# Bảo mật hệ thống (Security Architecture & Policy)

Tài liệu này trình bày mô hình mối đe dọa (threat model), phân quyền RBAC, cách khởi tạo tài khoản quản trị bằng `admin:create`, thiết kế quyền tối thiểu PostgreSQL (`postgres-least-privilege.sql`), các luật kiểm định tự động trong `audit:security` và quy trình báo cáo lỗ hổng.

## 1. Mô hình mối đe dọa (Threat Model)

Hệ thống phân tách rõ ranh giới tin cậy (trust boundaries) thành 4 lớp:

1. **Lớp biên (Edge / Nginx):** tiếp nhận lưu lượng công khai từ Internet. Bắt buộc gỡ bỏ các header nội bộ giả mạo (`X-Internal-Key`, `X-User-ID`, `X-User-Role`) bằng `proxy_set_header <Header> ""`, bật `limit_conn_zone` / `limit_req_zone` và phát đầy đủ header bảo mật (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `CSP`, `Cross-Origin-Opener-Policy: same-origin`).
2. **Lớp cổng API (Gateway Security Shield):** chống brute-force và cạn kiệt tài nguyên bằng 7 nhóm token bucket riêng (`auth`, `forms`, `devtools`, `heavy`, `ai`, `media`, `ordinary`), giới hạn tổng `256` request đồng thời (`64` theo IP), chặn body nén (`415`) và kiểm soát kích thước stream ở cả `onRequest` lẫn `preParsing` (`256 KB` / `1.4 MB`).
3. **Lớp dịch vụ nội bộ (5 Microservices):** giao tiếp nội bộ xác thực bằng assertion ký HMAC (`signAssertion` / `verifyAssertion`, thời hạn 60 giây, so sánh thời gian hằng `constantTimeEqual`) và header `x-internal-key`. Mọi lệnh gọi ra AI/OAuth bên ngoài đi qua `safeFetch` (`packages/runtime/ssrf.ts`) chống SSRF và lọc PII (`scrubPiiForExternalAi`).
4. **Lớp dữ liệu (4 DB Domain):** cô lập dữ liệu theo domain (`identity`, `learning`, `community`, `tutor`), mã hóa tại nghỉ cho OAuth token và bản sao lưu (`PGENC1` AES-256-GCM + HKDF), lưu mật khẩu bằng `scrypt` (`N=32768, r=8, p=1`) và không lưu Refresh Token thô (chỉ lưu SHA-256).

### Các mối đe dọa trọng tâm và biện pháp phòng vệ

| Mối đe dọa | Điểm phơi nhiễm | Biện pháp đã cài đặt trong mã nguồn |
|---|---|---|
| SQL Injection | Truy vấn động trong 4 service | `auditSqlTemplatesInSource` trong `audit-security-config.mjs` chặn mọi nội suy `${...}` trong câu SQL ngoài 11 biểu thức tĩnh được duyệt sẵn. |
| Chiếm quyền phiên / Reuse token | Refresh Token, Cookie | Refresh token rotation khóa bằng `advisoryLock`; phát hiện dùng lại token (`used_at != null`) lập tức thu hồi cả `refresh_token_families`. Cookie gắn `HttpOnly`, `SameSite=Lax`, `Secure` (prod). |
| Leo thang đặc quyền / IDOR | Route admin và tài nguyên cá nhân | `requireRole` / `requireRoles` kiểm tra vai trò từ DB; `assertResourceOwnership` và `assertRoomMembership` (`packages/runtime/iam.ts`) chặn truy cập chéo tài khoản; chặn quản trị viên tự khóa chính mình (`409 SELF_MODIFICATION`). |
| Giả mạo danh tính nội bộ | Header `X-Internal-Key`, `X-User-ID` | Nginx xóa sạch header đầu vào; Gateway tự ký assertion ngắn hạn 60s. |
| Lộ secret trong Git | Source code, `.env`, key files | `ci-guardrails.mjs` và `audit-security-config.mjs` quét 6 mẫu key (OpenAI, GitHub PAT, AWS AKIA, Stripe, Slack, Private Key block) và cấm commit `.env`, `.pem`, `.key`, `.pfx`, `.dump`. |
| Quấy rối / Gian lận phòng 1:1 | WebRTC, ghép đôi | Mặc định ICE `relay` qua TURN để ẩn IP thật; bằng chứng báo cáo ghi vào `match_safety_events` có trigger cấm `UPDATE`/`DELETE`; anti-churn 3 mức theo user, device và IP fingerprint. |

## 2. Phân quyền RBAC và Khởi tạo Quản trị viên (`admin:create`)

Hệ thống có 3 vai trò (`Principal.role` trong `packages/runtime/security.ts`):
- `learner`: vai trò mặc định của mọi tài khoản đăng ký qua `/api/v1/auth/register`. Chỉ thao tác trên dữ liệu của chính mình và phòng ghép mình là thành viên.
- `editor`: được phép biên tập bài học, kiểm tra sẵn sàng và xử lý báo cáo chất lượng học liệu trong `apps/learning`.
- `admin`: toàn quyền quản trị tài khoản (`GET/PATCH /v1/admin/accounts`), phát hành/rollback giáo trình, xử lý báo cáo vi phạm cộng đồng và đặt hạn chế tài khoản (`apps/community`).

### Quy trình tạo quản trị viên đầu tiên (`scripts/create-admin.ts`)

Không tồn tại API công khai nào cho phép tự đăng ký quyền `admin`. Quản trị viên đầu tiên phải được tạo trực tiếp qua CLI trên máy chủ:

```powershell
# Chế độ PGlite (dừng npm run dev trước khi chạy)
npm run admin:create -- --email=admin@polyglot.local

# Chế độ PostgreSQL 18 Docker
npm run admin:create -- --email=admin@polyglot.local --postgres
```

Hành vi bảo mật của `create-admin.ts`:
1. Chỉ tạo tài khoản **mới** (không nâng quyền ngầm tài khoản đã tồn tại).
2. Tự sinh mật khẩu ngẫu nhiên 24 bytes `base64url`, thu hồi mọi phiên mặc định, đặt `role='admin'` và ghi vết `local.admin.bootstrap` vào `account_audit`.
3. Không in mật khẩu ra stdout; lưu vào `.data/admin-<userId>.txt` với quyền tệp `0o600`. Sau khi chuyển vào trình quản lý mật khẩu, xóa ngay tệp `.txt` này.

## 3. Phân quyền tối thiểu PostgreSQL 18 (`infra/postgres-least-privilege.sql`)

> **Trạng thái hiện tại (Blueprint — chưa tự gắn vào Docker Compose):** `infra/init-databases.sh` trong `infra/compose.yaml` hiện tạo 4 login role (`identity`, `learning`, `community`, `tutor`) làm `OWNER` của 4 DB để tiện chạy migration khi boot container cục bộ. Tệp `infra/postgres-least-privilege.sql` là **mẫu phân tách role (role blueprint)** cần áp dụng thủ công hoặc qua IaC trên từng database production:

- `polyglot_migrator` (`NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT`): giữ quyền `USAGE, CREATE ON SCHEMA public`. Gắn cho tài khoản login chuyên chạy migration pre-deploy (`db.migrate()` lúc boot), tuyệt đối không cấp cho container ứng dụng chạy traffic thường ngày.
- `polyglot_app` (`NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT`): bị thu hồi quyền `CREATE ON SCHEMA public` và mọi quyền từ `PUBLIC`; chỉ được cấp đúng `SELECT, INSERT, UPDATE, DELETE` trên bảng và `USAGE, SELECT` trên sequence. Không có quyền `DROP TABLE`, `ALTER TABLE`, `TRUNCATE` hay `TRIGGER`.
- `ALTER DEFAULT PRIVILEGES FOR ROLE polyglot_migrator` tự động cấp lại đúng quyền DML tối thiểu cho `polyglot_app` **chỉ khi bảng mới tạo thuộc sở hữu của `polyglot_migrator`**. Do cả hai group role đều khai báo `NOINHERIT`, tiến trình migration dùng `<svc>_migrator` **bắt buộc chạy `SET ROLE polyglot_migrator;`** trước khi thực thi DDL (hoặc chạy bổ sung `ALTER DEFAULT PRIVILEGES FOR ROLE <svc>_migrator ... TO polyglot_app;`), nếu không `<svc>_app` sẽ gặp lỗi `permission denied for table` trên bảng mới.

Quy trình áp dụng cho từng database production (lặp lại cho `identity`, `learning`, `community`, `tutor`):

```bash
# 1. Nạp 2 NOLOGIN role chuẩn và thu hồi quyền schema public mặc định trên DB đích
psql "$ADMIN_DATABASE_URL" -f infra/postgres-least-privilege.sql

# 2. Tạo 2 LOGIN role riêng (<svc>_migrator, <svc>_app), chuyển quyền sở hữu DB/bảng sang polyglot_migrator (hoặc <svc>_migrator)
#    GRANT polyglot_migrator TO <svc>_migrator; GRANT polyglot_app TO <svc>_app;
#    Bổ sung ALTER DEFAULT PRIVILEGES FOR ROLE <svc>_migrator IN SCHEMA public
#      GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO polyglot_app;
#    (và chạy SET ROLE polyglot_migrator; trong session migration nếu không khai báo default privileges theo từng login role)
```

## 4. Quy tắc kiểm định tự động (`npm run audit:security`)

`scripts/audit-security-config.mjs` chạy trong `pre-commit`, `npm run verify` và GitHub Actions (`ci.yml`, `security.yml`). Các kiểm tra bắt buộc phải xanh:
1. **13 chỉ thị bắt buộc trong `infra/nginx.conf`:** `nosniff`, `X-Frame-Options DENY`, `Referrer-Policy`, `Permissions-Policy`, CSP (`frame-ancestors 'none'`, `object-src 'none'`, `script-src 'self'`, `base-uri 'none'`), `limit_conn_zone`, `limit_req_zone` và 3 dòng xóa header `X-Internal-Key`, `X-User-ID`, `X-User-Role`.
2. **Chống rơi header tại block `/audio`:** Nginx bỏ toàn bộ `add_header` cấp `server` nếu một `location` định nghĩa `add_header` riêng; script kiểm tra mọi block `/audio` có `add_header` đều phải khai báo lại đầy đủ `X-Content-Type-Options`, `Content-Security-Policy` và `Cross-Origin-Opener-Policy`.
3. **Kiểm tra nội suy SQL (`auditSqlTemplatesInSource`):** từ chối mọi `${...}` trong template string chứa `SELECT/INSERT/UPDATE/DELETE/SAVEPOINT` nếu không nằm trong danh sách 11 biểu thức tĩnh đã thẩm định.
4. **Quét secret trong mã nguồn (`scanTrackedSecretsInSource`):** chặn 6 mẫu khóa bí mật và kiểm tra hardening của `Dockerfile.service`, `Dockerfile.web`, Service Worker và XSS sinks.

## 5. Quy trình báo cáo và xử lý lỗ hổng bảo mật

1. **Không mở GitHub Issue công khai** cho lỗ hổng bảo mật chưa được vá.
2. Gửi báo cáo trực tiếp tới chủ sở hữu repo (xem `.github/CODEOWNERS`) kèm: bước tái hiện tối thiểu, phạm vi ảnh hưởng (service/endpoint nào), bằng chứng không chứa dữ liệu thật của người dùng khác.
3. Khi xác nhận lỗ hổng nghiêm trọng (lộ secret, vượt qua xác thực, SQLi/XSS/SSRF):
   - Thu thập gói chẩn đoán sạch bằng `node scripts/collect-incident-bundle.mjs`.
   - Xoay vòng ngay khóa liên quan theo quy trình zero-downtime trong [backup-and-recovery.md](backup-and-recovery.md).
   - Vá lỗi kèm test hồi quy (regression test) trong `tests/`, chạy đủ `npm run verify` và `npm run test:ci` trước khi phát hành hotfix.
