---
status: active
owner: architecture
last_verified: 2026-12-19
---

# Gateway Service (`apps/gateway`)

- Cổng mặc định: `4100`
- Cơ sở dữ liệu: Không (stateless, chỉ giữ trạng thái bộ đếm rate limit và concurrency trong bộ nhớ)
- Tệp nguồn chính: `apps/gateway/app.ts`, `apps/gateway/shield.ts`, `apps/gateway/fingerprint.ts`

## 1. Vai trò trong hệ thống

Gateway là điểm vào duy nhất cho mọi request từ frontend (`/api/v1/*`). Dịch vụ này chịu trách nhiệm:
1. Chạy lớp bảo vệ `installGatewayShield` trước khi phân tích body và trước khi chuyển tiếp tới các service domain.
2. Gắn dấu vân tay thiết bị và IP đã băm HMAC (`gatewayFingerprint`) để phục vụ chống lạm dụng ghép đôi ở `community`.
3. Xác thực phiên người dùng qua `identity`, chuyển tiếp ngữ cảnh `Principal` và định tuyến tới `identity` (`4101`), `learning` (`4102`), `community` (`4103`), `tutor` (`4104`).
4. Tổng hợp trạng thái sống của toàn hệ thống qua `/api/v1/status` và bảo vệ `/metrics` bằng `x-internal-key` khi `METRICS_REQUIRE_INTERNAL_KEY` được bật.

## 2. Gateway Security Shield (`apps/gateway/shield.ts`)

### Phân nhóm tuyến và chính sách rate limit

`gatewayGroup(url)` chuẩn hóa đường dẫn (chống double-encoding/path traversal) và phân mọi request vào 7 nhóm với giới hạn token bucket riêng theo IP, theo user và số request chạy song song tối đa:

| Nhóm | Tuyến áp dụng chính | Giới hạn IP (burst / tốc độ) | Giới hạn User (burst / tốc độ) | Song song tối đa |
|---|---|---|---|---:|
| `auth` | `/api/v1/auth/*`, `/api/v1/me/password` | `20` / `0.33 req/s` | `10` / `0.17 req/s` | `16` |
| `forms` | `/api/v1/feedback`, `/reports`, `/content-quality/report`, `/me/export`, `.../submit` | `15` / `0.25 req/s` | `8` / `0.10 req/s` | `16` |
| `devtools` | `.../attempts/:id/devtools-signal`, `.../mock-attempts/:id/devtools-signal` | `15` / `0.25 req/s` | `8` / `0.10 req/s` | `16` |
| `heavy` | `/api/v1/vault`, `/mock-exams`, `/mock-attempts`, `/lessons/search`, `/library/search\|save` | `120` / `2 req/s` | `60` / `1 req/s` | `48` |
| `ai` | `/api/v1/tutor/chat`, `/api/v1/tutor/help` | `12` / `12 req / 5 phút` | `6` / `6 req / 5 phút` | `8` |
| `media` | Placement speaking/handwriting/writing, `/api/v1/media`, `/tutor/speaking`, `/tutor/pronunciation`, `/captions/audio`, `/observations` | `48` / `0.8 req/s` | `24` / `0.4 req/s` | `12` |
| `ordinary` | Toàn bộ các tuyến còn lại | `600` / `10 req/s` | `300` / `5 req/s` | `192` |

### Giới hạn payload, giải nén và quá tải

- Giới hạn kích thước body (`gatewayBodyLimit`): nhóm `media` tối đa `1,400,000` bytes (~1.33 MB), tất cả các nhóm khác tối đa `262,144` bytes (256 KB).
- Kiểm tra kép: chặn ngay ở hook `onRequest` theo `content-length` và tiếp tục đếm luồng thực tế trong `preParsing` qua `Transform` stream (trả `413 PAYLOAD_TOO_LARGE` nếu vượt ngưỡng, kể cả khi client gửi chunked encoding).
- Chặn body nén (`content-encoding` khác `identity`) với mã `415 INVALID_INPUT` để tránh bom giải nén (decompression bomb).
- Giới hạn tổng toàn cục: tối đa `256` request đồng thời trên toàn Gateway và tối đa `64` request đồng thời từ một IP; vượt ngưỡng trả `429 GATEWAY_BUSY` kèm header `retry-after: 1`.
- Mọi phản hồi bị chặn theo rate limit trả `429 RATE_LIMITED` kèm header `retry-after` và header chuẩn rate limit từ `applyRateLimitHeaders`.

## 3. Dấu vân tay thiết bị và IP (`apps/gateway/fingerprint.ts`)

`gatewayFingerprint(secret, address, cookie, secure)` tạo hai mã băm ẩn danh bằng `HMAC-SHA256` với `INTERNAL_SECRET`:
1. Đọc cookie `polyglot_device=<uuid>.<signature>`, kiểm tra định dạng UUID và xác minh chữ ký bằng `timingSafeEqual` trên phạm vi `device-cookie:<uuid>`.
2. Nếu thiếu cookie hoặc chữ ký không khớp, sinh UUID mới, gắn cờ `freshDevice = true` và trả `Set-Cookie` với `HttpOnly; SameSite=Lax; Max-Age=31536000` (kèm `Secure` khi `ENABLE_HTTPS` / `SECURE_COOKIES` bật).
3. Sinh `deviceFingerprint = HMAC("device:<uuid>")` và `ipFingerprint = HMAC("ip:<ip>")` dạng hex 64 ký tự để chuyển xuống `community` mà không lưu IP thô vào bảng cooldown.

## 4. Kiến trúc dữ liệu & Tài liệu liên quan

- Gateway không sở hữu DB riêng; trạng thái rate limit nằm trong RAM (`rate_limit_buckets` ở DB đang `Table Unwired`). Xem [Tổng quan Kiến trúc Dữ liệu](../data/overview.md), [Nhất quán Cache & Pooling](../data/consistency-and-governance.md) và [ADR-0008 Ranh giới In-Process](../adr/0008-single-replica-in-process-state.md).
