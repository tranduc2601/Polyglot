# Polyglot Platform — On-Call Triage & Incident Runbooks

## 1. Severity Matrix & Response Targets

| Severity | Criteria | Initial Ack | Mitigation Target |
|---|---|---|---|
| **SEV1** | Total login/learning outage, exam data loss, active secret/JWT compromise, fast error-budget burn (`>14.4x`) | 5 min | 30 min |
| **SEV2** | Single domain service degraded, Circuit Breaker `open`, P99 `>1000ms` sustained, DB pool waiting `>3` | 15 min | 2 hr |
| **SEV3** | DLQ buildup (`>10`), cache hit ratio drop, partial regional/AI provider fallback | Next business window | 1 business day |
| **SEV4** | Non-urgent cosmetic defect or noisy alert tuning | Backlog | Next sprint |

First action on any incident: collect a redacted snapshot (`node scripts/collect-incident-bundle.mjs --url=http://127.0.0.1:4100`) and run `node scripts/check-slo-health.mjs --base-url=http://127.0.0.1:4100`.

---

## 2. Failure Mode Playbooks

### DB Lock or Pool Exhaustion (`PolyglotDbPoolExhaustion`) {#db-lock-or-pool-exhaustion}
1. Inspect `/metrics` on affected service (`dbPool.total`, `dbPool.waiting`) and slow-query warnings (`DB_SLOW_QUERY_MS=250`).
2. Check active locks/long queries in PostgreSQL 18 (`pg_stat_activity` where `state <> 'idle'`). Verify `statement_timeout` (`10s`) and `idle_in_transaction_session_timeout` (`15s`) are active.
3. Terminate stuck idle-in-tx PIDs with `pg_terminate_backend(pid)` after capturing query preview for postmortem; adjust `DB_POOL_MAX` only within Postgres `max_connections` headroom.

### JWT or Internal Key Compromise (`SEC`)
1. Generate fresh 64-byte secrets for `JWT_SIGNING_KEY` (new `JWT_SIGNING_KEY_ID`) and/or `INTERNAL_SECRET`.
2. Stage old key in `JWT_PREVIOUS_KEY` / `INTERNAL_SECRET_PREVIOUS` for zero-downtime rollover if uncompromised; if active theft occurred, **omit** previous keys and clear refresh-token families immediately.
3. Rolling-restart services, run `node scripts/audit-security-config.mjs`, and rotate `DATA_ENCRYPTION_KEY` via key-version prefix (`v2`).

### DDoS / WAF / Rate-Limit Spike
1. Inspect Gateway `waf_blocked` and `RATE_LIMITED` (`429`) logs and Nginx `limit_req`/`limit_conn` metrics.
2. Verify `TRUST_PROXY_CIDRS` only trusts real load-balancer/internal CIDRs (never spoofable `X-Forwarded-For`).
3. Tighten Nginx edge burst/rate limits temporarily and validate legitimate trilingual learning queries are unaffected.

### Gateway 502/503 Cascade (`sev1-gateway-502-503-cascade`) {#sev1-gateway-502-503-cascade}
1. Run `GET /api/v1/status` and `/health/ready` on `identity`, `learning`, `community`, `tutor`.
2. Check `polyglot_circuit_breaker_state` (`2=open`) to isolate the failing downstream dependency.
3. Roll back suspect release via `node scripts/rollback.mjs` if caused by a recent deployment; confirm circuit breaker auto-recovers (`half_open -> closed`).

### Backup Restore Drill & Recovery
1. Verify backup SHA-256 & AES-256-GCM integrity without touching live DB:
   `node scripts/db-restore.mjs --file=backups/<file>.dump.enc --database=<domain> --verify-only`
2. Execute restore into scratch/standby target, verify `SELECT count(*) FROM schema_migrations`, and promote standby (`pg_ctl promote`) if primary is unrecoverable.

### Heap / Backpressure Overload (`heap-and-backpressure-overload`) {#heap-and-backpressure-overload}
1. Inspect `polyglot_backpressure_shed_total`, `polyglot_process_heap_used_bytes`, and `polyglot_event_loop_lag_ms`.
2. Capture `node scripts/collect-incident-bundle.mjs` and check `BoundedLruCache` sizes / `audit-memory-gc.mjs`.
3. Recycle unhealthy worker container cleanly (`stop_grace_period: 15s` drains in-flight connections) and analyze slow handlers with `dbMs`/`dbQueries` breakdown in `Server-Timing`.
