---
status: active
owner: backend-api
last_verified: 2026-12-19
---

# API Thi thử từ ngân hàng đề (Mock Exam API)

Mọi tuyến đều yêu cầu xác thực dưới tiền tố `/api/v1`; phản hồi có dạng `{data: ...}` với header `Cache-Control: private, no-store`. Danh tính, ngôn ngữ UI và ngôn ngữ môn học độc lập với nhau. Lượt thi thử không cấp hoàn thành khóa học, không mở quyền placement và không cộng điểm bảng xếp hạng.

## 1. Khám phá và biên dịch ngân hàng đề

Chạy `node scripts/build-testbank-index.mjs` trên thư mục chỉ đọc `../../TaiLieu`, sau đó kiểm chứng bằng `node scripts/verify-testbank-output.mjs`. Đầu ra nằm trong thư mục bị Git bỏ qua `data/testbank`: gồm `index.json` chỉ chứa metadata và các tệp đề riêng tư bất biến gắn checksum. Sau khi biên dịch lại, khởi động lại dịch vụ `learning` để nạp bản chụp mới; các lượt thi cũ vẫn giữ nguyên nội dung nguồn đã đóng băng.

Kho dữ liệu hiện đo được `248` tệp nguồn / `4.941` ranh giới đề (bao gồm C2, HSK 7–9 và VSTEP 6): toàn bộ `4.941` đề đều chạy được (`3.134` ready / `1.807` partial, `43.668` câu chấm tự động / `25.156` mục tự luận chưa chấm / `0` unavailable). Các đề thiếu đáp án chuyển thành tác vụ `unassessed`; đáp án xung đột được cách ly. Bản chép lời nghe không kèm tệp audio khớp được gắn nhãn luyện đọc thay vì tính điểm kỹ năng Nghe.

| Phương thức / Tuyến | Đầu vào | Đầu ra |
|---|---|---|
| `GET /api/v1/mock-exams` | `q` ≤ 160, `sourcePath` ≤ 240, `language=en\|zh\|vi\|trilingual`, `page` 1–100000, `pageSize` 1–50 | `{revision, items, total, page, pageSize, hasNextPage, sourceCount}`; tóm tắt không chứa câu hỏi hay đáp án |
| `GET /api/v1/mock-exams/:id` | ID ổn định `testbank-<24hex>` | Tóm tắt một đề gồm revision hiện tại, số câu khách quan/chưa chấm, nguồn gốc và mã cảnh báo |
| `POST /api/v1/mock-exams/:id/attempts` | `{requestId: uuid, revision: sha256}` | `201` tạo lượt thi bất biến không chứa đáp án; lượt đang mở của cùng chủ sở hữu/đề sẽ nối lại đúng hạn nộp gốc |
| `GET /api/v1/mock-attempts` | `page`, `pageSize` | Danh sách phân trang lượt thi gần đây và kết quả của chủ sở hữu |
| `GET /api/v1/mock-attempts/:id` | UUID | Ảnh chụp đề sở hữu, câu trả lời/revision đã lưu, `serverTime`, `expiresAt`, `result: null` cho tới khi hoàn tất |
| `PUT /api/v1/mock-attempts/:id/answers` | `{answers: Record<itemId, string>, expectedRevision: number}` | Trả về câu trả lời/revision/`serverTime` mới; nháp cũ lệch revision trả `409` |
| `POST /api/v1/mock-attempts/:id/submit` | `{requestId: uuid, answers, expectedRevision}` | Kết quả đóng băng kèm điểm khách quan, đáp án/giải thích nguồn và lời giải đầy đủ |
| `POST /api/v1/mock-attempts/:id/advance` | `{requestId: uuid, expectedStage: 1\|2\|3, expectedRevision}` | Chuyển chặng kế tiếp của đề thích ứng (adaptive) hoặc chốt kết quả cuối bằng câu trả lời đã lưu trên server |

Lệnh phát hành đề lưu `(userId, requestId, inputHash, attemptId)` để phát lại an toàn khi mất gói phản hồi. Idempotency khi nộp bài tính theo lượt thi và payload câu trả lời đã chuẩn hóa: cùng câu trả lời trả lại kết quả đã đóng băng, đổi câu trả lời trả `409`.

Đề thích ứng 100 câu chạy theo 3 chặng `30/40/30` với hai ngưỡng chặng `18/30` và `32/40`; dưới ngưỡng sẽ kết thúc sớm (không tự quy đổi sang chứng chỉ CEFR/HSK/IRT). Chỉ câu hỏi/đoạn văn của chặng đang mở được gửi ra; mọi ghi đè chặng cũ/tương lai đều bị từ chối. Hết giờ sẽ chấm các chặng đã đi qua bằng nháp trên server; câu chưa mở không bị tính sai giả.

## 2. Thời gian, đồng thời và giới hạn

Hàm `clock_timestamp()` trong DB quyết định hết hạn sau khi khóa hàng chủ sở hữu. Lưu muộn sau khi chốt trả `409`. Trình duyệt chỉ dùng mốc `serverTime` và đồng hồ đơn điệu `performance.now()`, không dùng đồng hồ máy khách làm căn cứ. Phát hành đồng thời được tuần tự hóa theo từng chủ sở hữu (tối đa `8` đề đang mở chưa hết hạn). Giới hạn tối đa `384` khóa câu trả lời, `8.000` ký tự/giá trị, body `256 KiB`; đề nguồn bất biến giới hạn `2 MiB` / `256` câu khách quan / `128` mục tự luận.

Đáp án và lời giải nguồn chỉ xuất hiện sau khi lượt thi kết thúc. Đề không có câu chấm tự động trả `score: null`, tuyệt đối không bịa số `0`.

## 3. Tích hợp Web và kiểm thử

`apps/web/src/mock-exam-api.ts` xuất các hàm `listMockExams`, `issueMockExam`, `getMockAttempt`, `saveMockAnswers`, `submitMockExam`, `advanceMockStage` và `listMockAttempts` (hỗ trợ `AbortSignal`). Tuyến giao diện: `#mock-exams[/encodedSourcePath]` và `#mock-attempt/:uuid`. Bộ kiểm thử nằm tại `tests/native/mock-exam-live.mts` và `tests/mock-exam.test.ts`.
