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
    const pool = new pg.Pool({
      connectionString: options.postgresUrl,
      max: 10,
      connectionTimeoutMillis: 5000,
      statement_timeout: 10000,
    });
    query = async <T>(sql: string, parameters: unknown[] = []) => {
      const result = await pool.query(sql, parameters);
      return { rows: result.rows as T[], rowCount: result.rowCount ?? 0 };
    };
    exec = async (sql) => {
      await pool.query(sql);
    };
    transaction = async (work) => {
      const connection = await pool.connect();
      try {
        await connection.query("BEGIN");
        const result = await work({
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
        });
        await connection.query("COMMIT");
        return result;
      } catch (error) {
        await connection.query("ROLLBACK");
        throw error;
      } finally {
        connection.release();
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
        rowCount: result.affectedRows ?? result.rows.length,
      };
    };
    exec = async (sql) => {
      await embedded.exec(sql);
    };
    transaction = (work) =>
      embedded.transaction((tx) =>
        work({
          exec: async (sql) => {
            await tx.exec(sql);
          },
          query: async <T>(sql: string, parameters: unknown[] = []) => {
            const result = await tx.query<T>(sql, parameters);
            return {
              rows: result.rows,
              rowCount: result.affectedRows ?? result.rows.length,
            };
          },
        }),
      );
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
