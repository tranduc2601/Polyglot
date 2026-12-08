import { createHash } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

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
export interface Database extends SqlClient {
  mode: "embedded" | "postgres";
  transaction<T>(work: (tx: SqlClient) => Promise<T>): Promise<T>;
  migrate(version: string, sql: string): Promise<void>;
  close(): Promise<void>;
}

export async function openDatabase(options: {
  name: string;
  dataDir?: string;
  postgresUrl?: string;
}): Promise<Database> {
  let query: SqlClient["query"];
  let exec: SqlClient["exec"];
  let transaction: Database["transaction"];
  let close: Database["close"];
  if (options.postgresUrl) {
    const rawPoolMax = Number(process.env.DB_POOL_MAX ?? 10);
    const poolMax =
      Number.isSafeInteger(rawPoolMax) && rawPoolMax >= 1 && rawPoolMax <= 50
        ? rawPoolMax
        : 10;
    const ssl =
      process.env.DATABASE_SSL === "require"
        ? { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "false" }
        : undefined;
    const pool = new pg.Pool({
      connectionString: options.postgresUrl,
      max: poolMax,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
      statement_timeout: 10000,
      idle_in_transaction_session_timeout: 15000,
      application_name: `polyglot-${options.name}`.slice(0, 63),
      ...(ssl ? { ssl } : {}),
    });
    pool.on("error", (err) => {
      console.error(`[db:${options.name}] idle client error:`, err.message);
    });
    query = async <T>(sql: string, parameters: unknown[] = []) => {
      const result = await pool.query(sql, parameters);
      return { rows: result.rows as T[], rowCount: result.rowCount ?? 0 };
    };
    exec = async (sql) => {
      await pool.query(sql);
    };
    const makePgTx = (connection: pg.PoolClient, depth: number): SqlClient => {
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
          const savepoint = `sp_pg_${depth + 1}`;
          await connection.query(`SAVEPOINT ${savepoint}`);
          try {
            const value = await nestedWork(makePgTx(connection, depth + 1));
            await connection.query(`RELEASE SAVEPOINT ${savepoint}`);
            return value;
          } catch (nestedErr) {
            try {
              await connection.query(`ROLLBACK TO SAVEPOINT ${savepoint}`);
            } catch {
              // Let outer transaction handle broken connection cleanup.
            }
            throw nestedErr;
          }
        },
      };
      return client;
    };
    transaction = async (work) => {
      const connection = await pool.connect();
      let releaseError: Error | undefined;
      try {
        await connection.query("BEGIN");
        const result = await work(makePgTx(connection, 0));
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
      const result = await embedded.query<T>(sql, parameters);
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
      depth: number,
    ): SqlClient => ({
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
        const savepoint = `sp_pgl_${depth + 1}`;
        await tx.exec(`SAVEPOINT ${savepoint}`);
        try {
          const value = await nestedWork(makePgliteTx(tx, depth + 1));
          await tx.exec(`RELEASE SAVEPOINT ${savepoint}`);
          return value;
        } catch (nestedErr) {
          try {
            await tx.exec(`ROLLBACK TO SAVEPOINT ${savepoint}`);
          } catch {
            // Propagate original error if connection rolled back.
          }
          throw nestedErr;
        }
      },
    });
    transaction = (work) =>
      embedded.transaction((tx) => work(makePgliteTx(tx, 0)));
    close = () => embedded.close();
  }
  const db: Database = {
    mode: options.postgresUrl ? "postgres" : "embedded",
    query,
    exec,
    transaction,
    close,
    async migrate(version, sql) {
      const checksum = createHash("sha256").update(sql).digest("hex");
      await transaction(async (tx) => {
        if (options.postgresUrl)
          await tx.query("SELECT pg_advisory_xact_lock(734510)");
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
          return;
        }
        // Migrations are trusted code. Parameters never contain executable SQL.
        await tx.exec(sql);
        await tx.query(
          "INSERT INTO schema_migrations(version,checksum) VALUES ($1,$2)",
          [version, checksum],
        );
      });
    },
  };
  return db;
}
