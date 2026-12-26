---
status: deprecated
owner: platform-ops
last_verified: 2026-12-19
superseded_by:
  - docs/operations/backup-and-recovery.md
  - docs/operations/system-hardening-matrix.md
---

# Five-Pillar Production Hardening & Rollback Runbook

> **DEPRECATED:** Quy trình sao lưu/rollback và danh mục gia cố đã được chuẩn hóa tại [Sao lưu, Khôi phục và Rollback](../operations/backup-and-recovery.md) và [Ma trận gia cố hệ thống](../operations/system-hardening-matrix.md). Tài liệu này giữ lại làm bản tham khảo lịch sử của giai đoạn 5 trụ cột.

## 1. Input & Connection Security
- **CORS & CSRF:** Gateway (`apps/gateway/app.ts`) enforces strict exact-origin allowlisting (`WEB_ORIGIN`), rejects unknown origins with `403 INVALID_ORIGIN`, answers allowed `OPTIONS` preflight with explicit methods/headers (never `*`), and strips `X-Internal-Key` at Nginx.
- **HTTPS/TLS & HSTS:** Gateway emits `Strict-Transport-Security: max-age=31536000; includeSubDomains` when `SECURE_COOKIES=1` (`NODE_ENV=production` unless overridden) or `X-Forwarded-Proto: https` is present. Put TLS termination in front of `:8088` in production and set `WEB_ORIGIN=https://<domain>`, `SECURE_COOKIES=1`, and `DATABASE_SSL=require`.
- **Secrets Management & Zero-Downtime Rotation (`packages/runtime/secrets.ts`):**
  - Every service reads `<NAME>_FILE` (Docker/Vault secret file) before `<NAME>` env vars and rejects insecure placeholders in production.
  - Rotate `INTERNAL_SECRET` without dropping active requests by setting `INTERNAL_SECRET=<new-key>` and `INTERNAL_SECRET_PREVIOUS=<old-key>` (`verifyAssertion` validates both; remove `INTERNAL_SECRET_PREVIOUS` once old assertions expire after 60s).
- **Rate Limiting (`apps/gateway/shield.ts`, `apps/identity/repository.ts`):**
  - `/api/v1/me/password` shares strict `"auth"` buckets AND enforces DB `auth_limits` brute-force lockout (10 attempts / 15 min) with `Retry-After`.
  - Form/report/export endpoints (`/api/v1/feedback`, `/api/v1/reports`, `/api/v1/content-quality/report`, `/api/v1/me/export`) use the dedicated `"forms"` throttle bucket.

## 2. Database Operations (Pooling, Indexing, Migrations, Backups)
- **Inspect applied migrations:** `npm run db:migrations:status` (`node scripts/migrate.mjs --status`)
- **Rollout online indexes concurrently:** `node scripts/apply-indexes-concurrently.mjs --apply`
- **Prune expired sessions/commands/idempotency keys:** `node scripts/prune-expired-records.mjs --apply`
- **Daily backup + retention + scratch restore test:** `npm run db:backup` (pass `--verify-restore`; schedule via `<workspace-root>/polyglot-workspace\scripts\schedule-pg-backup.ps1 -Register`).

## 3. Caching, CDN & Latency Control
- Unauthenticated public read GETs (`/api/v1/courses`, `/api/v1/tutor/product-help`) emit `Cache-Control: public, max-age=60, stale-while-revalidate=300` and `CDN-Cache-Control: public, max-age=300, stale-while-revalidate=600` with Gateway 30s micro-cache (`X-Cache: HIT|MISS`). Cookie-authenticated requests ALWAYS bypass micro-cache and emit `private, no-store`.
- Static bundles/audio use `immutable` 1-year edge caching with `Vary: Accept-Encoding`; `index.html` and `sw.js` force `no-cache, must-revalidate` + `CDN-Cache-Control: no-store`.

## 4. API Stability, Timeouts, Retries & Health Checks
- Gateway retries transient `502/503/504`/network errors once (exponential backoff + jitter via `withRetry`) strictly for `GET`/`HEAD`/`OPTIONS` or requests with `Idempotency-Key`.
- `POST /v1/enrollments`, `POST /v1/streak/freeze`, and `POST /v1/clinic/mistakes/bulk-resolve` support persisted `Idempotency-Key` replay (`x-idempotent-replay: true`) and `409 IDEMPOTENCY_CONFLICT` on mismatched payloads.
- Probes: `/health/live`, `/health/ready` (`/health`, `/readyz`) return `200` with latency + pool stats or `503 NOT_READY`; `/api/v1/status` reports per-service latencies and `degraded` list; Nginx exposes `/healthz`.

## 5. Logging, CI/CD & Rollbacks
- Structured JSON Pino logs include `{ service }` base, redact tokens/cookies/passwords/emails/API keys, keep `stack` in server error logs, and emit `http_slow_request` / `db_slow_query` warnings.
- **Rollback command:**
  ```powershell
  npm run ops:rollback -- --to-tag=<previous-stable-tag>
  ```
  Verify first with `--dry-run`. If schema state must be restored, recover from the latest verified `.dump` + `.sha256` under `backups/` before restarting the previous tag.
