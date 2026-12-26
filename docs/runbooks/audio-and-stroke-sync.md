---
status: active
owner: platform-ops
last_verified: 2026-12-19
---

# Runbook: Xử lý lỗi đồng bộ Assets, Audio, Nét chữ và Speech

## 1. Dấu hiệu nhận biết

- Giao diện thiếu file âm thanh bài học (`.ogg` / `.wav`), không hiển thị căn chỉnh từ MFA trong Dictation Studio, hoặc báo thiếu Vault/Testbank.
- `npm run audio:prepare` hoặc `npm run audio:verify` báo lỗi:
  - `Missing verified runtime file in offline mode`
  - `Audio runtime download checksum mismatch`
  - `Local audio Python runtime is unavailable; run preparation online once`
- `npm run speech:prepare` báo lỗi thiếu `SPEECH_PYTHON` hoặc sai phiên bản `sherpa-onnx` / `numpy`.
- `npm run prepare:strokes` báo `Invalid stroke data version` hoặc `Invalid stroke data for <char>`.

## 2. Chẩn đoán theo từng phân hệ

### Trường hợp A: Thiếu gói dữ liệu sẵn có (Vault, Testbank, Opus `.ogg`, MFA JSON)

Ưu tiên dùng `assets:sync` thay vì tự dựng lại toàn bộ audio từ đầu:

```powershell
Set-Location '<repo-root>'

# Đồng bộ đầy đủ (~329 MiB: Vault + Testbank + Opus + MFA)
npm run assets:sync

# Chỉ đồng bộ dữ liệu backend khi không cần audio
npm run assets:sync -- --only=vault,testbank

# Chỉ tải thêm gói WAV dự phòng (~2.5 GiB tùy chọn)
npm run assets:sync -- --only=audio-wav
```

Nếu tải từ GitHub Release bị giới hạn mạng hoặc cần dùng mirror nội bộ, đặt biến `POLYGLOT_ASSETS_BASE_URL` trỏ về nguồn mirror hợp lệ trước khi chạy lại.

### Trường hợp B: Lỗi `audio:prepare` hoặc `audio:verify`

1. Kiểm tra Python nhúng cục bộ tại `.data/tools/audio-python/python.exe` có đúng bộ phiên bản đã ghim hay không (`sherpa_onnx==1.13.8`, `numpy==2.2.6`, `onnx==1.20.1`, `onnxruntime==1.24.4`, `rapidfuzz==3.14.3`):

```powershell
.\.data\tools\audio-python\python.exe -c "import sherpa_onnx,numpy,onnx,onnxruntime,rapidfuzz; print(sherpa_onnx.__version__, numpy.__version__, onnx.__version__, onnxruntime.__version__, rapidfuzz.__version__)"
```

2. Nếu gặp lỗi `checksum mismatch` hoặc giải nén dở dang:
   - Xóa các tệp `*.download` còn sót trong `.data/tools/audio-python/`.
   - Chạy lại `npm run audio:prepare` khi có kết nối mạng ổn định (không truyền `--offline`).
3. Nếu máy đã có sẵn môi trường Python 3.12+ đúng phiên bản các thư viện trên, đặt biến `POLYGLOT_AUDIO_PYTHON=<đường-dẫn-python.exe>`.
4. Kiểm tra đồng nhất giữa codec nén Opus/AAC và manifest:

```powershell
npm run audio:verify
node scripts/verify-audio-codec-parity.mjs
```

### Trường hợp C: Lỗi `speech:prepare` (Local STT Whisper-base INT8 + Silero VAD)

1. Đảm bảo đã chạy xong `npm run audio:prepare` trước (để có `.data/tools/audio-python/python.exe`) hoặc đã đặt `SPEECH_PYTHON`.
2. Chạy lại chuẩn bị STT:

```powershell
npm run speech:prepare
```

3. Tuyệt đối không chép tay tệp `ggml-base.bin` vào thư mục mô hình; pipeline chỉ chấp nhận mô hình `sherpa-onnx` đã kiểm mã băm SHA-256.
4. Nếu cần chạy kiểm tra mà không cài lại gói pip, thêm cờ `--offline`: `npm run speech:prepare -- --offline`.

### Trường hợp D: Lỗi `prepare:strokes` (Dữ liệu nét chữ Hán `hanzi-writer`)

1. Kiểm tra gói `hanzi-writer-data` trong `node_modules/` có bị thiếu hoặc hỏng không:

```powershell
Test-Path node_modules/hanzi-writer-data/package.json
```

2. Nếu thiếu hoặc bị lỗi phiên bản, cài lại sạch dependencies rồi biên dịch lại shard nét chữ vào `apps/web/public/strokes/`:

```powershell
npm ci
npm run prepare:strokes
```

## 3. Xác minh sau khi khắc phục

1. Kiểm tra manifest audio offline: `npm run audio:verify`.
2. Kiểm tra nét chữ được tạo đủ trong `apps/web/public/strokes/`.
3. Chạy `npm run verify` để đảm bảo build và guardrails đều xanh.
