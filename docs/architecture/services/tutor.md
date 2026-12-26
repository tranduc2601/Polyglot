---
status: active
owner: architecture
last_verified: 2026-12-19
---

# Tutor Service (`apps/tutor`)

- Cổng mặc định: `4104`
- Cơ sở dữ liệu: `tutor` (14 bảng chính)
- Tệp nguồn chính: `apps/tutor/app.ts`, `apps/tutor/providers.ts`, `apps/tutor/scheduler.ts`, `apps/tutor/ai-security.ts`, `apps/tutor/hybrid-tutor-provider.ts`, `apps/tutor/hybrid-speaking-provider.ts`, `apps/tutor/local-speech.ts`, `apps/tutor/global-assistant.ts` (xem thêm đặc tả tại [global-assistant.md](../../features/ai-tutor/global-assistant.md))

## 1. Vai trò trong hệ thống

Tutor đảm nhiệm toàn bộ tính năng trợ lý học tập, hỏi đáp tài liệu, nhận dạng giọng nói, chấm phát âm và dịch phụ đề:
1. Trợ lý trong bài học và trợ lý toàn cục (`global-assistant.ts`, `thread-followup.ts`, `assistant_threads`, `assistant_messages`).
2. Hỏi đáp dựa trên tài liệu bài học và kho TaiLieu Vault (`document-provider.ts`, `document-excerpts.ts`, `evidence.ts`, `library.ts`, `saved_resources`).
3. Chấm nói, chuyển giọng nói thành văn bản (STT) cục bộ bằng `sherpa-onnx` hoặc hybrid cloud (`local-speech.ts`, `speaking.ts`, `hybrid-speaking-provider.ts`, `pronunciation-provider.ts`).
4. Phụ đề và dịch phụ đề trong phòng luyện nói (`room-captions.ts`, `caption-providers.ts`, `caption-translation.ts`).

## 2. Bộ lập lịch công bằng (`apps/tutor/scheduler.ts`)

Do suy luận AI (đặc biệt Ollama cục bộ hoặc API cloud có giới hạn RPM) tốn thời gian và tài nguyên, mọi yêu cầu trợ giúp đi qua `FairScheduler`:
- Mặc định chạy tối đa `concurrency = 2` tác vụ AI song song và hàng đợi chờ tối đa `queueLimit = 16`.
- Mỗi tài khoản chỉ được phép có **1 yêu cầu đang chạy hoặc đang chờ** tại một thời điểm; nếu gửi chồng yêu cầu sẽ trả ngay `429 HELP_PENDING`.
- Khi hàng đợi đầy (`pending.length >= queueLimit`), từ chối nhanh với `429 HELP_BUSY`.
- Gắn chặt với `AbortSignal` (deadline của request): nếu request hết hạn trong lúc chờ hàng đợi hoặc đang chạy, tác vụ bị hủy, nhả slot ngay và trả `503 HELP_DEADLINE`.
- Cung cấp hàm `stats()` (`active`, `queued`, `concurrency`, `queueLimit`) phục vụ giám sát tải.

## 3. Chuỗi Providers và Fallback (`providers.ts`, `hybrid-*.ts`)

Hệ thống tách bạch lớp điều phối khỏi từng nhà cung cấp cụ thể để chuyển đổi linh hoạt giữa chạy cục bộ (0 USD) và cloud:

1. **Tutor Text AI:**
   - **Local Evidence / Curriculum Fallback (`evidence.ts`, `foundations.ts`, `scoped-guides.ts`):** trích dẫn chính xác câu/đoạn trong bài học cho câu hỏi cơ bản mà không cần gọi LLM.
   - **Ollama Local (`ollamaProvider`):** gọi máy chủ Ollama nội bộ (`TUTOR_OLLAMA_URL`, `TUTOR_OLLAMA_MODEL`), kiểm tra URL nội bộ qua `assertLocalOllamaUrl` để chống SSRF.
   - **Cloud 0-USD / Hybrid (`hybrid-tutor-provider.ts`):** hỗ trợ Groq (`GROQ_API_KEY`, `GROQ_TUTOR_MODEL`), Google Gemini (`GEMINI_API_KEY`, `GEMINI_MODEL`) và OpenAI (`OPENAI_API_KEY`, `OPENAI_MODEL`), luôn đi qua `safeFetch` (`packages/runtime/ssrf.ts`).
2. **Speech / Pronunciation / Captions:**
   - **Local STT (`local-speech.ts`):** gọi Python `sherpa-onnx` (Whisper-base INT8 + Silero VAD) khi `SPEECH_LOCAL` bật.
   - **Hybrid Cloud (`hybrid-speaking-provider.ts`, `pronunciation-provider.ts`, `caption-providers.ts`):** hỗ trợ Groq Whisper (`whisper-large-v3-turbo`), Cloudflare Workers AI (`CF_ACCOUNT_ID`, `CF_AI_TOKEN`) và Azure Speech (`AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`).

## 4. An toàn AI và Giới hạn hạn mức (`ai-security.ts`, các bảng `*_usage`)

1. **Chống Prompt Injection và tách dữ liệu:** `tutorInstructions(locale)` định rõ mọi nội dung bài học và câu hỏi người dùng là dữ liệu không tin cậy (`untrusted DATA`), giới hạn trả lời ngắn gọn (tối đa 100 từ), cấm bịa điểm số hoặc nhận xét bản ghi âm không tồn tại.
2. **Lọc PII trước khi gửi ra ngoài:** `sanitizeTutorPayloadForExternalAi` (`scrubPiiForExternalAi`) xóa email, số điện thoại, đường dẫn nội bộ và token khỏi payload trước khi gửi tới Groq, Gemini hoặc OpenAI.
3. **Giới hạn hạn mức ngày ở mức DB:** theo dõi mức tiêu thụ toàn cục và theo từng tài khoản trong các bảng `tutor_ai_daily_usage`, `tutor_ai_user_daily_usage`, `tutor_speaking_usage`, `tutor_pronunciation_usage`, `tutor_caption_usage`, `assistant_daily_requests`, kết hợp rate limit nhóm `ai` và `media` tại Gateway.

## 5. Dữ liệu sở hữu & Schema

- **Physical Schema (14 bảng, 13 index):** [schema/tutor.md](../data/schema/tutor.md)
- **Kiến trúc dữ liệu liên quan:** [Tổng quan Kiến trúc Dữ liệu](../data/overview.md), [Hợp đồng JSONB](../data/jsonb-contracts.md), [Vòng đời, Retention & PII](../data/lifecycle-pii-retention.md).
