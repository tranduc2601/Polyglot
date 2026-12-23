---
status: active
owner: backend-api
last_verified: 2026-12-19
---

# API Đánh giá đầu vào 4 kỹ năng (Four-Skill Placement API)

Mọi bài placement tiếng Anh/tiếng Trung mới tạo qua `POST /api/v1/placement` mặc định dùng phiên bản `four-skills-v2`. Các lượt cũ đang mở hoặc đã hoàn tất vẫn giữ nguyên ảnh chụp đề, câu hỏi, hạn giờ gốc, chính sách giám sát và kết quả đã ghim.

## 1. Cấu trúc 4 phần và chuẩn bị/nối lại

`Attempt.placement.sections` sắp theo thứ tự **Listening → Reading → Writing → Speaking**, mỗi phần gồm `skill`, `title` đã bản địa hóa và `questionIds`:
- **Listening:** chứa `kind: 'listening'` và `audio: { src, sha256, durationSeconds }`, không kèm transcript.
- **Reading:** giữ chẩn đoán đa trình độ với 4 lựa chọn phân biệt mỗi câu.
- **Writing:** nhận câu trả lời gõ phím và tách riêng mục luyện viết tay tùy chọn.
- **Speaking:** dùng audio mẫu riêng biệt (không lộ nội dung bài nghe), yêu cầu đồng thuận ghi âm và nhãn bỏ qua đã bản địa hóa.

`GET /api/v1/courses/:id/placement/preparation` trả về `PlacementPreparation` kèm metadata xem trước tùy chọn mà không tự mở lượt hay chạy đồng hồ. Hash xem trước khóa chặt bộ câu hỏi/media/thời gian; bản xem trước cũ trả `409`. Lượt placement đã quá hạn được chốt theo luồng khóa chủ sở hữu trước khi trả về (`state: 'submitted'`, `outcome: 'deadline'`), chỉ chấm câu trả lời đã lưu trên server.

## 2. Danh mục tuyến bằng chứng kỹ năng

Các hàm client nằm tại `apps/web/src/api.ts`: `startFourSkillPlacement`, `savePlacementEvidence`, `getPlacementEvidence`. Mọi tuyến yêu cầu phiên chủ sở hữu hợp lệ và trả `Cache-Control: private, no-store`.

| Tuyến | Đầu vào / Đầu ra |
|---|---|
| `GET /api/v1/placement/capabilities` | Trạng thái khả dụng thực tế của nhận diện giọng nói/chấm phát âm, yêu cầu đồng thuận, hỗ trợ bỏ qua và chính sách không lưu âm thanh thô (không lộ secret/cấu hình provider). |
| `PUT /api/v1/attempts/:id/placement/:section` | Tham số `:section` nhận `speaking` hoặc `handwriting`. Với `speaking`: `{requestId, action: 'skip', reason: 'no-microphone'\|'declined'\|'device-error'}` hoặc `{requestId, action: 'record', consent: true, wav: <base64>}` (chỉ nhận PCM16 mono 16kHz WAV, `0.5–30` giây, body tối đa `1.4 MB`; không nhận điểm hay transcript từ client). Với `handwriting`: `{requestId, action: 'strokes', strokes: [[[x,y],...],...]}` (tọa độ chuẩn hóa `0..1`, tối đa `64` nét / `256` điểm mỗi nét) hoặc lệnh bỏ qua tường minh. |
| `GET /api/v1/attempts/:id/placement/evidence` | Biên nhận Speaking/Handwriting hiện tại của chủ sở hữu để nối lại phiên (không lưu WAV/nét vẽ thô). |

## 3. Idempotency, Chấm điểm và Provider

- Gửi lại cùng `requestId` UUID với payload khác trả `409`. Khóa thuê lệnh bền `90` giây chống gọi trùng provider xuyên instance; lệnh đang chờ xử lý trả `429`. Lệnh `skip` luôn chạy độc lập và thắng các bản ghi đang xếp hàng.
- Tác vụ provider có hạn `18` giây, song song `1` và hàng đợi `4` trên mỗi tiến trình; kết quả đến sau khi nộp/hết hạn không ghi đè kết quả đã đóng băng.
- Kết quả nộp bài bổ sung `Grade.skillBreakdown` (`listening`, `reading`, `writing`, `speaking`). Kỹ năng thiếu/bỏ qua/không khả dụng trả `score: null` (không có micro không bị chấm `0`). `Grade.score` vẫn giữ cơ sở `scoreBasis: 'objective-items-only'`. Mọi điểm âm học hợp lệ đều gắn `requiresHumanCalibration: true`.
- `Grade.recommendations` ưu tiên các kỹ năng thực sự đo được `< 70` (thấp nhất trước), loại trừ phần chưa đánh giá/bỏ qua.
- Adapter nhận diện cục bộ dùng lại `SPEECH_LOCAL=1`. Chấm phát âm trả phí mặc định **tắt**; chỉ bật khi cấu hình tường minh `PLACEMENT_PRONUNCIATION_PROVIDER=azure`, `PLACEMENT_PRONUNCIATION_MAX_SECONDS_PER_DAY > 0` và `AZURE_SPEECH_KEY` / `AZURE_SPEECH_REGION`. Hạn mức được giữ chỗ theo ngày UTC trong bảng `learning_placement_pronunciation_usage` trước khi gọi mạng.
