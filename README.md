# Polyglot Platform

Nền tảng học tiếng Anh và tiếng Trung đa ngữ (giao diện Việt / Anh / Trung), xây dựng theo kiến trúc microservices với React 19 frontend, 5 dịch vụ Fastify 5 độc lập (`gateway`, `identity`, `learning`, `community`, `tutor`) và hệ lưu trữ kép PGlite local hoặc PostgreSQL 18 theo từng domain.

> Trạng thái kỹ thuật (`11/12/2026`): Repository Git gọn nhẹ (`~50 MB` clone pack, `0` dữ liệu runtime nhúng sẵn); người cộng tác chạy 3 lệnh (`npm ci` -> `npm run assets:sync` tải `~329 MiB` Opus + Vault + Testbank + MFA JSON từ GitHub Release -> `npm run dev`) là đủ 100% tính năng không cần tạo lại audio.

## Tính năng chính

| Phân hệ | Năng lực cốt lõi |
|---|---|
| Giao diện & Trình bày | Hỗ trợ giao diện Việt / Anh / Trung; chế độ **Basic** (CSS thuần) và **Cinematic3D** (Three.js) tách biệt hoàn toàn với **Sáng / Tối / Theo hệ thống** và theme presets; hệ icon SVG vector nội bộ (`<AppIcon />`), Bento Grid responsive (`320px` 0 overflow) và Offline PWA (`sw.js`). |
| Tài khoản & Bảo mật | Đăng ký, session HMAC, phân quyền admin và xuất bản giáo trình; **Gateway Security Shield** (rate limit theo IP/token/account, CSP hash đồng bộ, chặn path traversal và giới hạn payload); xác thực internal-key thời gian hằng (`x-internal-key`) cho `/metrics` và `/v1/auth/logout`; khóa ngày sinh khi `age_assurance = "verified"` (`409 BIRTH_DATE_LOCKED`) kèm `account_audit`. |
| Học tập & Ôn tập SRS | Lộ trình theo phiên bản giáo trình, tách biệt gõ phím và viết tay Hán tự (`hanzi-writer`), bộ gõ Pinyin→Hanzi, lập lịch **FSRS-5** tương thích lùi (`fsrs-lite-v1`), bộ chọn giọng vùng (US/UK/AU, Đại Lục/Đài Loan), và tra cứu nhanh toàn cục **`Ctrl+K`** (vô hiệu hóa nghiêm ngặt trong `examMode`). |
| Studio Lab & Chữa lỗi | **Nói nhại YIN & MFA Word-Level Pacing** phân tích nhịp từng từ và đường thanh điệu; **Interactive Dictation Studio** cắt đoạn theo MFA (0.65x/0.75x/1x, đối chiếu LCS, tương đương Giản/Phồn) + lưu thẻ ngữ cảnh SRS; **Đồ thị chiết tự Hán-Việt**; **Roleplay Scenarios**; **Trạm khắc phục lỗi sai** kèm **Gói Giải Cứu 3 Phút** micro-drill. |
| Đánh giá & Ngân hàng đề | Thi thử bấm giờ & placement 4 kỹ năng, autosave theo revision, chấm điểm server-side và **Exam Readiness Predictor**; bảo mật đề trước khi nộp bài; biên dịch ngân hàng đề riêng tư và kho tài liệu **TaiLieu Vault** (`SafeMarkdown`). |
| Cộng đồng 1:1 | Ghép đôi luyện nói theo ngôn ngữ, chat thời gian thực kèm **Bilingual Cue Cards** (Icebreaker / Daily / Debate + hẹn giờ đổi vai 3 phút), quy tắc chống churn, báo cáo/chặn an toàn và luồng WebRTC (mặc định ICE `relay` khi cấu hình TURN). |

> Các công cụ luyện tập cục bộ (YIN pitch/pacing, Dictation LCS, Micro-Drill, Exam Readiness, Local Tutor) chỉ phục vụ tự học tham khảo (`certifiedPronunciationGrade: false` / `certifiedExamScore: false`), không thay thế đánh giá chứng chỉ hay hiệu chuẩn phần cứng thực tế.

## Công nghệ & Cấu trúc thư mục

- **Runtime & Backend:** Node.js 24+, TypeScript (NodeNext), Fastify 5, PostgreSQL 18 (`pg`) / PGlite (`@electric-sql/pglite`)
- **Frontend:** React 19, Vite 8, Three.js, Lenis, Hanzi Writer, Phosphor Icons
- **Đóng gói & Kiểm thử:** Docker multi-stage (non-root `USER node` cho services, `nginx-unprivileged` cho web), `tsx --test`, Playwright

```text
apps/gateway/    Cổng API thống nhất (/api/v1), security shield & rate limit
apps/identity/   Tài khoản, phiên đăng nhập, khóa ngày sinh & phân quyền
apps/learning/   Giáo trình, placement, checkpoint, SRS & mistake clinic
apps/community/  Ghép đôi 1:1, phòng chat, ranking & signaling WebRTC
apps/tutor/      Trợ lý học tập, thư viện TaiLieu Vault & feedback
apps/web/        React UI, Basic/Cinematic3D, Studio Lab & PWA assets
packages/        Contracts dùng chung (FSRS, YIN, MFA, Dictation...) & runtime HTTP/DB
infra/           Dockerfile multi-stage, Nginx config & Docker Compose
scripts/         Dev runner, build index, backup/index DB, media optimizer & audit
tests/           Unit/integration tests & lightweight audio alignment fixtures
docs/            Tài liệu kiến trúc, hợp đồng API và runbook vận hành
```

| Thành phần | Cổng mặc định | Database riêng |
|---|---:|---|
| Web (Vite dev / Nginx Docker) | `5173` / `8088` | — |
| Gateway | `4100` | — |
| Identity | `4101` | `identity` |
| Learning | `4102` | `learning` |
| Community | `4103` | `community` |
| Tutor | `4104` | `tutor` |
| PostgreSQL 18 (Docker) | `5448` | 4 DB theo domain |

## Bắt đầu nhanh (Windows PowerShell)

### 1. Chạy local cho người mới clone với PGlite (gọn ~329 MiB, không cần Docker)

```powershell
git clone https://github.com/tranduc2601/Polyglot.git; cd Polyglot
npm.cmd ci
npm.cmd run assets:sync   # Tải tự động Vault + Testbank + Errata Overlay (~35.4 MiB) và Opus .ogg + MFA JSON (~293.5 MiB)
npm.cmd run dev
```

Mở `http://localhost:5173`. Lần chạy đầu sẽ tự sinh `.env` từ [`.env.example`](.env.example) với khóa nội bộ ngẫu nhiên; dữ liệu PGlite lưu cục bộ trong `.data/`. Nếu cần thêm 2 gói `.wav` không nén dự phòng (`~2.5 GiB` tùy chọn), chạy `npm.cmd run assets:sync -- --only=audio-wav` (hoặc `--include-optional`). Chỉ cần đồng bộ dữ liệu backend không cần audio: `npm.cmd run assets:sync -- --only=vault,testbank`.

### 2. Chạy với PostgreSQL 18 Docker

```powershell
docker compose --env-file .env -f infra/compose.yaml up -d
npm.cmd run dev -- --postgres
```

Tạo tài khoản quản trị viên đầu tiên qua CLI (đăng ký web chỉ tạo tài khoản người học):

```powershell
npm.cmd run admin:create -- --email=admin@polyglot.local --postgres
```

### 3. Chạy toàn bộ stack qua Docker Multi-Stage

```powershell
docker compose --env-file .env -f infra/compose.yaml -f infra/compose.app.yaml up -d --build
```

Web phục vụ qua Nginx tại `http://127.0.0.1:8088` (cấu hình trong [`infra/compose.yaml`](infra/compose.yaml) và [`infra/compose.app.yaml`](infra/compose.app.yaml)).

### 4. Tài nguyên Audio cục bộ (không commit lên Git)

Thư mục âm thanh `.wav` cục bộ (`~3.26 GiB` active WAV sau khi dọn orphan) được khai báo trong `.gitignore`. Khi cần dựng lại manifest hoặc nén Opus/AAC phục vụ Nginx `/audio-compressed/`:

```powershell
npm.cmd run audio:prepare
node scripts/optimize-media-assets.mjs --resume --concurrency 4
```

### 5. AI Tutor & Nhận dạng giọng nói 0 USD (Hybrid / Local)

Khi muốn bật trợ lý AI hoặc chấm nói từ giọng thu cục bộ/cloud miễn phí (không cần thẻ tín dụng):

- **Local Tutor (Ollama):** kéo mô hình Q4_K_M gọn nhẹ (~2.5 GB) và đặt `TUTOR_PROVIDER=ollama` (hoặc `hybrid`). Nếu kéo bản upstream khác digest gốc, có thể đặt `TUTOR_OLLAMA_DIGEST` (hoặc `any` trong `.env` dev local):

```powershell
ollama pull qwen3:4b-instruct
```

- **Local Speaking STT (`sherpa-onnx` Whisper-base INT8 + Silero VAD):** chạy lệnh chuẩn bị mô hình kiểm SHA-256 cục bộ (tuyệt đối không dùng `ggml-base.bin`):

```powershell
npm.cmd run speech:prepare
```

- **Cloud 0-USD Fallback (`TUTOR_PROVIDER=hybrid`, `SPEAKING_PROVIDER=hybrid`):**
  - **Groq Free:** `GROQ_API_KEY` + `GROQ_TUTOR_MODEL=qwen/qwen3.8-27b` (tối ưu đa ngữ Việt/Anh/Trung) hoặc `openai/gpt-oss-120b` / `openai/gpt-oss-20b` (cùng hạn mức free 30 RPM, 1,000 RPD, 8K TPM) và `GROQ_SPEECH_MODEL=whisper-large-v3-turbo` (8 giờ audio/ngày; nén ngữ cảnh `<= 750 tokens`, `max_tokens: 350`).
  - **Google Gemini Free:** `GEMINI_API_KEY` + `GEMINI_MODEL=gemini-3.1-flash-lite` (hoặc `gemini-3.5-flash-lite`; tự động chạy `scrubPiiForExternalAi` ẩn email/SĐT/path/token trước khi gửi).
  - **Cloudflare Workers AI Free:** `CF_ACCOUNT_ID` + `CF_AI_TOKEN` (`@cf/openai/whisper-large-v3-turbo`).
  - Mẫu cấu hình trần ngày khuyên dùng trong `.env`: `TUTOR_MAX_REMOTE_REQUESTS_PER_DAY=400`, `SPEAKING_MAX_SECONDS_PER_DAY=28800`. Gateway giới hạn nhóm `"ai"` (`6 req / 5 min` theo tài khoản, `12 req / 5 min` theo IP) và DB `tutor_ai_user_daily_usage` giới hạn ngày theo từng tài khoản (`TUTOR_USER_MAX_REMOTE_REQUESTS_PER_DAY=40`, `SPEAKING_USER_MAX_SECONDS_PER_DAY=180`). Không dùng GitHub Models (đã ngừng 30/07/2026) hoặc Mistral API (trả 402 nếu chưa nạp tiền).

## Lệnh kiểm tra & vận hành

```powershell
npm.cmd run typecheck                 # Kiểm tra TypeScript root + apps/web
npm.cmd run build:server              # Biên dịch backend ra dist-server/
npm.cmd run build                     # Build production Vite + Service Worker
node scripts/audit-security-config.mjs # Audit headers Nginx, Dockerfile & XSS sinks
npm.cmd test                          # Chạy toàn bộ test suite (tsx --test)
node scripts/apply-indexes-concurrently.mjs # Áp dụng index concurrent cho PG18
node scripts/backup-check.mjs         # Kiểm tra pg_dump / pg_restore qua Docker
```

## Tài liệu tham khảo trong repo

- Mục lục tổng: [Toàn bộ tài liệu](docs/README.md), [Hướng dẫn bắt đầu](docs/getting-started/getting-started.md), [Biến môi trường](docs/getting-started/env-variables.md), [Thuật ngữ dự án](docs/getting-started/glossary.md)
- Kiến trúc & Dữ liệu: [Kiến trúc hệ thống](docs/architecture/architecture.md), [Bản đồ kiến trúc](docs/architecture/architecture-map.md), [Cổng Kiến trúc Dữ liệu](docs/architecture/data-model.md)
- Vận hành & Bảo mật: [Triển khai](docs/operations/deployment.md), [Sao lưu & Khôi phục](docs/operations/backup-and-recovery.md), [Bảo mật](docs/operations/security.md), [Hướng dẫn IDE & Docker](docs/getting-started/ide-guide.md)
- API & Học liệu: [Đặc tả API](docs/api/README.md), [Mock Exam API](docs/api/mock-exam-api.md), [TaiLieu Vault API](docs/api/vault-api.md), [Hợp đồng Media](docs/api/media-backend-contract.md), [Phụ đề & Dịch](docs/features/audio/production-captions.md), [Audio Attribution](docs/features/audio/audio-attribution.md), [Quyền riêng tư Xếp hạng](docs/features/privacy-and-feedback/ranking-privacy.md)
