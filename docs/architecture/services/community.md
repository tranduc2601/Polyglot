---
status: active
owner: architecture
last_verified: 2026-12-19
---

# Community Service (`apps/community`)

- Cổng mặc định: `4103`
- Cơ sở dữ liệu: `community` (30 bảng chính)
- Tệp nguồn chính: `apps/community/app.ts`, `repository.ts`, `anti-churn.ts`, `safety.ts`, `media.ts`, `media-ice.ts`, `room-media.ts`, `exam-observations.ts`, `questions.ts`

## 1. Vai trò trong hệ thống

Community phụ trách toàn bộ tương tác xã hội thời gian thực giữa người học:
1. Hàng đợi ghép đôi luyện nói 1:1 (`queue_tickets`, `matches`) ở cả hai chế độ `practice` và `ranked`.
2. Phòng chat song ngữ (`room_messages`) kèm Bilingual Cue Cards và hệ thống xếp hạng ẩn danh (`ranking_ratings`, `ranking_standings`, `ranking_preferences`).
3. Chống hủy ghép liên tục (`anti-churn.ts`) và đóng băng bằng chứng an toàn phòng chat (`safety.ts`).
4. Signaling WebRTC, quản lý lease phiên media, đồng thuận ghi hình và cấu hình ICE/TURN (`media.ts`, `media-ice.ts`, `room-media.ts`).
5. Lưu trữ và rà soát phiên giám sát thi (`exam-observations.ts`) khi `EXAM_OBSERVATIONS_ENABLED` bật.

## 2. Cơ chế chống Churn (`apps/community/anti-churn.ts`)

Ngăn người dùng vào hàng đợi rồi hủy/thoát phòng liên tục bằng cơ chế phạt leo thang 3 cấp theo cả tài khoản, thiết bị và IP:

1. **Kiểm tra trước khi ghép (`requireMatchmakingAvailable`):** truy vấn đồng thời 3 bảng:
   - `cooldowns` theo `user_id`
   - `matchmaking_device_cooldowns` theo `device_fingerprint` (`HMAC-SHA256` hex 64 ký tự ký bằng `INTERNAL_SECRET` từ Gateway; lưu ý xoay `INTERNAL_SECRET` sẽ làm mất khớp các cooldown đang hoạt động)
   - `matchmaking_ip_cooldowns` theo `ip_fingerprint` (áp dụng khi `principal.freshDevice` là `true`, tức client xóa cookie để tạo thiết bị mới)
   Nếu còn hạn cooldown, trả ngay `429 MATCHMAKING_COOLDOWN` kèm `cooldownUntil`, `reason` và `retryAfterSeconds`.
2. **Ghi nhận hủy ghép (`recordChurn`):**
   - Lưu sự kiện vào bảng `cancellations` kèm `device_fingerprint` và `ip_fingerprint` gần nhất từ `queue_tickets`.
   - Đếm số lần hủy trong cửa sổ **5 phút gần nhất** (tính từ sau mốc `last_triggered_at`).
   - Khi số lần hủy của tài khoản hoặc của thiết bị đạt **từ 3 lần trở lên**, kích hoạt cooldown leo thang theo 3 mức:
     - Mức 1: `60` giây
     - Mức 2: `300` giây (5 phút)
     - Mức 3: `900` giây (15 phút)
   - Ghi đồng thời vào cả 3 bảng `cooldowns`, `matchmaking_device_cooldowns` và `matchmaking_ip_cooldowns`, đồng thời dọn các bản ghi `cancellations` quá 30 ngày.

## 3. An toàn phòng học và Đóng băng bằng chứng (`apps/community/safety.ts`)

Khi xảy ra báo cáo vi phạm (`reason = "report"`) hoặc tắt camera đột ngột trong tình huống yêu cầu (`reason = "camera_off"`), `freezeRoomSafety` thực hiện trong một transaction:

1. **Tạo snapshot bằng chứng bất biến:** gom **metadata** (`id`, `user_id`, `client_id`, `created_at` — **không lưu nội dung `room_messages.text`**) của tối đa `1,024` sự kiện tin nhắn gần nhất trong `room_messages`, thông tin phiên media (`community_room_media_sessions`) và tối đa `4,096` biên nhận tín hiệu WebRTC (`community_room_media_signal_receipts`), ghi vào `match_safety_events`. Bảng này có trigger PL/pgSQL `immutable_match_safety_event` cấm tuyệt đối `UPDATE` và `DELETE`.
2. **Chặn ghép lại cặp người dùng:** ghi cặp `(LEAST(user_a, user_b), GREATEST(user_a, user_b))` vào `match_safety_pairs` để hệ thống không ghép lại hai người này.
3. **Chống lạm dụng nút báo cáo trong chế độ Ranked:** nếu một tài khoản kích hoạt đóng băng trong trận `ranked` đang diễn ra từ **3 lần trở lên trong 24 giờ**, tự động áp dụng cooldown `ranked_safety_freeze_review` tăng dần (`15` phút mỗi lần vượt ngưỡng, tối đa `60` phút).
4. **Ngắt toàn bộ media và phiên phòng:** đóng tất cả `community_room_media_sessions`, tăng `consent_revision`, xóa tín hiệu WebRTC chờ, dừng yêu cầu ghi hình (`community_room_recording_requests`), chuyển `matches` và `queue_tickets` sang `cancelled`.
5. **Xóa tin nhắn phòng luyện tập:** nếu phòng ở chế độ `practice`, lưu dấu vết thống kê vào `purged_chat_usage` rồi xóa nội dung `room_messages` của phòng đó.

## 4. WebRTC Signaling và Media (`media.ts`, `media-ice.ts`, `room-media.ts`)

- Bật qua `COMMUNITY_MEDIA_ENABLED`, quản lý phiên theo `session_epoch`, thời hạn `lease_until` và bảng tín hiệu `community_room_media_signals`.
- `media-ice.ts` cấp cấu hình STUN/TURN từ `COMMUNITY_MEDIA_ICE_URLS`, ký credential tạm thời bằng `COMMUNITY_MEDIA_TURN_SECRET` và mặc định chính sách `relay` (`COMMUNITY_MEDIA_ICE_POLICY`) để không lộ IP thật giữa hai người học.
- Kiểm soát chi phí media qua ngân sách toàn cục (`MEDIA_BUDGET_GLOBAL`) và theo tài khoản (`MEDIA_BUDGET_PER_ACCOUNT`).

## 5. Dữ liệu sở hữu & Schema

- **Physical Schema (30 bảng, 36 index, 1 trigger):** [schema/community.md](../data/schema/community.md)
- **Kiến trúc dữ liệu liên quan:** [Tổng quan Kiến trúc Dữ liệu](../data/overview.md), [Hợp đồng JSONB](../data/jsonb-contracts.md), [Vòng đời, Retention & PII](../data/lifecycle-pii-retention.md).
