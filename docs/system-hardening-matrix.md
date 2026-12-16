# Polyglot Platform — 110/110 System Hardening Traceability Matrix

Branch: `feat/grand-system-hardening` | Budget: `$0` | Dual-DB Invariant: PGlite (`embedded`) + PostgreSQL 18 (`postgres`)

## 1. Master 110/110 Verification Matrix

| # | Concept Name | Implementation Status | Exact File Path(s) | Verification Command / Test Name |
|---|---|---|---|---|
| 1 | Dependency Hell | Code + Test | `package.json`, `package-lock.json`, `scripts/ci-guardrails.mjs` | `npm.cmd audit --omit=dev`, `tests/phase0-hygiene.test.ts` |
| 2 | Semantic Versioning | Code + Test | `package.json`, `packages/contracts/release.ts`, `apps/web/vite.config.ts` | `tests/phase0-hygiene.test.ts`, `/health/live` |
| 3 | Build Caching | Code + Test | `tsconfig.json`, `tsconfig.server.json`, `apps/web/vite.config.ts`, `infra/Dockerfile.*` | `npm.cmd run build:server`, `npm.cmd run build` |
| 4 | Reverse Proxies | Code + Test | `infra/nginx.conf`, `infra/nginx.tls.conf.template`, `packages/runtime/edge-security.ts` | `tests/security-edge-hardening.test.ts` (Phase 1 Proxy) |
| 5 | API Gateways | Code + Test | `apps/gateway/app.ts`, `packages/runtime/edge-security.ts`, `packages/runtime/http.ts` | `tests/security-edge-hardening.test.ts`, `tests/red-team-adversarial.test.ts` |
| 6 | WAF | Code + Test | `packages/runtime/edge-security.ts` (`installEdgeWaf`), `infra/nginx.conf` | `tests/security-edge-hardening.test.ts` (Phase 1 WAF & JSON Guard) |
| 7 | DDoS Protection | Infra + Validated Config | `infra/nginx.conf`, `infra/nginx.tls.conf.template`, `apps/gateway/shield.ts` | `node scripts/audit-security-config.mjs` (`limit_conn_zone`, `limit_req_zone`) |
| 8 | Rate Limiting | Code + Test | `packages/runtime/rate-limit.ts`, `apps/gateway/shield.ts`, `apps/identity/app.ts` | `tests/security-edge-hardening.test.ts` (Phase 1 Rate Limiting), `tests/five-pillar-hardening.test.ts` |
| 9 | SQL Injection | Code + Test | `scripts/audit-security-config.mjs` (`auditSqlTemplatesInSource`), `packages/runtime/edge-security.ts` | `node scripts/audit-security-config.mjs`, `tests/security-edge-hardening.test.ts` (Phase 1 SQLi) |
| 10 | XSS | Code + Test | `packages/runtime/security-headers.ts`, `scripts/audit-security-config.mjs`, `apps/web/src/safe-markdown.ts` | `node scripts/audit-security-config.mjs` (`web-xss-scan`), `tests/red-team-adversarial.test.ts` |
| 11 | CSRF | Code + Test | `packages/runtime/edge-security.ts` (`enforceEdgeCsrfAndCors`), `apps/gateway/app.ts` | `tests/security-edge-hardening.test.ts`, `tests/red-team-adversarial.test.ts` |
| 12 | SSRF | Code + Test | `packages/runtime/ssrf.ts` (`assertSafeExternalUrl`, `safeFetch`), `apps/tutor/ai-security.ts` | `tests/security-edge-hardening.test.ts`, `tests/red-team-adversarial.test.ts` |
| 13 | CORS | Code + Test | `packages/runtime/edge-security.ts` (`createCorsOriginAllowlist`), `apps/gateway/app.ts` | `tests/security-edge-hardening.test.ts`, `tests/red-team-adversarial.test.ts` |
| 14 | TLS | Infra + Validated Config | `infra/nginx.tls.conf.template`, `packages/runtime/tls.ts`, `packages/runtime/security-headers.ts` | `node scripts/audit-security-config.mjs`, `tests/security-edge-hardening.test.ts` |
| 15 | Secrets Management | Code + Test | `packages/runtime/secrets.ts`, `scripts/audit-security-config.mjs` (`*_FILE`, entropy, scanner) | `tests/security-iam-crypto.test.ts` (Phase 2 Secrets Management) |
| 16 | IAM | Code + Test | `packages/runtime/iam.ts` (`requireRoles`, `assertResourceOwnership`, `requireInternalServiceAccess`), `infra/postgres-least-privilege.sql` | `tests/security-iam-crypto.test.ts` (Phase 2 IAM), `tests/red-team-adversarial.test.ts` |
| 17 | OAuth | Code + Test | `packages/runtime/oauth.ts`, `apps/identity/oauth.ts`, `apps/identity/app.ts` | `tests/security-iam-crypto.test.ts` (Phase 2 OAuth 2.0 + PKCE) |
| 18 | JWT Rotation | Code + Test | `packages/runtime/jwt.ts`, `apps/identity/tokens.ts`, `apps/identity/app.ts` | `tests/security-iam-crypto.test.ts`, `tests/red-team-adversarial.test.ts` |
| 19 | Encryption at Rest | Code + Test | `packages/runtime/crypto-at-rest.ts` (`AES-256-GCM`), `apps/identity/oauth.ts`, `scripts/db-backup.mjs` | `tests/security-iam-crypto.test.ts`, `tests/red-team-adversarial.test.ts` |
| 20 | Encryption in Transit | Code + Test | `packages/runtime/tls.ts` (`buildPostgresSslConfig`, `assertInternalServiceTransport`), `packages/runtime/database.ts` | `tests/security-iam-crypto.test.ts` (Phase 2 Encryption at Rest & In Transit) |
| 21 | Database Migrations | Code + Test | `packages/runtime/database.ts` (`migrate`), `scripts/migrate.mjs`, `docs/database-migrations.md` | `tests/db-concurrency-integrity.test.ts`, `tests/five-pillar-hardening.test.ts` |
| 22 | Schema Versioning | Code + Test | `packages/runtime/database.ts` (`schema_migrations`, `computeMigrationChecksum`, `verifyAppliedMigrations`) | `tests/db-concurrency-integrity.test.ts`, `tests/red-team-adversarial.test.ts` |
| 23 | Database Indexing | Code + Test | `scripts/apply-indexes-concurrently.mjs`, `scripts/audit-db-queries.mjs` | `node scripts/audit-db-queries.mjs`, `tests/db-concurrency-integrity.test.ts` |
| 24 | Query Optimization | Code + Test | `packages/runtime/query-utils.ts` (`clampPageLimit`), `scripts/audit-db-queries.mjs` (`EXPLAIN`) | `tests/db-concurrency-integrity.test.ts` (Phase 3 Query Limits) |
| 25 | N+1 Queries | Code + Test | `packages/runtime/query-utils.ts` (`createBatchLoader`), `apps/community/repository.ts` (`unnest`) | `tests/db-concurrency-integrity.test.ts` (N+1 Batch Loader) |
| 26 | Connection Pooling | Code + Test | `packages/runtime/database.ts` (`buildPgPoolConfig`, graceful `close()`, `poolStats()`) | `tests/db-concurrency-integrity.test.ts` (pg.Pool bounds) |
| 27 | Pessimistic Locking | Code + Test | `packages/runtime/concurrency.ts` (`withPessimisticLock`), `apps/learning/app.ts` (`FOR UPDATE`) | `tests/db-concurrency-integrity.test.ts` (Distributed & Pessimistic Locks) |
| 28 | Distributed Locks | Code + Test | `packages/runtime/concurrency.ts` (`withDistributedLock`), `packages/runtime/database.ts` (`advisoryLock`) | `tests/db-concurrency-integrity.test.ts` (tryOnly 409 busy rejection) |
| 29 | Race Conditions | Code + Test | `packages/runtime/concurrency.ts`, `packages/runtime/idempotency.ts`, `apps/community/repository.ts` | `tests/db-concurrency-integrity.test.ts`, `tests/red-team-adversarial.test.ts` |
| 30 | Deadlocks | Code + Test | `packages/runtime/concurrency.ts` (`orderLockKeys`, `withTransaction` `40P01`/`40001` retry) | `tests/db-concurrency-integrity.test.ts`, `tests/chaos-resilience.test.ts` |
| 31 | Idempotency | Code + Test | `packages/runtime/idempotency.ts` (`executeIdempotent`), `apps/learning/{app,testbank,srs}.ts`, `apps/identity/{app,product-feedback}.ts` | `tests/db-concurrency-integrity.test.ts`, `tests/red-team-adversarial.test.ts` |
| 32 | Distributed Transactions | Code + Test | `packages/runtime/outbox-saga.ts` (`migrateOutboxStore`, `enqueueOutboxEvent`, `dispatchOutboxBatch`) | `tests/db-concurrency-integrity.test.ts` (Transactional Outbox) |
| 33 | Saga Pattern | Code + Test | `packages/runtime/outbox-saga.ts` (`executeSaga`, `SagaRollbackError`) | `tests/db-concurrency-integrity.test.ts` (Compensating Saga Rollback) |
| 34 | Eventual Consistency | Architecture ADR + Runbook | `packages/runtime/outbox-saga.ts`, `docs/architecture.md` (§15) | `tests/db-concurrency-integrity.test.ts`, `docs/architecture.md` |
| 35 | CAP Theorem | Architecture ADR + Runbook | `docs/architecture.md` (§15 CAP boundaries: CP auth/exam vs AP rankings/caches) | `docs/architecture.md` |
| 36 | Backups | Code + Test | `scripts/db-backup.mjs`, `scripts/db-restore.mjs`, `scripts/backup-check.mjs`, `scripts/scheduled-backup.mjs` | `tests/db-availability-scaling.test.ts` (Phase 4 Backups & DR) |
| 37 | Disaster Recovery | Code + Test | `scripts/db-restore.mjs`, `docs/operations.md` (§3 RPO/RTO & DR checklist) | `tests/db-availability-scaling.test.ts` |
| 38 | Read Replicas | Code + Test | `packages/runtime/database.ts` (`parseReadReplicaUrls`, `createReadWriteRouter`, `queryRead`), `scripts/service.ts` | `tests/db-availability-scaling.test.ts` (Phase 4 Read Replicas & Failover) |
| 39 | Failover | Code + Test | `packages/runtime/database.ts` (`replicaRouter` primary fallback), `infra/nginx.conf` (`max_fails`) | `tests/db-availability-scaling.test.ts`, `node scripts/audit-security-config.mjs` |
| 40 | Replication | Infra + Validated Config | `infra/compose.replication.yaml` (`wal_level=replica`, hot standby on `:5449`) | `node scripts/audit-security-config.mjs` (`ha-failover-and-replication`) |
| 41 | Partitioning | Code + Test | `packages/runtime/partitioning.ts` (PG18 monthly `RANGE` DDL + PGlite fallback) | `tests/db-availability-scaling.test.ts` (Phase 4 Partitioning) |
| 42 | Sharding | Code + Test | `packages/runtime/sharding.ts` (`createConsistentHashShardRouter`, `ShardRouter`), `docs/architecture.md` (§16) | `tests/db-availability-scaling.test.ts` (Phase 4 Sharding) |
| 43 | Leader Election | Code + Test | `packages/runtime/leader-election.ts` (`createLeaderElector`, lease + fencing token) | `tests/db-availability-scaling.test.ts` (Phase 4 Leader Election) |
| 44 | Timeouts | Code + Test | `packages/runtime/resilience.ts` (`AbortSignal.timeout`), `packages/runtime/http.ts`, `infra/nginx.conf` | `tests/resilience-async-protocols.test.ts`, `tests/chaos-resilience.test.ts` |
| 45 | Retries | Code + Test | `packages/runtime/resilience.ts` (`isSafeToRetryMethod`, `resilientFetch`), `apps/gateway/app.ts` | `tests/resilience-async-protocols.test.ts` (enforces safe retries) |
| 46 | Exponential Backoff | Code + Test | `packages/runtime/resilience.ts` (`withRetry` full-jitter backoff), `packages/runtime/queue-pubsub-cron.ts` | `tests/resilience-async-protocols.test.ts` |
| 47 | Circuit Breakers | Code + Test | `packages/runtime/resilience.ts` (`CircuitBreaker`), `apps/gateway/app.ts`, `apps/tutor/ai-security.ts` | `tests/resilience-async-protocols.test.ts`, `tests/chaos-resilience.test.ts` |
| 48 | Backpressure | Code + Test | `packages/runtime/runtime-safety.ts` (`createBackpressureGuard`, `installBackpressureGuard`), `packages/runtime/http.ts` | `tests/resilience-async-protocols.test.ts` (503 Retry-After + /health/live bypass) |
| 49 | Memory Leaks | Code + Test | `packages/runtime/runtime-safety.ts` (`BoundedLruCache`), `apps/learning/{checkpoint-bank-registry,audio-manifest-cache}.ts`, `scripts/audit-memory-gc.mjs` | `node scripts/audit-memory-gc.mjs`, `tests/resilience-async-protocols.test.ts` |
| 50 | Garbage Collection | Code + Test | `scripts/audit-memory-gc.mjs` (heap check + Web `dispose()` / `AudioContext.close()` scan) | `node scripts/audit-memory-gc.mjs` |
| 51 | Thread Safety | Code + Test | `packages/runtime/runtime-safety.ts` (`AsyncLocalStorage` `requestContextStore`), `packages/runtime/http.ts` | `tests/resilience-async-protocols.test.ts` (AsyncLocalStorage Isolation) |
| 52 | Message Queues | Code + Test | `packages/runtime/queue-pubsub-cron.ts` (`runtime_jobs`, `enqueueJob`, `processJobBatch` `SKIP LOCKED`) | `tests/resilience-async-protocols.test.ts` (Queues & DLQ Replay) |
| 53 | Pub/Sub | Code + Test | `packages/runtime/queue-pubsub-cron.ts` (`createEventBus`: PG `LISTEN/NOTIFY` + `EventEmitter`) | `tests/resilience-async-protocols.test.ts` (Pub/Sub) |
| 54 | Event-Driven Architecture | Code + Test | `packages/runtime/outbox-saga.ts`, `packages/runtime/queue-pubsub-cron.ts`, `docs/architecture.md` (§17) | `tests/db-concurrency-integrity.test.ts`, `tests/resilience-async-protocols.test.ts` |
| 55 | Dead Letter Queues | Code + Test | `packages/runtime/queue-pubsub-cron.ts` (`dead_letter`, `replayDeadLetterJob`), `packages/runtime/outbox-saga.ts` | `tests/resilience-async-protocols.test.ts` (DLQ Replay) |
| 56 | Cron Jobs | Code + Test | `packages/runtime/queue-pubsub-cron.ts` (`createLeaderCronRunner` + `LeaderElector`) | `tests/resilience-async-protocols.test.ts` (Leader-Guarded Cron) |
| 57 | WebSockets | Code + Test | `packages/runtime/realtime-webhooks.ts` (`createRealtimeHub`), `apps/community/app.ts` | `tests/resilience-async-protocols.test.ts` |
| 58 | Long Polling | Code + Test | `packages/runtime/realtime-webhooks.ts` (`waitForChannelEvents`), `apps/community/app.ts` (`/v1/rooms/:id/events`) | `tests/resilience-async-protocols.test.ts` |
| 59 | Server-Sent Events | Code + Test | `packages/runtime/realtime-webhooks.ts` (`attachSseStream`), `apps/community/app.ts` | `tests/resilience-async-protocols.test.ts` |
| 60 | Webhooks | Code + Test | `packages/runtime/realtime-webhooks.ts` (`signWebhookPayload`, `verifyWebhookSignature`, `sendSignedWebhook`) | `tests/resilience-async-protocols.test.ts`, `tests/chaos-resilience.test.ts` |
| 61 | API Versioning | Code + Test | `packages/runtime/http.ts` (`x-api-version: 1`, `markRouteDeprecated` `Deprecation`/`Sunset`/`Link`) | `tests/resilience-async-protocols.test.ts` |
| 62 | HTTP/2 & HTTP/3 | Infra + Validated Config | `infra/nginx.conf`, `infra/nginx.tls.conf.template` (`http2 on;`, `Alt-Svc 'h3=":443"'`) | `node scripts/audit-security-config.mjs`, `node scripts/audit-infra-blueprints.mjs` |
| 63 | TCP vs UDP | Infra + Architecture ADR | `infra/nginx.conf` (`tcp_nodelay`, `tcp_nopush`), `apps/community/media-ice.ts`, `docs/architecture.md` (§17) | `tests/upgrade-security-packaging.test.ts` (`SEC-NV-03`) |
| 64 | DNS | Infra + Validated Config | `infra/nginx.conf` & `infra/nginx.tls.conf.template` (`resolver 127.0.0.11 valid=30s`), `packages/runtime/service-discovery.ts` | `node scripts/audit-infra-blueprints.mjs`, `tests/devops-infra.test.ts` |
| 65 | gRPC | Architecture ADR + Contract | `packages/contracts/internal-rpc.proto`, `packages/contracts/internal-rpc.ts`, `docs/architecture.md` (§17 ADR) | `npm.cmd run typecheck`, `npm.cmd run guardrails` |
| 66 | Network Partitions | Code + Test | `packages/runtime/resilience.ts`, `packages/runtime/leader-election.ts`, `packages/runtime/database.ts` | `tests/db-availability-scaling.test.ts`, `tests/chaos-resilience.test.ts` |
| 67 | Clock Skew | Code + Test | `packages/runtime/runtime-safety.ts` (`performance.now()`), `packages/runtime/realtime-webhooks.ts` (`±300s`) | `tests/resilience-async-protocols.test.ts`, `tests/chaos-resilience.test.ts` |
| 68 | Caching | Code + Test | `packages/runtime/cache.ts` (`createAppCache`, stampede coalescing), `apps/learning/app.ts`, `apps/identity/app.ts` | `tests/caching-perf.test.ts` |
| 69 | Cache Invalidation | Code + Test | `packages/runtime/cache.ts` (`invalidateKey`/`Tag`/`Tags`/`Prefix` + generation fence), `apps/learning/app.ts` | `tests/caching-perf.test.ts` (Admin Mutation Invalidation) |
| 70 | CDN | Code + Test | `apps/web/src/audio-data.ts` (`resolveCdnAssetUrl` + `VITE_CDN_BASE_URL`), `infra/nginx*.conf*` | `tests/caching-perf.test.ts`, `node scripts/audit-infra-blueprints.mjs` |
| 71 | Edge Caching | Code + Test | `apps/gateway/app.ts` (`ETag`, `304`, `CDN-Cache-Control`, `private, no-store`), `infra/nginx.conf` | `tests/caching-perf.test.ts`, `tests/five-pillar-hardening.test.ts` |
| 72 | Latency | Code + Test | `packages/runtime/http.ts` (`Server-Timing` `app` + `db`), `packages/runtime/database.ts` (`recordRequestDbTime`) | `tests/caching-perf.test.ts`, `node scripts/bench-latency.mjs` |
| 73 | Throughput | Code + Test | `scripts/bench-latency.mjs`, `apps/gateway/app.ts` (bounded compression `2KB..2MB`) | `node scripts/bench-latency.mjs` (`throughputRps`), `tests/caching-perf.test.ts` |
| 74 | P99 Latency | Code + Test | `packages/runtime/http.ts` (`/metrics` rolling 256-sample `p50Ms`/`p95Ms`/`p99Ms`), `scripts/check-slo-health.mjs` | `tests/caching-perf.test.ts`, `node scripts/bench-latency.mjs` |
| 75 | Tail Latency | Code + Test | `packages/runtime/http.ts` (`http_slow_request` + `dbMs`/`dbQueries`), `infra/observability/alerts.yml` | `tests/caching-perf.test.ts`, `node scripts/audit-infra-blueprints.mjs` |
| 76 | Cold Starts | Code + Test | `apps/learning/app.ts`, `apps/tutor/speaking-provider.ts` (lazy `import("./local-speech.js")`), `apps/tutor/local-speech.ts` (probe cache) | `npm.cmd run typecheck`, `npm.cmd run build:server` |
| 77 | Serverless Limits | Architecture ADR + Runbook | `docs/operations.md` (§4 payload/timeout/pool/heap caps), `packages/runtime/runtime-safety.ts` | `docs/operations.md`, `tests/resilience-async-protocols.test.ts` |
| 78 | Cost Optimization | Architecture ADR + Code | `docs/operations.md` (§4 Opus 91.3%, quotas, LRU cache, retention pruning), `scripts/prune-expired-records.mjs` | `tests/audio-codec-wiring.test.ts`, `tests/ai-quota-shield.test.ts` |
| 79 | Logging | Code + Test | `packages/runtime/observability.ts` (`buildLoggerConfig` JSON + PII redaction), `packages/runtime/http.ts` | `tests/chaos-resilience.test.ts`, `tests/five-pillar-hardening.test.ts` |
| 80 | Distributed Tracing | Code + Test | `packages/runtime/observability.ts` (W3C `traceparent`/`tracestate`, `AsyncLocalStorage`, OTLP hook), `apps/{gateway,tutor}/app.ts` | `tests/chaos-resilience.test.ts` (Gateway->Learning propagation) |
| 81 | Metrics | Code + Test | `packages/runtime/http.ts`, `packages/runtime/observability.ts` (`formatExtraPrometheusMetrics`) | `tests/chaos-resilience.test.ts`, `tests/upgrade-security-packaging.test.ts` |
| 82 | Observability | Code + Test | `packages/runtime/observability.ts`, `infra/observability/{prometheus.yml,alerts.yml,grafana-dashboard.json}` | `tests/chaos-resilience.test.ts`, `node scripts/audit-infra-blueprints.mjs` |
| 83 | Health Checks | Code + Test | `packages/runtime/http.ts`, `infra/Dockerfile.{service,web}`, `infra/compose.app.yaml` | `tests/chaos-resilience.test.ts`, `node scripts/check-slo-health.mjs --self-check` |
| 84 | Liveness & Readiness Probes | Code + Test | `packages/runtime/http.ts` (`/health/live`, `/health/ready` DB + migration check), `infra/helm/polyglot/templates/workloads.yaml` | `tests/chaos-resilience.test.ts` |
| 85 | Monitoring | Infra + Validated Config | `infra/observability/prometheus.yml`, `infra/observability/grafana-dashboard.json` | `node scripts/audit-infra-blueprints.mjs`, `tests/chaos-resilience.test.ts` |
| 86 | Alerting | Infra + Validated Config | `infra/observability/alerts.yml` (pool, circuit breaker, DLQ, loop lag, backpressure, burn-rate alerts) | `node scripts/audit-infra-blueprints.mjs`, `tests/chaos-resilience.test.ts` |
| 87 | SLOs | Code + Validated Config | `infra/observability/alerts.yml` (`99.9%` availability, `p99<=1000ms`), `scripts/check-slo-health.mjs` | `node scripts/check-slo-health.mjs --self-check`, `tests/chaos-resilience.test.ts` |
| 88 | SLIs | Code + Validated Config | `infra/observability/alerts.yml` (`job:polyglot_http_errors:ratio*`), `packages/runtime/http.ts` | `node scripts/audit-infra-blueprints.mjs`, `tests/chaos-resilience.test.ts` |
| 89 | Error Budgets | Infra + Validated Config | `infra/observability/alerts.yml` (`PolyglotErrorBudgetFastBurn` 5m/1h, `SlowBurn` 30m) | `tests/chaos-resilience.test.ts` |
| 90 | Chaos Engineering | Code + Test | `tests/chaos-resilience.test.ts`, `packages/runtime/feature-flags.ts` (`chaos_fault_injection` prod lock) | `npx.cmd tsx --test tests/chaos-resilience.test.ts`, `tests/devops-infra.test.ts` |
| 91 | Production Incidents | Code + Runbook | `scripts/collect-incident-bundle.mjs` (`redactDiagnosticSnapshot`), `docs/runbooks/oncall-triage.md` | `node scripts/collect-incident-bundle.mjs --self-check`, `tests/chaos-resilience.test.ts` |
| 92 | On-call | Architecture ADR + Runbook | `docs/runbooks/oncall-triage.md` (SEV1–SEV4 matrix & failure-mode playbooks) | `tests/chaos-resilience.test.ts`, `docs/runbooks/oncall-triage.md` |
| 93 | Postmortems | Architecture ADR + Runbook | `docs/runbooks/postmortem-template.md` | `tests/chaos-resilience.test.ts`, `docs/runbooks/postmortem-template.md` |
| 94 | Feature Flags | Code + Test | `packages/runtime/feature-flags.ts`, `apps/community/app.ts`, `apps/gateway/app.ts` (`/api/v1/flags`) | `tests/devops-infra.test.ts` |
| 95 | Docker | Infra + Validated Config | `infra/Dockerfile.service`, `infra/Dockerfile.web`, `infra/compose.app.yaml` | `node scripts/audit-security-config.mjs`, `node scripts/audit-infra-blueprints.mjs` |
| 96 | Load Balancing | Infra + Test | `infra/nginx.conf`, `infra/nginx.tls.conf.template` (`least_conn`, `keepalive`), `packages/runtime/database.ts` | `node scripts/audit-infra-blueprints.mjs`, `tests/devops-infra.test.ts` |
| 97 | Service Discovery | Code + Test | `packages/runtime/service-discovery.ts` (`env`/`docker`/`k8s`), `scripts/service.ts` | `tests/devops-infra.test.ts` |
| 98 | Autoscaling | Infra + Validated Config | `infra/helm/polyglot/templates/workloads.yaml`, `infra/k8s/base-security-scaling.yaml` (`autoscaling/v2` HPA) | `node scripts/audit-infra-blueprints.mjs` |
| 99 | Horizontal Scaling | Infra + Runbook | `infra/helm/polyglot/values-prod.yaml`, `docs/operations.md` (§5 stateless replica matrix) | `node scripts/audit-infra-blueprints.mjs` |
| 100 | Vertical Scaling | Infra + Runbook | `infra/k8s/base-security-scaling.yaml` (VPA annotation), `infra/compose.app.yaml`, `docs/operations.md` (§5) | `node scripts/audit-infra-blueprints.mjs` |
| 101 | Blue-Green Deployments | Code + Test | `infra/nginx/blue-green.upstream.conf.template`, `scripts/deploy/blue-green-switch.mjs` | `tests/devops-infra.test.ts` (Blue-Green pre-switch probe gate) |
| 102 | Canary Releases | Code + Test | `infra/nginx/canary.upstream.conf.template`, `scripts/deploy/canary-rollout.mjs` (`5->25->100`) | `tests/devops-infra.test.ts` (Canary auto-rollback) |
| 103 | Rolling Deployments | Infra + Validated Config | `infra/compose.app.yaml` (`update_config`), `infra/helm/polyglot/templates/workloads.yaml` (`maxUnavailable: 0`) | `node scripts/audit-infra-blueprints.mjs` |
| 104 | Rollbacks | Code + Test | `scripts/rollback.mjs`, `infra/compose.app.yaml` (`failure_action: rollback`), `scripts/deploy/canary-rollout.mjs` | `tests/five-pillar-hardening.test.ts`, `tests/devops-infra.test.ts` |
| 105 | CI/CD | Infra + Validated Config | `.github/workflows/ci.yml` (`quality-and-security`, `unit-and-integration`, `postgres-18-native`, `docker-config`) | `node scripts/audit-infra-blueprints.mjs` |
| 106 | Kubernetes | Infra + Validated Config | `infra/k8s/kustomization.yaml`, `infra/k8s/base-security-scaling.yaml` (RBAC, NetworkPolicy, HPA) | `node scripts/audit-infra-blueprints.mjs` |
| 107 | Helm Charts | Infra + Validated Config | `infra/helm/polyglot/{Chart.yaml,values.yaml,values-prod.yaml,templates/_helpers.tpl,templates/workloads.yaml}` | `node scripts/audit-infra-blueprints.mjs` |
| 108 | Infrastructure as Code | Infra + Validated Config | `infra/helm/polyglot/`, `infra/k8s/`, `infra/terraform/` | `node scripts/audit-infra-blueprints.mjs` |
| 109 | Terraform | Infra + Validated Config | `infra/terraform/{variables.tf,main.tf,outputs.tf}` | `node scripts/audit-infra-blueprints.mjs` |
| 110 | Multi-Region Deployments | Infra + Architecture ADR | `infra/terraform/modules/multi-region/main.tf`, `docs/architecture.md` (§18) | `node scripts/audit-infra-blueprints.mjs`, `docs/architecture.md` |

---

## 2. Technical Debt & `shortcut:` Ledger

| Area | Constraint / Limit (`shortcut`) | Trigger to Revisit | Location |
|---|---|---|---|
| Non-prod test fixtures | Dev fallback derives 64-hex keys from short dummy strings; production enforces >=32 chars strictly via `validateServiceSecrets` / `createJwtKeyRingFromEnv` | Remove when legacy unit fixtures use 32+ char test keys | `apps/identity/app.ts:51` |
| Internal RPC | `.proto` contract + TypeScript DTOs live alongside Fastify HTTP/2 JSON without generated gRPC server runtime | Enable native gRPC codegen when profiling shows JSON parsing exceeds 25% CPU at Gateway <-> Identity | `packages/contracts/internal-rpc.proto`, `docs/architecture.md` (§17) |
| External Cache Store | `CACHE_BACKEND=memory` (`MemoryCacheStore`); `CACHE_BACKEND=external` requires caller registering Redis/Valkey `CacheStoreAdapter` | Wire `ioredis`/`valkey` adapter when running multi-replica Gateway/Learning pools | `packages/runtime/cache.ts`, `docs/operations.md` (§4) |
| Embedded PGlite Backpressure | `createService` sets `enableLoopMonitor: db?.mode !== "embedded"` because PGlite WASM executes synchronously on V8 main thread | Keep enabled for all PostgreSQL 18 services & Gateway; `maxInFlight`/`maxHeapBytes` remain active everywhere | `packages/runtime/http.ts`, `packages/runtime/runtime-safety.ts` |
| OTLP Span Exporter | Zero-overhead in-process `registerOtlpSpanExporter` hook without bundling heavy OpenTelemetry SDK deps | Plug lightweight HTTP OTLP dispatcher when deploying an external Grafana Tempo/Jaeger collector | `packages/runtime/observability.ts` |
| Infra Blueprint Validation | `scripts/audit-infra-blueprints.mjs` checks syntax/security/tokens in pure Node without local `helm`/`kubectl`/`terraform` CLIs | Enforce native CLI linting in CI runners that mount cloud/k8s tooling | `scripts/audit-infra-blueprints.mjs` |

---

## 3. Ponytail Deduplication & Cleanups Summary (`main..HEAD`)
- **Centralized Shared Primitives in `packages/runtime/`:** Replaced per-app `UpstreamBreaker` (`apps/gateway/app.ts`) and duplicate `CircuitBreaker` (`apps/tutor/ai-security.ts`) with one shared monotonic `CircuitBreaker` + `resilientFetch` (`packages/runtime/resilience.ts`); consolidated per-module `Map` caches in Learning (`checkpoint-bank-registry.ts`, `audio-manifest-cache.ts`) onto shared `BoundedLruCache` (`runtime-safety.ts`); centralized W3C trace propagation + Pino redaction (`observability.ts`), DB locking/retries (`concurrency.ts`), idempotency (`idempotency.ts`), rate limiting (`rate-limit.ts`), edge WAF/CORS/CSRF (`edge-security.ts`), secrets/IAM/JWT/AES-256-GCM (`secrets.ts`, `iam.ts`, `jwt.ts`, `crypto-at-rest.ts`), and DRY single-loop Helm workload chart (`infra/helm/polyglot/templates/workloads.yaml`).
- **Phase 9 Dead-Code Trim:** Removed dead `requestUsers` `WeakMap` and unused `preHandler` hook in `apps/identity/app.ts`, cleaned unused `FastifyRequest`/`User` imports, and moved bottom-of-file import cleanly to top in `apps/tutor/ai-security.ts`.
