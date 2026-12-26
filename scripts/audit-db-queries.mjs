import { pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { CONCURRENT_INDEX_GROUPS } from "./apply-indexes-concurrently.mjs";

const SAMPLE_PROBES = [
  {
    id: "identity-active-sessions",
    service: "identity",
    ddl: `
      CREATE TABLE sessions (
        id UUID PRIMARY KEY,
        user_id UUID NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        revoked_at TIMESTAMPTZ
      );
      CREATE INDEX sessions_active_user_idx ON sessions(user_id, expires_at DESC) WHERE revoked_at IS NULL;
    `,
    seed: `
      INSERT INTO sessions(id, user_id, expires_at)
      SELECT md5(g::text)::uuid, md5((g % 50)::text)::uuid, now() + interval '1 day'
      FROM generate_series(1, 200) AS g;
      ANALYZE sessions;
    `,
    expectedIndex: "sessions_active_user_idx",
    sql: "SELECT id FROM sessions WHERE user_id = '00000000-0000-0000-0000-000000000001'::uuid AND revoked_at IS NULL ORDER BY expires_at DESC LIMIT 20",
  },
  {
    id: "learning-due-srs-cards",
    service: "learning",
    ddl: `
      CREATE TABLE learning_srs_cards (
        user_id UUID NOT NULL,
        item_id TEXT NOT NULL,
        due_at TIMESTAMPTZ NOT NULL,
        state TEXT NOT NULL DEFAULT 'active',
        PRIMARY KEY (user_id, item_id)
      );
      CREATE INDEX learning_srs_cards_active_due_idx ON learning_srs_cards(user_id, due_at) WHERE state = 'active';
    `,
    seed: `
      INSERT INTO learning_srs_cards(user_id, item_id, due_at, state)
      SELECT md5((g % 40)::text)::uuid, 'item-' || g::text, now(), 'active'
      FROM generate_series(1, 300) AS g;
      ANALYZE learning_srs_cards;
    `,
    expectedIndex: "learning_srs_cards_active_due_idx",
    sql: "SELECT item_id FROM learning_srs_cards WHERE user_id = '00000000-0000-0000-0000-000000000001'::uuid AND state = 'active' ORDER BY due_at ASC LIMIT 50",
  },
  {
    id: "community-queued-tickets",
    service: "community",
    ddl: `
      CREATE TABLE queue_tickets (
        id UUID PRIMARY KEY,
        user_id UUID NOT NULL,
        state TEXT NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE INDEX queue_tickets_queued_expires ON queue_tickets(expires_at) WHERE state='queued';
    `,
    seed: `
      INSERT INTO queue_tickets(id, user_id, state, expires_at)
      SELECT md5(g::text)::uuid, md5((g % 100)::text)::uuid, 'queued', now() + interval '5 minutes'
      FROM generate_series(1, 200) AS g;
      ANALYZE queue_tickets;
    `,
    expectedIndex: "queue_tickets_queued_expires",
    sql: "SELECT id FROM queue_tickets WHERE state='queued' AND expires_at <= now() ORDER BY expires_at LIMIT 50",
  },
];

function extractPlanNodes(node, out = []) {
  if (!node || typeof node !== "object") return out;
  if (typeof node["Node Type"] === "string") {
    out.push({
      nodeType: node["Node Type"],
      indexName: node["Index Name"] ?? null,
    });
  }
  if (Array.isArray(node.Plans)) {
    for (const child of node.Plans) extractPlanNodes(child, out);
  }
  return out;
}

export async function runDbQueryAudit() {
  const errors = [];
  const plans = [];

  for (const probe of SAMPLE_PROBES) {
    const db = new PGlite();
    await db.waitReady;
    try {
      await db.exec(probe.ddl);
      await db.exec(probe.seed);
      await db.exec("SET enable_seqscan = off;");
      const idxRes = await db.query(
        "SELECT indexname FROM pg_indexes WHERE schemaname='public' AND indexname=$1",
        [probe.expectedIndex],
      );
      if (idxRes.rows.length !== 1) {
        errors.push(`MISSING_INDEX: ${probe.expectedIndex} on ${probe.id}`);
      }
      const inConcurrentGroup = (CONCURRENT_INDEX_GROUPS[probe.service] ?? []).some((stmt) =>
        stmt.includes(probe.expectedIndex),
      );
      if (!inConcurrentGroup) {
        errors.push(`UNSYNCHRONIZED_CONCURRENT_INDEX: ${probe.expectedIndex} missing in CONCURRENT_INDEX_GROUPS.${probe.service}`);
      }
      const explain = await db.query(`EXPLAIN (FORMAT JSON) ${probe.sql}`);
      const rootPlan = explain.rows[0]?.["QUERY PLAN"]?.[0]?.Plan;
      const nodes = extractPlanNodes(rootPlan);
      const usesExpectedIndex = nodes.some((n) => n.indexName === probe.expectedIndex);
      if (!usesExpectedIndex) {
        errors.push(`PLAN_NO_INDEX: ${probe.id} did not use ${probe.expectedIndex}: ${JSON.stringify(nodes)}`);
      }
      plans.push({
        id: probe.id,
        expectedIndex: probe.expectedIndex,
        usesExpectedIndex,
        nodes,
      });
    } finally {
      await db.close();
    }
  }

  const totalConcurrentIndexes = Object.values(CONCURRENT_INDEX_GROUPS).reduce(
    (sum, group) => sum + group.length,
    0,
  );

  return {
    ok: errors.length === 0,
    checkedAt: new Date().toISOString(),
    totalConcurrentIndexes,
    plans,
    errors,
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const report = await runDbQueryAudit();
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exitCode = 1;
}
