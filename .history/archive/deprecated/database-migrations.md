---
status: deprecated
owner: backend-platform
last_verified: 2026-12-19
superseded_by: docs/architecture/data-model.md
---

# Polyglot Database Migrations & Schema Versioning Guide

> **DEPRECATED:** Tài liệu này đã được hợp nhất và thay thế bởi nguồn chuẩn duy nhất [Mô hình dữ liệu & Migration](data-model.md). Nội dung bên dưới chỉ giữ lại để tham khảo lịch sử.

## 1. Checksummed Ledger (`schema_migrations`)
Every domain database (`identity`, `learning`, `community`, `tutor`) records applied migrations in:

```sql
CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  checksum TEXT NOT NULL,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

- Every migration runs inside a single advisory-locked database transaction (`pg_advisory_xact_lock(734510)` on PostgreSQL 18; serialized transaction on PGlite).
- `db.migrate(version, sql)` computes the SHA-256 digest of `sql` and **fails closed** (`Migration checksum mismatch`) if an already-applied version's SQL was edited or tampered with.
- Use `verifyAppliedMigrations(db, expected)` or `node scripts/migrate.mjs --verify` before cutover to verify applied checksums match expected schema revisions.

## 2. Expand -> Backfill -> Switch -> Contract (Zero-Downtime Rules)
Never perform destructive schema changes in a single release step while older service containers are still draining requests:

1. **Expand**: Add nullable columns, new tables, or `CREATE INDEX CONCURRENTLY IF NOT EXISTS` (via `scripts/apply-indexes-concurrently.mjs` so table writes are never blocked). Keep defaults/constraints backward-compatible with old readers.
2. **Backfill**: Populate new columns/tables in idempotent, bounded batches (`LIMIT` + keyset pagination) with `statement_timeout` bounds.
3. **Switch**: Deploy application code that dual-writes (if applicable) and reads the expanded shape.
4. **Contract**: Only after all old instances are terminated and backups verified, drop obsolete columns/indexes in a follow-up migration version.
