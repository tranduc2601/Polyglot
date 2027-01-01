---
status: active
owner: devex
last_verified: 2026-12-19
---

# Tài liệu Biến môi trường (Environment Variables)

Tài liệu này tổng hợp toàn bộ biến môi trường mà mã nguồn (`apps/`, `packages/`, `scripts/`) và Docker Compose (`infra/compose.yaml`, `infra/compose.app.yaml`) sử dụng. Xem tệp mẫu `.env.example` ở thư mục gốc repo để biết giá trị khởi tạo.

Quy tắc bảo mật chung: không commit tệp `.env` lên Git, không nhúng mật khẩu hay API key vào mã nguồn, và luôn xoay vòng khóa khi nghi ngờ lộ lọt.

## 1. Hệ thống, mạng và bảo mật lõi

| Biến | Secret | Dev | Prod | Ý nghĩa |
|---|:---:|:---:|:---:|---|
| `NODE_ENV` | Không | Tùy chọn | Bắt buộc | Chế độ chạy (`development`, `test`, `production`). Ảnh hưởng log và chính sách bảo mật. |
| `HOST` | Không | Tùy chọn | Tùy chọn | Địa chỉ lắng nghe của service trong `scripts/service.ts` (mặc định `127.0.0.1` ở local, `0.0.0.0` trong container). |
| `PORT` | Không | Tùy chọn | Bắt buộc | Cổng chạy từng service (mặc định: gateway `4100`, identity `4101`, learning `4102`, community `4103`, tutor `4104`) hoặc cổng duy nhất của chế độ gộp 1 tiến trình `npm run start:combined` (`scripts/serve-combined.ts`, mặc định `4100`). |
| `POLYGLOT_SERVE_WEB` | Không | `1` | `1` (chế độ gộp) | Bật/tắt phục vụ tĩnh `dist/web/` kèm SPA fallback `index.html` trực tiếp từ `scripts/serve-combined.ts` (mặc định bật; đặt `0` hoặc `false` để chỉ phục vụ `/api/v1/*` và `/health/*`). |
| `POLYGLOT_READINESS_TIMEOUT_MS` | Không | `3500` | Tùy chọn (`1000..15000`) | Thời gian chờ (ms) cho kiểm tra `/health/ready` ở Gateway (`apps/gateway/app.ts`) và bộ gom coalescer trong `scripts/serve-combined.ts` (mặc định `3500`, kẹp biên `1000..15000`). |
| `INDEXNOW_KEY` | Có | Không | Tùy chọn | Khóa xác minh IndexNow (`8..128` ký tự chữ, số hoặc `-`) để `scripts/serve-combined.ts` phục vụ `/<key>.txt` (trả `404` nếu bỏ trống hoặc sai định dạng) và `scripts/ping-indexnow.mjs` gửi thông báo URL. |
| `WEB_ORIGIN` | Không | Tùy chọn | Bắt buộc | Origin chính của frontend (local mặc định cổng `5173` trên `localhost`). |
| `CORS_ALLOWED_ORIGINS` | Không | Tùy chọn | Bắt buộc | Danh sách origin được phép gọi API, ngăn cách bằng dấu phẩy. |
| `TRUST_PROXY_CIDRS` | Không | Tùy chọn | Bắt buộc (sau proxy) | Dải CIDR của reverse proxy (Nginx/Load Balancer) được tin cậy để đọc IP thật của client. |
| `ENABLE_HTTPS` | Không | `0` | `1` | Bật ngữ cảnh HTTPS và chính sách bảo mật liên quan. |
| `SECURE_COOKIES` | Không | `0` | `1` | Gắn cờ `Secure` cho cookie phiên đăng nhập. |
| `INTERNAL_TLS_REQUIRED` | Không | `0` | `1` | Yêu cầu mã hóa TLS cho giao tiếp nội bộ giữa các microservice. |
| `INTERNAL_TLS_CA_FILE`, `INTERNAL_TLS_CERT_FILE`, `INTERNAL_TLS_KEY_FILE` | Cert/Key | Không | Khi bật mTLS nội bộ | Đường dẫn chứng chỉ CA, cert và private key cho giao tiếp nội bộ mTLS (`packages/runtime/tls.ts`). |
| `INTERNAL_SECRET` | Có | Tự sinh | Bắt buộc | Khóa bí mật xác thực nội bộ (`x-internal-key`) giữa Gateway và 4 service. `dev.mjs` tự sinh ở local. |
| `INTERNAL_SECRET_FILE` | Có (đường dẫn) | Không | Tùy chọn | Đường dẫn tệp chứa `INTERNAL_SECRET` (ưu tiên đọc từ secret mount khi chạy container/K8s). |
| `INTERNAL_SECRET_PREVIOUS` | Có | Không | Khi xoay khóa | Khóa nội bộ cũ giữ tạm trong thời gian zero-downtime key rotation. |
| `JWT_SIGNING_KEY`, `JWT_SECRET` | Có | Tự sinh/Mẫu | Bắt buộc | Khóa ký Access JWT tối thiểu 32 ký tự (`JWT_SECRET` là bí danh fallback tương thích trong `packages/runtime/secrets.ts`). |
| `JWT_SIGNING_KEY_ID` | Không | Tùy chọn | Bắt buộc | Mã định danh (`kid`) của khóa JWT hiện hành. |
| `JWT_PREVIOUS_KEY`, `JWT_PREVIOUS_KEY_ID` | Key: Có | Không | Khi xoay khóa | Khóa JWT cũ và `kid` tương ứng dùng để xác minh token phát hành trước khi xoay khóa. |
| `DATA_ENCRYPTION_KEY` | Có | Tùy chọn | Bắt buộc | Khóa mã hóa dữ liệu nhạy cảm và bản sao lưu (`db-backup.mjs`, `db-restore.mjs`). |
| `DATA_ENCRYPTION_KEY_ID` | Không | Tùy chọn | Bắt buộc | Mã định danh của khóa mã hóa dữ liệu hiện hành. |
| `DATA_ENCRYPTION_KEY_PREVIOUS`, `DATA_ENCRYPTION_KEY_PREVIOUS_ID` | Key: Có | Không | Khi xoay khóa | Khóa mã hóa cũ và `kid` tương ứng hỗ trợ giải mã bản ghi runtime (`packages/runtime/crypto-at-rest.ts`, `apps/identity/oauth.ts`) và fallback giải mã bản sao lưu cũ trong `scripts/db-restore.mjs`. |
| `DATA_ENCRYPTION_KEY_FILE`, `DATA_ENCRYPTION_KEY_PREVIOUS_FILE` | Có (đường dẫn) | Không | Tùy chọn | Đường dẫn tệp chứa khóa mã hóa hiện hành hoặc khóa cũ (fallback xoay khóa) dùng trong `scripts/db-backup.mjs`, `scripts/scheduled-backup.mjs`, `scripts/db-restore.mjs`. |
| `IDENTITY_REQUIRE_INTERNAL_LOGOUT` | Không | Tùy chọn | Khuyến nghị `1` | Bắt buộc header `x-internal-key` khi gọi `/v1/auth/logout`. |
| `IDENTITY_REGISTER_MAX_PER_WINDOW` | Không | `15` | Khuyến nghị đặt | Số lượt đăng ký tối đa theo IP trong cửa sổ 10 phút (`apps/identity/repository.ts`; vượt ngưỡng trả `429 REGISTER_COOLDOWN`). |
| `ADMIN_REQUIRE_MFA` | Không | `false` | Khuyến nghị `true` | Bắt buộc tài khoản vai trò `admin` cung cấp mã TOTP MFA hợp lệ khi đăng nhập (`apps/identity/repository.ts`). |
| `ADMIN_PRIVATE_NETWORK_ONLY` | Không | `false` (dev/test), `true` khi `NODE_ENV=production` | `true` | Chặn mọi yêu cầu `/api/v1/admin/*` từ Internet công khai (Tailscale Funnel, Cloudflare hoặc IP công cộng) với mã `403 ADMIN_NETWORK_RESTRICTED`, chỉ cho phép LAN và Tailnet (`packages/runtime/admin-network-guard.ts`). |
| `TURNSTILE_SECRET_KEY`, `TURNSTILE_SECRET_KEY_FILE`, `TURNSTILE_ENABLED` | Secret key: Có | Không (tắt ở local `$0`) | Khuyến nghị đặt | Khóa bí mật Cloudflare Turnstile (hoặc đường dẫn tệp secret) và cờ `TURNSTILE_ENABLED=1/true` xác minh chống bot trên `POST /api/v1/auth/register` (`packages/runtime/turnstile.ts`) và nới CSP cho `https://challenges.cloudflare.com` chỉ khi bật (`packages/runtime/security-headers.ts`). |
| `VITE_TURNSTILE_SITE_KEY` | Không (public) | Không (tắt ở local `$0`) | Khi bật Turnstile | Site key công khai của Cloudflare Turnstile cho biểu mẫu đăng ký frontend (`apps/web/src/auth-form.tsx`); khi bỏ trống biểu mẫu đăng ký giữ nguyên giao diện mặc định không hiển thị ô Turnstile và không nới lỏng CSP. |
| `POLYGLOT_MAINTENANCE_MODE` | Không | `false` | Khi bảo trì/nâng cấp | Đặt `true` hoặc `1` để Gateway trả `503 MAINTENANCE_MODE` + `Retry-After: 60` trên `/api/v1/*` (trừ `/health/*`, `/api/v1/status` và phiên `admin` đã xác thực). |
| `METRICS_REQUIRE_INTERNAL_KEY` | Không | Tùy chọn | Khuyến nghị `1` | Bắt buộc header `x-internal-key` khi truy cập `/metrics`. |
| `OAUTH_ENABLED` | Không | `0` | Tùy chọn | Bật/tắt đăng nhập OAuth bên thứ ba. |

## 2. Cơ sở dữ liệu và kết nối giữa các service

| Biến | Secret | Dev | Prod | Ý nghĩa |
|---|:---:|:---:|:---:|---|
| `LOCAL_DB_PASSWORD` | Có | Tự sinh | Không dùng | Mật khẩu mặc định khi dựng PostgreSQL local qua Docker Compose. |
| `POSTGRES_USER` | Không | Tùy chọn | Bắt buộc | Tài khoản quản trị Postgres container trong `infra/compose.yaml`. |
| `POSTGRES_PASSWORD` | Có | Tùy chọn | Bắt buộc | Mật khẩu tài khoản quản trị Postgres container. |
| `IDENTITY_DB_PASSWORD`, `LEARNING_DB_PASSWORD`, `COMMUNITY_DB_PASSWORD`, `TUTOR_DB_PASSWORD` | Có | Tự sinh | Bắt buộc | Mật khẩu riêng cho 4 role domain do `infra/init-databases.sh` tạo (mặc định đang là `OWNER` trên Compose cục bộ; production phải áp dụng tách role `<svc>_migrator`/`<svc>_app` từ `infra/postgres-least-privilege.sql`, xem [security.md](../operations/security.md)). |
| `DATABASE_URL` | Có | Tùy chọn | Tùy chọn (single-DB) | Chuỗi kết nối PostgreSQL dùng chung cho cả 4 domain service khi chạy chế độ gộp 1 tiến trình (`scripts/serve-combined.ts`, hỗ trợ `DATABASE_URL_FILE`); dùng cho gói miễn phí 1 database (Neon/Supabase Free) khi không tách riêng từng `*_DATABASE_URL`. |
| `IDENTITY_DATABASE_URL`, `LEARNING_DATABASE_URL`, `COMMUNITY_DATABASE_URL`, `TUTOR_DATABASE_URL` | Có | Tự gán khi `--postgres` | Bắt buộc | Chuỗi kết nối PostgreSQL riêng cho từng domain service (ưu tiên hơn `DATABASE_URL` nếu cả hai cùng được đặt). |
| `IDENTITY_READ_DATABASE_URL`, `LEARNING_READ_DATABASE_URL`, `COMMUNITY_READ_DATABASE_URL`, `TUTOR_READ_DATABASE_URL` | Có | Không | Tùy chọn | **[Pool-Wired / Query-Unwired]** Chuỗi kết nối replica chỉ đọc riêng theo từng domain (`scripts/service.ts` khởi tạo pool ưu tiên trước `READ_DATABASE_URL`, hỗ trợ `_FILE`), nhưng hiện có `0` caller trong `apps/` gọi `db.queryRead()` — mọi truy vấn vẫn đi vào primary. |
| `READ_DATABASE_URL` | Có | Không | Tùy chọn | **[Pool-Wired / Query-Unwired]** Chuỗi kết nối replica chỉ đọc dùng chung khi không đặt `<SVC>_READ_DATABASE_URL`; hiện `0` caller trong `apps/` gọi `db.queryRead()`. |
| `DB_POOL_MAX`, `DB_STATEMENT_TIMEOUT_MS` | Không | Tùy chọn | Khuyến nghị đặt | Kích thước tối đa pool kết nối PostgreSQL (mặc định `10` ở chế độ microservice, `4` ở chế độ gộp `scripts/serve-combined.ts`) và ngưỡng timeout mỗi câu truy vấn SQL tính theo ms (mặc định `10000`, kẹp biên `1000..60000`; tự chuyển sang `query_timeout` phía client khi dùng Neon `-pooler`). |
| `DB_IDLE_TIMEOUT_MS` | Không | `30000` | Tùy chọn (`1000..300000`) | Thời gian đóng kết nối nhàn rỗi trong `pg.Pool` (`packages/runtime/database.ts`, mặc định `30000` ms, kẹp biên `1000..300000`, đặt `15000` khi dùng Neon Free để hỗ trợ auto-suspend). |
| `DB_KEEPALIVE_ENABLED` | Không | Tự động (`false` với Neon `-pooler`) | Tùy chọn | Bật/tắt TCP keep-alive trên `pg.Pool` (`packages/runtime/database.ts`; mặc định `true` cho Postgres trực tiếp và `false` cho endpoint Neon `-pooler` để không chặn auto-suspend). |
| `DATABASE_SSL`, `PGSSLMODE`, `DATABASE_SSL_REJECT_UNAUTHORIZED` | Không | Tùy chọn | Bắt buộc | Cấu hình SSL khi kết nối PostgreSQL (`require` hoặc `verify-full` ở production) và bật kiểm tra chứng chỉ máy chủ. |
| `DATABASE_SSL_CA_FILE`, `DATABASE_SSL_CERT_FILE`, `DATABASE_SSL_KEY_FILE`, `PGSSLROOTCERT`, `PGSSLCERT`, `PGSSLKEY` | Cert/Key | Không | Khi bật mTLS DB | Đường dẫn tệp chứng chỉ CA/client và khóa riêng khi kết nối PostgreSQL qua TLS/mTLS (`packages/runtime/tls.ts`). |
| `REDIS_URL`, `REDIS_URL_FILE` | Có | Không (fallback RAM) | Khuyến nghị (multi-replica) | Chuỗi kết nối Redis/Valkey (giao thức `redis:` hoặc `rediss:`; nạp qua `readSecretEnv("REDIS_URL")` trong `packages/runtime/redis.ts` và hỗ trợ đọc từ tệp bí mật `REDIS_URL_FILE`) dùng cho rate-limit Gateway, pub/sub realtime Community, cache liên pod, lease `FairScheduler` và phụ đề phòng học. Bỏ trống để chạy cục bộ không cần Redis bằng bộ nhớ tiến trình. |
| `CACHE_BACKEND` | Không | `memory` | Tùy chọn | Backend bộ nhớ đệm runtime trong `packages/runtime/cache.ts`: mặc định `memory` (`MemoryCacheStore`) khi không đặt `REDIS_URL`; tự kích hoạt `RedisCacheStore` (qua `registerExternalCacheStore` trong `scripts/service.ts`) khi có `REDIS_URL` và `CACHE_BACKEND` không đặt thành `memory`, hoặc khi đặt `external` / `redis` / `valkey`. Không có backend `noop`. |
| `POSTGRES_CONTAINER` | Không | Tùy chọn | Tùy chọn | Tên container Postgres dùng cho script `db-backup.mjs` và `db-restore.mjs`. |
| `IDENTITY_URL`, `LEARNING_URL`, `COMMUNITY_URL`, `TUTOR_URL` | Không | Mặc định localhost | Bắt buộc | Địa chỉ nội bộ để Gateway định tuyến tới 4 service domain. |
| `SERVICE_DISCOVERY_MODE`, `K8S_NAMESPACE`, `K8S_CLUSTER_DOMAIN` | Không | `env` | Khi chạy K8s | Cơ chế phát hiện dịch vụ nội bộ và namespace/cluster domain Kubernetes (`packages/runtime/service-discovery.ts`). |

## 3. Cờ tính năng (Feature Flags) và khởi động

| Biến | Secret | Dev | Prod | Ý nghĩa |
|---|:---:|:---:|:---:|---|
| `FEATURE_KILL_ALL` | Không | `0` | Sự cố khẩn cấp | Công tắc tắt khẩn cấp toàn bộ feature flag không thiết yếu (`packages/runtime/feature-flags.ts`). |
| `ZERO_START_BOOT_ENABLED` | Không | Mặc định `1` | Tùy chọn | Cho phép khởi động nhanh không cần dữ liệu nền đầy đủ ở lần chạy đầu. |
| `COURSE_CHECKPOINTS_ENABLED` | Không | Tùy chọn | Tùy chọn | Bật/tắt hệ thống bài kiểm tra mốc (checkpoint) theo khóa học. |
| `COMMUNITY_MEDIA_ENABLED` | Không | Tùy chọn | Tùy chọn | Bật/tắt tính năng gọi âm thanh/video WebRTC trong phòng luyện nói 1:1. |
| `EXAM_OBSERVATIONS_ENABLED` | Không | Tùy chọn | Tùy chọn | Bật/tắt cơ chế giám sát phiên thi ở cả 2 service `learning` và `community` (khởi tạo 6 bảng `exam_observation_*`). |
| `PRODUCT_FEEDBACK_RETENTION_DAYS` | Không | `365` | Tùy chọn (`30..3650`) | Số ngày lưu giữ `identity.product_feedback` (mặc định `365`, kẹp biên `30..3650`; dọn lười inline khi thao tác góp ý). |
| `POLYGLOT_INTERNAL_CORPUS_ENABLED` | Không | Mặc định `true` | `false` (triển khai công khai) | Cổng bật/tắt kho học liệu nội bộ nguồn `TaiLieu/` (Vault `/v1/vault` và Testbank `/v1/mock-exams`). Mặc định `true` khi bỏ trống để môi trường phát triển cục bộ giữ nguyên hành vi; đặt `false` hoặc `0` trên service `learning` ở môi trường production công khai để trả `503 VAULT_UNAVAILABLE` / `503 MOCK_EXAM_UNAVAILABLE` mà không nạp `data/vault/`, `.vault-index-v2.json` hay `data/testbank/`, trong khi lộ trình tự biên soạn (`/v1/courses`, `/v1/lessons`, `/v1/srs`, `/v1/dashboard`, `/v1/pet`) vẫn hoạt động bình thường. |
| `POLYGLOT_VAULT_DIR` | Không | Tùy chọn | Tùy chọn | Thư mục chứa dữ liệu TaiLieu Vault (`catalog.json`); khi bỏ trống `apps/learning/vault.ts` tự dò từ mã nguồn, `dist-server/` và `data/vault`. |
| `POLYGLOT_VAULT_INDEX_CACHE` | Không | Tùy chọn | Tùy chọn | Đường dẫn hoặc cấu hình bộ nhớ đệm chỉ mục TaiLieu Vault. |

## 4. AI Tutor, Chấm phát âm, STT và Phụ đề

### 4.1. AI Tutor

| Biến | Secret | Dev | Prod | Ý nghĩa |
|---|:---:|:---:|:---:|---|
| `TUTOR_PROVIDER` | Không | `local` / `ollama` / `hybrid` | Tùy chọn | Chọn nguồn suy luận AI Tutor (`ollama`, `groq`, `gemini`, `openai`, `hybrid`). |
| `TUTOR_OLLAMA_URL` | Không | Tùy chọn | Tùy chọn | Địa chỉ máy chủ Ollama cục bộ (mặc định `127.0.0.1` cổng `11434`). |
| `TUTOR_OLLAMA_MODEL` | Không | Tùy chọn | Tùy chọn | Tên mô hình Ollama, ví dụ `qwen3:4b-instruct`. |
| `TUTOR_OLLAMA_DIGEST` | Không | `any` hoặc SHA | Khuyến nghị ghim | Kiểm tra digest của mô hình Ollama cục bộ để tránh chạy sai bản model. |
| `GROQ_API_KEY` | Có | Tùy chọn | Khi dùng Groq | API key Groq cho Tutor và STT fallback miễn phí. |
| `GROQ_TUTOR_MODEL` | Không | Tùy chọn | Khi dùng Groq | Tên mô hình Tutor trên Groq (ví dụ `qwen/qwen3.8-27b`). |
| `GEMINI_API_KEY` | Có | Tùy chọn | Khi dùng Gemini | API key Google Gemini (dữ liệu đi qua `scrubPiiForExternalAi` trước khi gửi). |
| `GEMINI_MODEL` | Không | Tùy chọn | Khi dùng Gemini | Tên mô hình Gemini (ví dụ `gemini-3.1-flash-lite`). |
| `OPENAI_API_KEY` | Có | Tùy chọn | Khi dùng OpenAI | API key OpenAI nếu bật provider OpenAI. |
| `OPENAI_MODEL` | Không | Tùy chọn | Khi dùng OpenAI | Tên mô hình OpenAI sử dụng cho Tutor. |
| `TUTOR_MAX_REMOTE_REQUESTS_PER_DAY` | Không | Tùy chọn | Bắt buộc khi dùng cloud | Trần số request AI từ xa mỗi ngày toàn hệ thống (khuyến nghị `400` cho gói free). |
| `TUTOR_USER_MAX_REMOTE_REQUESTS_PER_DAY` | Không | Tùy chọn | Bắt buộc khi dùng cloud | Trần số request AI từ xa mỗi ngày cho từng tài khoản (khuyến nghị `40`). |

### 4.2. Nhận dạng giọng nói (STT), Phát âm và Phụ đề

| Biến | Secret | Dev | Prod | Ý nghĩa |
|---|:---:|:---:|:---:|---|
| `SPEECH_LOCAL` | Không | Tùy chọn | Tùy chọn | Bật STT cục bộ bằng `sherpa-onnx` Whisper-base INT8 + Silero VAD. |
| `SPEECH_PYTHON` | Không | Tự tìm `.data/tools/...` | Khi chạy local STT | Đường dẫn tới tệp thực thi Python 3.12+ có cài `sherpa-onnx` và `numpy`. |
| `SPEAKING_PROVIDER`, `SPEAKING_API_KEY`, `SPEAKING_MODEL` | Key: Có | Tùy chọn | Khi bật speaking cloud | Cấu hình nhà cung cấp chấm nói (`hybrid`, `groq`, `cloudflare`, ...). |
| `GROQ_SPEECH_MODEL` | Không | Tùy chọn | Khi dùng Groq STT | Mô hình nhận dạng giọng nói trên Groq (ví dụ `whisper-large-v3-turbo`). |
| `CF_ACCOUNT_ID`, `CF_AI_TOKEN` | Token: Có | Tùy chọn | Khi dùng Cloudflare AI | Thông tin Cloudflare Workers AI cho Whisper fallback. |
| `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` | Key: Có | Tùy chọn | Khi dùng Azure Speech | Thông tin Azure Speech Services cho đánh giá phát âm. |
| `PRONUNCIATION_PROVIDER`, `PRONUNCIATION_MAX_SECONDS_PER_DAY` | Không | Tùy chọn | Khi bật phát âm cloud | Nhà cung cấp và hạn mức giây chấm phát âm mỗi ngày cho Tutor. |
| `PLACEMENT_PRONUNCIATION_PROVIDER`, `PLACEMENT_PRONUNCIATION_MAX_SECONDS_PER_DAY` | Không | Tùy chọn | Khi bật phát âm Placement | Nhà cung cấp và hạn mức giây chấm phát âm mỗi ngày riêng cho bài Placement 4 kỹ năng (`apps/learning/placement-pronunciation.ts`). |
| `SPEAKING_MAX_SECONDS_PER_DAY`, `SPEAKING_USER_MAX_SECONDS_PER_DAY` | Không | Tùy chọn | Bắt buộc khi dùng cloud | Hạn mức tổng số giây audio luyện nói toàn hệ thống (`28800`) và từng tài khoản (`180`). |
| `CAPTION_SPEECH_PROVIDER`, `CAPTION_SPEECH_API_KEY`, `CAPTION_SPEECH_MODEL`, `CAPTION_SPEECH_MAX_SECONDS_PER_DAY` | Key: Có | Tùy chọn | Khi bật phụ đề | Cấu hình provider và trần sử dụng cho nhận dạng phụ đề thời gian thực. |
| `CAPTION_TRANSLATION_PROVIDER`, `CAPTION_TRANSLATION_API_KEY`, `CAPTION_TRANSLATION_MODEL`, `CAPTION_TRANSLATION_MAX_REQUESTS_PER_DAY` | Key: Có | Tùy chọn | Khi bật dịch phụ đề | Cấu hình provider và trần lượt dịch phụ đề mỗi ngày. |

## 5. WebRTC Media, Giám sát (Observability) và Giới hạn tài nguyên

| Biến | Secret | Dev | Prod | Ý nghĩa |
|---|:---:|:---:|:---:|---|
| `COMMUNITY_MEDIA_ICE_POLICY` | Không | Tùy chọn | `relay` (khuyến nghị) | Chính sách ICE cho WebRTC; đặt `relay` để ẩn IP thật của người dùng khi có TURN. |
| `COMMUNITY_MEDIA_ICE_URLS` | Không | Tùy chọn | Bắt buộc khi bật media | Danh sách STUN/TURN server URLs. |
| `COMMUNITY_MEDIA_TURN_SECRET` | Có | Tùy chọn | Bắt buộc khi dùng TURN | Khóa chia sẻ sinh credential tạm thời cho TURN server. |
| `MEDIA_BUDGET_GLOBAL`, `MEDIA_BUDGET_PER_ACCOUNT` | Không | Tùy chọn | Bắt buộc khi bật media | Giới hạn thời lượng hoặc ngân sách phiên gọi WebRTC toàn cục và theo tài khoản. |
| `OBSERVATION_BUDGET_GLOBAL`, `OBSERVATION_BUDGET_PER_ACCOUNT` | Không | Tùy chọn | Khi bật giám sát thi | Giới hạn ngân sách lưu trữ/phiên giám sát thi. |
| `LOG_LEVEL` | Không | `info` / `debug` | `info` / `warn` | Mức log đầu ra cho `packages/runtime/observability.ts`. |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Không | Không | Tùy chọn | Endpoint OpenTelemetry Collector để xuất trace/metrics. |
| `DB_SLOW_QUERY_MS` | Không | Tùy chọn | Tùy chọn | Ngưỡng mili-giây cảnh báo truy vấn SQL chậm. |
| `SLOW_REQUEST_MS` | Không | Tùy chọn | Tùy chọn | Ngưỡng mili-giây cảnh báo HTTP request chậm. |
| `MAX_EVENT_LOOP_LAG_MS`, `MAX_HEAP_MB`, `MAX_IN_FLIGHT` | Không | Tùy chọn | Khuyến nghị đặt | Ngưỡng tự bảo vệ quá tải trong `packages/runtime/runtime-safety.ts` và `packages/runtime/http.ts` (`MAX_HEAP_MB` kẹp biên `1..65536`, mặc định `1536`). |
| `EVENT_LOOP_LAG_SHED_MS` | Không | Tùy chọn | Khuyến nghị đặt (`5..60000`) | Ngưỡng trễ event loop (ms) kích hoạt load-shedding `503 SERVICE_OVERLOADED` + `Retry-After` trong `packages/runtime/http.ts` (luôn miễn trừ `/health`, `/health/live`, `/health/ready`; khi bỏ trống giữ an toàn mặc định cho PGlite). |
| `EVENT_LOOP_LAG_MONITOR_ENABLED` | Không | `true` | `true` | Bật/tắt bộ giám sát độ trễ event loop trong `packages/runtime/http.ts` (`false` hoặc `0` để tắt giám sát và bỏ shed theo event-loop lag). |
| `LOAD_SHED_RETRY_AFTER_SEC` | Không | `3` | Tùy chọn (`1..300`) | Giá trị header `Retry-After` (giây) trả về khi load-shedding `503` kích hoạt trong `packages/runtime/http.ts` (mặc định `3`, kẹp biên `1..300`). |
| `NODE_OPTIONS` | Không | Tùy chọn | Khuyến nghị đặt | Tham số dòng lệnh cho Node.js runtime (ví dụ `--max-old-space-size=480` nhỏ hơn giới hạn RAM container và lớn hơn `MAX_HEAP_MB` trong `infra/compose.app.yaml` và Helm chart). |
| `UV_THREADPOOL_SIZE` | Không | `4` | Khuyến nghị đặt | Số luồng libuv threadpool phục vụ I/O tệp và mã hóa bất đồng bộ (`scrypt`, `zlib`, DNS) theo từng microservice trong `infra/compose.app.yaml` và Helm chart. |

## 6. Tài nguyên cục bộ, Đóng gói và Kiểm thử

| Biến | Secret | Phạm vi | Ý nghĩa |
|---|:---:|:---:|---|
| `POLYGLOT_ASSETS_BASE_URL` | Không | Script `assets:sync` | Ghi đè địa chỉ gốc để tải gói assets (mặc định tải từ GitHub Release). |
| `POLYGLOT_AUDIO_DIR`, `POLYGLOT_COMPRESSED_AUDIO_DIR` | Không | Docker / Media | Thư mục chứa audio gốc và audio nén Opus/AAC (`/audio-compressed/`). |
| `POLYGLOT_AUDIO_PYTHON` | Không | Script `audio:prepare` | Đường dẫn Python riêng dùng để chạy bộ công cụ audio thay cho `.data/tools/audio-python`. |
| `POLYGLOT_IMAGE_TAG` | Không | Docker Compose | Tag ảnh Docker dùng khi triển khai bằng `infra/compose.app.yaml`. |
| `POLYGLOT_UI_TEST_URL`, `POLYGLOT_UI_EVIDENCE_DIR` | Không | Script test UI | Địa chỉ đích và thư mục xuất ảnh chụp kiểm thử giao diện (tạo tự động khi chạy script QA UI). |
| `V4_CERTIFICATION` | Không | Script kiểm thử | Đặt `1` để `scripts/verify-testbank-output.mjs` xuất biên bản kiểm định corpus theo nhãn v4 thay vì mặc định v3 (thư mục xuất được tạo động khi chạy script). |
| `DOCS_VERIFIED_DATE` | Không | Script `introspect-schema.ts` | Ghi đè ngày `last_verified` (`YYYY-MM-DD`) trong frontmatter khi sinh lại 5 tệp Physical Schema (`docs/architecture/data/schema/*.md`); mặc định lấy ngày UTC hiện tại. |
| `S3_BACKUP_ENDPOINT` | Không | Script `upload-backup-s3.mjs` | Endpoint S3-compatible đích cho bản sao lưu mã hóa (mặc định Backblaze B2 `https://s3.us-east-005.backblazeb2.com`; bắt buộc HTTPS trừ loopback khi test). |
| `S3_BACKUP_BUCKET` | Không | Script `upload-backup-s3.mjs` | Tên bucket lưu bản sao lưu mã hóa `.enc` và sidecar `.sha256` (mặc định `polyglot-tier2`). |
| `S3_BACKUP_REGION` | Không | Script `upload-backup-s3.mjs` | Region ký AWS SigV4 cho endpoint sao lưu S3/B2 (mặc định `us-east-005`). |
| `S3_BACKUP_PREFIX` | Không | Script `upload-backup-s3.mjs` | Tiền tố khóa đối tượng trong bucket sao lưu (mặc định `backups`). |
| `S3_BACKUP_ACCESS_KEY_ID`, `S3_BACKUP_ACCESS_KEY_ID_FILE` | Có | Script `upload-backup-s3.mjs` | Access Key ID (hoặc đường dẫn tệp secret `*_FILE`) dùng ký yêu cầu PUT lên Backblaze B2 / R2. |
| `S3_BACKUP_SECRET_ACCESS_KEY`, `S3_BACKUP_SECRET_ACCESS_KEY_FILE` | Có | Script `upload-backup-s3.mjs` | Secret Access Key (hoặc đường dẫn tệp secret `*_FILE`) dùng ký AWS SigV4 cho bản sao lưu ngoài máy chủ. |
| `R2_CDN_ENDPOINT` | Không | Script `upload-cdn-r2.mjs` | Endpoint S3 của Cloudflare R2 (`https://<account>.r2.cloudflarestorage.com`) để đồng bộ tài nguyên tĩnh công khai. |
| `R2_CDN_BUCKET` | Không | Script `upload-cdn-r2.mjs` | Tên bucket R2 công khai lưu `audio-compressed/`, `audio/manifest.json` và `pets/` (mặc định `polyglot-cdn`). |
| `R2_CDN_REGION` | Không | Script `upload-cdn-r2.mjs` | Region ký AWS SigV4 cho Cloudflare R2 (mặc định `auto`). |
| `R2_CDN_ACCESS_KEY_ID`, `R2_CDN_ACCESS_KEY_ID_FILE` | Có | Script `upload-cdn-r2.mjs` | Access Key ID (hoặc đường dẫn tệp secret `*_FILE`) để đồng bộ tài nguyên tĩnh lên Cloudflare R2. |
| `R2_CDN_SECRET_ACCESS_KEY`, `R2_CDN_SECRET_ACCESS_KEY_FILE` | Có | Script `upload-cdn-r2.mjs` | Secret Access Key (hoặc đường dẫn tệp secret `*_FILE`) dùng ký AWS SigV4 khi đẩy tài nguyên tĩnh lên Cloudflare R2. |
| `VITE_CDN_BASE_URL` | Không | Web / R2 CDN | URL gốc HTTPS của Cloudflare R2 Public CDN cho tài nguyên tĩnh (`audio-compressed/`, `pets/`) khi build frontend; bỏ trống để phục vụ cùng origin. |
