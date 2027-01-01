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

export function resolveServiceDatabaseUrl(service) {
  const envName = SERVICE_DATABASE_ENV[service];
  const explicitUrl = envName ? resolveEnvOrFile(envName) : undefined;
  if (explicitUrl) {
    return { url: explicitUrl, envVar: envName, sourceEnv: envName };
  }
  const directUrl = resolveEnvOrFile("DATABASE_DIRECT_URL");
  if (directUrl) {
    return { url: directUrl, envVar: envName, sourceEnv: "DATABASE_DIRECT_URL" };
  }
  const sharedUrl = resolveEnvOrFile("DATABASE_URL");
  if (sharedUrl) {
    return { url: sharedUrl, envVar: envName, sourceEnv: "DATABASE_URL" };
  }
  return { url: undefined, envVar: envName, sourceEnv: undefined };
}

async function importPlatformModule(relPath) {
  try {
    return await import(`../${relPath}.js`);
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && err.code === "ERR_MODULE_NOT_FOUND") {
      return await import(`../dist-server/${relPath}.js`);
    }
    throw err;
  }
}

async function applyDomainMigrations(service, url, dataDir) {
  const { openDatabase, resolveMigrationDatabaseUrl } = await importPlatformModule("packages/runtime/database");
  const secret =
    resolveEnvOrFile("INTERNAL_SECRET") ||
    "polyglot-migrate-only-secret-0123456789abcdef0123456789abcdef";
  const examObservationsEnabled =
    process.env.EXAM_OBSERVATIONS_ENABLED === "1" ||
    process.env.EXAM_OBSERVATIONS_ENABLED === "true";
  const directMigrationUrl = resolveMigrationDatabaseUrl(process.env);
  const db = await openDatabase({
    name: url ? service : `migrate-only-${service}`,
    ...(url ? { postgresUrl: url } : dataDir ? { dataDir: resolve(dataDir) } : {}),
    ...(url && directMigrationUrl && directMigrationUrl !== url
      ? { migrationPostgresUrl: directMigrationUrl }
      : {}),
    skipMigrations: false,
  });
  try {
    if (service === "identity") {
      const { createIdentityApp } = await importPlatformModule("apps/identity/app");
      const app = await createIdentityApp({ db, secret });
      await app.close();
    } else if (service === "learning") {
      const { createLearningApp } = await importPlatformModule("apps/learning/app");
      const app = await createLearningApp({
        db,
        secret,
        courseCheckpoints: { enabled: true },
        examObservations: { enabled: examObservationsEnabled },
        placement: { fourSkills: true },
        zeroStart: { enabled: true },
      });
      await app.close();
    } else if (service === "community") {
      const { createCommunityApp } = await importPlatformModule("apps/community/app");
      const app = await createCommunityApp({
        db,
        secret,
        examObservations: { enabled: examObservationsEnabled },
        media: { enabled: true },
      });
      await app.close();
    } else if (service === "tutor") {
      const { createTutorApp } = await importPlatformModule("apps/tutor/app");
      const { migrateTutorUserQuota } = await importPlatformModule("apps/tutor/tutor-provider");
      const app = await createTutorApp({ db, secret });
      await migrateTutorUserQuota(db);
      await app.close();
    }
    const migrations = (
      await db.query(
        "SELECT version, checksum, applied_at FROM schema_migrations ORDER BY applied_at ASC, version ASC",
      )
    ).rows.map((r) => ({
      version: r.version,
      checksum: r.checksum,
      appliedAt: new Date(r.applied_at).toISOString(),
    }));
    return {
      dbMode: db.mode,
      migrations,
    };
  } finally {
    await db.close();
  }
}

export async function runMigrationsCli(args = process.argv.slice(2)) {
  if (existsSync(".env")) loadEnvFile(".env");
  const migrateOnly = args.includes("--migrate-only");
  const applyMode = (migrateOnly || args.includes("--apply")) && !args.includes("--dry-run");
  const dryRun = args.includes("--dry-run") || (!applyMode && !args.includes("--verify"));
  const verifyOnly = args.includes("--verify");
  const showStatus = args.includes("--status") || verifyOnly;
  const dataDirArg = args.find((a) => a.startsWith("--data-dir="))?.slice("--data-dir=".length);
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
    const { url, envVar: envName, sourceEnv } = resolveServiceDatabaseUrl(service);
    if (applyMode) {
      const applied = await applyDomainMigrations(service, url, dataDirArg);
      report.push({
        service,
        envVar: envName,
        ...(sourceEnv && sourceEnv !== envName ? { sourceEnv } : {}),
        mode: "migrated",
        dbMode: applied.dbMode,
        configured: Boolean(url),
        appliedCount: applied.migrations.length,
        latestVersion: applied.migrations.at(-1)?.version ?? null,
        migrations: showStatus ? applied.migrations : [],
      });
      continue;
    }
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
        ...(sourceEnv && sourceEnv !== envName ? { sourceEnv } : {}),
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
    migrateOnly: applyMode,
    note: applyMode
      ? "Applied domain migrations cleanly without starting HTTP listeners."
      : "Service domain migrations run inside checksummed advisory-locked startup transactions; use --migrate-only/--apply to run migrations or --status with *_DATABASE_URL to inspect applied ledger entries.",
    services: report,
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const result = await runMigrationsCli();
  console.log(JSON.stringify(result, null, 2));
}
