import { createHash } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { buildPostgresSslConfig } from "./tls.js";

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
export interface Database extends SqlClient {
  mode: "embedded" | "postgres";
  transaction<T>(work: (tx: SqlClient) => Promise<T>): Promise<T>;
  migrate(version: string, sql: string): Promise<void>;
  close(): Promise<void>;
  poolStats?: () => PoolStats;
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

export async function advisoryLock(
  tx: SqlClient,
  mode: "embedded" | "postgres",
  key: string,
): Promise<void> {
  if (mode === "postgres") {
    await tx.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [
      key,
    ]);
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

export async function openDatabase(options: {
  name: string;
  dataDir?: string;
  postgresUrl?: string;
}): Promise<Database> {
  const appliedMigrations = new Map<string, string>();
  const migrationPresence = new Map<string, boolean>();
  const rawSlowMs = Number(process.env.DB_SLOW_QUERY_MS ?? 250);
  const slowQueryMs = Number.isFinite(rawSlowMs) && rawSlowMs >= 10 ? rawSlowMs : 250;
  let query: SqlClient["query"];
  let exec: SqlClient["exec"];
  let transaction: Database["transaction"];
  let close: Database["close"];
  let poolStats: Database["poolStats"];
  if (options.postgresUrl) {
    const rawPoolMax = Number(process.env.DB_POOL_MAX ?? 10);
    const poolMax =
      Number.isSafeInteger(rawPoolMax) && rawPoolMax >= 1 && rawPoolMax <= 50
        ? rawPoolMax
        : 10;
    const ssl = buildPostgresSslConfig();
    const pool = new pg.Pool({
      connectionString: options.postgresUrl,
      max: poolMax,
      maxUses: 7500,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
      statement_timeout: 10000,
      lock_timeout: 5000,
      query_timeout: 12000,
      keepAlive: true,
      idle_in_transaction_session_timeout: 15000,
      application_name: `polyglot-${options.name}`.slice(0, 63),
      ...(ssl ? { ssl } : {}),
    });
    pool.on("error", (err) => {
      logDbEvent("error", "db_idle_client_error", options.name, { message: err.message });
    });
    poolStats = () => ({
      total: pool.totalCount,
      idle: pool.idleCount,
      waiting: pool.waitingCount,
    });
    query = async <T>(sql: string, parameters: unknown[] = []) => {
      const started = performance.now();
      const result = await pool.query(sql, parameters);
      const durationMs = Math.round(performance.now() - started);
      if (durationMs >= slowQueryMs) {
        logDbEvent("warn", "db_slow_query", options.name, {
          durationMs,
          sqlPreview: sqlPreviewOf(sql),
        });
      }
      return { rows: result.rows as T[], rowCount: result.rowCount ?? 0 };
    };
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
          const response = await connection.query(sql, parameters);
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
    transaction = async (work) => {
      const connection = await pool.connect();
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
    close = () => pool.end();
  } else {
    if (options.dataDir) await mkdir(options.dataDir, { recursive: true });
    const embedded = new PGlite(
      options.dataDir ? join(options.dataDir, options.name) : undefined,
    );
    await embedded.waitReady;
    query = async <T>(sql: string, parameters: unknown[] = []) => {
      const started = performance.now();
      const result = await embedded.query<T>(sql, parameters);
      const durationMs = Math.round(performance.now() - started);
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
          const result = await tx.query<T>(sql, parameters);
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
    close = () => embedded.close();
  }
  const db: Database = {
    mode: options.postgresUrl ? "postgres" : "embedded",
    query,
    exec,
    transaction,
    close,
    ...(poolStats ? { poolStats } : {}),
    async migrate(version, sql) {
      const checksum = createHash("sha256").update(sql).digest("hex");
      const cached = appliedMigrations.get(version);
      if (cached !== undefined) {
        if (cached !== checksum) {
          throw new Error(`Migration checksum mismatch for ${version}`);
        }
        return;
      }
      await transaction(async (tx) => {
        if (options.postgresUrl) {
          await tx.query("SELECT pg_advisory_xact_lock(734510)");
          await tx.query("SET LOCAL statement_timeout = '120000'");
          await tx.query("SET LOCAL lock_timeout = '15000'");
        }
        await tx.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
          version TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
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
        // Migrations are trusted code. Parameters never contain executable SQL.
        await tx.exec(sql);
        await tx.query(
          "INSERT INTO schema_migrations(version,checksum) VALUES ($1,$2)",
          [version, checksum],
        );
        appliedMigrations.set(version, checksum);
        migrationPresence.set(version, true);
      });
    },
  };
  migrationPresenceByClient.set(db, migrationPresence);
  return db;
}
