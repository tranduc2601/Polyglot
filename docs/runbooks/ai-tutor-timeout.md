---
status: active
owner: platform-ops
last_verified: 2026-12-19
---

# Runbook: Xử lý sự cố AI Tutor Timeout, Quá tải và Lỗi Provider

## 1. Dấu hiệu nhận biết

- Người dùng nhận mã lỗi từ `/api/v1/tutor/help` hoặc `/api/v1/tutor/chat`:
  - `503 HELP_DEADLINE`: yêu cầu bị hủy do vượt quá thời gian xử lý.
  - `429 HELP_PENDING`: cùng tài khoản đang có một yêu cầu AI khác chưa hoàn tất trong `FairScheduler`.
  - `429 HELP_BUSY`: hàng đợi `FairScheduler` đã chạm ngưỡng `queueLimit = 16` (chạy song song tối đa `concurrency = 2`).
  - `429 HELP_RATE_LIMIT` hoặc `429 RATE_LIMITED`: chạm giới hạn Gateway nhóm `ai` (`6 req / 5 phút` theo user, `12 req / 5 phút` theo IP) hoặc vượt hạn mức ngày trong DB (`tutor_ai_daily_usage` / `tutor_ai_user_daily_usage`).
- Cảnh báo Prometheus `PolyglotCircuitBreakerOpen` trên `service="tutor"` hoặc `PolyglotHighP99Latency` trên `tutor`.
- Ollama cục bộ không khởi động được hoặc báo sai digest (`TUTOR_OLLAMA_DIGEST`).

## 2. Khoanh vùng nhanh nguyên nhân

1. Kiểm tra trạng thái dịch vụ và gói chẩn đoán không chứa secret:

```powershell
Set-Location '<repo-root>'
node scripts/collect-incident-bundle.mjs
```

2. Kiểm tra log của `tutor` để xác định lỗi nằm ở tầng nào:
   - Tầng Gateway (`429 RATE_LIMITED`): lưu lượng tăng đột biến hoặc client gửi lặp.
   - Tầng `FairScheduler` (`429 HELP_PENDING` / `429 HELP_BUSY` / `503 HELP_DEADLINE`): provider phía sau phản hồi chậm làm nghẽn cả 2 slot song song.
   - Tầng Provider (`Ollama` / `Groq` / `Gemini` / `OpenAI`): lỗi mạng, sai API key, hết hạn mức free tier hoặc lỗi SSRF (`400 AI_ENDPOINT_NOT_ALLOWED`).

## 3. Xử lý theo từng nguyên nhân cụ thể

### Trường hợp A: Ollama cục bộ chậm, treo hoặc sai digest (`TUTOR_PROVIDER=ollama` / `hybrid`)

1. Kiểm tra tiến trình Ollama và danh sách model đã tải:

```powershell
ollama list
ollama ps
```

2. Đảm bảo đã tải đúng model gọn nhẹ (`qwen3:4b-instruct`, Q4_K_M ~2.5 GB):

```powershell
ollama pull qwen3:4b-instruct
```

3. Nếu upstream đổi digest khiến kiểm tra `TUTOR_OLLAMA_DIGEST` từ chối khởi động:
   - Môi trường dev local: đặt `TUTOR_OLLAMA_DIGEST=any` trong `.env`.
   - Môi trường production: lấy digest mới đã xác minh từ `ollama list` và cập nhật `TUTOR_OLLAMA_DIGEST=<sha-moi>`.
4. Kiểm tra `TUTOR_OLLAMA_URL` phải là địa chỉ loopback nội bộ hợp lệ (nếu trỏ ra ngoài sẽ bị `assertLocalOllamaUrl` chặn với `400 AI_ENDPOINT_NOT_ALLOWED`).

### Trường hợp B: Cloud provider (Groq / Gemini / OpenAI) lỗi 429,  hoặc hết quota ngày

1. Kiểm tra trần sử dụng ngày hiện hành trong `.env` và DB `tutor`:
   - `TUTOR_MAX_REMOTE_REQUESTS_PER_DAY` (khuyến nghị `400`)
   - `TUTOR_USER_MAX_REMOTE_REQUESTS_PER_DAY` (khuyến nghị `40`)
   - `SPEAKING_MAX_SECONDS_PER_DAY` (`28800`) và `SPEAKING_USER_MAX_SECONDS_PER_DAY` (`180`)
2. Truy vấn mức tiêu thụ ngày hôm nay trên DB `tutor` (PostgreSQL 18):

```powershell
docker exec polyglot-local-postgres-1 psql -U postgres -d tutor -c "SELECT * FROM tutor_ai_daily_usage ORDER BY 1 DESC LIMIT 5;"
```

3. Nếu một nhà cung cấp cloud bị lỗi kéo dài (ví dụ Groq trả 429 hoặc 503):
   - Chuyển tạm `TUTOR_PROVIDER=ollama` (nếu có máy chủ Ollama nội bộ) hoặc chuyển sang provider dự phòng còn hạn mức (`GEMINI_API_KEY` + `GEMINI_MODEL=gemini-3.1-flash-lite`), sau đó restart riêng container `tutor`.
   - Khi cần hạ tải khẩn cấp để bảo vệ toàn nền tảng, chuyển về chế độ trích dẫn bài học cục bộ (local evidence fallback) để người học vẫn tra được câu gốc trong bài mà không phụ thuộc LLM ngoài.

### Trường hợp C: Hàng đợi `FairScheduler` bị kẹt bởi request chậm

- Kiểm tra thống kê `FairScheduler` qua `/metrics` của `tutor`.
- Xác nhận client không tự động retry liên tục khi nhận `429 HELP_PENDING` (xem quy tắc retry trong [error-codes.md](../api/error-codes.md)).
- Nếu nhiều người dùng cùng gửi bài luyện nói nặng qua STT cloud, tạm bật `SPEECH_LOCAL=1` (sau khi đã chạy `npm run speech:prepare`) để đẩy bớt tải STT về `sherpa-onnx` cục bộ.

## 4. Xác minh sau khi khắc phục

1. Kiểm tra `/health/ready` của `tutor` (cổng `4104`) trả về `200 OK`.
2. Chạy `node scripts/check-slo-health.mjs` xác nhận không còn vi phạm `error_ratio` hoặc `p99_ms > 1000`.
3. Xác nhận cảnh báo `PolyglotCircuitBreakerOpen` đã tự đóng (trạng thái `< 2`).
