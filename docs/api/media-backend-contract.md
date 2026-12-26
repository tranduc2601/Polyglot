---
status: active
owner: backend-api
last_verified: 2026-12-19
---

# Hợp đồng Media Backend (WebRTC Signaling, ICE/TURN & Ghi hình)

Tài liệu này mô tả hợp đồng mã nguồn đã đối chiếu trực tiếp với `apps/community/media.ts`, `apps/community/media-ice.ts` và `packages/contracts/media-consent.ts`. Bằng chứng kiểm thử tích hợp trên trình duyệt với nguồn giả lập nằm tại [media-full-app-qa-evidence.json](../../.history/evidence/media-full-app-qa-evidence.json) (không thay thế nghiệm thu phần cứng vật lý hoặc TURN xuyên mạng).

## 1. Danh mục tuyến qua Gateway

Mọi tuyến đi qua proxy `/api` đã xác thực và kiểm tra Origin chống CSRF, yêu cầu định danh UUID và JSON schema chặt; phản hồi thành công có dạng `{data: ...}`:

| Phương thức và tuyến | Đầu vào chính |
|---|---|
| `GET /api/v1/media/preferences` | Query `deviceId` |
| `PATCH /api/v1/media/preferences` | `requestId`, `expectedRevision`, `preferences` |
| `POST /api/v1/media/warning-ack` | `deviceId`, `expectedDay`, `expectedTimezone` |
| `POST /api/v1/rooms/:id/media/session` | `sessionEpoch` |
| `GET /api/v1/rooms/:id/media/session` | Query `sessionEpoch` |
| `POST /api/v1/rooms/:id/media/session/close` | `sessionEpoch` |
| `POST /api/v1/rooms/:id/media/signals` | `sessionEpoch`, `signal` |
| `GET /api/v1/rooms/:id/media/signals` | Query `sessionEpoch`, `after` |
| `POST /api/v1/rooms/:id/media/recordings/request` | `sessionEpoch`, `requestId`, `expectedRevision`, `kind` (`audio` hoặc `video`) |
| `POST /api/v1/rooms/:id/media/recordings/decision` | `sessionEpoch`, `requestId`, `expectedRevision`, `allow` |
| `POST /api/v1/rooms/:id/media/recordings/start` | `sessionEpoch`, `requestId`, `expectedRevision` |
| `POST /api/v1/rooms/:id/media/recordings/stop` | `sessionEpoch`, `requestId` |

- `preferences` gồm đúng 4 cờ boolean: `sendCamera`, `receiveCamera`, `microphone`, `recordingRequested` (mặc định tất cả là `false`). Ngày cảnh báo do server tính theo múi giờ tài khoản lấy từ Identity.
- Quyền ghi hình ràng buộc chặt theo phòng, người yêu cầu, `requestId`, `revision` và `sessionEpoch` hai phía. Trạng thái: `requested` → `approved` → `recording` → `stopped` (hoặc `denied`). Việc phê duyệt tách biệt với thao tác bấm bắt đầu ghi, và việc xác nhận cảnh báo hằng ngày không cấp quyền ghi hình.
- Tín hiệu signaling (`offer`/`answer`/`candidate`) có định kiểu rõ ràng, gắn `requestId` và `destinationEpoch`; không chấp nhận JSON tùy ý hoặc dùng lại epoch của phòng khác.

## 2. Trách nhiệm thiết bị cục bộ và giới hạn

- Giữ camera/micro ở trạng thái **tắt** cho tới khi người dùng chủ động bật và cấp quyền trình duyệt. Khi bị thu hồi đồng thuận, rời phòng, đổi tài khoản hoặc lỗi thiết bị, dừng ngay luồng thu/ghi và giải phóng kết nối peer.
- Lưu trữ bản ghi nằm cục bộ trên trình duyệt (`local-recordings.ts`); các tuyến backend này không cung cấp dịch vụ tải tệp media lên máy chủ.
- Giới hạn hiện tại (nguồn chuẩn là `MEDIA_LIMITS`): tối đa `120` giây / `32 MiB` mỗi clip, lease phiên `15` giây, heartbeat `5` giây, lưu giữ tín hiệu signaling `120` giây, SDP tối đa `64 KiB`, ICE candidate tối đa `2 KiB`.

## 3. Kích hoạt và biến môi trường

Dịch vụ `community` đọc `COMMUNITY_MEDIA_ENABLED=1`, `COMMUNITY_MEDIA_ICE_URLS` (mảng JSON), `COMMUNITY_MEDIA_ICE_POLICY` (`all` hoặc `relay`) và `COMMUNITY_MEDIA_TURN_SECRET`. URL TURN bắt buộc có secret phía server (không bao giờ lộ secret ra cấu hình frontend) và cấp credential có hạn theo đồng hồ server. Khi media tắt, mọi tuyến media trả `503 MEDIA_UNAVAILABLE`.
