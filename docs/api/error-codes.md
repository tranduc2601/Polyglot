---
status: active
owner: backend-api
last_verified: 2026-12-19
---

# Mã lỗi chuẩn, Rate Limit và Chiến lược Retry

Mọi dịch vụ trong Polyglot Platform dùng chung error handler tại `packages/runtime/http.ts` và lớp `AppError` tại `packages/runtime/security.ts`. Tài liệu này ghi đầy đủ toàn bộ **205 mã `AppError`** thực tế trong mã nguồn (`apps/` và `packages/`) và được đối chiếu tự động hai chiều bởi `npm run docs:check`.

## 1. Cấu trúc JSON lỗi thống nhất

```json
{
  "error": {
    "code": "MATCHMAKING_COOLDOWN",
    "message": "Hãy chờ trước khi ghép lại.",
    "requestId": "req-01j9...",
    "retryAfterSeconds": 60,
    "cooldownUntil": "2026-12-19T02:30:00.000Z",
    "reason": "repeated_cancellation"
  }
}
```

Các trường tiêu chuẩn:
- `code`: mã lỗi viết hoa dạng `UPPER_SNAKE_CASE`, dùng cho logic xử lý ở client (không parse chuỗi `message`).
- `message`: thông báo đã được bản địa hóa tự động qua `errorMessage(code, locale)` dựa trên header `Accept-Language` (`vi`, `en`, `zh`).
- `requestId`: mã truy vết `x-request-id` dùng để đối chiếu log trên server.
- `fields` (chỉ có khi lỗi validation `400 INVALID_INPUT`): mảng tối đa 12 phần tử `{ "path": "email", "keyword": "format" }`.
- Các trường mở rộng khác (ví dụ `retryAfterSeconds`, `cooldownUntil`, `reason`) được gộp thẳng từ `error.details`.

## 2. Danh mục đầy đủ 205 mã lỗi `AppError`

### 2.1. Nhóm `400` / `405` / `413` / `415` / `422` — Lỗi dữ liệu đầu vào (32 mã)

| HTTP | Mã lỗi (`code`) | Service nguồn | Ý nghĩa / Nguyên nhân | Chiến lược Retry |
|---:|---|---|---|---|
| `400` | `AI_ENDPOINT_NOT_ALLOWED` | `runtime, tutor` | Lỗi nghiệp vụ/hệ thống HTTP 400 (ai endpoint not allowed). | Không retry |
| `400` | `CHECKPOINT_MODE_INVALID` | `learning` | Hãy chọn hình thức làm bài hợp lệ. | Không retry |
| `422` | `DOCUMENT_NO_EXTRACTABLE_TEXT` | `learning` | Không trích xuất được văn bản từ tài liệu (có thể là PDF dạng ảnh quét chưa có OCR). | Không retry |
| `400/409` | `DUPLICATE_QUESTION` | `learning` | Mã câu hỏi bị trùng. | Không retry |
| `400` | `FEEDBACK_MESSAGE_INVALID` | `identity` | Enter 10–4000 characters. | Không retry |
| `400` | `FEEDBACK_PAGE_INVALID` | `identity` | Choose a page in this application. | Không retry |
| `422` | `HELP_CONTEXT_MISS` | `tutor` | Hãy hỏi về từ, câu hoặc nội dung trong bài học này. | Không retry |
| `400` | `ID_MISMATCH` | `learning` | Mã bài không khớp. | Không retry |
| `400` | `INVALID_ANSWER` | `learning` | Hãy chọn một đáp án được cung cấp. | Không retry |
| `400` | `INVALID_ANSWER_REVISION` | `learning` | Phiên bản đáp án không hợp lệ. | Không retry |
| `400` | `INVALID_BIRTH_DATE` | `identity` | Ngày sinh chưa hợp lệ. | Không retry |
| `400` | `INVALID_CHECKPOINT_ANSWER` | `learning` | Hãy chọn một đáp án thuộc bài kiểm tra này. | Không retry |
| `400` | `INVALID_DOCUMENT_FORMAT` | `learning` | Định dạng tài liệu không hợp lệ hoặc không được hỗ trợ. | Không retry |
| `400/405/415` | `INVALID_INPUT` | `gateway, identity, learning, runtime, tutor` | Compressed request bodies are not supported. | Không retry |
| `400` | `INVALID_PHONETIC_ANNOTATION` | `learning` | Phiên âm không khớp văn bản, vị trí từ hoặc phiên bản nguồn. | Không retry |
| `400` | `INVALID_TARGET` | `community` | Chỉ báo cáo người đã tham gia phòng này. | Không retry |
| `400` | `INVALID_TIMEZONE` | `identity, runtime` | Conflicting timezone fields. | Không retry |
| `400` | `INVALID_WRITING_TASK` | `learning` | Kiểm tra bậc luyện viết, mẫu chữ, tính tùy chọn và mã nhiệm vụ. | Không retry |
| `400` | `LANGUAGE_UNAVAILABLE` | `community` | Ngôn ngữ chưa có ngân hàng câu hỏi. | Không retry |
| `400` | `OAUTH_STATE_INVALID` | `identity` | OAuth state không hợp lệ hoặc đã được sử dụng. | Không retry |
| `413` | `PAYLOAD_TOO_LARGE` | `gateway` | Request body exceeds the route limit. | Không retry |
| `400` | `RANKED_LANGUAGE_REQUIRED` | `community` | Thi cần chọn cùng ngôn ngữ Anh hoặc Trung. | Không retry |
| `400` | `RANKING_NAME_INVALID` | `community` | Enter a display name from 1 to 60 characters. | Không retry |
| `400` | `RESOURCE_NOT_ALLOWED` | `tutor` | Chỉ lưu tài liệu từ nguồn tìm kiếm được hỗ trợ. | Không retry |
| `400` | `SELF_BLOCK` | `community` | Không thể chặn chính mình. | Không retry |
| `400` | `SOCKET_CLOSED` | `runtime` | Connection is closed. | Không retry |
| `400` | `SPEECH_AUDIO_INVALID` | `learning, tutor` | Cần WAV PCM16 mono 16kHz, tối đa 30 giây. | Không retry |
| `422/503` | `SPEECH_UNCERTAIN` | `tutor` | No reliable pronunciation result was returned. | Không retry |
| `400` | `UNKNOWN_ANSWER` | `community, learning` | Câu hỏi không thuộc trận. | Không retry |
| `422` | `WORK_DRAWING_INCOMPLETE` | `learning` | Hãy hoàn thành phần viết tay trước khi nộp. | Không retry |
| `422` | `WORK_DRAWING_LIMIT` | `learning` | Bản vẽ quá lớn. Hãy giảm số nét hoặc điểm. | Không retry |
| `422` | `WORK_LENGTH` | `learning` | Bài luyện ngắn không được vượt quá 2048 ký tự. | Không retry |
| `422` | `WORK_PRACTICE_INVALID` | `learning` | Bài tập này không hỗ trợ dữ liệu nét vẽ. | Không retry |
| `400` | `WORK_REVIEW_INVALID` | `learning` | Hãy đánh giá đủ các tiêu chí của bài luyện. | Không retry |

### 2.2. Nhóm `401` / `403` — Lỗi xác thực và phân quyền (15 mã)

| HTTP | Mã lỗi (`code`) | Service nguồn | Ý nghĩa / Nguyên nhân | Chiến lược Retry |
|---:|---|---|---|---|
| `403` | `ADMIN_NETWORK_RESTRICTED` | `gateway, runtime` | Truy cập khu vực quản trị bị chặn ngoài mạng nội bộ (LAN hoặc Tailnet riêng). | Không retry |
| `403` | `BOT_CHALLENGE_FAILED` | `gateway, identity, runtime` | Xác minh chống bot Turnstile không hợp lệ hoặc bị thiếu. | Không retry |
| `403` | `COMMUNITY_AGE_RESTRICTED` | `community` | Tính năng ghép cặp và phòng 1:1 chỉ dành cho người học từ 16 tuổi trở lên. Học cá nhân vẫn sử dụng được. | Không retry |
| `403` | `COMMUNITY_RESTRICTED` | `community` | Quyền cộng đồng đang bị hạn chế. Học cá nhân vẫn sử dụng được. | Không retry |
| `403` | `COURSE_ACCESS_REQUIRED` | `learning` | Hãy kiểm tra đầu vào ở trình độ phù hợp hoặc hoàn thành kiểm tra của khóa trước để mở bài học. | Không retry |
| `403` | `EXAM_NO_HINTS` | `learning, tutor` | Không có trợ giúp trong lượt thi. | Không retry |
| `403` | `FORBIDDEN` | `runtime` | Internal access required. | Không retry |
| `401` | `INVALID_CREDENTIALS` | `identity` | Email hoặc mật khẩu chưa đúng. | Không retry |
| `401` | `INVALID_MFA_CODE` | `identity` | Mã xác thực hai yếu tố TOTP không hợp lệ hoặc đã được sử dụng. | Không retry |
| `403` | `INVALID_ORIGIN` | `runtime` | Nguồn yêu cầu chưa được cho phép. | Không retry |
| `401` | `INVALID_TOKEN` | `runtime` | Access token không hợp lệ hoặc đã hết hạn. | Refresh token 1 lần |
| `401` | `MFA_REQUIRED` | `identity` | Tài khoản yêu cầu mã xác thực hai yếu tố TOTP để đăng nhập. | Không retry |
| `409` | `MFA_ALREADY_ENABLED` | `identity` | Phải tắt xác thực hai yếu tố TOTP hiện tại trước khi thiết lập mã bí mật mới. | Không retry |
| `401` | `REFRESH_TOKEN_REUSE_DETECTED` | `identity` | Phát hiện sử dụng lại refresh token; toàn bộ phiên làm việc đã bị thu hồi. | Không retry |
| `403` | `REVIEW_UNAVAILABLE` | `learning` | Không thể xem đáp án cho lượt kiểm tra đầu vào đã bỏ dở. | Không retry |
| `401` | `SESSION_EXPIRED` | `identity, runtime` | Phiên đăng nhập đã hết hạn. | Refresh token 1 lần |
| `401` | `UNAUTHENTICATED` | `gateway, learning, runtime` | Vui lòng đăng nhập. | Không retry |

### 2.3. Nhóm `404` — Không tìm thấy tài nguyên (22 mã)

| HTTP | Mã lỗi (`code`) | Service nguồn | Ý nghĩa / Nguyên nhân | Chiến lược Retry |
|---:|---|---|---|---|
| `404` | `ACCOUNT_NOT_FOUND` | `identity` | Không tìm thấy tài khoản. | Không retry |
| `404` | `ATTEMPT_NOT_FOUND` | `community, learning, tutor` | Match not found. | Không retry |
| `404` | `CLINIC_MISTAKE_NOT_FOUND` | `learning` | This mistake is not in your submitted work. | Không retry |
| `404` | `COURSE_NOT_FOUND` | `learning` | Không tìm thấy khóa học. | Không retry |
| `404` | `ENROLLMENT_NOT_FOUND` | `learning` | Không tìm thấy khóa đã đăng ký. | Không retry |
| `404` | `FEEDBACK_NOT_FOUND` | `identity` | Feedback not found. | Không retry |
| `404` | `HELP_THREAD_NOT_FOUND` | `tutor` | Conversation not found. | Không retry |
| `404` | `LANGUAGE_NOT_FOUND` | `learning` | Hãy thêm ngôn ngữ trước. | Không retry |
| `404` | `LESSON_NOT_FOUND` | `learning, tutor` | Không tìm thấy phiên bản bài học. | Không retry |
| `404` | `MISSION_NOT_FOUND` | `learning` | Mission not found. | Không retry |
| `404` | `MOCK_EXAM_NOT_FOUND` | `learning` | Không tìm thấy đề thi. | Không retry |
| `404` | `OAUTH_PROVIDER_NOT_FOUND` | `identity` | Nhà cung cấp OAuth chưa được cấu hình. | Không retry |
| `404` | `PET_NOT_FOUND` | `learning` | Companion not found in collection. | Không retry |
| `404` | `QUESTION_NOT_FOUND` | `learning` | Không tìm thấy câu hỏi. | Không retry |
| `404` | `RELEASE_NOT_FOUND` | `learning` | Không tìm thấy phiên bản giáo trình. | Không retry |
| `404` | `REPORT_NOT_FOUND` | `community` | Không tìm thấy báo cáo. | Không retry |
| `404` | `RESOURCE_NOT_FOUND` | `tutor` | Không tìm thấy tài liệu. | Không retry |
| `404` | `ROOM_NOT_FOUND` | `community` | Không tìm thấy phòng. | Không retry |
| `404` | `SESSION_NOT_FOUND` | `identity` | Session not found. | Không retry |
| `404` | `SRS_ITEM_NOT_FOUND` | `learning` | Review item is not available in your unlocked lessons. | Không retry |
| `404` | `USER_DOC_NOT_FOUND` | `learning` | Không tìm thấy tài liệu học này. | Không retry |
| `404` | `VAULT_RESOURCE_NOT_FOUND` | `learning` | Không tìm thấy học liệu. | Không retry |
| `404` | `WORK_TASK_NOT_FOUND` | `learning, tutor` | Không tìm thấy nhiệm vụ luyện tập. | Không retry |

### 2.4. Nhóm `409` — Xung đột trạng thái nghiệp vụ & Revision (85 mã)

| HTTP | Mã lỗi (`code`) | Service nguồn | Ý nghĩa / Nguyên nhân | Chiến lược Retry |
|---:|---|---|---|---|
| `409` | `ALREADY_SUBMITTED` | `community, learning` | Đã nộp đáp án khác. | Không retry |
| `409` | `ANSWER_CONFLICT` | `learning` | Đáp án đã thay đổi trên thiết bị khác. Hãy so sánh trước khi tiếp tục. | Không retry |
| `409` | `ASSESSMENT_UNAVAILABLE` | `learning` | Khóa học chưa có bài kiểm tra đầu vào. | Không retry |
| `409` | `ATTEMPT_CANCELLED` | `learning` | Lượt bài đã được dừng. | Không retry |
| `409` | `ATTEMPT_CLOSED` | `learning` | Lượt kiểm tra đã kết thúc. | Không retry |
| `409` | `ATTEMPT_EXPIRED` | `learning` | Lượt bài đã hết hạn. | Không retry |
| `409` | `ATTEMPT_NOT_EXPIRED` | `learning` | Lượt kiểm tra vẫn còn thời gian. | Không retry |
| `409` | `ATTEMPT_NOT_FINISHED` | `learning` | Finish this placement before reviewing its answers. | Không retry |
| `409` | `BIRTH_DATE_LOCKED` | `identity` | Ngày sinh đã được xác minh và khóa thay đổi. | Không retry |
| `409` | `CHECKPOINT_ACTIVE` | `learning` | Hãy tiếp tục hoặc kết thúc lượt kiểm tra đang có. | Không retry |
| `409` | `CHECKPOINT_BANK_UNAVAILABLE` | `learning` | Chưa có đề kiểm tra phù hợp với giáo trình đã đăng ký. | Không retry |
| `409` | `CHECKPOINT_INELIGIBLE` | `learning` | Hãy hoàn thành đủ bài học bắt buộc trước khi kiểm tra. | Không retry |
| `409` | `CHECKPOINT_PREVIEW_CHANGED` | `learning` | Thông tin đề hoặc thời lượng đã thay đổi. Hãy xem lại trước khi bắt đầu. | Không retry |
| `409` | `CHECKPOINT_RETAKE_REQUIRED` | `learning` | Hãy tải lại kết quả gần nhất trước khi làm lại. | Không retry |
| `409` | `CHECKPOINT_TARGET_UNAVAILABLE` | `learning` | Chưa thể cấp quyền vào khóa học tiếp theo. Hãy thử lại sau. | Không retry |
| `409` | `CHECKPOINT_UNAVAILABLE` | `learning` | Chưa thể mở bài kiểm tra của khóa học này. | Không retry |
| `409` | `COURSE_EXISTS` | `learning` | Mã khóa học đã tồn tại. | Không retry |
| `409` | `COURSE_IMMUTABLE` | `learning` | Không chuyển bài sang khóa khác. | Không retry |
| `409` | `CURRICULUM_AUDIO_NOT_READY` | `learning` | Âm thanh hoặc phần theo dõi chữ chưa đủ hoặc không toàn vẹn. | Không retry |
| `409` | `CURRICULUM_CHANGED` | `learning` | Giáo trình đã thay đổi. Hãy tải lại thông tin bài kiểm tra. | Không retry |
| `409` | `CURRICULUM_INCOMPLETE` | `learning` | Giáo trình chưa đủ nội dung, bản dịch hoặc nguồn tham chiếu. | Không retry |
| `409` | `CURRICULUM_RELEASE_REQUIRED` | `learning` | Mỗi khóa cần một giáo trình đã kiểm chứng với ít nhất 20 bài bắt buộc. | Không retry |
| `409` | `EMAIL_EXISTS` | `identity` | Email này đã được đăng ký. | Không retry |
| `409` | `ENROLLMENT_RELEASE_CONFLICT` | `learning` | Chưa thể xác định phiên bản giáo trình đã đăng ký. | Không retry |
| `409` | `ENROLLMENT_REQUIRED` | `learning` | Hãy chọn khóa học trước. | Không retry |
| `409` | `FEEDBACK_REPLAY_MISMATCH` | `identity` | This request already has different content. | Không retry |
| `409` | `FEEDBACK_REVISION_CONFLICT` | `identity` | This feedback was updated. Reload it before changing its status. | Không retry |
| `409` | `FEEDBACK_STATE` | `identity` | This status transition is not available. | Không retry |
| `409` | `HELP_HISTORY_CHANGED` | `tutor` | Help history was cleared. Send a new question. | Không retry |
| `409` | `HELP_HISTORY_EXPIRED` | `tutor` | This saved conversation has expired. Send a new question. | Không retry |
| `409` | `HELP_REPLAY_MISMATCH` | `tutor` | This request already has different content. | Không retry |
| `409` | `HELP_SCOPE_CHANGED` | `learning, tutor` | Hãy mở lại nội dung trợ giúp. | Không retry |
| `409` | `HELP_THREAD_SCOPE` | `tutor` | Use a conversation from this study context. | Không retry |
| `409` | `IDEMPOTENCY_CONFLICT` | `learning, runtime` | Yêu cầu này đã được dùng cho một thao tác khác. | Không retry |
| `409` | `IDEMPOTENCY_IN_PROGRESS` | `runtime` | A request with this Idempotency-Key is currently in progress. | Retry nhẹ có backoff |
| `409` | `INSUFFICIENT_FOOD` | `learning` | Insufficient food in inventory. | Không retry |
| `409` | `LANGUAGE_EXISTS` | `learning` | Ngôn ngữ này đã tồn tại. | Không retry |
| `409` | `LANGUAGE_INCOMPLETE` | `learning` | Cần đủ bài học và hồ sơ duyệt giáo trình, bản dịch, audio, chấm. | Không retry |
| `409` | `LIBRARY_LIMIT_REACHED` | `tutor` | Đã đạt giới hạn 100 tài liệu đã lưu. | Không retry |
| `409` | `LOCK_BUSY` | `runtime` | Tài nguyên đang được xử lý bởi yêu cầu khác. | Retry nhẹ có backoff |
| `409` | `MATCH_ENDED` | `community` | Trận chưa mở hoặc đã kết thúc. | Không retry |
| `409` | `MATCH_STARTED` | `community` | Trận đã bắt đầu. Dùng rời phòng để kết thúc. | Không retry |
| `409` | `MESSAGE_CONFLICT` | `community` | Mã tin nhắn đã được dùng. | Không retry |
| `409` | `MISSION_ALREADY_CLAIMED` | `learning` | Mission reward already claimed. | Không retry |
| `409` | `MISSION_NOT_COMPLETE` | `learning` | Mission target is not yet met. | Không retry |
| `409` | `MOCK_ANSWER_CONFLICT` | `learning` | Bản trả lời đã được cập nhật ở nơi khác. | Không retry |
| `409` | `MOCK_ATTEMPT_ACTIVE` | `learning` | Submit the attempt before comparing reference points. | Không retry |
| `409` | `MOCK_ATTEMPT_EXPIRED` | `learning` | Lượt thi đã kết thúc. | Không retry |
| `409` | `MOCK_EXAM_STALE` | `learning` | Đề đã được cập nhật. | Không retry |
| `409/503` | `MOCK_EXAM_UNAVAILABLE` | `learning` | Ngân hàng đề chưa sẵn sàng. | Không retry |
| `409` | `MOCK_STAGE_CONFLICT` | `learning` | Complete the active stage using advance. | Không retry |
| `409` | `MOCK_SUBMIT_CONFLICT` | `learning` | Yêu cầu đã thay đổi. | Không retry |
| `409` | `NO_DOWNLOADABLE_TEXT` | `tutor` | Nguồn chưa có bản văn bản có thể lưu. | Không retry |
| `409` | `NOT_PLACEMENT` | `learning` | Lượt này không hỗ trợ hồ sơ bốn kỹ năng. | Không retry |
| `409` | `NOT_PRACTICE` | `community` | Chỉ bỏ qua phòng luyện tập. | Không retry |
| `409` | `NOT_RANKED` | `community` | Phòng này không có đề thi. | Không retry |
| `409` | `OBSERVATION_NOT_FORMAL` | `community, learning` | Only ranked matches require examination observations. | Không retry |
| `409` | `OBSERVATION_NOT_STARTED` | `community` | The match has not started. | Không retry |
| `409` | `OBSERVATION_START_UNKNOWN` | `community` | The historical match start was not recorded. | Không retry |
| `409` | `OFFER_ENDED` | `community` | Lời mời đã kết thúc. | Không retry |
| `409` | `PARTNER_BLOCKED` | `community` | Không thể kết nối. | Không retry |
| `409` | `PET_SPECIES_ALREADY_OWNED` | `learning` | This companion species is already in your collection. | Không retry |
| `409` | `PLACEMENT_EVIDENCE_REPLAY` | `learning` | Mã yêu cầu đã được dùng với nội dung khác. | Không retry |
| `409` | `PLACEMENT_PREVIEW_CHANGED` | `learning` | Đề hoặc thời lượng đã thay đổi. Hãy xem lại trước khi bắt đầu. | Không retry |
| `409` | `PLACEMENT_REQUIRED` | `learning` | Hãy hoàn thành kiểm tra đầu vào trước. | Không retry |
| `409` | `PLACEMENT_REUSE_UNAVAILABLE` | `learning` | Hãy hoàn tất lượt đầu vào đang mở trước khi dùng lại kết quả. | Không retry |
| `409` | `RANKING_PREFERENCE_CHANGED` | `community` | Your ranking preferences changed. Check the latest choice before saving again. | Không retry |
| `409` | `RELEASE_CONFLICT` | `learning` | Bản phát hành hiện tại đã thay đổi. | Không retry |
| `409` | `RELEASE_REPLAY_MISMATCH` | `learning` | Yêu cầu phát hành đã đổi nội dung. | Không retry |
| `409` | `RETAKE_UNAVAILABLE` | `learning` | Hãy hoàn tất đầu vào trước khi làm lại. | Không retry |
| `409` | `ROOM_CLOSED` | `community` | Phòng không còn hoạt động. | Không retry |
| `409` | `SELF_MODIFICATION` | `identity` | Không thể tự khóa tài khoản quản trị đang dùng. | Không retry |
| `409` | `SPEECH_PROCESSOR_CHANGED` | `tutor` | Speech processing changed. Reopen the lesson and confirm before sending. | Không retry |
| `409` | `SPEECH_REPLAY` | `tutor` | Yêu cầu đã được dùng cho bản thu khác. | Không retry |
| `409` | `SPEECH_VERSION` | `tutor` | Bài học đã đổi. Giữ bản thu và mở lại bài học. | Không retry |
| `409` | `SRS_NOT_DUE` | `learning` | This card is scheduled for a later review. | Không retry |
| `409` | `SRS_UNDO_UNAVAILABLE` | `learning` | No recent SRS review can be undone. | Không retry |
| `409` | `STREAK_FREEZE_EMPTY` | `learning` | No streak shields available. | Không retry |
| `409` | `UPGRADE_ACTIVE_ATTEMPT` | `learning` | Hãy hoàn thành hoặc hủy lượt làm bài đang mở trước khi đổi giáo trình. | Không retry |
| `409` | `UPGRADE_REPLAY_MISMATCH` | `learning` | Yêu cầu nâng cấp đã đổi nội dung. | Không retry |
| `409` | `USER_DOC_LIMIT_REACHED` | `learning` | Bạn đã đạt giới hạn tối đa 20 tài liệu học cá nhân. | Không retry |
| `409` | `VAULT_VERSION_CONFLICT` | `learning` | Phiên bản bài học mở rộng đã tồn tại. | Không retry |
| `409` | `VERSION_CONFLICT` | `learning` | Phiên bản bài đã thay đổi. Hãy duyệt lại. | Không retry |
| `409` | `WORK_CONFLICT` | `learning` | Bài đã được lưu ở nơi khác. Giữ bản nháp này và tải bản trên server trước khi sửa tiếp. | Không retry |
| `409` | `WORK_REPLAY_MISMATCH` | `learning` | Yêu cầu đã được lưu với nội dung khác. | Không retry |
| `409` | `WORK_SUBMIT_REQUIRED` | `learning` | Hãy lưu bản nộp trước khi tự đánh giá. | Không retry |

### 2.5. Nhóm `429` — Giới hạn tần suất, Hạn mức & Cooldown (27 mã)

| HTTP | Mã lỗi (`code`) | Service nguồn | Ý nghĩa / Nguyên nhân | Chiến lược Retry |
|---:|---|---|---|---|
| `429` | `BLOCK_LIMIT_REACHED` | `community` | Đã đạt giới hạn danh sách chặn (500). | Chờ `Retry-After` |
| `429` | `CAPTIONS_RATE_LIMIT` | `tutor` | Caption processing is temporarily unavailable. | Chờ `Retry-After` |
| `429` | `CHAT_RATE_LIMIT` | `community` | Gửi quá nhanh. Hãy chờ một chút. | Chờ `Retry-After` |
| `429` | `CHECKPOINT_TOO_MANY_REQUESTS` | `learning` | Bạn đã mở nhiều yêu cầu. Hãy chờ một chút rồi thử lại. | Chờ `Retry-After` |
| `429` | `CURRICULUM_BUSY` | `learning` | Đang kiểm tra âm thanh của giáo trình. | Chờ `Retry-After` |
| `429` | `FEEDBACK_DAILY_LIMIT` | `identity` | The daily feedback limit has been reached. | Chờ `Retry-After` |
| `429` | `FEEDBACK_RATE_LIMIT` | `identity` | Wait a minute before sending another suggestion. | Chờ `Retry-After` |
| `429` | `HELP_AI_LIMIT` | `tutor` | AI guidance is temporarily unavailable. The lesson remains available. | Chờ `Retry-After` |
| `429/503` | `HELP_BUSY` | `tutor` | Không còn đủ thời gian gọi AI. Hãy thử lại sau. | Chờ `Retry-After` |
| `429` | `HELP_PENDING` | `tutor` | A request is already pending for this account. | Chờ `Retry-After` |
| `429` | `HELP_RATE_LIMIT` | `tutor` | Wait before asking again. | Chờ `Retry-After` |
| `429` | `HELP_THREAD_LIMIT` | `tutor` | Clear an old conversation before starting another. | Chờ `Retry-After` |
| `429` | `LIBRARY_RATE_LIMITED` | `tutor` | Quá nhiều yêu cầu tải tài liệu. | Chờ `Retry-After` |
| `429` | `LOGIN_COOLDOWN` | `identity` | Hãy đợi một chút rồi đăng nhập lại. | Chờ `Retry-After` |
| `429` | `MATCHMAKING_COOLDOWN` | `community` | Hãy chờ trước khi ghép lại. | Chờ `Retry-After` |
| `429` | `MOCK_ATTEMPTS_BUSY` | `learning` | Hãy hoàn tất các lượt đang làm. | Chờ `Retry-After` |
| `429` | `NOTES_LIMIT_REACHED` | `learning` | Maximum 200 notes allowed. | Chờ `Retry-After` |
| `429` | `PLACEMENT_EVIDENCE_PENDING` | `learning` | Phần Nói đang được xử lý. Bạn có thể bỏ qua ngay. | Chờ `Retry-After` |
| `429` | `PLACEMENT_RETAKE_COOLDOWN` | `learning` | Bạn vừa làm lại bài kiểm tra đầu vào nhiều lần. Hãy chờ một chút rồi thử lại. | Chờ `Retry-After` |
| `429` | `RATE_LIMITED` | `identity, learning` | Quá nhiều lần thử đổi mật khẩu. Hãy đợi rồi thử lại. | Chờ `Retry-After` |
| `429` | `REGISTER_COOLDOWN` | `identity` | Quá nhiều yêu cầu đăng ký từ địa chỉ này. Hãy đợi một chút rồi thử lại. | Chờ `Retry-After` |
| `429` | `REPORT_RATE_LIMIT` | `community` | Đã gửi nhiều báo cáo; yêu cầu đang được xem xét. | Chờ `Retry-After` |
| `429` | `SPEECH_LIMIT` | `learning, tutor` | Đã hết hạn mức chấm phát âm trong ngày. | Chờ `Retry-After` |
| `429` | `SPEECH_RATE` | `tutor` | Hãy chờ một phút rồi thử lại. | Chờ `Retry-After` |
| `429` | `TIMEZONE_CHANGE_COOLDOWN` | `identity` | Timezone changes are limited to once every30days. | Chờ `Retry-After` |
| `429` | `USER_DOC_BUSY` | `learning` | Hệ thống đang xử lý tài liệu khác. Hãy thử lại sau ít giây. | Chờ `Retry-After` |
| `429` | `WORK_SAVE_LIMIT` | `learning` | Đã đạt giới hạn lưu trong ngày. Hãy thử lại ngày mai. | Chờ `Retry-After` |
| `429` | `WS_RATE_LIMITED` | `runtime` | Message rate limit exceeded. | Chờ `Retry-After` |

### 2.6. Nhóm `499` / `500` / `502` / `503` — Lỗi máy chủ, Circuit Breaker & Hạ lưu (27 mã)

| HTTP | Mã lỗi (`code`) | Service nguồn | Ý nghĩa / Nguyên nhân | Chiến lược Retry |
|---:|---|---|---|---|
| `503` | `AUTHORITY_UNAVAILABLE` | `runtime` | Chưa xác minh được phiên đăng nhập. | Retry tối đa 2–3 lần (idempotent) |
| `503` | `CAPTIONS_UNAVAILABLE` | `tutor` | Caption processing is temporarily unavailable. | Retry tối đa 2–3 lần (idempotent) |
| `503` | `CHECKPOINT_MEDIA_UNAVAILABLE` | `learning` | Chưa thể tải âm thanh của bài kiểm tra. Hãy thử lại sau. | Retry tối đa 2–3 lần (idempotent) |
| `500` | `CHECKPOINT_RESULT_MISSING` | `learning` | Chưa thể tải kết quả bài kiểm tra. | Retry tối đa 2–3 lần (idempotent) |
| `500` | `CHECKPOINT_SNAPSHOT_INVALID` | `learning` | Chưa thể chấm bài kiểm tra này. | Retry tối đa 2–3 lần (idempotent) |
| `503` | `CHECKPOINTS_UNAVAILABLE` | `learning` | Chưa thể mở lượt kiểm tra mới. Lượt đang làm và kết quả của bạn vẫn được lưu. | Retry tối đa 2–3 lần (idempotent) |
| `503` | `CIRCUIT_OPEN` | `runtime` | Kết nối dịch vụ đang tạm ngắt để phục hồi. | Retry tối đa 2–3 lần (idempotent) |
| `499` | `CLIENT_DISCONNECTED` | `gateway` | The client disconnected. | Retry tối đa 2–3 lần (idempotent) |
| `500` | `DECRYPTION_FAILED` | `runtime` | Invalid encrypted envelope format. | Retry tối đa 2–3 lần (idempotent) |
| `500` | `ENCRYPTION_FAILED` | `runtime` | Active encryption key missing. | Retry tối đa 2–3 lần (idempotent) |
| `503` | `FEATURE_DISABLED` | `community` | Ghép cặp trực tiếp đang tạm tắt để bảo trì. | Retry tối đa 2–3 lần (idempotent) |
| `503` | `HELP_AI_UNAVAILABLE` | `tutor` | AI response invalid or unavailable. | Retry tối đa 2–3 lần (idempotent) |
| `503` | `HELP_DEADLINE` | `tutor` | Trợ giúp hết thời gian xử lý; hãy thử lại. | Retry tối đa 2–3 lần (idempotent) |
| `503` | `HELP_DOCUMENT_UNAVAILABLE` | `tutor` | Document guidance is temporarily unavailable. | Retry tối đa 2–3 lần (idempotent) |
| `503` | `HELP_RESPONSE_INVALID` | `tutor` | Source citations are invalid. | Retry tối đa 2–3 lần (idempotent) |
| `500` | `JWT_SIGN_FAILED` | `runtime` | Active JWT signing key not found. | Retry tối đa 2–3 lần (idempotent) |
| `503` | `MAINTENANCE_MODE` | `gateway` | Hệ thống đang ở chế độ bảo trì. Hãy thử lại sau khoảng `Retry-After`. | Chờ `Retry-After` |
| `503` | `OAUTH_DISABLED` | `identity` | OAuth hiện chưa được bật trên hệ thống. | Retry tối đa 2–3 lần (idempotent) |
| `502` | `OAUTH_EXCHANGE_FAILED` | `runtime` | OAuth token exchange failed. | Retry tối đa 2–3 lần (idempotent) |
| `502` | `OAUTH_PROFILE_FAILED` | `runtime` | OAuth profile lookup failed. | Retry tối đa 2–3 lần (idempotent) |
| `503` | `OBSERVATIONS_UNAVAILABLE` | `runtime` | Examination observations are not available. | Retry tối đa 2–3 lần (idempotent) |
| `423` | `PET_LOCKED` | `learning` | Your companion is currently locked. Complete your recovery streak to unlock. | Không retry |
| `503` | `RANKING_ALIAS_BUSY` | `community` | A public label could not be saved. Try again. | Retry tối đa 2–3 lần (idempotent) |
| `503` | `SEARCH_UNAVAILABLE` | `tutor` | Nguồn tài liệu đang gián đoạn. | Retry tối đa 2–3 lần (idempotent) |
| `503` | `SERVICE_OVERLOADED` | `runtime` | Hệ thống đang quá tải tạm thời. Vui lòng thử lại sau. | Retry tối đa 2–3 lần (idempotent) |
| `503` | `SERVICE_UNAVAILABLE` | `gateway` | Chức năng này chưa sẵn sàng. | Retry tối đa 2–3 lần (idempotent) |
| `503` | `SPEECH_UNAVAILABLE` | `learning, tutor` | Chấm phát âm tạm thời chưa sẵn sàng. | Retry tối đa 2–3 lần (idempotent) |
| `503` | `VAULT_UNAVAILABLE` | `learning` | Không đọc được bài học mở rộng. | Retry tối đa 2–3 lần (idempotent) |

## 3. Chính sách Rate Limit và Header phản hồi

- Mọi request qua Gateway nhận bộ header chuẩn rate limit từ `applyRateLimitHeaders` và nhận thêm header `Retry-After` (tính bằng giây) khi trả về `429`.
- Chi tiết ngưỡng từng nhóm (`auth`, `forms`, `devtools`, `heavy`, `ai`, `media`, `ordinary`) xem tại [Gateway Service](../architecture/services/gateway.md).

## 4. Hướng dẫn Client Retry an toàn

1. **Không retry mù quáng các lỗi `400`, `401` (trừ luồng refresh token một lần), `403`, `404`, `409` (trừ nhóm `*_BUSY` / `IDEMPOTENCY_IN_PROGRESS`), `413`, `415`.**
   - Riêng `401 SESSION_EXPIRED` / `INVALID_TOKEN`: chỉ gọi `/api/v1/auth/token/refresh` tối đa 1 lần; nếu refresh thất bại thì chuyển về màn hình đăng nhập.
   - Riêng `409 MOCK_EXAM_STALE` / `VERSION_CONFLICT` / `FEEDBACK_REVISION_CONFLICT`: tải lại trạng thái mới nhất để đồng bộ `revision` thay vì gửi lại payload cũ.
2. **Với `429`:** luôn đọc `Retry-After` (hoặc `error.retryAfterSeconds`) và hiển thị đếm ngược cho người dùng. Không tự động retry liên tục với `MATCHMAKING_COOLDOWN`, `HELP_PENDING`, `HELP_RATE_LIMIT`, `LOGIN_COOLDOWN` hay `TIMEZONE_CHANGE_COOLDOWN`.
3. **Với `502` / `503` (bao gồm `CIRCUIT_OPEN`, `SERVICE_OVERLOADED`, `SERVICE_UNAVAILABLE`) hoặc lỗi mạng tạm thời:**
   - Chỉ tự động retry tối đa 2 đến 3 lần với exponential backoff có jitter (`500ms`, `1500ms`, `3500ms`) cho các request `GET`/`PUT` hoặc các request `POST` có gắn `Idempotency-Key`.
   - Không tự động retry `POST /api/v1/tutor/help` khi nhận `HELP_PENDING` để tránh kẹt hàng đợi của chính tài khoản đó.
