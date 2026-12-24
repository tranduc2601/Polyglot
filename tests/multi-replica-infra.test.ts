import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { buildPgPoolConfig } from "../packages/runtime/database.js";

interface DbPoolEntry {
  name: string;
  poolSize: number;
  reservePoolSize: number;
}

interface ParsedPgBouncerIni {
  databases: Record<string, DbPoolEntry>;
  pgbouncer: Record<string, string>;
}

function parsePgBouncerIni(raw: string): ParsedPgBouncerIni {
  const databases: Record<string, DbPoolEntry> = {};
  const pgbouncer: Record<string, string> = {};
  let section = "";
  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith(";") || line.startsWith("#")) continue;
    const secMatch = /^\[([^\]]+)\]$/.exec(line);
    if (secMatch) {
      section = secMatch[1]!.trim().toLowerCase();
      continue;
    }
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim();
    if (section === "pgbouncer") {
      pgbouncer[key] = val;
    } else if (section === "databases") {
      const poolMatch = /\bpool_size=(\d+)/.exec(val);
      const reserveMatch = /\breserve_pool_size=(\d+)/.exec(val);
      databases[key] = {
        name: key,
        poolSize: poolMatch ? Number(poolMatch[1]) : 0,
        reservePoolSize: reserveMatch ? Number(reserveMatch[1]) : 0,
      };
    }
  }
  return { databases, pgbouncer };
}

function parseHelmServiceBlocks(yamlText: string): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  const lines = yamlText.split(/\r?\n/);
  let inServices = false;
  let currentSvc = "";
  for (const line of lines) {
    if (/^services:\s*$/.test(line)) {
      inServices = true;
      currentSvc = "";
      continue;
    }
    if (inServices && /^\S/.test(line) && line.trim().length > 0) {
      inServices = false;
      currentSvc = "";
      continue;
    }
    if (!inServices) continue;
    const svcMatch = /^  ([a-z0-9_-]+):\s*$/.exec(line);
    if (svcMatch) {
      currentSvc = svcMatch[1]!;
      out[currentSvc] = {};
      continue;
    }
    if (currentSvc) {
      const kvMatch = /^    ([A-Za-z0-9_-]+):\s*(.+?)\s*$/.exec(line);
      if (kvMatch) {
        out[currentSvc]![kvMatch[1]!] = kvMatch[2]!.replace(/^["']|["']$/g, "");
      }
    }
  }
  return out;
}

function parseTopLevelSection(yamlText: string, sectionName: string): Record<string, string> {
  const out: Record<string, string> = {};
  const lines = yamlText.split(/\r?\n/);
  let inside = false;
  const headerRe = new RegExp(`^${sectionName}:\\s*$`);
  for (const line of lines) {
    if (headerRe.test(line)) {
      inside = true;
      continue;
    }
    if (inside && /^\S/.test(line) && line.trim().length > 0) {
      break;
    }
    if (!inside) continue;
    const kvMatch = /^  ([A-Za-z0-9_-]+):\s*(.+?)\s*$/.exec(line);
    if (kvMatch) {
      out[kvMatch[1]!] = kvMatch[2]!.replace(/^["']|["']$/g, "");
    }
  }
  return out;
}

test("PgBouncer uses transaction mode, scram-sha-256, and max_prepared_statements = 0", async () => {
  const raw = await readFile(resolve("infra/pgbouncer.ini"), "utf8");
  const parsed = parsePgBouncerIni(raw);
  assert.equal(parsed.pgbouncer.pool_mode, "transaction");
  assert.equal(parsed.pgbouncer.auth_type, "scram-sha-256");
  assert.equal(Number(parsed.pgbouncer.max_prepared_statements), 0);
  assert.equal(Number(parsed.pgbouncer.listen_port), 6432);
  assert.equal(Number(parsed.pgbouncer.max_client_conn), 600);
});

test("Connection math: HPA max + surge <= max_client_conn and PgBouncer pool+reserve <= 130 < max_connections", async () => {
  const [iniRaw, composeRaw, valuesRaw, valuesProdRaw] = await Promise.all([
    readFile(resolve("infra/pgbouncer.ini"), "utf8"),
    readFile(resolve("infra/compose.yaml"), "utf8"),
    readFile(resolve("infra/helm/polyglot/values.yaml"), "utf8"),
    readFile(resolve("infra/helm/polyglot/values-prod.yaml"), "utf8"),
  ]);

  const parsedIni = parsePgBouncerIni(iniRaw);
  const maxClientConn = Number(parsedIni.pgbouncer.max_client_conn);
  const baseServices = parseHelmServiceBlocks(valuesRaw);
  const prodServices = parseHelmServiceBlocks(valuesProdRaw);

  const dbServices = ["identity", "learning", "community", "tutor"] as const;
  let totalPoolSize = 0;
  let totalReserveSize = 0;
  let totalHpaClients = 0;
  let totalSurgeClients = 0;

  for (const svc of dbServices) {
    const dbCfg = parsedIni.databases[svc];
    assert.ok(dbCfg, `Missing [databases] entry for ${svc}`);
    assert.ok(dbCfg.poolSize > 0, `pool_size must be positive for ${svc}`);
    assert.ok(dbCfg.reservePoolSize > 0, `reserve_pool_size must be positive for ${svc}`);
    totalPoolSize += dbCfg.poolSize;
    totalReserveSize += dbCfg.reservePoolSize;

    const dbPoolMax = Number(baseServices[svc]?.dbPoolMax);
    const prodMaxReplicas = Number(prodServices[svc]?.maxReplicas ?? baseServices[svc]?.maxReplicas);
    assert.ok(Number.isSafeInteger(dbPoolMax) && dbPoolMax > 0, `Invalid dbPoolMax for ${svc}`);
    assert.ok(Number.isSafeInteger(prodMaxReplicas) && prodMaxReplicas > 0, `Invalid maxReplicas for ${svc}`);

    totalHpaClients += prodMaxReplicas * dbPoolMax;
    totalSurgeClients += (prodMaxReplicas + 1) * dbPoolMax;
  }

  assert.equal(totalHpaClients, 284);
  assert.equal(totalSurgeClients, 316);
  assert.ok(
    totalHpaClients <= maxClientConn,
    `HPA max client connections (${totalHpaClients}) exceed max_client_conn (${maxClientConn})`,
  );
  assert.ok(
    totalSurgeClients <= maxClientConn,
    `Rolling surge client connections (${totalSurgeClients}) exceed max_client_conn (${maxClientConn})`,
  );

  const maxConnMatch = /max_connections=(\d+)/.exec(composeRaw);
  assert.ok(maxConnMatch, "infra/compose.yaml must configure max_connections");
  const pgMaxConnections = Number(maxConnMatch[1]);
  assert.equal(pgMaxConnections, 150);

  const peakServerConns = totalPoolSize + totalReserveSize;
  assert.equal(totalPoolSize, 100);
  assert.equal(totalReserveSize, 25);
  assert.equal(peakServerConns, 125);
  assert.ok(peakServerConns <= 130, `Peak server conns (${peakServerConns}) must be <= 130`);
  assert.ok(
    peakServerConns < pgMaxConnections,
    `Peak server conns (${peakServerConns}) must be < PG max_connections (${pgMaxConnections})`,
  );
});

test("ignore_startup_parameters covers every PG startup GUC in buildPgPoolConfig() and init-databases.sh enforces role timeouts", async () => {
  const [iniRaw, dbTsRaw, initShRaw] = await Promise.all([
    readFile(resolve("infra/pgbouncer.ini"), "utf8"),
    readFile(resolve("packages/runtime/database.ts"), "utf8"),
    readFile(resolve("infra/init-databases.sh"), "utf8"),
  ]);

  const parsedIni = parsePgBouncerIni(iniRaw);
  const ignored = new Set(
    (parsedIni.pgbouncer.ignore_startup_parameters ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  );

  const schemeSep = String.fromCharCode(58, 47, 47);
  const sampleConfig = buildPgPoolConfig({
    name: "learning",
    postgresUrl: `postgresql${schemeSep}learning:secret@pgbouncer:6432/learning`,
    env: {},
  });

  const pgStartupGucs = [
    "statement_timeout",
    "lock_timeout",
    "idle_in_transaction_session_timeout",
    "application_name",
  ] as const;

  const fnStart = dbTsRaw.indexOf("export function buildPgPoolConfig");
  const fnEnd = dbTsRaw.indexOf("export async function verifyAppliedMigrations", fnStart);
  assert.ok(fnStart >= 0 && fnEnd > fnStart, "buildPgPoolConfig source range not found");
  const fnBody = dbTsRaw.slice(fnStart, fnEnd);

  for (const guc of pgStartupGucs) {
    assert.ok(guc in sampleConfig, `buildPgPoolConfig() missing expected startup GUC ${guc}`);
    assert.ok(fnBody.includes(`${guc}:`), `database.ts buildPgPoolConfig() missing ${guc}`);
    assert.ok(
      ignored.has(guc),
      `pgbouncer.ini ignore_startup_parameters missing startup GUC ${guc}`,
    );
  }
  assert.ok(ignored.has("extra_float_digits"));

  for (const role of ["identity", "learning", "community", "tutor"]) {
    assert.ok(
      initShRaw.includes(`ALTER ROLE ${role} SET statement_timeout = '10s';`),
      `init-databases.sh missing statement_timeout for ${role}`,
    );
    assert.ok(
      initShRaw.includes(`ALTER ROLE ${role} SET lock_timeout = '5s';`),
      `init-databases.sh missing lock_timeout for ${role}`,
    );
    assert.ok(
      initShRaw.includes(`ALTER ROLE ${role} SET idle_in_transaction_session_timeout = '15s';`),
      `init-databases.sh missing idle_in_transaction_session_timeout for ${role}`,
    );
  }
});

test("compose.app.yaml and Helm manifests wire Valkey, PgBouncer, pool limits, and NetworkPolicy ports", async () => {
  const [composeAppRaw, valuesRaw, valuesProdRaw, workloadsRaw, pgbouncerTplRaw] = await Promise.all([
    readFile(resolve("infra/compose.app.yaml"), "utf8"),
    readFile(resolve("infra/helm/polyglot/values.yaml"), "utf8"),
    readFile(resolve("infra/helm/polyglot/values-prod.yaml"), "utf8"),
    readFile(resolve("infra/helm/polyglot/templates/workloads.yaml"), "utf8"),
    readFile(resolve("infra/helm/polyglot/templates/pgbouncer.yaml"), "utf8"),
  ]);

  assert.ok(composeAppRaw.includes("valkey/valkey:8-alpine"));
  assert.ok(composeAppRaw.includes("--maxmemory"));
  assert.ok(composeAppRaw.includes("128mb"));
  assert.ok(composeAppRaw.includes("allkeys-lru"));
  assert.ok(composeAppRaw.includes("edoburu/pgbouncer:v1.23.1-p0"));
  assert.ok(composeAppRaw.includes("REDIS_URL:"));
  assert.ok(composeAppRaw.includes("CACHE_BACKEND:"));
  assert.ok(composeAppRaw.includes("IDENTITY_DB_POOL_MAX:-8"));
  assert.ok(composeAppRaw.includes("IDENTITY_MAX_IN_FLIGHT:-96"));
  assert.ok(composeAppRaw.includes("LEARNING_DB_POOL_MAX:-10"));
  assert.ok(composeAppRaw.includes("LEARNING_MAX_IN_FLIGHT:-128"));
  assert.ok(composeAppRaw.includes("COMMUNITY_DB_POOL_MAX:-8"));
  assert.ok(composeAppRaw.includes("COMMUNITY_MAX_IN_FLIGHT:-256"));
  assert.ok(composeAppRaw.includes("TUTOR_DB_POOL_MAX:-6"));
  assert.ok(composeAppRaw.includes("TUTOR_MAX_IN_FLIGHT:-64"));
  assert.ok(composeAppRaw.includes("GATEWAY_MAX_IN_FLIGHT:-256"));

  const redisSection = parseTopLevelSection(valuesRaw, "redis");
  const pgBouncerSection = parseTopLevelSection(valuesRaw, "pgbouncer");
  const helmServices = parseHelmServiceBlocks(valuesRaw);
  const prodHelmServices = parseHelmServiceBlocks(valuesProdRaw);

  assert.ok(redisSection.existingSecret);
  assert.equal(pgBouncerSection.enabled, "true");
  assert.equal(Number(pgBouncerSection.replicas), 2);
  assert.equal(Number(helmServices.gateway?.maxInFlight), 256);
  assert.equal(helmServices.gateway?.dbPoolMax, undefined);
  assert.equal(helmServices.learning?.internalCorpusEnabled, "true");
  assert.equal(prodHelmServices.learning?.internalCorpusEnabled, "false");
  assert.ok(workloadsRaw.includes("POLYGLOT_INTERNAL_CORPUS_ENABLED"));
  assert.ok(workloadsRaw.includes('hasKey $svc "internalCorpusEnabled"'));

  for (const token of ["DB_POOL_MAX", "MAX_IN_FLIGHT", "CACHE_BACKEND", "REDIS_URL", "port: 6432", "port: 6379"]) {
    assert.ok(workloadsRaw.includes(token), `workloads.yaml missing ${token}`);
  }
  for (const token of [
    "kind: Deployment",
    "kind: PodDisruptionBudget",
    "kind: Service",
    "readOnlyRootFilesystem: true",
    "runAsNonRoot: true",
    "6432",
  ]) {
    assert.ok(pgbouncerTplRaw.includes(token), `pgbouncer.yaml missing ${token}`);
  }
});
