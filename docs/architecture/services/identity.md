---
status: active
owner: architecture
last_verified: 2026-12-19
---

# Identity Service (`apps/identity`)

- Cổng mặc định: `4101`
- Cơ sở dữ liệu: `identity` (9 bảng chính)
- Tệp nguồn chính: `apps/identity/app.ts`, `repository.ts`, `tokens.ts`, `oauth.ts`, `product-feedback.ts`

## 1. Vai trò trong hệ thống

Identity quản lý toàn bộ vòng đời tài khoản, phiên đăng nhập, phân quyền và cấu hình cá nhân của người dùng:
1. Đăng ký, đăng nhập, đổi mật khẩu, quản trị trạng thái tài khoản (`active` / `disabled`).
2. Phát hành, xoay vòng và thu hồi cặp Access JWT + Refresh Token theo họ phiên (`refresh_token_families`).
3. Quản lý đăng nhập OAuth bên thứ ba với mã hóa token lưu trữ tại nghỉ (`packages/runtime/crypto-at-rest.ts`).
4. Lưu tùy chọn cá nhân (`ThemeMode`, `PresentationMode`, múi giờ IANA `timezone` kèm `timezoneRevision`), khóa ngày sinh sau xác minh độ tuổi và lưu góp ý sản phẩm (`product_feedback`).

## 2. Xác thực nội bộ và Key Rings (`apps/identity/app.ts`)

- Service khởi tạo hai vòng khóa xoay vòng (key ring):
  - `JwtKeyRing` (`createJwtKeyRingFromEnv`): ký Access JWT bằng `JWT_SIGNING_KEY` (`JWT_SIGNING_KEY_ID`) và hỗ trợ xác minh khóa cũ `JWT_PREVIOUS_KEY` trong quá trình xoay khóa.
  - `EncryptionKeyRing` (`createEncryptionKeyRingFromEnv`): mã hóa dữ liệu nhạy cảm như OAuth token bằng `DATA_ENCRYPTION_KEY` và hỗ trợ giải mã khóa cũ `DATA_ENCRYPTION_KEY_PREVIOUS`.
- Ở môi trường `production`, bắt buộc khóa đủ độ dài tối thiểu 32 ký tự; ở môi trường dev/test cho phép dẫn xuất fallback nội bộ.
- Mọi request đi vào service đều qua `authorizeRequests(app, secret, ...)` để nạp `role`, `ianaTimezone` và `timezoneRevision` hiện hành từ DB.
- Đăng xuất `/v1/auth/logout` có thể siết bắt buộc header `x-internal-key` khi bật `IDENTITY_REQUIRE_INTERNAL_LOGOUT`.
- Các route nhạy cảm hỗ trợ idempotency thông qua `migrateIdempotencyStore` và `handleIdempotentRequest`.

## 3. Refresh Token Rotation (`apps/identity/tokens.ts`)

`createIdentityTokenStore` quản lý bảng `refresh_token_families` và `refresh_tokens`:
1. Khi đăng nhập, `issueTokenPair` sinh một `familyId` mới gắn với `user_id` và `session_id`, sinh `refreshToken` 32 bytes ngẫu nhiên (`base64url`), lưu `token_hash` (SHA-256, không lưu token thô) với hạn mặc định 30 ngày (`DEFAULT_REFRESH_TTL_MS`).
2. Ký Access JWT ngắn hạn mang `sub` (`userId`), `sid` (`sessionId`), `role` và `kid`.
3. Khi làm mới token, hệ thống kiểm tra và xoay vòng trong transaction có khóa (`advisoryLock`); nếu phát hiện token đã bị sử dụng lại (`used_at` không null), toàn bộ `refresh_token_families` bị thu hồi để chặn đánh cắp phiên.

## 4. Quy tắc bảo vệ dữ liệu tài khoản (`repository.ts`, `product-feedback.ts`)

- Đăng ký qua web luôn cấp vai trò người học (`learner`); tài khoản quản trị chỉ tạo qua CLI `npm run admin:create` hoặc nâng quyền quản trị viên (`GET/PATCH /v1/admin/accounts`).
- Khóa ngày sinh: khi `age_assurance = "verified"`, mọi yêu cầu sửa ngày sinh bị từ chối với mã `409 BIRTH_DATE_LOCKED` và mọi thay đổi trạng thái tài khoản được ghi vết vào bảng `account_audit`.
- Giới hạn brute-force đăng nhập lưu trong bảng `auth_limits`.
- Phản hồi sản phẩm (`product_feedback`) có chính sách giữ dữ liệu theo `PRODUCT_FEEDBACK_RETENTION_DAYS`.

## 5. Dữ liệu sở hữu & Schema

- **Physical Schema (9 bảng, 13 index):** [schema/identity.md](../data/schema/identity.md)
- **Kiến trúc dữ liệu liên quan:** [Tổng quan Kiến trúc Dữ liệu](../data/overview.md), [Vòng đời, Retention & PII](../data/lifecycle-pii-retention.md), [Nhất quán giao dịch & Pooling](../data/consistency-and-governance.md).
