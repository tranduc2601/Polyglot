---
status: active
owner: backend-api
last_verified: 2026-12-19
---

# Quy tắc quản lý Contracts và Runtime (`packages/`)

Polyglot Platform là monorepo TypeScript (`NodeNext`) dùng chung mã nguồn giữa `apps/web` (React 19) và 5 dịch vụ Fastify 5. Thư mục `packages/` chia làm hai gói có ranh giới phụ thuộc nghiêm ngặt để không bao giờ xảy ra lệch kiểu dữ liệu giữa frontend và backend hoặc kéo nhầm mã server vào bundle trình duyệt.

## 1. Phân tách trách nhiệm `packages/contracts/` và `packages/runtime/`

| Gói | Môi trường chạy | Ai được import | Nội dung được phép |
|---|---|---|---|
| `packages/contracts/` | Trình duyệt + Node.js (isomorphic) | `apps/web`, 5 backend services, `packages/runtime` | Kiểu TypeScript (`interface`, `type`), hằng số domain, hàm thuần (pure functions) không đụng I/O, danh mục thông báo lỗi đa ngữ, đặc tả `internal-rpc.proto`. |
| `packages/runtime/` | Chỉ Node.js (server-only) | Chỉ 5 backend services và `scripts/` | Fastify helper (`http.ts`), driver DB PGlite/PG (`database.ts`), bảo mật (`security.ts`, `jwt.ts`, `crypto-at-rest.ts`, `ssrf.ts`), rate limit, cache, observability, idempotency. |

Quy tắc cứng: `apps/web` **tuyệt đối không được import** từ `packages/runtime/` hay bất kỳ `apps/<backend-service>/` nào.

## 2. Cấu trúc các nhóm trong `packages/contracts/`

`packages/contracts/index.ts` đóng vai trò barrel export cho các kiểu lõi (`Locale`, `ThemeMode`, `PresentationMode`, `Skill`, `User`, `Course`, `Lesson`, `Question`, `Enrollment`, `publicQuestion`). Các tệp chuyên đề được chia theo domain nghiệp vụ:

1. **Học tập, SRS và Gợi ý thích ứng:** `learning-unit.ts`, `adaptive-session.ts`, `fsrs-engine.ts`, `fsrs-personalizer.ts`, `srs.ts`, `study-plan.ts`, `mastery-graph.ts`, `mistake-clinic.ts`, `micro-drill.ts`, `self-evolving-recommender.ts`, `learner-progression.ts`, `achievements.ts`, `pet.ts`, `sentence-mining.ts`.
2. **Đánh giá, Thi thử và Placement:** `placement.ts`, `course-checkpoint.ts`, `testbank.ts`, `testbank-privacy.mjs`, `mock-rubric.ts`, `exam-readiness.ts`, `exam-devtools.ts`, `exam-observation.ts`, `exam-observation-review.ts`.
3. **Ngôn ngữ, Chữ Hán và Audio/Speaking:** `handwriting.ts`, `pinyin.ts`, `morpheme-graph.ts`, `writing-drills.ts`, `audio.ts`, `audio-codec.ts`, `alignment-pacing.ts`, `dictation-engine.ts`, `pitch-tracker.ts`, `speaking-feedback.ts`, `voice-profiles.ts`.
4. **Kho học liệu, Trợ lý và Cộng đồng:** `vault.ts`, `vault-reader.ts`, `global-lookup.ts`, `multilingual-search.ts`, `assistant.ts`, `roleplay-scenarios.ts`, `community-cue-cards.ts`, `media-consent.ts`, `media-ice.ts`, `ranking.ts`, `ranking-engine.ts`.
5. **Hợp đồng nền tảng:** `errors.ts` (bản dịch mã lỗi `vi`/`en`/`zh`), `age.ts`, `product-feedback.ts`, `productive-work.ts`, `content-telemetry.ts`, `curriculum-release.ts`, `release.ts`, `internal-rpc.ts`, `internal-rpc.proto`.

## 3. Các nhóm tiện ích lõi trong `packages/runtime/`

1. **HTTP, WAF và Bảo vệ quá tải:** `http.ts` (`createService`, `authorizeRequests`, `markRouteDeprecated`), `edge-security.ts`, `security-headers.ts`, `runtime-safety.ts` (`installBackpressureGuard`), `rate-limit.ts`, `idempotency.ts`.
2. **Xác thực, Phân quyền và Mã hóa:** `security.ts` (`AppError`, `Principal`, `signAssertion`, `verifyAssertion`, `constantTimeEqual`), `iam.ts` (`requireRoles`, `assertResourceOwnership`, `assertRoomMembership`), `jwt.ts`, `oauth.ts`, `crypto-at-rest.ts`, `secrets.ts`, `ssrf.ts`, `tls.ts`.
3. **Cơ sở dữ liệu và Độ tin cậy:** `database.ts` (lớp chung PGlite / PostgreSQL 18), `query-utils.ts`, `concurrency.ts`, `leader-election.ts`, `outbox-saga.ts`, `partitioning.ts`, `sharding.ts`, `resilience.ts`, `cache.ts`.
4. **Giám sát và Nghiệp vụ dùng chung server:** `observability.ts`, `feature-flags.ts`, `operation-budget.ts`, `service-discovery.ts`, `queue-pubsub-cron.ts`, `realtime-webhooks.ts`, `iana-timezone.ts`, `pcm-wav.ts`, `observation-*.ts`, `work-feedback.ts`.

## 4. Quy trình thay đổi schema an toàn (Tránh lệch kiểu FE/BE)

1. **Sửa contract trước, sửa service và web sau:** mọi trường API mới hoặc thay đổi enum phải cập nhật trong `packages/contracts/` trước tiên.
2. **Giữ tương thích ngược (Additive-only):** thêm trường mới dưới dạng tùy chọn (`field?: Type`) trước; không đổi tên hoặc xóa trường đang được `apps/web` đọc trong cùng một commit mà chưa dọn toàn bộ nơi gọi.
3. **Đồng bộ JSON Schema Fastify với TypeScript:** khi thêm trường vào interface request/response, cập nhật đồng thời `objectSchema` trong route Fastify (`ajv` đang cấu hình `removeAdditional: false`, nên trường thừa không khai báo sẽ bị từ chối bằng `400 INVALID_INPUT`).
4. **Cập nhật mã lỗi đồng bộ:** mỗi khi thêm mã `AppError` mới ở backend, bắt buộc thêm bản dịch đầy đủ 3 ngôn ngữ (`vi`, `en`, `zh`) vào `packages/contracts/errors.ts`.
5. **Xác minh kiểu toàn monorepo:** luôn chạy `npm run verify` (gồm `tsc --noEmit` ở root, `tsc -p apps/web/tsconfig.json --noEmit`, `build:server` và `build`) để đảm bảo cả 5 backend service và frontend biên dịch khớp 100%.

## Tài liệu liên quan

- [Đặc tả API tổng thể](README.md)
- [Mã lỗi và Chiến lược Retry](error-codes.md)
- [Kiến trúc Learning Service](../architecture/services/learning.md)
- [Kiến trúc Web Frontend](../architecture/services/web.md)
