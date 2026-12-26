import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { openDatabase, type Database } from "../packages/runtime/database.js";
import { migrateIdempotencyStore } from "../packages/runtime/idempotency.js";
import { createObservationStore } from "../packages/runtime/observation-store.js";
import { createObservationReviewStore } from "../packages/runtime/observation-review.js";
import { migrateLeaderLeases } from "../packages/runtime/leader-election.js";
import { PostgresRateLimitStore } from "../packages/runtime/rate-limit.js";
import { migrateFeatureFlags } from "../packages/runtime/feature-flags.js";
import { migrateJobQueue } from "../packages/runtime/queue-pubsub-cron.js";
import { migrateOutboxStore } from "../packages/runtime/outbox-saga.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createCommunityApp } from "../apps/community/app.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { migrateTutorUserQuota } from "../apps/tutor/tutor-provider.js";

const ROOT = resolve(process.cwd());
const SECRET = "introspect-schema-secret-0123456789abcdef0123456789abcdef";
const TODAY = process.env.DOCS_VERIFIED_DATE || new Date().toISOString().slice(0, 10);

function walkTs(dir: string, list: string[] = []): string[] {
  if (!existsSync(dir)) return list;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkTs(full, list);
    else if (entry.name.endsWith(".ts")) list.push(full);
  }
  return list;
}

function mapTableSources(dir: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const file of walkTs(dir)) {
    const src = readFileSync(file, "utf8");
    const rel = relative(ROOT, file).replaceAll("\\", "/");
    for (const m of src.matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z0-9_."]+)/gi)) {
      const rawTbl = m[1];
      if (!rawTbl) continue;
      const tbl = rawTbl.replaceAll('"', "");
      if (/^(?:IF|NOT|EXISTS)$/i.test(tbl)) continue;
      if (!map.has(tbl)) map.set(tbl, rel);
    }
  }
  return map;
}

interface ColumnInfo {
  name: string;
  type: string;
  notNull: boolean;
  defaultVal: string | null;
}

interface ConstraintInfo {
  name: string;
  contype: string;
  definition: string;
}

interface IndexInfo {
  name: string;
  table: string;
  indexdef: string;
  isUnique: boolean;
  isPrimary: boolean;
  isConstraintBacked: boolean;
}

interface TriggerInfo {
  table: string;
  name: string;
  definition: string;
}

interface TableInfo {
  name: string;
  sourceFile: string;
  columns: ColumnInfo[];
  constraints: ConstraintInfo[];
  indexes: IndexInfo[];
  triggers: TriggerInfo[];
}

function parseIndexDef(indexdef: string): { method: string; expr: string; whereClause: string } {
  const m = indexdef.match(/USING\s+(\w+)\s+\((.+)\)(?:\s+WHERE\s+(.+))?$/i);
  if (!m || !m[1]) return { method: "BTREE", expr: indexdef, whereClause: "—" };
  const method = m[1].toUpperCase();
  const rest = indexdef.slice(indexdef.toUpperCase().indexOf(`USING ${method}`) + `USING ${method}`.length).trim();
  // Balanced paren extraction for key expressions
  let depth = 0;
  let exprEnd = -1;
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === "(") depth++;
    else if (rest[i] === ")") {
      depth--;
      if (depth === 0) {
        exprEnd = i;
        break;
      }
    }
  }
  if (exprEnd === -1) return { method, expr: rest, whereClause: "—" };
  const expr = rest.slice(1, exprEnd).trim();
  const tail = rest.slice(exprEnd + 1).trim();
  const whereMatch = tail.match(/\bWHERE\s+(.+)$/i);
  const includeMatch = tail.match(/\bINCLUDE\s*\(([^)]+)\)/i);
  const fullExpr = includeMatch ? `${expr} INCLUDE (${includeMatch[1]})` : expr;
  return {
    method,
    expr: fullExpr,
    whereClause: whereMatch?.[1] ? whereMatch[1].trim() : "—",
  };
}

async function introspectDb(
  db: Database,
  sourceMap: Map<string, string>,
  excludeTables: Set<string> = new Set(),
): Promise<TableInfo[]> {
  const tblRows = await db.query<{ tablename: string }>(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename ASC`,
  );

  const tables: TableInfo[] = [];
  for (const { tablename } of tblRows.rows) {
    if (excludeTables.has(tablename)) continue;

    const cols = await db.query<{
      attname: string;
      atttype: string;
      attnotnull: boolean;
      defval: string | null;
    }>(
      `SELECT
         a.attname,
         pg_catalog.format_type(a.atttypid, a.atttypmod) AS atttype,
         a.attnotnull,
         pg_catalog.pg_get_expr(d.adbin, d.adrelid) AS defval
       FROM pg_catalog.pg_attribute a
       JOIN pg_catalog.pg_class c ON c.oid = a.attrelid
       JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
       LEFT JOIN pg_catalog.pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
       WHERE n.nspname = 'public'
         AND c.relname = $1
         AND a.attnum > 0
         AND NOT a.attisdropped
       ORDER BY a.attnum ASC`,
      [tablename],
    );

    const cons = await db.query<{
      conname: string;
      contype: string;
      condef: string;
    }>(
      `SELECT
         con.conname,
         con.contype::text AS contype,
         pg_catalog.pg_get_constraintdef(con.oid, true) AS condef
       FROM pg_catalog.pg_constraint con
       JOIN pg_catalog.pg_class c ON c.oid = con.conrelid
       JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public' AND c.relname = $1 AND con.contype <> 'n'
       ORDER BY con.contype ASC, con.conname ASC`,
      [tablename],
    );

    const idxs = await db.query<{
      indexname: string;
      indexdef: string;
      indisunique: boolean;
      indisprimary: boolean;
    }>(
      `SELECT
         ci.relname AS indexname,
         pg_catalog.pg_get_indexdef(i.indexrelid) AS indexdef,
         i.indisunique,
         i.indisprimary
       FROM pg_catalog.pg_index i
       JOIN pg_catalog.pg_class ct ON ct.oid = i.indrelid
       JOIN pg_catalog.pg_class ci ON ci.oid = i.indexrelid
       JOIN pg_catalog.pg_namespace n ON n.oid = ct.relnamespace
       WHERE n.nspname = 'public' AND ct.relname = $1
       ORDER BY ci.relname ASC`,
      [tablename],
    );

    const trgs = await db.query<{
      tgname: string;
      tgdef: string;
    }>(
      `SELECT
         t.tgname,
         pg_catalog.pg_get_triggerdef(t.oid, true) AS tgdef
       FROM pg_catalog.pg_trigger t
       JOIN pg_catalog.pg_class c ON c.oid = t.tgrelid
       JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public' AND c.relname = $1 AND NOT t.tgisinternal
       ORDER BY t.tgname ASC`,
      [tablename],
    );

    const conNames = new Set(cons.rows.map((c) => c.conname));
    tables.push({
      name: tablename,
      sourceFile: sourceMap.get(tablename) ?? "unknown",
      columns: cols.rows.map((r) => ({
        name: r.attname,
        type: r.atttype,
        notNull: r.attnotnull,
        defaultVal: r.defval,
      })),
      constraints: cons.rows.map((r) => ({
        name: r.conname,
        contype: r.contype,
        definition: r.condef,
      })),
      indexes: idxs.rows.map((r) => ({
        name: r.indexname,
        table: tablename,
        indexdef: r.indexdef,
        isUnique: r.indisunique,
        isPrimary: r.indisprimary,
        isConstraintBacked: r.indisprimary || conNames.has(r.indexname),
      })),
      triggers: trgs.rows.map((r) => ({
        table: tablename,
        name: r.tgname,
        definition: r.tgdef,
      })),
    });
  }

  return tables;
}

function escapeCell(s: string): string {
  return s.replaceAll("|", "\\|").replaceAll("\r", "").replaceAll("\n", " ");
}

function shortenType(t: string): string {
  return t
    .replace("timestamp with time zone", "TIMESTAMPTZ")
    .replace("double precision", "DOUBLE PRECISION")
    .replace("boolean", "BOOLEAN")
    .replace("integer", "INTEGER")
    .replace("bigint", "BIGINT")
    .replace("smallint", "SMALLINT")
    .replace("text", "TEXT")
    .replace("uuid", "UUID")
    .replace("jsonb", "JSONB")
    .replace("date", "DATE");
}

const TABLE_LIFECYCLE: Record<string, string> = {
  learner_pets: "Legacy",
  review_items: "Legacy",
  learner_timezones: "Legacy Cache",
  exam_observation_subjects: "Feature-gated",
  exam_observation_epochs: "Feature-gated",
  exam_observation_events: "Feature-gated",
  exam_observation_retained_summaries: "Feature-gated",
  exam_observation_reviews: "Feature-gated",
  exam_observation_review_actions: "Feature-gated",
  runtime_feature_flags: "Opt-in",
  rate_limit_buckets: "Unwired",
  leader_leases: "Unwired",
  runtime_jobs: "Unwired",
  transactional_outbox: "Unwired",
};

function renderDomainSchemaMd(domain: string, title: string, tables: TableInfo[]): string {
  const nonConIndexes = tables.flatMap((t) => t.indexes.filter((i) => !i.isConstraintBacked));
  const triggers = tables.flatMap((t) => t.triggers);
  const lines: string[] = [
    "---",
    "status: active",
    "owner: architecture",
    `last_verified: ${TODAY}`,
    "---",
    "",
    `# Physical Schema — Domain \`${domain}\` (${tables.length} bảng)`,
    "",
    `> **Sinh tự động 100% từ PostgreSQL/PGlite catalog** (\`pg_attribute\`, \`pg_constraint\`, \`pg_index\`, \`pg_trigger\`) qua \`npx tsx scripts/introspect-schema.ts --write-docs\`. Không sửa tay các bảng bên dưới.`,
    "",
    `- **Phạm vi:** ${title}`,
    `- **Tổng số bảng:** ${tables.length} | **Non-constraint Index:** ${nonConIndexes.length} | **Trigger:** ${triggers.length}`,
    `- **Quay lại:** [Tổng quan Kiến trúc Dữ liệu](../overview.md) | [Cổng Data Model](../../data-model.md)`,
    "",
    "## 1. Data Dictionary (Cột & Ràng buộc thực tế từ DDL)",
    "",
  ];

  for (const t of tables) {
    const lifecycle = TABLE_LIFECYCLE[t.name] ?? "Active";
    lines.push(`### \`${t.name}\``);
    lines.push("");
    lines.push(`- **Trạng thái:** ${lifecycle} | **Nguồn SQL:** \`${t.sourceFile}\``);
    lines.push("");
    lines.push("| Cột | Kiểu | Null | Mặc định |");
    lines.push("|---|---|---|---|");
    for (const c of t.columns) {
      const defDisplay = c.defaultVal ? `\`${escapeCell(c.defaultVal)}\`` : "—";
      lines.push(`| \`${c.name}\` | \`${shortenType(c.type)}\` | ${c.notNull ? "NOT NULL" : "NULL"} | ${defDisplay} |`);
    }
    if (t.constraints.length > 0) {
      const conParts = t.constraints.map((c) => `\`${escapeCell(c.definition)}\``);
      lines.push("");
      lines.push(`- **Ràng buộc:** ${conParts.join("; ")}`);
    }
    lines.push("");
  }

  lines.push("");
  lines.push(`## 2. Danh mục Index (${nonConIndexes.length} non-constraint indexes — giữ nguyên biểu thức & \`WHERE\`)`);
  lines.push("");
  if (nonConIndexes.length === 0) {
    lines.push("Không có non-constraint index riêng ngoài PK/UNIQUE tự động.");
  } else {
    lines.push("| Bảng | Tên Index | Kiểu | Biểu thức cột | Điều kiện lọc (`WHERE`) |");
    lines.push("|---|---|---|---|---|");
    for (const idx of nonConIndexes) {
      const parsed = parseIndexDef(idx.indexdef);
      const kind = idx.isUnique ? `UNIQUE ${parsed.method}` : parsed.method;
      const whereDisplay = parsed.whereClause === "—" ? "—" : `\`${escapeCell(parsed.whereClause)}\``;
      lines.push(
        `| \`${idx.table}\` | \`${idx.name}\` | ${kind} | \`${escapeCell(parsed.expr)}\` | ${whereDisplay} |`,
      );
    }
  }

  lines.push("");
  lines.push(`## 3. Triggers PostgreSQL (${triggers.length})`);
  lines.push("");
  if (triggers.length === 0) {
    lines.push("Không có trigger PL/pgSQL trong domain này.");
  } else {
    lines.push("| Bảng | Tên Trigger | Định nghĩa thực tế (`pg_get_triggerdef`) |");
    lines.push("|---|---|---|");
    for (const trg of triggers) {
      lines.push(`| \`${trg.table}\` | \`${trg.name}\` | \`${escapeCell(trg.definition)}\` |`);
    }
  }

  const fkEdges: string[] = [];
  const seenEdges = new Set<string>();
  for (const t of tables) {
    for (const con of t.constraints) {
      if (con.contype !== "f") continue;
      const m = con.definition.match(/REFERENCES\s+([a-zA-Z0-9_]+)\s*\(/i);
      if (!m || !m[1]) continue;
      const edge = `  ${m[1]} --> ${t.name}`;
      if (!seenEdges.has(edge)) {
        seenEdges.add(edge);
        fkEdges.push(edge);
      }
    }
  }
  lines.push("");
  lines.push(`## 4. Biểu đồ phụ thuộc Khóa ngoại (Physical FK Graph — ${fkEdges.length} cạnh)`);
  lines.push("");
  if (fkEdges.length === 0) {
    lines.push("Không có ràng buộc khóa ngoại (`FOREIGN KEY`) nội miền trong domain này.");
  } else {
    lines.push("Mũi tên `cha --> con` thể hiện bảng cha phải tồn tại trước khi chèn bảng con, và khi xóa phải xóa bảng con trước bảng cha.");
    lines.push("");
    lines.push("```mermaid");
    lines.push("flowchart LR");
    for (const edge of fkEdges.sort()) {
      lines.push(edge);
    }
    lines.push("```");
  }
  lines.push("");
  return lines.join("\n");
}

async function main() {
  const writeDocs = process.argv.includes("--write-docs");
  const checkDocs = process.argv.includes("--check");
  const runtimeSourceMap = mapTableSources(join(ROOT, "packages", "runtime"));
  const runtimeTablesSet = new Set<string>();

  // 1. Runtime DB
  const runtimeDb = await openDatabase({ name: "introspect-runtime" });
  await migrateIdempotencyStore(runtimeDb);
  const obsStore = await createObservationStore(runtimeDb, {
    migrationVersion: "introspect-obs",
    loadSubject: async () => {
      throw new Error("unused");
    },
  });
  await createObservationReviewStore(runtimeDb, {
    migrationVersion: "introspect-obs-review",
    observations: obsStore,
  });
  await migrateLeaderLeases(runtimeDb);
  const rlStore = new PostgresRateLimitStore(runtimeDb);
  await rlStore.migrate();
  await migrateFeatureFlags(runtimeDb);
  await migrateJobQueue(runtimeDb);
  await migrateOutboxStore(runtimeDb);
  const runtimeTables = await introspectDb(runtimeDb, runtimeSourceMap);
  for (const t of runtimeTables) runtimeTablesSet.add(t.name);
  await runtimeDb.close();

  // 2. Identity DB
  const idDb = await openDatabase({ name: "introspect-identity" });
  const idApp = await createIdentityApp({ db: idDb, secret: SECRET });
  const idTables = await introspectDb(idDb, mapTableSources(join(ROOT, "apps", "identity")), runtimeTablesSet);
  await idApp.close();
  await idDb.close();

  // 3. Learning DB (including conditional placement pronunciation usage table)
  const learnDb = await openDatabase({ name: "introspect-learning" });
  const learnApp = await createLearningApp({
    db: learnDb,
    secret: SECRET,
    courseCheckpoints: { enabled: true },
    examObservations: { enabled: true },
    placement: { fourSkills: true },
    zeroStart: { enabled: true },
  });
  await learnDb.migrate(
    "learning-placement-pron-introspect",
    "CREATE TABLE IF NOT EXISTS learning_placement_pronunciation_usage(day DATE PRIMARY KEY,seconds BIGINT NOT NULL CHECK(seconds>0));",
  );
  const learnTables = await introspectDb(learnDb, mapTableSources(join(ROOT, "apps", "learning")), runtimeTablesSet);
  await learnApp.close();
  await learnDb.close();

  // 4. Community DB
  const commDb = await openDatabase({ name: "introspect-community" });
  const commApp = await createCommunityApp({
    db: commDb,
    secret: SECRET,
    examObservations: { enabled: true },
    media: { enabled: true },
  });
  const commTables = await introspectDb(commDb, mapTableSources(join(ROOT, "apps", "community")), runtimeTablesSet);
  await commApp.close();
  await commDb.close();

  // 5. Tutor DB (including conditional remote provider usage tables)
  const tutorDb = await openDatabase({ name: "introspect-tutor" });
  const tutorApp = await createTutorApp({ db: tutorDb, secret: SECRET });
  await migrateTutorUserQuota(tutorDb);
  await tutorDb.migrate(
    "tutor-provider-usage-introspect",
    `CREATE TABLE IF NOT EXISTS tutor_ai_daily_usage(day DATE PRIMARY KEY,requests BIGINT NOT NULL CHECK(requests>0));
     CREATE TABLE IF NOT EXISTS tutor_caption_usage(feature TEXT NOT NULL CHECK(feature IN ('speech','translation')),day DATE NOT NULL,units BIGINT NOT NULL CHECK(units>0),PRIMARY KEY(feature,day));
     CREATE TABLE IF NOT EXISTS tutor_pronunciation_usage(day DATE PRIMARY KEY,seconds BIGINT NOT NULL CHECK(seconds>0));
     CREATE TABLE IF NOT EXISTS tutor_speaking_usage(day DATE PRIMARY KEY,seconds BIGINT NOT NULL CHECK(seconds>0));`,
  );
  const tutorTables = await introspectDb(tutorDb, mapTableSources(join(ROOT, "apps", "tutor")), runtimeTablesSet);
  await tutorApp.close();
  await tutorDb.close();

  const domains: Record<string, { title: string; tables: TableInfo[] }> = {
    identity: { title: "Tài khoản, phiên, refresh token family, OAuth, audit và góp ý sản phẩm", tables: idTables },
    learning: { title: "Giáo trình, học tập, FSRS-5, Mistake Clinic, Placement, Checkpoint, Mock Exam, Recommender, Vault, Pet", tables: learnTables },
    community: { title: "Ghép đôi 1:1, phòng chat, chống churn, an toàn/moderation, xếp hạng, WebRTC Media & ghi hình", tables: commTables },
    tutor: { title: "Hội thoại trợ lý AI, lịch sử, thư viện cá nhân, luyện nói/phát âm và hạn mức sử dụng hằng ngày", tables: tutorTables },
    runtime: { title: "13 bảng hạ tầng dùng chung từ `packages/runtime/` (migrations, idempotency, exam observation, opt-in HA/outbox/jobs)", tables: runtimeTables },
  };

  mkdirSync(join(ROOT, ".tmp"), { recursive: true });
  writeFileSync(
    join(ROOT, ".tmp", "schema-introspection.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), domains }, null, 2),
    "utf8",
  );

  const outDir = join(ROOT, "docs", "architecture", "data", "schema");
  const normalizeForCheck = (s: string) =>
    s.replace(/\r\n/g, "\n").replace(/^last_verified:\s*.+$/m, "last_verified: <ignored>").trimEnd();

  if (writeDocs) {
    mkdirSync(outDir, { recursive: true });
    for (const [domain, info] of Object.entries(domains)) {
      const md = renderDomainSchemaMd(domain, info.title, info.tables);
      writeFileSync(join(outDir, `${domain}.md`), md, "utf8");
    }
  }

  const driftedDomains: string[] = [];
  if (checkDocs) {
    for (const [domain, info] of Object.entries(domains)) {
      const targetPath = join(outDir, `${domain}.md`);
      const expected = normalizeForCheck(renderDomainSchemaMd(domain, info.title, info.tables));
      if (!existsSync(targetPath)) {
        driftedDomains.push(`${domain} (missing)`);
        continue;
      }
      const actual = normalizeForCheck(readFileSync(targetPath, "utf8"));
      if (actual !== expected) {
        driftedDomains.push(domain);
      }
    }
  }

  // Detect exact duplicate non-constraint indexes (same table, same expr, same WHERE, same uniqueness)
  const dupIndexes: Array<{ domain: string; table: string; a: string; b: string; expr: string; where: string }> = [];
  for (const [domain, info] of Object.entries(domains)) {
    for (const t of info.tables) {
      const seen = new Map<string, string>();
      for (const idx of t.indexes.filter((i) => !i.isConstraintBacked)) {
        const parsed = parseIndexDef(idx.indexdef);
        const sig = `${idx.isUnique}|${parsed.method}|${parsed.expr.replace(/\s+/g, " ")}|${parsed.whereClause.replace(/\s+/g, " ")}`;
        if (seen.has(sig)) {
          dupIndexes.push({
            domain,
            table: t.name,
            a: seen.get(sig)!,
            b: idx.name,
            expr: parsed.expr,
            where: parsed.whereClause,
          });
        } else {
          seen.set(sig, idx.name);
        }
      }
    }
  }

  const allJsonb = Object.entries(domains).flatMap(([domain, info]) =>
    info.tables.flatMap((t) =>
      t.columns
        .filter((c) => c.type === "jsonb" || c.type === "json")
        .map((c) => ({ domain, table: t.name, column: c.name, sourceFile: t.sourceFile, notNull: c.notNull, defaultVal: c.defaultVal })),
    ),
  );

  const summary = {
    writeDocs,
    checkDocs,
    driftedDomains,
    counts: Object.fromEntries(
      Object.entries(domains).map(([k, v]) => [
        k,
        {
          tables: v.tables.length,
          jsonbCols: v.tables.reduce((acc, t) => acc + t.columns.filter((c) => c.type === "jsonb" || c.type === "json").length, 0),
          nonConstraintIndexes: v.tables.reduce((acc, t) => acc + t.indexes.filter((i) => !i.isConstraintBacked).length, 0),
          triggers: v.tables.reduce((acc, t) => acc + t.triggers.length, 0),
        },
      ]),
    ),
    totalTables: Object.values(domains).reduce((a, v) => a + v.tables.length, 0),
    totalJsonb: allJsonb.length,
    duplicateIndexes: dupIndexes,
  };

  console.log(JSON.stringify(summary, null, 2));
  if (checkDocs && driftedDomains.length > 0) {
    console.error(`SCHEMA_DOCS_DRIFT: Run 'npx tsx scripts/introspect-schema.ts --write-docs'. Drifted: ${driftedDomains.join(", ")}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
