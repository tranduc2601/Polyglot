import type { Database } from "./database.js";

const VALID_TABLE_NAME_RE = /^[a-z][a-z0-9_]{1,48}$/;

function assertValidTableName(tableName: string): string {
  if (!VALID_TABLE_NAME_RE.test(tableName)) {
    throw new Error(`Invalid partition table identifier: ${tableName}`);
  }
  return tableName;
}

/** Computes UTC month partition suffix and [fromIso, toIso) range bounds. */
export function monthPartitionBounds(
  year: number,
  month: number,
): { suffix: string; fromIso: string; toIso: string } {
  if (!Number.isInteger(year) || year < 2020 || year > 2100) {
    throw new Error(`Invalid partition year: ${year}`);
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error(`Invalid partition month: ${month}`);
  }
  const from = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const to = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
  const suffix = `${year}_${String(month).padStart(2, "0")}`;
  return { suffix, fromIso: from.toISOString(), toIso: to.toISOString() };
}

/** Builds declarative PostgreSQL 18 monthly RANGE partition DDL. */
export function buildMonthlyPartitionDdl(
  tableName: string,
  year: number,
  month: number,
): string {
  const safeTable = assertValidTableName(tableName);
  const { suffix, fromIso, toIso } = monthPartitionBounds(year, month);
  return `CREATE TABLE IF NOT EXISTS ${safeTable}_${suffix} PARTITION OF ${safeTable} FOR VALUES FROM ('${fromIso}') TO ('${toIso}');`;
}

/**
 * Creates a declarative monthly-partitioned append-only table on PostgreSQL 18 (`created_at`)
 * with transparent non-partitioned equivalent fallback on embedded PGlite.
 */
export async function migrateAppendOnlyTable(
  db: Database,
  options: {
    version: string;
    tableName: string;
    columnsSql: string;
    monthsAhead?: number;
    now?: Date;
  },
): Promise<void> {
  const table = assertValidTableName(options.tableName);
  const monthsAhead = Math.max(0, Math.min(12, options.monthsAhead ?? 2));
  const ref = options.now ?? new Date();

  if (db.mode === "postgres") {
    const partitions: string[] = [];
    for (let offset = 0; offset <= monthsAhead; offset++) {
      const target = new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth() + offset, 1));
      partitions.push(buildMonthlyPartitionDdl(table, target.getUTCFullYear(), target.getUTCMonth() + 1));
    }
    const ddl = [
      `CREATE TABLE IF NOT EXISTS ${table} (${options.columnsSql}) PARTITION BY RANGE (created_at);`,
      `CREATE INDEX IF NOT EXISTS ${table}_created_at_idx ON ${table}(created_at DESC);`,
      ...partitions,
      `CREATE TABLE IF NOT EXISTS ${table}_default PARTITION OF ${table} DEFAULT;`,
    ].join("\n");
    await db.migrate(options.version, ddl);
    return;
  }

  // Embedded PGlite does not support PG declarative partitioned tables; create equivalent flat table + index.
  const ddl = [
    `CREATE TABLE IF NOT EXISTS ${table} (${options.columnsSql});`,
    `CREATE INDEX IF NOT EXISTS ${table}_created_at_idx ON ${table}(created_at DESC);`,
  ].join("\n");
  await db.migrate(options.version, ddl);
}

/** Pre-creates monthly partitions for the next `monthsAhead` months on partitioned PG18 tables. */
export async function ensureUpcomingMonthlyPartitions(
  db: Database,
  tableName: string,
  options: { monthsAhead?: number; now?: Date } = {},
): Promise<{ mode: "partitioned" | "non_partitioned"; ensured: string[] }> {
  const table = assertValidTableName(tableName);
  const monthsAhead = Math.max(0, Math.min(12, options.monthsAhead ?? 2));
  const ref = options.now ?? new Date();

  if (db.mode !== "postgres") {
    return { mode: "non_partitioned", ensured: [] };
  }

  const ensured: string[] = [];
  for (let offset = 0; offset <= monthsAhead; offset++) {
    const target = new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth() + offset, 1));
    const y = target.getUTCFullYear();
    const m = target.getUTCMonth() + 1;
    const { suffix } = monthPartitionBounds(y, m);
    await db.exec(buildMonthlyPartitionDdl(table, y, m));
    ensured.push(`${table}_${suffix}`);
  }
  return { mode: "partitioned", ensured };
}
