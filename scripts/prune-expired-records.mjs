import pg from "pg";

const { Pool } = pg;

export const RETENTION_POLICIES = {
  identity: [
    {
      name: "expired_refresh_tokens",
      table: "refresh_tokens",
      countSql:
        "SELECT count(*)::int AS n FROM refresh_tokens WHERE family_id IN (SELECT id FROM refresh_token_families WHERE session_id IN (SELECT id FROM sessions WHERE (expires_at < now() - interval '30 days') OR (revoked_at IS NOT NULL AND revoked_at < now() - interval '30 days')))",
      deleteSql:
        "DELETE FROM refresh_tokens WHERE id IN (SELECT id FROM refresh_tokens WHERE family_id IN (SELECT id FROM refresh_token_families WHERE session_id IN (SELECT id FROM sessions WHERE (expires_at < now() - interval '30 days') OR (revoked_at IS NOT NULL AND revoked_at < now() - interval '30 days'))) LIMIT $1)",
    },
    {
      name: "expired_refresh_token_families",
      table: "refresh_token_families",
      countSql:
        "SELECT count(*)::int AS n FROM refresh_token_families f WHERE f.session_id IN (SELECT id FROM sessions WHERE (expires_at < now() - interval '30 days') OR (revoked_at IS NOT NULL AND revoked_at < now() - interval '30 days')) AND NOT EXISTS (SELECT 1 FROM refresh_tokens rt WHERE rt.family_id = f.id)",
      deleteSql:
        "DELETE FROM refresh_token_families WHERE id IN (SELECT f.id FROM refresh_token_families f WHERE f.session_id IN (SELECT id FROM sessions WHERE (expires_at < now() - interval '30 days') OR (revoked_at IS NOT NULL AND revoked_at < now() - interval '30 days')) AND NOT EXISTS (SELECT 1 FROM refresh_tokens rt WHERE rt.family_id = f.id) LIMIT $1)",
    },
    {
      name: "expired_sessions",
      table: "sessions",
      countSql:
        "SELECT count(*)::int AS n FROM sessions s WHERE ((s.expires_at < now() - interval '30 days') OR (s.revoked_at IS NOT NULL AND s.revoked_at < now() - interval '30 days')) AND NOT EXISTS (SELECT 1 FROM refresh_token_families f WHERE f.session_id = s.id)",
      deleteSql:
        "DELETE FROM sessions WHERE id IN (SELECT s.id FROM sessions s WHERE ((s.expires_at < now() - interval '30 days') OR (s.revoked_at IS NOT NULL AND s.revoked_at < now() - interval '30 days')) AND NOT EXISTS (SELECT 1 FROM refresh_token_families f WHERE f.session_id = s.id) LIMIT $1)",
    },
    {
      name: "stale_auth_limits",
      table: "auth_limits",
      countSql:
        "SELECT count(*)::int AS n FROM auth_limits WHERE window_start < now() - interval '7 days'",
      deleteSql:
        "DELETE FROM auth_limits WHERE key IN (SELECT key FROM auth_limits WHERE window_start < now() - interval '7 days' LIMIT $1)",
    },
  ],
  learning: [
    {
      name: "old_srs_commands",
      table: "learning_srs_commands",
      countSql:
        "SELECT count(*)::int AS n FROM learning_srs_commands WHERE created_at < now() - interval '30 days'",
      deleteSql:
        "DELETE FROM learning_srs_commands WHERE (user_id, request_id) IN (SELECT user_id, request_id FROM learning_srs_commands WHERE created_at < now() - interval '30 days' LIMIT $1)",
    },
    {
      name: "old_pet_commands",
      table: "pet_commands",
      countSql:
        "SELECT count(*)::int AS n FROM pet_commands WHERE created_at < now() - interval '30 days'",
      deleteSql:
        "DELETE FROM pet_commands WHERE (user_id, request_id) IN (SELECT user_id, request_id FROM pet_commands WHERE created_at < now() - interval '30 days' LIMIT $1)",
    },
    {
      name: "old_mock_issue_commands",
      table: "learning_mock_issue_commands",
      countSql:
        "SELECT count(*)::int AS n FROM learning_mock_issue_commands WHERE created_at < now() - interval '30 days'",
      deleteSql:
        "DELETE FROM learning_mock_issue_commands WHERE (user_id, request_id) IN (SELECT user_id, request_id FROM learning_mock_issue_commands WHERE created_at < now() - interval '30 days' LIMIT $1)",
    },
    {
      name: "expired_idempotency_keys",
      table: "api_idempotency_keys",
      countSql:
        "SELECT count(*)::int AS n FROM api_idempotency_keys WHERE expires_at < now() - interval '1 day'",
      deleteSql:
        "DELETE FROM api_idempotency_keys WHERE (user_id, scope, idempotency_key) IN (SELECT user_id, scope, idempotency_key FROM api_idempotency_keys WHERE expires_at < now() - interval '1 day' LIMIT $1)",
    },
  ],
  community: [
    {
      name: "expired_cooldowns",
      table: "cooldowns",
      countSql:
        "SELECT count(*)::int AS n FROM cooldowns WHERE until_at < now() - interval '30 days'",
      deleteSql:
        "DELETE FROM cooldowns WHERE user_id IN (SELECT user_id FROM cooldowns WHERE until_at < now() - interval '30 days' LIMIT $1)",
    },
    {
      name: "expired_device_cooldowns",
      table: "matchmaking_device_cooldowns",
      countSql:
        "SELECT count(*)::int AS n FROM matchmaking_device_cooldowns WHERE until_at < now() - interval '30 days'",
      deleteSql:
        "DELETE FROM matchmaking_device_cooldowns WHERE device_fingerprint IN (SELECT device_fingerprint FROM matchmaking_device_cooldowns WHERE until_at < now() - interval '30 days' LIMIT $1)",
    },
    {
      name: "expired_ip_cooldowns",
      table: "matchmaking_ip_cooldowns",
      countSql:
        "SELECT count(*)::int AS n FROM matchmaking_ip_cooldowns WHERE until_at < now() - interval '30 days'",
      deleteSql:
        "DELETE FROM matchmaking_ip_cooldowns WHERE ip_fingerprint IN (SELECT ip_fingerprint FROM matchmaking_ip_cooldowns WHERE until_at < now() - interval '30 days' LIMIT $1)",
    },
    {
      name: "expired_media_signals",
      table: "community_room_media_signals",
      countSql:
        "SELECT count(*)::int AS n FROM community_room_media_signals WHERE expires_at < now() - interval '7 days'",
      deleteSql:
        "DELETE FROM community_room_media_signals WHERE (room_id, sequence) IN (SELECT room_id, sequence FROM community_room_media_signals WHERE expires_at < now() - interval '7 days' LIMIT $1)",
    },
  ],
};

export async function runRetentionPrune(options = {}) {
  const apply = Boolean(options.apply);
  const batchSize = Math.max(10, Math.min(5000, Number(options.batchSize ?? 1000)));
  const envMap = {
    identity: options.identityUrl ?? process.env.IDENTITY_DATABASE_URL,
    learning: options.learningUrl ?? process.env.LEARNING_DATABASE_URL,
    community: options.communityUrl ?? process.env.COMMUNITY_DATABASE_URL,
  };
  const summary = [];
  for (const [serviceName, policies] of Object.entries(RETENTION_POLICIES)) {
    const url = envMap[serviceName];
    if (!url) {
      summary.push({ service: serviceName, skipped: true, policies: policies.map((p) => p.name) });
      continue;
    }
    const pool = new Pool({ connectionString: url, max: 1, statement_timeout: 30000 });
    try {
      for (const policy of policies) {
        const exists = (await pool.query("SELECT to_regclass($1) AS name", [policy.table])).rows[0]?.name;
        if (!exists) {
          summary.push({ service: serviceName, policy: policy.name, skipped: true });
          continue;
        }
        const candidates = Number((await pool.query(policy.countSql)).rows[0]?.n ?? 0);
        let deleted = 0;
        if (apply && candidates > 0) {
          const res = await pool.query(policy.deleteSql, [batchSize]);
          deleted = res.rowCount ?? 0;
        }
        summary.push({ service: serviceName, policy: policy.name, candidates, deleted, apply });
      }
    } finally {
      await pool.end();
    }
  }
  return { apply, batchSize, summary };
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("prune-expired-records.mjs")) {
  const apply = process.argv.includes("--apply");
  runRetentionPrune({ apply })
    .then((report) => console.log(JSON.stringify(report, null, 2)))
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    });
}
