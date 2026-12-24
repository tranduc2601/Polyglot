---
status: active
owner: platform-ops
last_verified: 2026-12-19
---

# Polyglot Platform — Ma trận truy vết gia cố hệ thống (System Hardening Matrix)

Nhánh nguồn: `feat/grand-system-hardening` | Ngân sách hạ tầng: `$0` | Bất biến Dual-DB: PGlite (`embedded`) + PostgreSQL 18 (`postgres`)

> **Phân biệt trạng thái trung thực:** `Code + Test` = đang chạy thực tế trong `apps/` khi xử lý traffic; `Library-Only (Unwired)` = module tiện ích đã cài đặt và có unit test trong `packages/runtime/`, **chưa gắn vào đường chạy sản phẩm**; `Opt-in` = chỉ kích hoạt khi cấu hình biến môi trường tương ứng.

## 1. Ma trận kiểm chứng 110 hạng mục

| # | Hạng mục gia cố | Trạng thái | Đường dẫn mã nguồn / cấu hình | Lệnh kiểm chứng / Bộ test |
|---:|---|---|---|---|
| 1 | Dependency Hell | Code + Test | `package.json`, `package-lock.json`, `scripts/ci-guardrails.mjs` | `npm audit --omit=dev`, `tests/phase0-hygiene.test.ts` |
| 2 | Semantic Versioning | Code + Test | `package.json`, `packages/contracts/release.ts`, `apps/web/vite.config.ts` | `tests/phase0-hygiene.test.ts`, `/health/live` |
| 3 | Build Caching | Code + Test | `tsconfig.json`, `tsconfig.server.json`, `apps/web/vite.config.ts`, `infra/Dockerfile.*` | `npm run build:server`, `npm run build` |
| 4 | Reverse Proxies | Code + Test | `infra/nginx.conf`, `infra/nginx.tls.conf.template`, `packages/runtime/edge-security.ts` | `tests/security-edge-hardening.test.ts` (Phase 1 Proxy) |
| 5 | API Gateways | Code + Test | `apps/gateway/app.ts`, `packages/runtime/edge-security.ts`, `packages/runtime/http.ts` | `tests/security-edge-hardening.test.ts`, `tests/red-team-adversarial.test.ts` |
| 6 | WAF | Code + Test | `packages/runtime/edge-security.ts` (`installEdgeWaf`), `infra/nginx.conf` | `tests/security-edge-hardening.test.ts` (Phase 1 WAF & JSON Guard) |
| 7 | DDoS Protection | Hạ tầng + Cấu hình đã kiểm | `infra/nginx.conf`, `infra/nginx.tls.conf.template`, `apps/gateway/shield.ts` | `node scripts/audit-security-config.mjs` (`limit_conn_zone`, `limit_req_zone`) |
| 8 | Rate Limiting | Code + Test | `packages/runtime/rate-limit.ts`, `apps/gateway/shield.ts`, `apps/identity/app.ts` | `tests/security-edge-hardening.test.ts`, `tests/five-pillar-hardening.test.ts` |
| 9 | SQL Injection | Code + Test | `scripts/audit-security-config.mjs` (`auditSqlTemplatesInSource`), `packages/runtime/edge-security.ts` | `node scripts/audit-security-config.mjs`, `tests/security-edge-hardening.test.ts` |
| 10 | XSS | Code + Test | `packages/runtime/security-headers.ts`, `scripts/audit-security-config.mjs`, `apps/web/src/safe-markdown.tsx` | `node scripts/audit-security-config.mjs` (`web-xss-scan`), `tests/red-team-adversarial.test.ts` |
| 11 | CSRF | Code + Test | `packages/runtime/edge-security.ts` (`enforceEdgeCsrfAndCors`), `apps/gateway/app.ts` | `tests/security-edge-hardening.test.ts`, `tests/red-team-adversarial.test.ts` |
| 12 | SSRF | Code + Test | `packages/runtime/ssrf.ts` (`assertSafeExternalUrl`, `safeFetch`), `apps/tutor/ai-security.ts` | `tests/security-edge-hardening.test.ts`, `tests/red-team-adversarial.test.ts` |
| 13 | CORS | Code + Test | `packages/runtime/edge-security.ts` (`createCorsOriginAllowlist`), `apps/gateway/app.ts` | `tests/security-edge-hardening.test.ts`, `tests/red-team-adversarial.test.ts` |
| 14 | TLS | Hạ tầng + Cấu hình đã kiểm | `infra/nginx.tls.conf.template`, `packages/runtime/tls.ts`, `packages/runtime/security-headers.ts` | `node scripts/audit-security-config.mjs`, `tests/security-edge-hardening.test.ts` |
| 15 | Secrets Management | Code + Test | `packages/runtime/secrets.ts`, `scripts/audit-security-config.mjs` (`*_FILE`, entropy, scanner) | `tests/security-iam-crypto.test.ts` (Phase 2 Secrets Management) |
| 16 | IAM | Partial (App Active / DB Blueprint — `D-10`) | `packages/runtime/iam.ts` (`requireRoles`, `assertResourceOwnership`, `requireInternalServiceAccess` active); `infra/postgres-least-privilege.sql` là blueprint chưa gắn Compose (`init-databases.sh` dùng `OWNER`) | `tests/security-iam-crypto.test.ts`, `tests/red-team-adversarial.test.ts`, [security.md](security.md) (§3), [debt-and-readiness.md](../architecture/data/debt-and-readiness.md) |
| 17 | OAuth | Code + Test | `packages/runtime/oauth.ts`, `apps/identity/oauth.ts`, `apps/identity/app.ts` | `tests/security-iam-crypto.test.ts` (Phase 2 OAuth 2.0 + PKCE) |
| 18 | JWT Rotation | Code + Test | `packages/runtime/jwt.ts`, `apps/identity/tokens.ts`, `apps/identity/app.ts` | `tests/security-iam-crypto.test.ts`, `tests/red-team-adversarial.test.ts` |
| 19 | Encryption at Rest | Code + Test | `packages/runtime/crypto-at-rest.ts` (`AES-256-GCM`), `apps/identity/oauth.ts`, `scripts/db-backup.mjs` | `tests/security-iam-crypto.test.ts`, `tests/red-team-adversarial.test.ts` |
| 20 | Encryption in Transit | Code + Test | `packages/runtime/tls.ts` (`buildPostgresSslConfig`, `assertInternalServiceTransport`), `packages/runtime/database.ts` | `tests/security-iam-crypto.test.ts` |
| 21 | Database Migrations | Partial (Startup Active / CLI Read-Only — `D-10`) | `packages/runtime/database.ts` (`migrate` chạy lúc boot service); `scripts/migrate.mjs` chỉ kiểm tra sổ cái read-only (chưa có entrypoint `--migrate-only` riêng) | `tests/db-concurrency-integrity.test.ts`, [migrations-and-indexes.md](../architecture/data/migrations-and-indexes.md) (§1) |
| 22 | Schema Versioning | Partial | `packages/runtime/database.ts` (`schema_migrations` + `computeMigrationChecksum` active; `verifyAppliedMigrations` Library-Only, `0` caller trong `apps/`) | `tests/db-concurrency-integrity.test.ts`, `tests/red-team-adversarial.test.ts` |
| 23 | Database Indexing | Partial (89/128 Online / Audit Backlog — `D-06`, `D-07`) | `scripts/apply-indexes-concurrently.mjs` (mới phủ `89/128` index, còn thiếu `39` index & còn `18` FK thiếu index + `2` bảng thiếu PK), `scripts/audit-db-queries.mjs` | `node scripts/audit-db-queries.mjs`, [migrations-and-indexes.md](../architecture/data/migrations-and-indexes.md) (§1.2, §2) |
| 24 | Query Optimization | Partial | `scripts/audit-db-queries.mjs` (`EXPLAIN` active); `packages/runtime/query-utils.ts` (`clampPageLimit` Library-Only, `0` caller trong `apps/`) | `tests/db-concurrency-integrity.test.ts` |
| 25 | N+1 Queries | Partial | `apps/community/repository.ts` (`unnest` active); `packages/runtime/query-utils.ts` (`createBatchLoader` Library-Only, `0` caller trong `apps/`) | `tests/db-concurrency-integrity.test.ts` |
| 26 | Connection Pooling | Code + Test | `packages/runtime/database.ts` (`buildPgPoolConfig`, graceful `close()`, `poolStats()`) | `tests/db-concurrency-integrity.test.ts` |
| 27 | Pessimistic Locking | Partial | `apps/learning/app.ts` (`FOR UPDATE` trực tiếp active); `packages/runtime/concurrency.ts` (`withPessimisticLock` Library-Only, `0` caller trong `apps/`) | `tests/db-concurrency-integrity.test.ts` |
| 28 | Distributed Locks | Partial | `packages/runtime/database.ts` (`advisoryLock` active ở 5 tệp + `pg_advisory_xact_lock` trực tiếp ở 9 tệp); `withDistributedLock` Library-Only (`0` caller trong `apps/`) | `tests/db-concurrency-integrity.test.ts` |
| 29 | Race Conditions | Code + Test | `packages/runtime/concurrency.ts`, `packages/runtime/idempotency.ts`, `apps/community/repository.ts` | `tests/db-concurrency-integrity.test.ts`, `tests/red-team-adversarial.test.ts` |
| 30 | Deadlocks | Partial | `packages/runtime/concurrency.ts` (`withTransaction` retry `40P01`/`40001` active ở 4 tệp trong `apps/`; `orderLockKeys` Library-Only, `0` caller trong `apps/`) | `tests/db-concurrency-integrity.test.ts`, `tests/chaos-resilience.test.ts` |
| 31 | Idempotency | Code + Test | `packages/runtime/idempotency.ts` (`executeIdempotent`, `executeExternalIdempotent`, `handleIdempotentRequest`), `apps/learning/{app,testbank,srs,mistake-clinic}.ts`, `apps/identity/{app,product-feedback}.ts` | `tests/db-concurrency-integrity.test.ts`, `tests/red-team-adversarial.test.ts` |
| 32 | Distributed Transactions | Library-Only (Unwired — `D-13`) | `packages/runtime/outbox-saga.ts` (`migrateOutboxStore`, `enqueueOutboxEvent`, `dispatchOutboxBatch`) | `tests/db-concurrency-integrity.test.ts` (chưa gắn vào `apps/`) |
| 33 | Saga Pattern | Library-Only (Unwired — `D-04`, `D-13`) | `packages/runtime/outbox-saga.ts` (`executeSaga`, `SagaRollbackError`) | `tests/db-concurrency-integrity.test.ts` (chưa gắn vào `apps/`) |
| 34 | Eventual Consistency | Kiến trúc ADR + Runbook | `packages/runtime/outbox-saga.ts`, [architecture.md](../architecture/architecture.md) (§15) | `tests/db-concurrency-integrity.test.ts`, [architecture.md](../architecture/architecture.md) |
| 35 | CAP Theorem | Kiến trúc ADR + Runbook | [architecture.md](../architecture/architecture.md) (§15 ranh giới CP auth/exam vs AP rankings/caches) | [architecture.md](../architecture/architecture.md) |
| 36 | Backups | Code + Test | `scripts/db-backup.mjs`, `scripts/db-restore.mjs`, `scripts/backup-check.mjs`, `scripts/scheduled-backup.mjs` | `tests/db-availability-scaling.test.ts` |
| 37 | Disaster Recovery | Baseline Only (24h RPO / No WAL PITR — `D-15`, `D-21`) | `scripts/db-restore.mjs` (`pg_dump`/`PGENC1` RPO ≤ 24h; WAL `archive_mode=on` chưa cấu hình trong `infra/`), [backup-and-recovery.md](backup-and-recovery.md) | `tests/db-availability-scaling.test.ts`, [backup-and-recovery.md](backup-and-recovery.md) (§0, §5) |
| 38 | Read Replicas | Pool-Wired / Query-Unwired (`D-11`) | `packages/runtime/database.ts` (`parseReadReplicaUrls`, `createReadWriteRouter`, `queryRead`), `scripts/service.ts` | `tests/db-availability-scaling.test.ts` (`0` caller gọi `db.queryRead()` trong `apps/`; mặc định single-primary) |
| 39 | Failover | Opt-in + Hạ tầng | `packages/runtime/database.ts` (`replicaRouter` primary fallback), `infra/nginx.conf` (`max_fails`) | `tests/db-availability-scaling.test.ts`, `node scripts/audit-security-config.mjs` |
| 40 | Replication | Hạ tầng + Cấu hình đã kiểm | `infra/compose.replication.yaml` (`wal_level=replica`, hot standby on `:5449`) | `node scripts/audit-security-config.mjs` (`ha-failover-and-replication`) |
| 41 | Partitioning | Library-Only (Unwired — `D-13`) | `packages/runtime/partitioning.ts` (PG18 monthly `RANGE` DDL + PGlite fallback) | `tests/db-availability-scaling.test.ts` (chưa gắn vào DDL `apps/learning/`) |
| 42 | Sharding | Library-Only (Unwired) | `packages/runtime/sharding.ts` (`createConsistentHashShardRouter`, `ShardRouter`), [architecture.md](../architecture/architecture.md) (§16) | `tests/db-availability-scaling.test.ts` (chưa gắn vào `apps/`) |
| 43 | Leader Election | Library-Only (Unwired) | `packages/runtime/leader-election.ts` (`createLeaderElector`, lease + fencing token) | `tests/db-availability-scaling.test.ts` (chưa gắn vào `apps/`) |
| 44 | Timeouts | Code + Test | `packages/runtime/resilience.ts` (`AbortSignal.timeout`), `packages/runtime/http.ts`, `infra/nginx.conf` | `tests/resilience-async-protocols.test.ts`, `tests/chaos-resilience.test.ts` |
| 45 | Retries | Code + Test | `packages/runtime/resilience.ts` (`isSafeToRetryMethod`, `resilientFetch`), `apps/gateway/app.ts` | `tests/resilience-async-protocols.test.ts` |
| 46 | Exponential Backoff | Code + Test | `packages/runtime/resilience.ts` (`withRetry` full-jitter backoff), `packages/runtime/queue-pubsub-cron.ts` | `tests/resilience-async-protocols.test.ts` |
| 47 | Circuit Breakers | Code + Test | `packages/runtime/resilience.ts` (`CircuitBreaker`), `apps/gateway/app.ts`, `apps/tutor/ai-security.ts` | `tests/resilience-async-protocols.test.ts`, `tests/chaos-resilience.test.ts` |
| 48 | Backpressure | Code + Test | `packages/runtime/runtime-safety.ts` (`createBackpressureGuard`, `installBackpressureGuard`), `packages/runtime/http.ts` | `tests/resilience-async-protocols.test.ts` |
| 49 | Memory Leaks | Code + Test | `packages/runtime/runtime-safety.ts` (`BoundedLruCache`), `apps/learning/{checkpoint-bank-registry,audio-manifest-cache}.ts`, `scripts/audit-memory-gc.mjs` | `node scripts/audit-memory-gc.mjs`, `tests/resilience-async-protocols.test.ts` |
| 50 | Garbage Collection | Code + Test | `scripts/audit-memory-gc.mjs` (heap check + Web `dispose()` / `AudioContext.close()` scan) | `node scripts/audit-memory-gc.mjs` |
| 51 | Thread Safety | Code + Test | `packages/runtime/runtime-safety.ts` (`AsyncLocalStorage` `requestContextStore`), `packages/runtime/http.ts` | `tests/resilience-async-protocols.test.ts` |
| 52 | Message Queues | Library-Only (Unwired) | `packages/runtime/queue-pubsub-cron.ts` (`runtime_jobs`, `enqueueJob`, `processJobBatch` `SKIP LOCKED`) | `tests/resilience-async-protocols.test.ts` (chưa chạy worker trong `apps/`) |
| 53 | Pub/Sub | Library-Only (Unwired) | `packages/runtime/queue-pubsub-cron.ts` (`createEventBus`: PG `LISTEN/NOTIFY` + `EventEmitter`) | `tests/resilience-async-protocols.test.ts` (chưa gắn vào `apps/`) |
| 54 | Event-Driven Architecture | Library-Only (Unwired) | `packages/runtime/outbox-saga.ts`, `packages/runtime/queue-pubsub-cron.ts`, [architecture.md](../architecture/architecture.md) (§17) | `tests/db-concurrency-integrity.test.ts`, `tests/resilience-async-protocols.test.ts` |
| 55 | Dead Letter Queues | Library-Only (Unwired) | `packages/runtime/queue-pubsub-cron.ts` (`dead_letter`, `replayDeadLetterJob`), `packages/runtime/outbox-saga.ts` | `tests/resilience-async-protocols.test.ts` |
| 56 | Cron Jobs | Library-Only (Unwired) | `packages/runtime/queue-pubsub-cron.ts` (`createLeaderCronRunner` + `LeaderElector`) | `tests/resilience-async-protocols.test.ts` |
| 57 | WebSockets | Code + Test | `packages/runtime/realtime-webhooks.ts` (`createRealtimeHub`), `apps/community/app.ts` | `tests/resilience-async-protocols.test.ts` |
| 58 | Long Polling | Code + Test | `packages/runtime/realtime-webhooks.ts` (`waitForChannelEvents`), `apps/community/app.ts` (`/v1/rooms/:id/events`) | `tests/resilience-async-protocols.test.ts` |
| 59 | Server-Sent Events | Code + Test | `packages/runtime/realtime-webhooks.ts` (`attachSseStream`), `apps/community/app.ts` | `tests/resilience-async-protocols.test.ts` |
| 60 | Webhooks | Code + Test | `packages/runtime/realtime-webhooks.ts` (`signWebhookPayload`, `verifyWebhookSignature`, `sendSignedWebhook`) | `tests/resilience-async-protocols.test.ts`, `tests/chaos-resilience.test.ts` |
| 61 | API Versioning | Partial | `packages/runtime/http.ts` (`x-api-version: 1` active; `markRouteDeprecated` Library-Only, `0` caller trong `apps/`) | `tests/resilience-async-protocols.test.ts` |
| 62 | HTTP/2 & HTTP/3 | Hạ tầng + Cấu hình đã kiểm | `infra/nginx.conf`, `infra/nginx.tls.conf.template` (`http2 on;`, `Alt-Svc 'h3=":443"'`) | `node scripts/audit-security-config.mjs`, `node scripts/audit-infra-blueprints.mjs` |
| 63 | TCP vs UDP | Hạ tầng + Kiến trúc ADR | `infra/nginx.conf` (`tcp_nodelay`, `tcp_nopush`), `apps/community/media-ice.ts`, [architecture.md](../architecture/architecture.md) (§17) | `tests/upgrade-security-packaging.test.ts` (`SEC-NV-03`) |
| 64 | DNS | Hạ tầng + Cấu hình đã kiểm | `infra/nginx.conf` & `infra/nginx.tls.conf.template` (`resolver 127.0.0.11 valid=30s`), `packages/runtime/service-discovery.ts` | `node scripts/audit-infra-blueprints.mjs`, `tests/devops-infra.test.ts` |
| 65 | gRPC | Kiến trúc ADR + Contract | `packages/contracts/internal-rpc.proto` (file `internal-rpc.ts` đã được gỡ bỏ vì không còn caller nào), [architecture.md](../architecture/architecture.md) (§17 ADR) | `npm run typecheck`, `npm run guardrails` |
| 66 | Network Partitions | Code + Test | `packages/runtime/resilience.ts`, `packages/runtime/leader-election.ts`, `packages/runtime/database.ts` | `tests/db-availability-scaling.test.ts`, `tests/chaos-resilience.test.ts` |
| 67 | Clock Skew | Code + Test | `packages/runtime/runtime-safety.ts` (`performance.now()`), `packages/runtime/realtime-webhooks.ts` (`±300s`) | `tests/resilience-async-protocols.test.ts`, `tests/chaos-resilience.test.ts` |
| 68 | Caching | Active (Single-Replica In-Process Only) | `packages/runtime/cache.ts` (`MemoryCacheStore` / `BoundedLruCache` trong RAM, chưa nối Redis/Valkey), `apps/learning/app.ts`, `apps/identity/app.ts` | `tests/caching-perf.test.ts`, [consistency-and-governance.md](../architecture/data/consistency-and-governance.md) (§2) |
| 69 | Cache Invalidation | Active (Single-Replica In-Process Only) | `packages/runtime/cache.ts` (`invalidateKey`/`Tag`/`Tags`/`Prefix` cục bộ trên 1 process; chưa nối `createEventBus`/Redis cho đa replica) | `tests/caching-perf.test.ts`, [consistency-and-governance.md](../architecture/data/consistency-and-governance.md) (§2) |
| 70 | CDN | Code + Test | `apps/web/src/audio-data.ts` (`resolveCdnAssetUrl` + `VITE_CDN_BASE_URL`), `infra/nginx*.conf*` | `tests/caching-perf.test.ts`, `node scripts/audit-infra-blueprints.mjs` |
| 71 | Edge Caching | Code + Test | `apps/gateway/app.ts` (`ETag`, `304`, `CDN-Cache-Control`, `private, no-store`), `infra/nginx.conf` | `tests/caching-perf.test.ts`, `tests/five-pillar-hardening.test.ts` |
| 72 | Latency | Code + Test | `packages/runtime/http.ts` (`Server-Timing` `app` + `db`), `packages/runtime/database.ts` (`recordRequestDbTime`) | `tests/caching-perf.test.ts`, `node scripts/bench-latency.mjs` |
| 73 | Throughput | Code + Test | `scripts/bench-latency.mjs`, `apps/gateway/app.ts` (nén có giới hạn `2KB..2MB`) | `node scripts/bench-latency.mjs`, `tests/caching-perf.test.ts` |
| 74 | P99 Latency | Code + Test | `packages/runtime/http.ts` (`/metrics` rolling 256-sample `p50Ms`/`p95Ms`/`p99Ms`), `scripts/check-slo-health.mjs` | `tests/caching-perf.test.ts`, `node scripts/bench-latency.mjs` |
| 75 | Tail Latency | Code + Test | `packages/runtime/http.ts` (`http_slow_request` + `dbMs`/`dbQueries`), `infra/observability/alerts.yml` | `tests/caching-perf.test.ts`, `node scripts/audit-infra-blueprints.mjs` |
| 76 | Cold Starts | Code + Test | `apps/learning/app.ts`, `apps/tutor/speaking-provider.ts` (lazy `import("./local-speech.js")`), `apps/tutor/local-speech.ts` | `npm run typecheck`, `npm run build:server` |
| 77 | Serverless Limits | Kiến trúc ADR + Runbook | [deployment.md](deployment.md), `packages/runtime/runtime-safety.ts` | `tests/resilience-async-protocols.test.ts` |
| 78 | Cost Optimization | Kiến trúc ADR + Code | [observability.md](observability.md), `scripts/prune-expired-records.mjs` | `tests/audio-codec-wiring.test.ts`, `tests/ai-quota-shield.test.ts` |
| 79 | Logging | Code + Test | `packages/runtime/observability.ts` (`buildLoggerConfig` JSON + ẩn PII), `packages/runtime/http.ts` | `tests/chaos-resilience.test.ts`, `tests/five-pillar-hardening.test.ts` |
| 80 | Distributed Tracing | Code + Test | `packages/runtime/observability.ts` (W3C `traceparent`/`tracestate`, `AsyncLocalStorage`, OTLP hook), `apps/{gateway,tutor}/app.ts` | `tests/chaos-resilience.test.ts` |
| 81 | Metrics | Code + Test | `packages/runtime/http.ts`, `packages/runtime/observability.ts` (`formatExtraPrometheusMetrics`) | `tests/chaos-resilience.test.ts`, `tests/upgrade-security-packaging.test.ts` |
| 82 | Observability | Code + Test | `packages/runtime/observability.ts`, `infra/observability/{prometheus.yml,alerts.yml,grafana-dashboard.json}` | `tests/chaos-resilience.test.ts`, `node scripts/audit-infra-blueprints.mjs` |
| 83 | Health Checks | Code + Test | `packages/runtime/http.ts`, `infra/Dockerfile.{service,web}`, `infra/compose.app.yaml` | `tests/chaos-resilience.test.ts`, `node scripts/check-slo-health.mjs --self-check` |
| 84 | Liveness & Readiness Probes | Code + Test | `packages/runtime/http.ts` (`/health/live`, `/health/ready` DB + kiểm tra migration), `infra/helm/polyglot/templates/workloads.yaml` | `tests/chaos-resilience.test.ts` |
| 85 | Monitoring | Hạ tầng + Cấu hình đã kiểm | `infra/observability/prometheus.yml`, `infra/observability/grafana-dashboard.json` | `node scripts/audit-infra-blueprints.mjs`, `tests/chaos-resilience.test.ts` |
| 86 | Alerting | Hạ tầng + Cấu hình đã kiểm | `infra/observability/alerts.yml` (cảnh báo pool, circuit breaker, DLQ, loop lag, backpressure, burn-rate) | `node scripts/audit-infra-blueprints.mjs`, `tests/chaos-resilience.test.ts` |
| 87 | SLOs | Code + Cấu hình đã kiểm | `infra/observability/alerts.yml` (`99.9%` availability, `p99<=1000ms`), `scripts/check-slo-health.mjs` | `node scripts/check-slo-health.mjs --self-check`, `tests/chaos-resilience.test.ts` |
| 88 | SLIs | Code + Cấu hình đã kiểm | `infra/observability/alerts.yml` (`job:polyglot_http_errors:ratio*`), `packages/runtime/http.ts` | `node scripts/audit-infra-blueprints.mjs`, `tests/chaos-resilience.test.ts` |
| 89 | Error Budgets | Hạ tầng + Cấu hình đã kiểm | `infra/observability/alerts.yml` (`PolyglotErrorBudgetFastBurn` 5m/1h, `SlowBurn` 30m) | `tests/chaos-resilience.test.ts` |
| 90 | Chaos Engineering | Code + Test | `tests/chaos-resilience.test.ts`, `packages/runtime/feature-flags.ts` (`chaos_fault_injection` khóa ở prod) | `npx tsx --test tests/chaos-resilience.test.ts`, `tests/devops-infra.test.ts` |
| 91 | Production Incidents | Code + Runbook | `scripts/collect-incident-bundle.mjs` (`redactDiagnosticSnapshot`), [oncall-triage.md](../runbooks/oncall-triage.md) | `node scripts/collect-incident-bundle.mjs --self-check`, `tests/chaos-resilience.test.ts` |
| 92 | On-call | Kiến trúc ADR + Runbook | [oncall-triage.md](../runbooks/oncall-triage.md) (ma trận SEV1–SEV4 & kịch bản sự cố) | `tests/chaos-resilience.test.ts`, [oncall-triage.md](../runbooks/oncall-triage.md) |
| 93 | Postmortems | Kiến trúc ADR + Runbook | [postmortem-template.md](../runbooks/postmortem-template.md) | `tests/chaos-resilience.test.ts`, [postmortem-template.md](../runbooks/postmortem-template.md) |
| 94 | Feature Flags | Code + Test | `packages/runtime/feature-flags.ts`, `apps/community/app.ts`, `apps/gateway/app.ts` (`/api/v1/flags`) | `tests/devops-infra.test.ts` |
| 95 | Docker | Hạ tầng + Cấu hình đã kiểm | `infra/Dockerfile.service`, `infra/Dockerfile.web`, `infra/compose.app.yaml` | `node scripts/audit-security-config.mjs`, `node scripts/audit-infra-blueprints.mjs` |
| 96 | Load Balancing | Hạ tầng + Test | `infra/nginx.conf`, `infra/nginx.tls.conf.template` (`least_conn`, `keepalive`), `packages/runtime/database.ts` | `node scripts/audit-infra-blueprints.mjs`, `tests/devops-infra.test.ts` |
| 97 | Service Discovery | Code + Test | `packages/runtime/service-discovery.ts` (`env`/`docker`/`k8s`), `scripts/service.ts` | `tests/devops-infra.test.ts` |
| 98 | Autoscaling | Blueprint (Blocked >1 Replica — `D-01`, `D-02`) | `infra/helm/polyglot/templates/workloads.yaml`, `infra/k8s/base-security-scaling.yaml` (`autoscaling/v2` HPA — bị chặn ở baseline do state in-process) | `node scripts/audit-infra-blueprints.mjs`, [deployment.md](deployment.md) (§4.2) |
| 99 | Horizontal Scaling | Blueprint (Blocked >1 Replica — `D-01`, `D-02`) | `infra/helm/polyglot/values-prod.yaml` (target `2..12` replica; baseline bắt buộc giữ `1` replica cho `learning`/`community`/`tutor`), [deployment.md](deployment.md) | `node scripts/audit-infra-blueprints.mjs`, [deployment.md](deployment.md) (§4.2) |
| 100 | Vertical Scaling | Hạ tầng + Runbook | `infra/k8s/base-security-scaling.yaml` (VPA annotation), `infra/compose.app.yaml`, [deployment.md](deployment.md) | `node scripts/audit-infra-blueprints.mjs` |
| 101 | Blue-Green Deployments | Code + Test | `infra/nginx/blue-green.upstream.conf.template`, `scripts/deploy/blue-green-switch.mjs` | `tests/devops-infra.test.ts` |
| 102 | Canary Releases | Code + Test | `infra/nginx/canary.upstream.conf.template`, `scripts/deploy/canary-rollout.mjs` (`5->25->100`) | `tests/devops-infra.test.ts` |
| 103 | Rolling Deployments | Hạ tầng + Cấu hình đã kiểm | `infra/compose.app.yaml` (`update_config`), `infra/helm/polyglot/templates/workloads.yaml` (`maxUnavailable: 0`) | `node scripts/audit-infra-blueprints.mjs` |
| 104 | Rollbacks | Code + Test | `scripts/rollback.mjs`, `infra/compose.app.yaml` (`failure_action: rollback`), `scripts/deploy/canary-rollout.mjs` | `tests/five-pillar-hardening.test.ts`, `tests/devops-infra.test.ts` |
| 105 | CI/CD | Hạ tầng + Cấu hình đã kiểm | `.github/workflows/ci.yml` (`quality-and-security`, `unit-and-integration`, `postgres-18-native`, `docker-config`) | `node scripts/audit-infra-blueprints.mjs` |
| 106 | Kubernetes | Hạ tầng + Cấu hình đã kiểm | `infra/k8s/kustomization.yaml`, `infra/k8s/base-security-scaling.yaml` (RBAC, NetworkPolicy, HPA) | `node scripts/audit-infra-blueprints.mjs` |
| 107 | Helm Charts | Hạ tầng + Cấu hình đã kiểm | `infra/helm/polyglot/{Chart.yaml,values.yaml,values-prod.yaml,templates/_helpers.tpl,templates/workloads.yaml}` | `node scripts/audit-infra-blueprints.mjs` |
| 108 | Infrastructure as Code | Partial (K8s/Helm Blueprint / TF Stub) | `infra/helm/polyglot/`, `infra/k8s/` (manifest hoàn chỉnh); `infra/terraform/` là stub `0` resource | `node scripts/audit-infra-blueprints.mjs`, [deployment.md](deployment.md) (§5) |
| 109 | Terraform | Blueprint / Stub (0 Resources) | `infra/terraform/{variables.tf,main.tf,outputs.tf}` (chỉ gồm `variable`/`locals`/`output`, chưa có `provider` hay `resource` cloud) | `node scripts/audit-infra-blueprints.mjs`, [deployment.md](deployment.md) (§5) |
| 110 | Multi-Region Deployments | Blueprint / Stub + ADR | `infra/terraform/modules/multi-region/main.tf` (topology stub `0` resource), [architecture.md](../architecture/architecture.md) (§18) | `node scripts/audit-infra-blueprints.mjs`, [deployment.md](deployment.md) (§5) |

## 2. Sổ cái nợ kỹ thuật & `shortcut:`

| Khu vực | Ràng buộc / Giới hạn (`shortcut`) | Điều kiện mở lại xử lý | Vị trí |
|---|---|---|---|
| Fixture test non-prod | Fallback dev tự dẫn xuất khóa 64-hex từ chuỗi ngắn; production ép chặt `>=32` ký tự qua `validateServiceSecrets` / `createJwtKeyRingFromEnv` | Xóa khi toàn bộ unit test cũ dùng khóa test `>=32` ký tự | `apps/identity/app.ts:51` |
| Internal RPC | Contract `.proto` + DTO TypeScript song hành cùng Fastify HTTP/2 JSON, chưa bật gRPC server runtime | Bật gRPC codegen khi profiling xác nhận JSON parsing vượt `25%` CPU tại biên Gateway ↔ Identity | `packages/contracts/internal-rpc.proto`, [architecture.md](../architecture/architecture.md) (§17) |
| External Cache Store | `CACHE_BACKEND=memory` (`MemoryCacheStore`); `CACHE_BACKEND=external` cần đăng ký adapter Redis/Valkey `CacheStoreAdapter` | Nối adapter `ioredis`/`valkey` khi chạy cụm đa replica Gateway/Learning | `packages/runtime/cache.ts`, [deployment.md](deployment.md) |
| Embedded PGlite Backpressure | `createService` đặt `enableLoopMonitor: db?.mode !== "embedded"` vì PGlite WASM chạy đồng bộ trên luồng chính V8 | Giữ bật cho toàn bộ service PostgreSQL 18 và Gateway; `maxInFlight`/`maxHeapBytes` luôn bật ở mọi chế độ | `packages/runtime/http.ts`, `packages/runtime/runtime-safety.ts` |
| OTLP Span Exporter | Hook in-process không tải phụ thuộc nặng `registerOtlpSpanExporter` | Gắn bộ gửi HTTP OTLP nhẹ khi triển khai Grafana Tempo/Jaeger | `packages/runtime/observability.ts` |
| Kiểm tra Infra Blueprint | `scripts/audit-infra-blueprints.mjs` kiểm cú pháp/bảo mật bằng Node thuần không cần CLI `helm`/`kubectl`/`terraform` local | Bật lint CLI native trên runner CI có sẵn bộ công cụ k8s/cloud | `scripts/audit-infra-blueprints.mjs` |

## 3. Tóm tắt hợp nhất & dọn mã thừa

- **Hợp nhất primitive dùng chung vào `packages/runtime/`:** Thay `UpstreamBreaker` cục bộ (`apps/gateway/app.ts`) và `CircuitBreaker` trùng lặp (`apps/tutor/ai-security.ts`) bằng `CircuitBreaker` đơn điệu + `resilientFetch` (`packages/runtime/resilience.ts`); hợp nhất các cache `Map` rời rạc trong Learning về `BoundedLruCache` (`runtime-safety.ts`); chuẩn hóa lan truyền trace W3C + ẩn PII log (`observability.ts`), khóa/retry DB (`concurrency.ts`), idempotency (`idempotency.ts`), rate limiting (`rate-limit.ts`), edge WAF/CORS/CSRF (`edge-security.ts`), secrets/IAM/JWT/AES-256-GCM và biểu đồ Helm DRY một vòng lặp (`infra/helm/polyglot/templates/workloads.yaml`).
- **Dọn mã chết (Phase 9):** Loại bỏ `requestUsers` `WeakMap` và hook `preHandler` thừa tại `apps/identity/app.ts`, dọn import thừa và đưa import cuối tệp lên đầu tại `apps/tutor/ai-security.ts`.
