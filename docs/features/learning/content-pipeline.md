---
status: active
owner: backend-learning
last_verified: 2026-12-19
---

# Quy trình Biên soạn và Biên dịch Học liệu (Content Pipeline)

Tài liệu này mô tả luồng xử lý dữ liệu học liệu đầu cuối trong Polyglot Platform: từ kho nguồn gốc `TaiLieu/` (Zone C) qua bước kiểm duyệt chất lượng, biên dịch sang Vault bài học, Testbank thi thử có tách đáp án, âm thanh có căn thời gian MFA, nhận dạng giọng nói, từ điển Pinyin và dữ liệu nét chữ Hán (`hanzi-writer`).

## 1. Ranh giới Zone C (`TaiLieu/`) và cơ chế khóa tệp

Kho học liệu gốc nằm ngoài cây mã nguồn Git tại `<workspace-root>/TaiLieu` (gọi là **Zone C**). Đây là vùng dữ liệu chỉ đọc đối với toàn bộ quy trình biên dịch runtime.

- **Cấu trúc nguồn chính**:
  - `master-*.md`: giáo trình lõi, danh mục từ vựng, ngữ pháp và bài đọc phân tầng theo cấp độ.
  - `testbank-*.md`: ngân hàng đề thi chuẩn hóa (gồm đề bài, hướng dẫn chấm và bài mẫu).
  - `graded-readers/`: kho bài đọc phân cấp theo trình độ.
- **Cơ chế bảo vệ `locked-manifest.txt`**: Tệp `agent-bridge/locked-manifest.txt` (nằm ở workspace cha ngoài repo độc lập `polyglot-platform`) khóa cứng `771` đường dẫn học liệu đã kiểm duyệt. Mọi script tự động hóa phải đối chiếu hàm kiểm tra `isLockedPath` trước khi ghi hoặc dọn dẹp, tuyệt đối không sửa đè hay xóa các tệp trong danh sách khóa và toàn bộ nhóm `testbank-*.md`.

## 2. Giai đoạn 1: Kiểm duyệt chất lượng nguồn

Trước khi đưa dữ liệu vào biên dịch, kho `TaiLieu/` được rà soát bằng hai script chuyên trách:

- **Kiểm toán chất lượng (`scripts/audit-tailieu-quality.mjs`)**:
  - Kiểm tra cấu trúc tiêu đề H1 hợp lệ và phân mục bài đọc.
  - Kiểm tra độ đầy đủ của phần giải nghĩa tiếng Việt thông qua hàm `hasVietnameseGloss` (yêu cầu tối thiểu `>= 8` dấu thanh/ký tự tiếng Việt có dấu để phát hiện sớm lỗi thiếu bản dịch hoặc lỗi mã hóa font).
  - Tôn trọng tuyệt đối `isLockedPath` (`locked-manifest.txt` và `testbank-*.md`).
  - Xuất báo cáo tổng hợp ra `polyglot-workspace/reports/tailieu-quality-audit.json` (tại workspace cha ngoài repo độc lập `polyglot-platform`).
- **Dọn dẹp tệp nháp chưa khóa (`scripts/clean-tailieu-nonlocked.mjs`)**: Chỉ xử lý các tệp ngoài vùng khóa khi cần chuẩn hóa lại bản nháp trước đợt biên dịch mới.

## 3. Giai đoạn 2: Biên dịch Vault học liệu

Dữ liệu bài học sau kiểm duyệt được đóng gói thành cấu trúc tra cứu nhanh cho dịch vụ học tập:

1. `scripts/build-tailieu-vault-index.mjs`: Quét kho nguồn và lập chỉ mục danh mục bài học (`vault/catalog.json`).
2. `scripts/compile-vault-lessons.mjs`: Biên dịch từng bài học thành gói JSON chuẩn hóa dùng cho màn hình học, thẻ SRS và Mistake Clinic.
3. `scripts/verify-vault-output.mjs`: Kiểm tra tính toàn vẹn đầu ra của Vault (catalog, cấu trúc bài học biên dịch và không còn tệp rác).

## 4. Giai đoạn 3: Biên dịch Testbank, Ẩn đáp án và Errata

Quy trình biên dịch đề thi tách biệt nghiêm ngặt giữa dữ liệu đề hiển thị cho thí sinh và đáp án chấm điểm ở phía máy chủ.

- **Biên dịch chỉ mục đề (`scripts/build-testbank-index.mjs`)**:
  - Phân tích cấu trúc Markdown của từng đề theo 3 mốc: `formHeading` (phần đề), `solutionHeading` (phần đáp án/giải thích) và `modelHeading` (bài mẫu viết/nói).
  - Sinh định danh ổn định dạng `testbank-<sha24>` dựa trên hàm băm nội dung để đảm bảo phiên bản đề nhất quán giữa các lần build.
  - **Lọc lộ đáp án**: Mọi câu hỏi xuất ra phía client bắt buộc đi qua hàm `withoutInlineAnswer` trong `packages/contracts/testbank-privacy.mjs` để loại bỏ sạch các đánh dấu đáp án nội tuyến.
- **Lớp đính chính không sửa nguồn (`scripts/build-testbank-errata.mjs`)**: Vì các tệp `testbank-*.md` nằm trong vùng khóa, mọi chỉnh sửa lỗi chính tả hoặc đáp án được phát hiện sau phát hành đều đóng gói thành lớp phủ Errata Overlay thay vì sửa trực tiếp tệp gốc.
- **Kiểm chứng đầu ra**: Chạy `scripts/verify-testbank-output.mjs` và `scripts/verify-v4-staged-testbanks.mjs` để xác nhận không có câu hỏi nào bị rò rỉ đáp án sang payload thí sinh và toàn bộ mã đề khớp chỉ mục.

## 5. Giai đoạn 4: Chuẩn bị Audio, Căn thời gian MFA và Speech ASR

### Âm thanh bài học và nén đa phương tiện

1. **Thiết lập môi trường Python nhúng (`scripts/prepare-audio.mjs`)**:
   - Tạo môi trường Python `3.12.8` biệt lập ngay tại `.data/tools/audio-python` để không xung đột với Python hệ thống.
   - Cài đặt chính xác bộ thư viện ghim phiên bản: `sherpa_onnx==1.13.8`, `numpy==2.2.6`, `onnx==1.20.1`, `onnxruntime==1.24.4`, `rapidfuzz==3.14.3`.
   - Tải và kiểm tra các mô hình âm thanh khai báo trong `scripts/audio-models.json`.
2. **Nén hàng loạt sang Opus/AAC (`scripts/optimize-media-assets.mjs`)**:
   - Chạy lệnh tối ưu có hỗ trợ tiếp tục khi gián đoạn:
     ```bash
     node scripts/optimize-media-assets.mjs --resume --concurrency 4
     ```
   - Xuất tệp `.ogg` (Opus) / AAC kèm dữ liệu căn thời gian từ (MFA JSON) vào thư mục `/audio-compressed/` và tạo tệp `audio-compressed-manifest.json`.
3. **Kiểm chứng tương đương codec (`scripts/verify-audio-codec-parity.mjs`)**: Đảm bảo mọi bản ghi WAV nguồn đều có bản nén tương ứng và khớp độ dài, không bị cắt cụt âm cuối.

### Nhận dạng giọng nói (Speech ASR)

- Script `scripts/prepare-speech.mjs` (`npm run speech:prepare`) chuẩn bị bộ mô hình nhận dạng giọng nói cục bộ dựa trên `sherpa-onnx` **Whisper-base INT8** kết hợp **Silero VAD** để lọc khoảng lặng.
- **Quy ước kỹ thuật**: Hệ thống dùng hoàn toàn chuỗi mô hình `sherpa-onnx` INT8, không sử dụng tệp `ggml-base.bin` của kiến trúc cũ.

## 6. Giai đoạn 5: Từ điển Pinyin và Dữ liệu nét chữ Hán

### Từ điển Pinyin theo chương trình học

- Hai script `scripts/pinyin-dictionary.py` và `scripts/compile-curriculum-dictionary.py` tổng hợp dữ liệu phiên âm và phân tách từ cho toàn bộ học liệu tiếng Trung.
- Đầu ra đặt tại `apps/web/public/pinyin/lexicon.tsv` và `apps/web/public/pinyin/manifest.json`.
- Giấy phép dữ liệu tuân thủ CC-BY-SA-4.0 cho từ điển mở và MIT cho bộ tách từ `jieba`.

### Dữ liệu nét chữ Hán (`hanzi-writer`)

- Script `scripts/prepare-strokes.mjs` (`npm run prepare:strokes`) đọc nguồn từ `node_modules/hanzi-writer-data` và biên dịch thành các tệp JSON phân mảnh (sharded) đặt tại `apps/web/public/strokes/v2.0.1/`.
- Trước khi ghi ra đĩa, bộ biên dịch xác thực từng ký tự phải có mảng nét `strokes` bắt đầu bằng lệnh đường dẫn SVG `"M"` và mảng tọa độ dẫn hướng `medians` hợp lệ để thành phần luyện viết trên `apps/web` không bị lỗi render.

## 7. Trình tự lệnh biên dịch chuẩn

Khi cập nhật học liệu mới hoặc dựng lại toàn bộ dữ liệu từ nguồn, chạy theo đúng thứ tự sau:

```bash
# 1. Kiểm duyệt chất lượng nguồn TaiLieu/
node scripts/audit-tailieu-quality.mjs

# 2. Biên dịch và kiểm chứng Vault + Testbank + Errata
node scripts/build-tailieu-vault-index.mjs
node scripts/compile-vault-lessons.mjs
node scripts/verify-vault-output.mjs
node scripts/build-testbank-index.mjs
node scripts/build-testbank-errata.mjs
node scripts/verify-testbank-output.mjs

# 3. Chuẩn bị Audio, Speech và tối ưu nén
npm run audio:prepare
npm run speech:prepare
node scripts/optimize-media-assets.mjs --resume --concurrency 4
node scripts/verify-audio-codec-parity.mjs

# 4. Biên dịch Pinyin và nét chữ Hán
npm run prepare:strokes
```

Khi gặp sự cố khóa `.data/`, thiếu tệp nén `/audio-compressed/` hoặc lỗi tải mô hình trong quá trình chạy các bước trên, tra cứu quy trình khắc phục tại [docs/runbooks/audio-and-stroke-sync.md](../../runbooks/audio-and-stroke-sync.md) và [docs/runbooks/pglite-data-lock.md](../../runbooks/pglite-data-lock.md).

## Tài liệu liên quan

- [Kiến trúc Learning Service](../../architecture/services/learning.md)
- [TaiLieu Vault API](../../api/vault-api.md)
- [Kiến trúc Giáo trình & Độ phủ Cấp độ](../../curriculum/README.md)
