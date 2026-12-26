---
status: active
owner: architecture
last_verified: 2026-12-19
---

# Bản đồ kiến trúc (Architecture Map)

Tài liệu này là mục lục ánh xạ nhanh bố cục mã nguồn hiện tại. Tài liệu không định nghĩa đường dẫn import mới hay di chuyển module; hãy sử dụng đúng đường dẫn import trực tiếp và contract hiện hành.

| Miền nghiệp vụ | Điểm vào và các module liên quan |
|---|---|
| Ứng dụng Web | `apps/web/src/` — giao diện học viên và quản trị viên |
| Gateway | `apps/gateway/app.ts`, `shield.ts`, `fingerprint.ts` |
| Identity | `apps/identity/app.ts`, `repository.ts`, `oauth.ts`, `tokens.ts`, `product-feedback.ts` |
| Học tập và đánh giá | `apps/learning/app.ts`, `repository.ts`, `testbank.ts`, `testbank-store.ts`, `mock-subjective-rubric.ts`, `checkpoint-*.ts`, `placement-*.ts`, `exam-observations.ts`, `pet.ts`, `streak.ts` |
| Giáo trình và ôn tập | `apps/learning/curriculum/`, `content.ts`, `curriculum-publication.ts`, `curriculum-releases.ts`, `curriculum-upgrades.ts`, `srs.ts`, `study-plan.ts`, `mistake-clinic.ts` |
| TaiLieu Vault | `apps/learning/vault.ts`, `vault-lessons.ts`, `vault-progress.ts` |
| Cộng đồng và an toàn | `apps/community/app.ts`, `repository.ts`, `safety.ts`, `anti-churn.ts`, `media.ts`, `room-media.ts`, `media-ice.ts` |
| AI Tutor và provider | `apps/tutor/app.ts`, `providers.ts`, `tutor-provider.ts`, `speaking-provider.ts`, `scheduler.ts`, `library.ts` |
| Hợp đồng dùng chung | `packages/contracts/` — bao gồm `testbank.ts`, `mock-rubric.ts`, `vault.ts` |
| Runtime dùng chung | `packages/runtime/` — tiện ích database, HTTP, idempotency, concurrency, cache, observation store, bảo mật |
| Biên dịch & vận hành dữ liệu | `scripts/build-testbank-index.mjs`, `scripts/verify-testbank-output.mjs`, `scripts/introspect-schema.ts`, `scripts/migrate.mjs`, `scripts/apply-indexes-concurrently.mjs`, `scripts/prune-expired-records.mjs`, `scripts/db-backup.mjs`, `scripts/db-restore.mjs` |
| Bộ kiểm thử | `tests/` và `tests/e2e/` |

Để xem chi tiết ranh giới dịch vụ, quyền sở hữu dữ liệu, phân quyền và cổng phát hành, tham khảo [Kiến trúc hệ thống](architecture.md) và [Cổng Kiến trúc Dữ liệu](data-model.md) (trung tâm tài liệu `docs/architecture/data/`). Các thư mục staging ngoài kho chính tại `polyglot-workspace/` chỉ là vật liệu thử nghiệm, không phải bằng chứng tích hợp hay kiểm chứng production.
