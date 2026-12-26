# Tài liệu Polyglot Platform

Thư mục `docs/` là nguồn tài liệu kỹ thuật đang hoạt động (`status: active`) duy nhất của dự án. Toàn bộ tài liệu lịch sử đã đóng băng (`archive/`) và bằng chứng kiểm thử lịch sử (`evidence/`) đã được tách gọn sang thư mục `.history/` ở gốc kho mã nguồn để giữ `docs/` sạch, nhẹ và không gây nhiễu tìm kiếm. Các tệp fixture JSON dùng cho test tự động nằm tại `tests/fixtures/`.

```text
docs/
├── README.md                 Mục lục tổng
├── getting-started/          Cài đặt local, biến môi trường, thuật ngữ, IDE
├── architecture/             Kiến trúc, bản đồ module, ADR, 6 services, sơ đồ & data/ (mô hình dữ liệu tự sinh)
├── api/                      Hợp đồng API, OpenAPI 3.1 (openapi.yaml), mã lỗi và media backend
├── features/                 Đặc tả tính năng (audio, learning, ai-tutor, privacy)
├── design/                   UI/UX và thiết kế Pet 3D
├── curriculum/               Độ phủ và tài liệu giáo trình theo cấp độ (EN/ZH)
├── operations/               Vận hành, triển khai, giám sát, bảo mật, kiểm thử và CI/CD
├── runbooks/                 Xử lý sự cố, postmortem và khôi phục
└── licenses/                 Giấy phép mã nguồn mở và học liệu
```

## Quy ước ngôn ngữ, vòng đời và kiểm tra tự động

- **Quy ước ngôn ngữ:** Toàn bộ tài liệu lõi thuộc các nhóm nhập môn (`getting-started/`), kiến trúc (`architecture/`), hợp đồng API (`api/`), vận hành (`operations/`) và runbook (`runbooks/`) bắt buộc sử dụng **tiếng Việt**. Các đặc tả tính năng (`features/`), tài liệu giáo trình đa ngữ (`curriculum/` — tiếng Anh hoặc song ngữ Việt/Anh theo cấp độ học liệu), UX spatial chuyên sâu ([spatial-direct-ux.md](design/spatial-direct-ux.md)) và đặc tả máy đọc được (`openapi.yaml`) cho phép **tiếng Anh** để khớp trực tiếp với thuật ngữ CEFR/HSK và bằng chứng kiểm thử.
- **Metadata vòng đời (YAML frontmatter):** Mọi tài liệu active trong `docs/` (trừ [mục lục gốc](README.md)) bắt buộc có `status: active`, `owner` và `last_verified`. Tài liệu hết vòng đời phải chuyển ra `.history/archive/`; tài liệu vận hành active (`operations/`, `runbooks/`) bị cấm trỏ phụ thuộc vào `.history/archive/`. **Quy tắc chống đóng tem giả:** cấm chạy script bump `last_verified` hàng loạt cho toàn bộ `docs/` — chỉ cập nhật `last_verified` trên từng tệp thực sự đã được kiểm chứng dòng-theo-dòng với mã nguồn.
- **Kiểm tra tự động trong CI:** Chạy `npm run docs:check` (tích hợp trong `npm run guardrails` và `npm run verify`) để kiểm tra hai chiều:
  - 0 link/anchor/ảnh gãy, 0 đường dẫn Windows cá nhân, 0 lệnh npm chỉ dành riêng cho Windows, 0 đường dẫn `.md` nội bộ dùng backtick tĩnh, 0 lệnh `npm run <script>` không tồn tại trong `package.json`, 0 liên kết phụ thuộc `.history/archive/` trong `operations/`/`runbooks/`, 0 tệp `.md`/`.json` mồ côi trong `docs/`.
  - Đối chiếu hai chiều `METHOD + PATH` + chất lượng schema OpenAPI 3.1 ([openapi.yaml](api/openapi.yaml)) và 100% mã `AppError` ([error-codes.md](api/error-codes.md)).
  - Đối chiếu hai chiều **116 bảng domain + 13 bảng `packages/runtime/`** và **cột `ALTER TABLE` theo đúng từng dòng bảng** trên 5 tệp Physical Schema tự sinh (`architecture/data/schema/*.md`), đối chiếu hai chiều **60 cột JSONB** và **quét thật** các toán tử truy vấn SQL JSONB (`->`, `->>`, `#>`, `#>>`, `?`) trong `apps/` & `packages/runtime/` ([jsonb-contracts.md](architecture/data/jsonb-contracts.md)), kiểm tra toàn vẹn **128 non-constraint index** (không cắt cụt biểu thức), **quét thật** mọi tiền tố lưu trữ trình duyệt (`polyglot.*`/`polyglot_*` trong `apps/web/`, xem [client-storage.md](architecture/data/client-storage.md)), kiểm tra liên kết mục `D-XX` trong [debt-and-readiness.md](architecture/data/debt-and-readiness.md), và đối chiếu bảng retention + SQL đối soát mồ côi ([lifecycle-pii-retention.md](architecture/data/lifecycle-pii-retention.md)).
  - Đối chiếu hai chiều biến môi trường trong `apps/`, `packages/` và `scripts/` ([env-variables.md](getting-started/env-variables.md)) — không thiếu biến trong code/script vận hành và không còn biến ma trong bảng tài liệu.

## 1. Nhập môn (`getting-started/`)

| Tài liệu | Nội dung chính |
|---|---|
| [Hướng dẫn bắt đầu](getting-started/getting-started.md) | Dựng môi trường từ đầu với PGlite hoặc PostgreSQL 18, đồng bộ assets, chạy LAN và tránh lỗi khóa `.data/`. |
| [Biến môi trường](getting-started/env-variables.md) | Toàn bộ biến môi trường trong code và Docker Compose, phân loại bắt buộc ở dev/prod và secret. |
| [Thuật ngữ dự án](getting-started/glossary.md) | Giải thích các khái niệm đặc thù: Zone C, Basic/Cinematic3D, Vault, FSRS-5, Mistake Clinic, Placement 4 kỹ năng, Checkpoint, PGlite. |
| [Hướng dẫn IDE và Docker](getting-started/ide-guide.md) | Thiết lập editor, debug và chạy Docker cục bộ. |

## 2. Kiến trúc và dữ liệu (`architecture/`)

| Tài liệu | Nội dung chính |
|---|---|
| [Kiến trúc hệ thống](architecture/architecture.md) | Thiết kế tổng thể 5 microservices Fastify 5 + Web SPA, phân tách domain, CAP/Saga (`Active` vs `Library-Only`) và bảo mật. |
| [Bản đồ kiến trúc](architecture/architecture-map.md) | Bảng ánh xạ nhanh từ domain nghiệp vụ sang đường dẫn mã nguồn trong `apps/` và `packages/`. |
| [Quyết định kiến trúc (ADR)](architecture/adr/README.md) | [ADR-0001 Fastify 5 Microservices](architecture/adr/0001-fastify5-microservices.md), [ADR-0002 PGlite & PostgreSQL 18](architecture/adr/0002-pglite-local-postgres18-prod.md), [ADR-0003 3 trục ngôn ngữ độc lập](architecture/adr/0003-independent-language-axes.md), [ADR-0004 Basic vs Cinematic3D](architecture/adr/0004-basic-vs-cinematic3d-threejs.md), [ADR-0005 Ranh giới JSONB](architecture/adr/0005-jsonb-vs-relational-boundaries.md), [ADR-0006 Triggers bất biến vs Xóa tài khoản](architecture/adr/0006-immutability-triggers-vs-erasure.md), [ADR-0007 Idempotency 2 tầng](architecture/adr/0007-two-tier-idempotency.md), [ADR-0008 Ranh giới In-Process & Scale ngang](architecture/adr/0008-single-replica-in-process-state.md). |
| Đặc tả 6 ứng dụng (`architecture/services/`) | [Gateway](architecture/services/gateway.md), [Identity](architecture/services/identity.md), [Learning](architecture/services/learning.md), [Community](architecture/services/community.md), [Tutor](architecture/services/tutor.md), [Web Frontend](architecture/services/web.md). |
| [Cổng Kiến trúc Dữ liệu](architecture/data-model.md) | Điểm vào chính cho hệ thống dữ liệu (**129 bảng**, **60 JSONB**, **128 index**, **14 trigger**): [Tổng quan, SSOT, Lineage & Capacity](architecture/data/overview.md), [Hợp đồng 60 cột JSONB](architecture/data/jsonb-contracts.md), [Retention, PII, Xóa tài khoản & SQL đối soát mồ côi](architecture/data/lifecycle-pii-retention.md), [Migration, Index, Triggers & Outbox](architecture/data/migrations-and-indexes.md), [Nhất quán giao dịch, Pooling & Đối soát miền](architecture/data/consistency-and-governance.md), [Dữ liệu phía Client & Offline Sync](architecture/data/client-storage.md), [Object Storage, Dữ liệu Tĩnh & Telemetry](architecture/data/object-storage-and-static-contracts.md), [Sổ cái Nợ Dữ liệu & Sẵn sàng Production](architecture/data/debt-and-readiness.md). |
| Physical Schema tự sinh (`architecture/data/schema/`) | Sinh trực tiếp từ PostgreSQL/PGlite catalog (`scripts/introspect-schema.ts`): [identity](architecture/data/schema/identity.md), [learning](architecture/data/schema/learning.md), [community](architecture/data/schema/community.md), [tutor](architecture/data/schema/tutor.md), [runtime](architecture/data/schema/runtime.md). |
| [Sơ đồ luồng lõi](architecture/diagrams/core-flows.md) | 4 sơ đồ Mermaid cho xác thực qua Gateway, học bài + SRS, thi thử + AI Tutor và WebRTC/an toàn phòng chat. |
| [Ranh giới đồng hồ xác thực](architecture/auth-clock-boundary.md) | Quy tắc xử lý thời gian, hạn phiên và lệch đồng hồ trong luồng auth. |

## 3. Hợp đồng API (`api/`)

| Tài liệu | Nội dung chính |
|---|---|
| [Đặc tả API tổng thể](api/README.md) & [OpenAPI 3.1 (`openapi.yaml`)](api/openapi.yaml) | Danh mục đầy đủ 183 endpoint ứng dụng của 5 service + 2 health probes (`/health/live`, `/health/ready`) = **185 operations** trong tệp OpenAPI 3.1.0 định kiểu đầy đủ, có ví dụ mẫu và phản hồi `5xx`, đối chiếu tự động hai chiều với route Fastify. |
| [Mã lỗi và Chiến lược Retry](api/error-codes.md) | Cấu trúc JSON lỗi chuẩn, toàn bộ 204 mã `AppError` trong mã nguồn, chính sách rate limit và hướng dẫn retry cho client. |
| [Quản lý Contracts và Runtime](api/contracts.md) | Ranh giới phụ thuộc giữa `packages/contracts/` và `packages/runtime/`, quy trình đổi schema tránh lệch kiểu FE/BE. |
| [Mock Exam API](api/mock-exam-api.md) | API thi thử bấm giờ, autosave theo revision và chấm điểm server-side. |
| [Placement 4 kỹ năng API](api/placement-four-skills-api.md) | API đánh giá đầu vào 4 kỹ năng nghe, nói, đọc, viết. |
| [TaiLieu Vault API](api/vault-api.md) | API tra cứu và phân phối học liệu từ kho TaiLieu Vault. |
| [Hợp đồng Media Backend](api/media-backend-contract.md) | Signaling WebRTC, ICE/TURN và ngân sách phiên gọi 1:1. |

## 4. Đặc tả tính năng, Thiết kế và Giáo trình (`features/`, `design/`, `curriculum/`)

| Nhóm | Tài liệu |
|---|---|
| Học tập (`features/learning/`) | [Quy trình biên dịch học liệu](features/learning/content-pipeline.md), [Kế hoạch học hằng ngày](features/learning/daily-study-plan.md), [Luyện viết tay](features/learning/handwriting-practice.md), [Dữ liệu nét chữ](features/learning/character-writing-data.md), [Bộ gõ Pinyin](features/learning/pinyin-input.md), [Chú thích phiên âm](features/learning/phonetic-annotations.md), [Placement Workspace](features/learning/placement-workspace.md), [Giám sát thi](features/learning/exam-observation-support.md) |
| Audio & Nói (`features/audio/`) | [Audio Attribution](features/audio/audio-attribution.md), [Luyện nói cục bộ](features/audio/local-speaking-work.md), [Phụ đề Production](features/audio/production-captions.md) |
| Trợ lý AI (`features/ai-tutor/`) | [Trợ lý toàn cục](features/ai-tutor/global-assistant.md), [Trợ lý trong bài](features/ai-tutor/lesson-assistant.md) |
| Quyền riêng tư & Phản hồi (`features/privacy-and-feedback/`) | [Lịch sử học riêng tư](features/privacy-and-feedback/private-learning-history.md), [Quyền riêng tư bảng xếp hạng](features/privacy-and-feedback/ranking-privacy.md), [Phản hồi sản phẩm](features/privacy-and-feedback/product-feedback.md), [Phản hồi bài làm](features/privacy-and-feedback/productive-feedback.md) |
| Thiết kế giao diện (`design/`) | [Quy chuẩn giao diện (Design System)](design/design-system.md), [Tài nguyên 3D, Pet & assets:sync](design/3d-and-pet-assets.md), [Spatial Direct UX](design/spatial-direct-ux.md) |
| Giáo trình lõi (`curriculum/`) | [Kiến trúc Giáo trình & Độ phủ Cấp độ EN/ZH](curriculum/README.md) (15 cấp độ lõi CEFR/HSK + 3 khóa khởi đầu A0/Survival EN/VI/ZH; các nhật ký biên tập tháng 10/2026 đã được đóng băng trong `.history/archive/snapshots/curriculum/`). |

## 5. Vận hành, Bảo mật, Kiểm thử và Runbooks (`operations/` và `runbooks/`)

| Tài liệu | Nội dung chính |
|---|---|
| [Hướng dẫn triển khai](operations/deployment.md) | Triển khai Docker Compose (Multi-Stage + Replication), Nginx TLS/Blue-Green/Canary, Kubernetes Kustomize, Helm Chart và Terraform IaC. |
| [Triển khai Gói Miễn phí ($0)](operations/free-tier-deploy-runbook.md) | Triển khai production $0 với `Dockerfile.combined`, Render/Fly (`512MB`), Neon/Supabase, Cloudflare Turnstile + R2 CDN và sao lưu mã hóa Backblaze B2 (`polyglot-tier2`). |
| [Giám sát và Cảnh báo](operations/observability.md) | Log Pino JSON, Prometheus scrape, 8 luật cảnh báo SLO (`alerts.yml`), Grafana dashboard và CLI kiểm tra SLO / thu thập incident bundle. |
| [Sao lưu, Khôi phục và Rollback](operations/backup-and-recovery.md) | `db:backup` (mã hóa `PGENC1`), `db-restore.mjs`, `ops:rollback`, xoay khóa zero-downtime và bảo trì DB định kỳ. |
| [Bảo mật hệ thống](operations/security.md) | Threat model 4 lớp, RBAC và `admin:create`, `postgres-least-privilege.sql`, quy tắc `audit:security` và quy trình báo lỗ hổng. |
| [Chiến lược kiểm thử](operations/testing.md) | Bộ kiểm thử tự động unit/integration (`test:ci`) và Playwright E2E (`test:e2e`), quy tắc `ci-guardrails.mjs` cấm `.only`/`.skip` và cách viết test mới. |
| [CI/CD và Cổng PR](operations/ci-cd.md) | 4 job trong `.github/workflows/ci.yml`, `security.yml`, `.githooks/pre-commit`, `docs:check` và điều kiện bắt buộc trước khi merge PR. |
| [Quy trình phát hành](operations/release-process.md) & [CHANGELOG](../CHANGELOG.md) | SemVer, danh sách kiểm tra trước cắt bản, Blue-Green/Canary rollout, theo dõi sau phát hành và nhật ký phiên bản. |
| [Ma trận gia cố hệ thống](operations/system-hardening-matrix.md) | Danh mục truy vết 110 hạng mục bảo mật, dữ liệu, chịu lỗi và DevOps (phân tách rõ `Active` vs `Library-Only (Unwired)`). |
| [Quy trình hiệu chuẩn](operations/calibration-protocol.md), [QA điện thoại](operations/local-phone-qa.md), [QA thiết bị Media](operations/media-device-qa.md) | Quy trình kiểm định độc lập và kiểm thử thực tế trên điện thoại, micro và camera. |
| Runbooks chung (`runbooks/`) | [Xử lý sự cố Oncall](runbooks/oncall-triage.md), [Mẫu Postmortem](runbooks/postmortem-template.md). |
| Runbooks sự cố cụ thể (`runbooks/`) | [Khóa `.data/` PGlite](runbooks/pglite-data-lock.md), [Lỗi đồng bộ Audio/Stroke/Speech](runbooks/audio-and-stroke-sync.md), [AI Tutor Timeout & Quota](runbooks/ai-tutor-timeout.md), [PostgreSQL 18 Replication](runbooks/database-replication.md). |

## 6. Giấy phép mã nguồn mở và Kho lưu trữ lịch sử (`licenses/`, `.history/`)

| Thành phần | Liên kết |
|---|---|
| Giấy phép mã nguồn mở (`licenses/`) | [opencc-Apache-2.0.txt](licenses/speech/opencc-Apache-2.0.txt), [silero-vad-MIT.txt](licenses/speech/silero-vad-MIT.txt), [whisper-MIT.txt](licenses/speech/whisper-MIT.txt) |
| Kho lưu trữ tài liệu lịch sử (`.history/archive/`) | [Mục lục và chính sách lưu trữ](../.history/archive/README.md) (đã tách khỏi `docs/` để tránh nhiễu tìm kiếm) |
| Kho bằng chứng kiểm thử lịch sử (`.history/evidence/`) | [Mục lục và chính sách bằng chứng](../.history/evidence/README.md) |

## 7. Đường dẫn cố định gắn với test tự động

2 đường dẫn tài liệu sau được test tự động đọc trực tiếp:
1. [oncall-triage.md](runbooks/oncall-triage.md) (`tests/chaos-resilience.test.ts`)
2. [postmortem-template.md](runbooks/postmortem-template.md) (`tests/chaos-resilience.test.ts`)
