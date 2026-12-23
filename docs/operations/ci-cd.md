---
status: active
owner: platform-ops
last_verified: 2026-12-19
---

# Quy trình CI/CD và Cổng Kiểm duyệt PR

Tài liệu này mô tả toàn bộ đường ống tự động hóa trong `.github/workflows/`, cơ chế kiểm tra tại máy dev qua `.githooks/pre-commit` và các điều kiện bắt buộc trước khi merge Pull Request vào nhánh `main`.

## 1. Hook tại máy dev (`.githooks/pre-commit`)

Kích hoạt một lần sau khi clone repo:

```powershell
git config core.hooksPath .githooks
```

Mỗi khi chạy `git commit`, hook `.githooks/pre-commit` tự động chạy 3 bước tuần tự (dừng ngay nếu bước nào lỗi):
1. `node scripts/ci-guardrails.mjs` (cấm secret, cấm file cấm, kiểm tra ranh giới import, cấm `.only`/`.skip`, và gọi kiểm tra tài liệu `npm run docs:check`).
2. `node scripts/audit-security-config.mjs` (kiểm tra Nginx headers, SQL template interpolation, Dockerfile và secret).
3. `npm run typecheck` (`tsc --noEmit` ở root và `apps/web/tsconfig.json`).

Không dùng `--no-verify` để bỏ qua hook trừ tình huống khẩn cấp được ghi nhận rõ trong mô tả PR.

## 2. Đường ống CI chính (`.github/workflows/ci.yml`)

Kích hoạt trên mọi `push` và `pull_request` vào `main` (chạy trên `ubuntu-latest`, Node `24`, quyền tối thiểu `contents: read`, tự hủy run cũ cùng nhánh qua `cancel-in-progress: true`).

Gồm 4 job chạy theo đồ thị phụ thuộc:

```mermaid
flowchart LR
    Q["1. quality-and-security (15m)"] --> U["2. unit-and-integration (25m)"]
    Q --> P["3. postgres-18-native (15m)"]
    Q --> D["4. docker-config (15m)"]
```

### Job 1: `quality-and-security` (bắt buộc xanh trước khi chạy 3 job sau)
1. `npm ci` (kèm cache `node_modules/.cache` theo hash `package-lock.json`, `tsconfig*.json`, `apps/web/vite.config.ts`).
2. `npm run verify` (`guardrails`, `docs:check`, `audit:security`, `typecheck`, `build:server`, `build`).
3. `npm audit --omit=dev --audit-level=high` (chặn lỗ hổng mức `high`/`critical` ở production dependencies).
4. Chuỗi 11 kiểm tra vận hành và dry-run:
   - `audit-infra-blueprints.mjs`, `audit-memory-gc.mjs`
   - `check-slo-health.mjs --self-check`, `collect-incident-bundle.mjs --self-check`
   - `apply-indexes-concurrently.mjs`, `prune-expired-records.mjs`, `migrate.mjs --dry-run`
   - `scheduled-backup.mjs --dry-run`, `rollback.mjs --to-tag=v1.0.0 --dry-run`
   - `deploy/blue-green-switch.mjs --dry-run`, `deploy/canary-rollout.mjs`

### Job 2: `unit-and-integration`
- Chạy `npm run test:ci` (chia lô 40 tệp, kiểm chứng toàn bộ bộ unit và integration test không phụ thuộc Zone C).

### Job 3: `postgres-18-native`
- Dựng container `postgres:18-alpine` (cổng `5449`, có healthcheck `pg_isready`).
- Chạy `npx tsx --test tests/checkpoint-repository.test.ts` với `CHECKPOINT_NATIVE_TEST_URL` để xác minh khóa giao dịch, race condition và hành vi thật trên PostgreSQL 18.

### Job 4: `docker-config`
- Xác thực cú pháp Compose: `docker compose -f infra/compose.yaml config --quiet` và `infra/compose.app.yaml config --quiet`.
- Build cả 2 image production: `infra/Dockerfile.web` (`polyglot-web:ci`) và `infra/Dockerfile.service` (`polyglot-service:ci`).
- Chạy kiểm tra cú pháp Nginx bên trong container vừa build: `docker run --rm --entrypoint nginx polyglot-web:ci -t`.

## 3. Workflow Bảo mật định kỳ (`.github/workflows/security.yml`)

- Tự chạy hằng tuần vào `03:17 UTC` mỗi thứ Hai (`cron: "17 3 * * 1"`), khi có thay đổi liên quan bảo mật (`package.json`, `package-lock.json`, `infra/**`, `apps/web/public/sw.js`, `scripts/audit-security-config.mjs`, `scripts/ci-guardrails.mjs`) hoặc kích hoạt thủ công (`workflow_dispatch`).
- Chạy `npm run guardrails`, `npm run audit:security` và `npm audit --omit=dev --audit-level=high`.
- Kết hợp `.github/dependabot.yml` để theo dõi cập nhật bảo mật cho dependencies.

## 4. Điều kiện bắt buộc trước khi merge Pull Request

1. Điền đầy đủ biểu mẫu trong [PULL_REQUEST_TEMPLATE.md](../../.github/PULL_REQUEST_TEMPLATE.md) và được chủ sở hữu mã nguồn trong `.github/CODEOWNERS` duyệt.
2. Cả 4 job của `CI` và job `Security Audit` đều xanh trên commit cuối cùng.
3. Không chứa tệp cấm (`.env`, `.data/`, `backups/`, `polyglot-workspace/`), không làm yếu assertion trong `tests/`, và cập nhật tài liệu trong `docs/` nếu có thay đổi API, biến môi trường, schema DB hoặc quy trình vận hành.

## Tài liệu liên quan

- [Chiến lược kiểm thử](testing.md)
- [Bảo mật hệ thống](security.md)
- [Quy trình phát hành](release-process.md)
- [Hướng dẫn triển khai](deployment.md)
