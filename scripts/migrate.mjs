import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import pg from "pg";

const { Pool } = pg;

export const computeMigrationChecksum = (sql) =>
  createHash("sha256").update(sql).digest("hex");

export const SERVICE_DATABASE_ENV = {
  identity: "IDENTITY_DATABASE_URL",
  learning: "LEARNING_DATABASE_URL",
  community: "COMMUNITY_DATABASE_URL",
  tutor: "TUTOR_DATABASE_URL",
};

function resolveEnvOrFile(name) {
  const filePath = process.env[`${name}_FILE`]?.trim();
  if (filePath && existsSync(filePath)) {
    return readFileSync(filePath, "utf8").trim();
  }
  return process.env[name]?.trim();
}

export async function runMigrationsCli(args = process.argv.slice(2)) {
  if (existsSync(".env")) loadEnvFile(".env");
  const dryRun = args.includes("--dry-run") || (!args.includes("--apply") && !args.includes("--verify"));
  const verifyOnly = args.includes("--verify");
  const showStatus = args.includes("--status") || verifyOnly;
  const svcArg = args.find((a) => a.startsWith("--service="))?.slice("--service=".length) ?? "all";
  const services =
    svcArg === "all"
      ? Object.keys(SERVICE_DATABASE_ENV)
      : svcArg
          .split(",")
          .map((s) => s.trim())
          .filter((s) => s in SERVICE_DATABASE_ENV);

  if (services.length === 0) {
    throw new Error(`Invalid --service target: ${svcArg}`);
  }

  const report = [];
  for (const service of services) {
    const envName = SERVICE_DATABASE_ENV[service];
    const url = resolveEnvOrFile(envName);
    if (!url) {
      report.push({
        service,
        envVar: envName,
        mode: dryRun ? "dry-run" : "skipped",
        configured: false,
        migrations: [],
      });
      continue;
    }

    const pool = new Pool({
      connectionString: url,
      application_name: `polyglot-migrate-${service}`,
      max: 1,
      statement_timeout: 30000,
    });
    try {
      const hasTable = (
        await pool.query(
          "SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='schema_migrations'",
        )
      ).rows.length > 0;
      const migrations = hasTable
        ? (
            await pool.query(
              "SELECT version, checksum, applied_at FROM schema_migrations ORDER BY applied_at ASC, version ASC",
            )
          ).rows.map((r) => ({
            version: r.version,
            checksum: r.checksum,
            appliedAt: new Date(r.applied_at).toISOString(),
          }))
        : [];
      report.push({
        service,
        envVar: envName,
        mode: showStatus ? "status" : dryRun ? "dry-run" : "checked",
        configured: true,
        appliedCount: migrations.length,
        latestVersion: migrations.at(-1)?.version ?? null,
        migrations: showStatus ? migrations : [],
      });
    } finally {
      await pool.end();
    }
  }

  return {
    ok: true,
    dryRun,
    note: "Service domain migrations run inside checksummed advisory-locked startup transactions; use --status with *_DATABASE_URL to inspect applied ledger entries.",
    services: report,
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const result = await runMigrationsCli();
  console.log(JSON.stringify(result, null, 2));
}
