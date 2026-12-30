import { createHash } from "node:crypto";
import { chmod, lstat, mkdir, readdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { buildPostgresSslConfig } from "./tls.js";
import { recordRequestDbTime } from "./runtime-safety.js";
import { recordTraceSpan } from "./request-metrics.js";

export interface QueryResult<T> {
  rows: T[];
  rowCount: number;
}
export interface SqlClient {
  query<T = Record<string, unknown>>(
    sql: string,
    parameters?: unknown[],
  ): Promise<QueryResult<T>>;
  exec(sql: string): Promise<void>;
  /** Nested SAVEPOINT sub-transaction within the current transaction context. */
  transaction?<T>(work: (tx: SqlClient) => Promise<T>): Promise<T>;
}
export interface PoolStats {
  total: number;
  idle: number;
  waiting: number;
}
export interface ReplicaRouterStats {
  configured: number;
  healthy: number;
  failovers: number;
}
export interface Database extends SqlClient {
  mode: "embedded" | "postgres";
  transaction<T>(work: (tx: SqlClient) => Promise<T>): Promise<T>;
  migrate(version: string, sql: string): Promise<void>;
  close(): Promise<void>;
  poolStats?: () => PoolStats;
  /** Runs read-only SQL against a healthy read replica when configured, failing over to primary cleanly. */
  queryRead<T = Record<string, unknown>>(
    sql: string,
    parameters?: unknown[],
  ): Promise<QueryResult<T>>;
  replicaStats?: () => ReplicaRouterStats;
}

const TRANSIENT_CONN_CODES = new Set([
  "57P01",
  "57P02",
  "57P03",
  "08001",
  "08003",
  "08006",
  "ECONNABORTED",
  "ECONNRESET",
  "EPIPE",
]);

function isTransientConnError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = (err as { code?: unknown }).code;
  if (typeof code === "string" && TRANSIENT_CONN_CODES.has(code)) return true;
  const message = (err as { message?: unknown }).message;
  return (
    typeof message === "string" &&
    /\b(?:ECONNABORTED|ECONNRESET|EPIPE|Connection terminated unexpectedly)\b/i.test(
      message,
    )
  );
}

function isUndefinedTableError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  return (err as { code?: unknown }).code === "42P01";
}

export function shouldSkipStartupMigrations(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  const raw = env.POLYGLOT_SKIP_STARTUP_MIGRATIONS?.trim().toLowerCase();
  return raw === "1" || raw === "true";
}

export function resolveMigrationDatabaseUrl(
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  const direct = env.DATABASE_DIRECT_URL?.trim();
  if (direct) return direct;
  const migration = env.MIGRATION_DATABASE_URL?.trim();
  if (migration) return migration;
  return undefined;
}

export async function withTransientDbRetry<T>(
  work: () => Promise<T>,
  options: { maxAttempts?: number; baseDelayMs?: number } = {},
): Promise<T> {
  const maxAttempts = Math.max(1, Math.min(5, Math.trunc(options.maxAttempts ?? 3)));
  const baseDelayMs = Math.max(0, Math.min(5000, Math.trunc(options.baseDelayMs ?? 150)));
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await work();
    } catch (err) {
      lastError = err;
      if (!isTransientConnError(err) || attempt >= maxAttempts) {
        throw err;
      }
      const delayMs = baseDelayMs * 2 ** (attempt - 1);
      if (delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  throw lastError;
}

/** Identifies read-only SQL statements safe to dispatch to read standbys without row locks. */
export function isReadOnlySql(sql: string): boolean {
  const cleaned = sql
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/--.*$/gm, " ")
    .trim();
  if (!/^(?:SELECT|WITH|EXPLAIN)\b/i.test(cleaned)) return false;
  if (/\bFOR\s+(?:UPDATE|NO\s+KEY\s+UPDATE|SHARE|KEY\s+SHARE)\b/i.test(cleaned)) {
    return false;
  }
  if (
    /^WITH\b/i.test(cleaned) &&
    /\b(?:INSERT|UPDATE|DELETE|MERGE)\b/i.test(cleaned)
  ) {
    return false;
  }
  return true;
}

/** Parses single or comma-separated read-replica PostgreSQL connection URLs. */
export function parseReadReplicaUrls(raw: string | undefined): string[] {
  if (!raw?.trim()) return [];
  return [...new Set(raw.split(",").map((u) => u.trim()).filter(Boolean))];
}

/**
 * Routes read-only queries round-robin across healthy replicas with automatic cooldown marking
 * and instant primary failover on replica errors. Zero-replica mode calls primary directly.
 */
export function createReadWriteRouter(options: {
  primary: Pick<SqlClient, "query">;
  replicas: ReadonlyArray<Pick<SqlClient, "query">>;
  cooldownMs?: number;
  now?: () => number;
  onFailover?: (err: unknown, replicaIndex: number) => void;
}) {
  const cooldownMs = Math.max(1000, Math.min(300_000, options.cooldownMs ?? 30_000));
  const now = options.now ?? (() => Date.now());
  const unhealthyUntil = options.replicas.map(() => 0);
  let cursor = 0;
  let failovers = 0;

  async function queryRead<T = Record<string, unknown>>(
    sql: string,
    parameters: unknown[] = [],
  ): Promise<QueryResult<T>> {
    const count = options.replicas.length;
    if (count === 0 || !isReadOnlySql(sql)) {
      return options.primary.query<T>(sql, parameters);
    }

    const ts = now();
    const startIdx = cursor;
    cursor = (cursor + 1) % count;

    for (let offset = 0; offset < count; offset++) {
      const idx = (startIdx + offset) % count;
      if (unhealthyUntil[idx]! > ts) continue;
      try {
        return await options.replicas[idx]!.query<T>(sql, parameters);
      } catch (err) {
        unhealthyUntil[idx] = ts + cooldownMs;
        failovers += 1;
        options.onFailover?.(err, idx);
      }
    }

    return options.primary.query<T>(sql, parameters);
  }

  function stats(): ReplicaRouterStats {
    const ts = now();
    const healthy = unhealthyUntil.filter((until) => until <= ts).length;
    return {
      configured: options.replicas.length,
      healthy,
      failovers,
    };
  }

  return { queryRead, stats };
}

const MIGRATION_VERSION_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{1,120}$/;

/** Computes the canonical SHA-256 checksum for a schema migration script. */
export function computeMigrationChecksum(sql: string): string {
  return createHash("sha256").update(sql).digest("hex");
}

/** Builds tuned `pg.Pool` options with bounded pool size, statement/lock timeouts, and SSL/mTLS. */
function isNeonPoolerUrl(postgresUrl: string): boolean {
  try {
    const host = new URL(postgresUrl).hostname.toLowerCase();
    return host.includes("-pooler.") && host.endsWith(".neon.tech");
  } catch {
    return false;
  }
}

function parseBoundedMs(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  if (raw === undefined || raw.trim() === "") return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

export function buildPgPoolConfig(options: {
  name: string;
  postgresUrl: string;
  env?: NodeJS.ProcessEnv;
}): pg.PoolConfig {
  const env = options.env ?? process.env;
  const rawPoolMax = Number(env.DB_POOL_MAX ?? 10);
  const max =
    Number.isSafeInteger(rawPoolMax) && rawPoolMax >= 1 && rawPoolMax <= 50
      ? rawPoolMax
      : 10;
  const statementTimeout = parseBoundedMs(
    env.DB_STATEMENT_TIMEOUT_MS,
    10000,
    1000,
    60000,
  );
  const idleTimeoutMillis = parseBoundedMs(
    env.DB_IDLE_TIMEOUT_MS,
    30000,
    1000,
    300000,
  );
  const neonPooler = isNeonPoolerUrl(options.postgresUrl);
  const rawKeepAlive = env.DB_KEEPALIVE_ENABLED?.trim().toLowerCase();
  const keepAlive =
    rawKeepAlive === "false" || rawKeepAlive === "0"
      ? false
      : rawKeepAlive === "true" || rawKeepAlive === "1"
        ? true
        : !neonPooler;
  const ssl = buildPostgresSslConfig(env);
  const startupTimeouts = neonPooler
    ? {}
    : {
        statement_timeout: statementTimeout,
        lock_timeout: 5000,
        idle_in_transaction_session_timeout: 15000,
      };

  return {
    connectionString: options.postgresUrl,
    max,
    maxUses: 7500,
    idleTimeoutMillis,
    connectionTimeoutMillis: 5000,
    query_timeout: neonPooler ? statementTimeout : statementTimeout + 2000,
    keepAlive,
    application_name: `polyglot-${options.name}`.slice(0, 63),
    ...startupTimeouts,
    ...(ssl ? { ssl } : {}),
  };
}

/** Verifies every expected migration is recorded in `schema_migrations` with an untampered checksum. */
export async function verifyAppliedMigrations(
  db: SqlClient,
  expected: ReadonlyArray<{ version: string; sql: string }>,
): Promise<{
  ok: boolean;
  checked: number;
  mismatches: string[];
  missing: string[];
}> {
  const hasTable = (
    await db.query(
      "SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='schema_migrations'",
    )
  ).rows.length > 0;
  if (!hasTable) {
    return {
      ok: expected.length === 0,
      checked: expected.length,
      mismatches: [],
      missing: expected.map((e) => e.version),
    };
  }
  const rows = (
    await db.query<{ version: string; checksum: string }>(
      "SELECT version, checksum FROM schema_migrations",
    )
  ).rows;
  const actual = new Map(rows.map((r) => [r.version, r.checksum]));
  const mismatches: string[] = [];
  const missing: string[] = [];
  for (const item of expected) {
    const recorded = actual.get(item.version);
    if (!recorded) {
      missing.push(item.version);
      continue;
    }
    if (recorded !== computeMigrationChecksum(item.sql)) {
      mismatches.push(item.version);
    }
  }
  return {
    ok: mismatches.length === 0 && missing.length === 0,
    checked: expected.length,
    mismatches,
    missing,
  };
}

function logDbEvent(
  level: "warn" | "error",
  event: string,
  dbName: string,
  fields: Record<string, unknown>,
): void {
  process.stderr.write(
    `${JSON.stringify({ ts: new Date().toISOString(), level, event, db: dbName, ...fields })}\n`,
  );
}

function sqlPreviewOf(sql: string): string {
  return sql.replace(/\s+/g, " ").trim().slice(0, 120);
}

const migrationPresenceByClient = new WeakMap<object, Map<string, boolean>>();
const readClientByDb = new WeakMap<Database, SqlClient>();
const migrationTableChecksByDb = new WeakMap<Database, number>();
const skipStartupMigrationsByDb = new WeakMap<Database, boolean>();
const appliedMigrationsByDb = new WeakMap<Database, Map<string, string>>();
const preloadMigrationsByDb = new WeakMap<Database, () => Promise<boolean>>();
const runtimeRequire = createRequire(import.meta.url);

export function isSkipStartupMigrations(db: Database): boolean {
  return skipStartupMigrationsByDb.get(db) === true;
}

export async function readSchemaMigrationChecksum(
  db: Database,
  version: string,
): Promise<string | null> {
  const preload = preloadMigrationsByDb.get(db);
  if (preload) {
    const hasTable = await preload();
    if (!hasTable) return null;
    return appliedMigrationsByDb.get(db)?.get(version) ?? null;
  }
  try {
    const row = (
      await db.query<{ checksum: string }>(
        "SELECT checksum FROM schema_migrations WHERE version=$1",
        [version],
      )
    ).rows[0];
    return row?.checksum ?? null;
  } catch (err) {
    if (isUndefinedTableError(err)) return null;
    throw err;
  }
}

export async function writeSchemaMigrationSentinel(
  db: Database,
  version: string,
  checksum: string,
): Promise<void> {
  await withTransientDbRetry(() =>
    db.query(
      "INSERT INTO schema_migrations(version,checksum,applied_at) VALUES ($1,$2,now()) ON CONFLICT(version) DO UPDATE SET checksum=EXCLUDED.checksum,applied_at=EXCLUDED.applied_at",
      [version, checksum],
    ),
  );
  appliedMigrationsByDb.get(db)?.set(version, checksum);
  migrationPresenceByClient.get(db)?.set(version, true);
}

export async function verifySkipStartupMigrations(
  db: Database,
  requiredVersions: readonly string[] = [],
): Promise<void> {
  const preload = preloadMigrationsByDb.get(db);
  if (preload) {
    const hasTable = await preload();
    if (!hasTable) {
      throw new Error(
        "POLYGLOT_SKIP_STARTUP_MIGRATIONS is enabled, but schema_migrations table is missing.",
      );
    }
    const applied = appliedMigrationsByDb.get(db);
    for (const version of requiredVersions) {
      if (!applied?.has(version)) {
        throw new Error(
          `POLYGLOT_SKIP_STARTUP_MIGRATIONS is enabled, but required migration ${version} is not applied.`,
        );
      }
    }
    return;
  }
  try {
    const rows = (
      await withTransientDbRetry(() =>
        db.query<{ version: string }>("SELECT version FROM schema_migrations"),
      )
    ).rows;
    const versions = new Set(rows.map((r) => r.version));
    for (const version of requiredVersions) {
      if (!versions.has(version)) {
        throw new Error(
          `POLYGLOT_SKIP_STARTUP_MIGRATIONS is enabled, but required migration ${version} is not applied.`,
        );
      }
    }
  } catch (err) {
    if (isUndefinedTableError(err)) {
      throw new Error(
        "POLYGLOT_SKIP_STARTUP_MIGRATIONS is enabled, but schema_migrations table is missing.",
      );
    }
    throw err;
  }
}

let embeddedFsBundlePromise: Promise<Blob> | undefined;
let embeddedTemplatePromise:
  | Promise<{ fsBundle: Blob; loadDataDir: Blob }>
  | undefined;
let embeddedFsBundleLoads = 0;
let embeddedTemplateBuilds = 0;
let embeddedTemplateReuses = 0;

export function getEmbeddedPgliteCacheStats() {
  return {
    fsBundleLoads: embeddedFsBundleLoads,
    templateBuilds: embeddedTemplateBuilds,
    templateReuses: embeddedTemplateReuses,
  };
}

export function getMigrationTableCheckCount(db: Database): number {
  return migrationTableChecksByDb.get(db) ?? 0;
}

function loadEmbeddedFsBundle(): Promise<Blob> {
  if (!embeddedFsBundlePromise) {
    embeddedFsBundleLoads += 1;
    const pgliteEntry = runtimeRequire.resolve("@electric-sql/pglite");
    const pgliteDataPath = join(dirname(pgliteEntry), "pglite.data");
    embeddedFsBundlePromise = readFile(pgliteDataPath)
      .then((buf) => new Blob([buf]))
      .catch((err) => {
        embeddedFsBundlePromise = undefined;
        throw err;
      });
  }
  return embeddedFsBundlePromise;
}

async function openInMemoryPglite(): Promise<PGlite> {
  if (embeddedTemplatePromise) {
    const template = await embeddedTemplatePromise;
    embeddedTemplateReuses += 1;
    const instance = new PGlite({
      fsBundle: template.fsBundle,
      loadDataDir: template.loadDataDir,
    });
    await instance.waitReady;
    return instance;
  }

  let resolveTemplate!: (value: { fsBundle: Blob; loadDataDir: Blob }) => void;
  let rejectTemplate!: (reason?: unknown) => void;
  const pendingTemplate = new Promise<{ fsBundle: Blob; loadDataDir: Blob }>(
    (resolve, reject) => {
      resolveTemplate = resolve;
      rejectTemplate = reject;
    },
  );
  pendingTemplate.catch(() => undefined);
  embeddedTemplatePromise = pendingTemplate;
  embeddedTemplateBuilds += 1;

  try {
    const fsBundle = await loadEmbeddedFsBundle();
    const instance = new PGlite({ fsBundle });
    await instance.waitReady;
    const loadDataDir = await instance.dumpDataDir("none");
    resolveTemplate({ fsBundle, loadDataDir });
    return instance;
  } catch (err) {
    embeddedTemplatePromise = undefined;
    rejectTemplate(err);
    throw err;
  }
}

export function readClientOf(db: Database): SqlClient {
  if (typeof db.queryRead !== "function") return db;
  const cached = readClientByDb.get(db);
  if (cached) return cached;
  const client: SqlClient = {
    query: <T = Record<string, unknown>>(sql: string, parameters?: unknown[]) =>
      db.queryRead<T>(sql, parameters),
    exec: (sql: string) => db.exec(sql),
  };
  const migrations = migrationPresenceByClient.get(db);
  if (migrations) migrationPresenceByClient.set(client, migrations);
  readClientByDb.set(db, client);
  return client;
}

export function runRead<T = Record<string, unknown>>(
  db: Database,
  sql: string,
  params?: unknown[],
): Promise<QueryResult<T>> {
  return typeof db.queryRead === "function"
    ? db.queryRead<T>(sql, params)
    : db.query<T>(sql, params);
}

export async function advisoryLock(
  tx: SqlClient,
  mode: "embedded" | "postgres",
  key: string | number,
): Promise<void> {
  if (mode === "postgres") {
    if (typeof key === "number") {
      await tx.query("SELECT pg_advisory_xact_lock($1::bigint)", [key]);
    } else {
      await tx.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [
        key,
      ]);
    }
  }
}

export async function hasMigration(
  client: SqlClient,
  version: string,
): Promise<boolean> {
  const cache = migrationPresenceByClient.get(client);
  if (cache?.get(version)) return true;
  const exists =
    (
      await client.query(
        "SELECT 1 FROM schema_migrations WHERE version=$1",
        [version],
      )
    ).rows.length > 0;
  if (exists && cache) cache.set(version, true);
  return exists;
}

async function clearWindowsReadOnly(dir: string, recursive: boolean): Promise<void> {
  if (process.platform !== "win32") return;
  const st = await lstat(dir).catch(() => null);
  if (!st || st.isSymbolicLink() || !st.isDirectory()) return;
  if ((st.mode & 0o200) === 0) await chmod(dir, 0o755);
  if (!recursive) return;
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue;
    const child = join(dir, entry.name);
    if (entry.isDirectory()) {
      await clearWindowsReadOnly(child, true);
    } else if (entry.isFile()) {
      const fst = await lstat(child).catch(() => null);
      if (fst && !fst.isSymbolicLink() && (fst.mode & 0o200) === 0) {
        await chmod(child, 0o644);
      }
    }
  }
}

export async function openDatabase(options: {
  name: string;
  dataDir?: string;
  postgresUrl?: string;
  readPostgresUrls?: readonly string[];
  migrationPostgresUrl?: string;
  skipMigrations?: boolean;
}): Promise<Database> {
  const appliedMigrations = new Map<string, string>();
  const migrationPresence = new Map<string, boolean>();
  const skipMigrations = options.skipMigrations ?? shouldSkipStartupMigrations(process.env);
  let migrationsTableReady = false;
  let migrationsPreloaded = false;
  let preloadPromise: Promise<boolean> | undefined;
  let migrationPool: pg.Pool | undefined;
  const rawSlowMs = Number(process.env.DB_SLOW_QUERY_MS ?? 250);
  const slowQueryMs = Number.isFinite(rawSlowMs) && rawSlowMs >= 10 ? rawSlowMs : 250;
  let query: SqlClient["query"];
  let exec: SqlClient["exec"];
  let transaction: Database["transaction"];
  let migrationTransaction: Database["transaction"] | undefined;
  let close: Database["close"];
  let poolStats: Database["poolStats"];
  let queryRead: Database["queryRead"] | undefined;
  let replicaStats: Database["replicaStats"] | undefined;
  if (options.postgresUrl) {
    const pool = new pg.Pool(
      buildPgPoolConfig({ name: options.name, postgresUrl: options.postgresUrl }),
    );
    pool.on("error", (err) => {
      logDbEvent("error", "db_idle_client_error", options.name, { message: err.message });
    });
    poolStats = () => ({
      total: pool.totalCount,
      idle: pool.idleCount,
      waiting: pool.waitingCount,
    });
    const runPoolQuery = async <T>(targetPool: pg.Pool, sql: string, parameters: unknown[] = []) => {
      const started = performance.now();
      const result = await targetPool.query(sql, parameters);
      const elapsedMs = performance.now() - started;
      recordRequestDbTime(elapsedMs);
      recordTraceSpan({ name: "db.query", kind: "db", durationMs: elapsedMs, status: "ok" });
      const durationMs = Math.round(elapsedMs);
      if (durationMs >= slowQueryMs) {
        logDbEvent("warn", "db_slow_query", options.name, {
          durationMs,
          sqlPreview: sqlPreviewOf(sql),
        });
      }
      return { rows: result.rows as T[], rowCount: result.rowCount ?? 0 };
    };
    query = async <T>(sql: string, parameters: unknown[] = []) => {
      try {
        return await runPoolQuery<T>(pool, sql, parameters);
      } catch (err) {
        if (isReadOnlySql(sql) && isTransientConnError(err)) {
          return runPoolQuery<T>(pool, sql, parameters);
        }
        throw err;
      }
    };
    const replicaPools = (options.readPostgresUrls ?? [])
      .filter((u) => u && u !== options.postgresUrl)
      .map((replicaUrl, idx) => {
        const rPool = new pg.Pool(
          buildPgPoolConfig({ name: `${options.name}-ro-${idx}`, postgresUrl: replicaUrl }),
        );
        rPool.on("error", (err) => {
          logDbEvent("error", "db_replica_idle_error", options.name, {
            replicaIndex: idx,
            message: err.message,
          });
        });
        return rPool;
      });
    const router = createReadWriteRouter({
      primary: { query },
      replicas: replicaPools.map((rPool) => ({
        query: <T>(sql: string, parameters: unknown[] = []) =>
          runPoolQuery<T>(rPool, sql, parameters),
      })),
      onFailover: (err, idx) => {
        logDbEvent("warn", "db_replica_failover", options.name, {
          replicaIndex: idx,
          message: err instanceof Error ? err.message : String(err),
        });
      },
    });
    queryRead = router.queryRead;
    replicaStats = router.stats;
    exec = async (sql) => {
      await pool.query(sql);
    };
    const makePgTx = (
      connection: pg.PoolClient,
      seqRef: { value: number },
    ): SqlClient => {
      const client: SqlClient = {
        exec: async (sql) => {
          await connection.query(sql);
        },
        query: async <T>(sql: string, parameters: unknown[] = []) => {
          const started = performance.now();
          const response = await connection.query(sql, parameters);
          recordRequestDbTime(performance.now() - started);
          return {
            rows: response.rows as T[],
            rowCount: response.rowCount ?? 0,
          };
        },
        transaction: async (nestedWork) => {
          const savepoint = `sp_pg_${++seqRef.value}`;
          await connection.query(`SAVEPOINT ${savepoint}`);
          try {
            const value = await nestedWork(makePgTx(connection, seqRef));
            await connection.query(`RELEASE SAVEPOINT ${savepoint}`);
            return value;
          } catch (nestedErr) {
            try {
              await connection.query(`ROLLBACK TO SAVEPOINT ${savepoint}`);
              await connection.query(`RELEASE SAVEPOINT ${savepoint}`);
            } catch {
              // Let outer transaction handle broken connection cleanup.
            }
            throw nestedErr;
          }
        },
      };
      migrationPresenceByClient.set(client, migrationPresence);
      return client;
    };
    const runTxOnPool = async <T>(
      targetPool: pg.Pool,
      work: (tx: SqlClient) => Promise<T>,
    ): Promise<T> => {
      const connection = await targetPool.connect();
      const onClientError = (err: Error) => {
        logDbEvent("error", "db_tx_client_error", options.name, { message: err.message });
      };
      connection.on("error", onClientError);
      let releaseError: Error | undefined;
      try {
        await connection.query("BEGIN");
        const result = await work(makePgTx(connection, { value: 0 }));
        await connection.query("COMMIT");
        return result;
      } catch (error) {
        try {
          await connection.query("ROLLBACK");
        } catch (rollbackError) {
          releaseError =
            rollbackError instanceof Error
              ? rollbackError
              : new Error(String(rollbackError));
        }
        throw error;
      } finally {
        connection.off("error", onClientError);
        connection.release(releaseError);
      }
    };
    transaction = (work) => runTxOnPool(pool, work);
    if (
      options.migrationPostgresUrl &&
      options.migrationPostgresUrl !== options.postgresUrl &&
      !skipMigrations
    ) {
      migrationTransaction = async (work) => {
        if (!migrationPool) {
          const directConfig = buildPgPoolConfig({
            name: `${options.name}-migrate`,
            postgresUrl: options.migrationPostgresUrl!,
          });
          migrationPool = new pg.Pool({
            ...directConfig,
            max: 1,
            idleTimeoutMillis: 5000,
          });
          migrationPool.on("error", (err) => {
            logDbEvent("error", "db_migration_idle_error", options.name, {
              message: err.message,
            });
          });
        }
        return runTxOnPool(migrationPool, work);
      };
    }
    let closed = false;
    close = async () => {
      if (closed) return;
      closed = true;
      await Promise.allSettled([
        pool.end(),
        ...(migrationPool ? [migrationPool.end()] : []),
        ...replicaPools.map((rp) => rp.end()),
      ]);
    };
  } else {
    let embedded: PGlite;
    if (options.dataDir) {
      await mkdir(options.dataDir, { recursive: true });
      const embeddedPath = join(options.dataDir, options.name);
      await clearWindowsReadOnly(options.dataDir, false);
      await clearWindowsReadOnly(embeddedPath, true);
      embedded = new PGlite(embeddedPath);
      await embedded.waitReady;
    } else {
      embedded = await openInMemoryPglite();
    }
    query = async <T>(sql: string, parameters: unknown[] = []) => {
      const started = performance.now();
      const result = await embedded.query<T>(sql, parameters);
      const elapsedMs = performance.now() - started;
      recordRequestDbTime(elapsedMs);
      recordTraceSpan({ name: "db.query", kind: "db", durationMs: elapsedMs, status: "ok" });
      const durationMs = Math.round(elapsedMs);
      if (durationMs >= slowQueryMs) {
        logDbEvent("warn", "db_slow_query", options.name, {
          durationMs,
          sqlPreview: sqlPreviewOf(sql),
        });
      }
      return {
        rows: result.rows,
        rowCount: result.rows.length || result.affectedRows || 0,
      };
    };
    exec = async (sql) => {
      await embedded.exec(sql);
    };
    const makePgliteTx = (
      tx: Parameters<Parameters<typeof embedded.transaction>[0]>[0],
      seqRef: { value: number },
    ): SqlClient => {
      const client: SqlClient = {
        exec: async (sql) => {
          await tx.exec(sql);
        },
        query: async <T>(sql: string, parameters: unknown[] = []) => {
          const started = performance.now();
          const result = await tx.query<T>(sql, parameters);
          recordRequestDbTime(performance.now() - started);
          return {
            rows: result.rows,
            rowCount: result.rows.length || result.affectedRows || 0,
          };
        },
        transaction: async (nestedWork) => {
          const savepoint = `sp_pgl_${++seqRef.value}`;
          await tx.exec(`SAVEPOINT ${savepoint}`);
          try {
            const value = await nestedWork(makePgliteTx(tx, seqRef));
            await tx.exec(`RELEASE SAVEPOINT ${savepoint}`);
            return value;
          } catch (nestedErr) {
            try {
              await tx.exec(`ROLLBACK TO SAVEPOINT ${savepoint}`);
              await tx.exec(`RELEASE SAVEPOINT ${savepoint}`);
            } catch {
              // Propagate original error if connection rolled back.
            }
            throw nestedErr;
          }
        },
      };
      migrationPresenceByClient.set(client, migrationPresence);
      return client;
    };
    transaction = (work) =>
      embedded.transaction((tx) => work(makePgliteTx(tx, { value: 0 })));
    let closed = false;
    close = async () => {
      if (closed) return;
      closed = true;
      await embedded.close();
    };
  }
  const preloadMigrations = async (): Promise<boolean> => {
    if (migrationsTableReady) return true;
    if (migrationsPreloaded) return false;
    if (!preloadPromise) {
      preloadPromise = (async () => {
        try {
          const rows = (
            await withTransientDbRetry(() =>
              query<{ version: string; checksum: string }>(
                "SELECT version, checksum FROM schema_migrations",
              ),
            )
          ).rows;
          for (const row of rows) {
            appliedMigrations.set(row.version, row.checksum);
            migrationPresence.set(row.version, true);
          }
          migrationsTableReady = true;
          migrationsPreloaded = true;
          return true;
        } catch (err) {
          if (isUndefinedTableError(err)) {
            migrationsPreloaded = true;
            return false;
          }
          throw err;
        } finally {
          preloadPromise = undefined;
        }
      })();
    }
    return preloadPromise;
  };
  const db: Database = {
    mode: options.postgresUrl ? "postgres" : "embedded",
    query,
    exec,
    transaction,
    close,
    ...(poolStats ? { poolStats } : {}),
    queryRead:
      queryRead ?? ((sql, parameters) => db.query(sql, parameters)),
    replicaStats:
      replicaStats ?? (() => ({ configured: 0, healthy: 0, failovers: 0 })),
    async migrate(version, sql) {
      if (!MIGRATION_VERSION_RE.test(version)) {
        throw new Error(`Invalid migration version identifier: ${version}`);
      }
      const checksum = computeMigrationChecksum(sql);
      if (!migrationsTableReady && (!migrationsPreloaded || skipMigrations)) {
        const hasTable = await preloadMigrations();
        if (skipMigrations && !hasTable) {
          throw new Error(
            "POLYGLOT_SKIP_STARTUP_MIGRATIONS is enabled, but schema_migrations table is missing.",
          );
        }
      }
      const cached = appliedMigrations.get(version);
      if (cached !== undefined) {
        if (cached !== checksum) {
          throw new Error(`Migration checksum mismatch for ${version}`);
        }
        return;
      }
      if (skipMigrations) {
        throw new Error(
          `POLYGLOT_SKIP_STARTUP_MIGRATIONS is enabled, but required migration ${version} is not applied.`,
        );
      }
      const runTx = migrationTransaction ?? transaction;
      await withTransientDbRetry(() =>
        runTx(async (tx) => {
          if (options.postgresUrl) {
            await advisoryLock(tx, "postgres", 734510);
            await tx.query("SET LOCAL statement_timeout = '120000'");
            await tx.query("SET LOCAL lock_timeout = '15000'");
          }
          if (!migrationsTableReady) {
            migrationTableChecksByDb.set(
              db,
              (migrationTableChecksByDb.get(db) ?? 0) + 1,
            );
            const hasMigrationsTable =
              (
                await tx.query(
                  "SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='schema_migrations'",
                )
              ).rows.length > 0;
            if (!hasMigrationsTable) {
              await tx.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
              version TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
            }
          }
          const prior = (
            await tx.query<{ checksum: string }>(
              "SELECT checksum FROM schema_migrations WHERE version=$1",
              [version],
            )
          ).rows[0];
          if (prior) {
            if (prior.checksum !== checksum)
              throw new Error(`Migration checksum mismatch for ${version}`);
            appliedMigrations.set(version, checksum);
            migrationPresence.set(version, true);
            return;
          }
          await tx.exec(sql);
          await tx.query(
            "INSERT INTO schema_migrations(version,checksum) VALUES ($1,$2)",
            [version, checksum],
          );
          appliedMigrations.set(version, checksum);
          migrationPresence.set(version, true);
        }),
      );
      migrationsTableReady = true;
    },
  };
  migrationPresenceByClient.set(db, migrationPresence);
  skipStartupMigrationsByDb.set(db, skipMigrations);
  appliedMigrationsByDb.set(db, appliedMigrations);
  preloadMigrationsByDb.set(db, preloadMigrations);
  return db;
}
