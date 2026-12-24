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
    {
      name: "expired_oauth_states",
      table: "oauth_states",
      countSql:
        "SELECT count(*)::int AS n FROM oauth_states WHERE expires_at < now() - interval '1 hour'",
      deleteSql:
        "DELETE FROM oauth_states WHERE state_hash IN (SELECT state_hash FROM oauth_states WHERE expires_at < now() - interval '1 hour' LIMIT $1)",
    },
    {
      name: "expired_idempotency_keys",
      table: "api_idempotency_keys",
      countSql:
        "SELECT count(*)::int AS n FROM api_idempotency_keys WHERE expires_at < now() - interval '1 day'",
      deleteSql:
        "DELETE FROM api_idempotency_keys WHERE (user_id, scope, idempotency_key) IN (SELECT user_id, scope, idempotency_key FROM api_idempotency_keys WHERE expires_at < now() - interval '1 day' LIMIT $1)",
    },
    {
      name: "old_product_feedback",
      table: "product_feedback",
      countSql:
        "SELECT count(*)::int AS n FROM product_feedback WHERE created_at < now() - interval '365 days'",
      deleteSql:
        "DELETE FROM product_feedback WHERE id IN (SELECT id FROM product_feedback WHERE created_at < now() - interval '365 days' LIMIT $1)",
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
    {
      name: "old_work_commands",
      table: "learning_work_commands",
      countSql:
        "SELECT count(*)::int AS n FROM learning_work_commands WHERE created_at < now() - interval '30 days'",
      deleteSql:
        "DELETE FROM learning_work_commands WHERE (user_id, request_id) IN (SELECT user_id, request_id FROM learning_work_commands WHERE created_at < now() - interval '30 days' LIMIT $1)",
    },
    {
      name: "old_placement_evidence_commands",
      table: "learning_placement_evidence_commands",
      countSql:
        "SELECT count(*)::int AS n FROM learning_placement_evidence_commands WHERE attempt_id IN (SELECT id FROM learning_attempts WHERE created_at < now() - interval '30 days' AND (submitted_at IS NOT NULL OR cancelled_at IS NOT NULL OR expires_at < now()))",
      deleteSql:
        "DELETE FROM learning_placement_evidence_commands WHERE (user_id, request_id) IN (SELECT user_id, request_id FROM learning_placement_evidence_commands WHERE attempt_id IN (SELECT id FROM learning_attempts WHERE created_at < now() - interval '30 days' AND (submitted_at IS NOT NULL OR cancelled_at IS NOT NULL OR expires_at < now())) LIMIT $1)",
    },
    {
      name: "old_mock_stage_commands",
      table: "learning_mock_stage_commands",
      countSql:
        "SELECT count(*)::int AS n FROM learning_mock_stage_commands WHERE attempt_id IN (SELECT id FROM learning_mock_attempts WHERE expires_at < now() - interval '30 days')",
      deleteSql:
        "DELETE FROM learning_mock_stage_commands WHERE (attempt_id, request_id) IN (SELECT attempt_id, request_id FROM learning_mock_stage_commands WHERE attempt_id IN (SELECT id FROM learning_mock_attempts WHERE expires_at < now() - interval '30 days') LIMIT $1)",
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
    {
      name: "expired_media_signal_receipts",
      table: "community_room_media_signal_receipts",
      countSql:
        "SELECT count(*)::int AS n FROM community_room_media_signal_receipts WHERE expires_at < now() - interval '7 days'",
      deleteSql:
        "DELETE FROM community_room_media_signal_receipts WHERE (room_id, sender_id, sender_epoch, request_id) IN (SELECT room_id, sender_id, sender_epoch, request_id FROM community_room_media_signal_receipts WHERE expires_at < now() - interval '7 days' LIMIT $1)",
    },
    {
      name: "old_media_commands",
      table: "community_media_commands",
      countSql:
        "SELECT count(*)::int AS n FROM community_media_commands WHERE created_at < now() - interval '30 days'",
      deleteSql:
        "DELETE FROM community_media_commands WHERE (user_id, request_id) IN (SELECT user_id, request_id FROM community_media_commands WHERE created_at < now() - interval '30 days' LIMIT $1)",
    },
    {
      name: "old_cancellations",
      table: "cancellations",
      countSql:
        "SELECT count(*)::int AS n FROM cancellations WHERE created_at < now() - interval '30 days'",
      deleteSql:
        "DELETE FROM cancellations WHERE ctid IN (SELECT ctid FROM cancellations WHERE created_at < now() - interval '30 days' LIMIT $1)",
    },
    {
      name: "old_purged_chat_usage",
      table: "purged_chat_usage",
      countSql:
        "SELECT count(*)::int AS n FROM purged_chat_usage WHERE created_at < now() - interval '30 days'",
      deleteSql:
        "DELETE FROM purged_chat_usage WHERE ctid IN (SELECT ctid FROM purged_chat_usage WHERE created_at < now() - interval '30 days' LIMIT $1)",
    },
    {
      name: "old_room_messages",
      table: "room_messages",
      countSql:
        "SELECT count(*)::int AS n FROM room_messages WHERE created_at < now() - interval '90 days' AND match_id NOT IN (SELECT match_id FROM match_safety_events) AND match_id NOT IN (SELECT match_id FROM reports WHERE state = 'open')",
      deleteSql:
        "DELETE FROM room_messages WHERE id IN (SELECT id FROM room_messages WHERE created_at < now() - interval '90 days' AND match_id NOT IN (SELECT match_id FROM match_safety_events) AND match_id NOT IN (SELECT match_id FROM reports WHERE state = 'open') LIMIT $1)",
    },
  ],
  tutor: [
    {
      name: "old_tutor_help_rate",
      table: "tutor_help_rate",
      countSql:
        "SELECT count(*)::int AS n FROM tutor_help_rate WHERE bucket < now() - interval '30 days'",
      deleteSql:
        "DELETE FROM tutor_help_rate WHERE (user_id, bucket) IN (SELECT user_id, bucket FROM tutor_help_rate WHERE bucket < now() - interval '30 days' LIMIT $1)",
    },
    {
      name: "old_tutor_speaking_rate",
      table: "tutor_speaking_rate",
      countSql:
        "SELECT count(*)::int AS n FROM tutor_speaking_rate WHERE bucket < now() - interval '30 days'",
      deleteSql:
        "DELETE FROM tutor_speaking_rate WHERE (user_id, bucket) IN (SELECT user_id, bucket FROM tutor_speaking_rate WHERE bucket < now() - interval '30 days' LIMIT $1)",
    },
    {
      name: "old_assistant_daily_requests",
      table: "assistant_daily_requests",
      countSql:
        "SELECT count(*)::int AS n FROM assistant_daily_requests WHERE day < (current_date - interval '90 days')::date",
      deleteSql:
        "DELETE FROM assistant_daily_requests WHERE (user_id, day) IN (SELECT user_id, day FROM assistant_daily_requests WHERE day < (current_date - interval '90 days')::date LIMIT $1)",
    },
  ],
};

export async function runRetentionPrune(options = {}) {
  const apply = Boolean(options.apply);
  const batchSize = Math.max(10, Math.min(5000, Number(options.batchSize ?? 1000)));
  const clients = options.clients ?? {};
  const envMap = {
    identity: options.identityUrl ?? process.env.IDENTITY_DATABASE_URL,
    learning: options.learningUrl ?? process.env.LEARNING_DATABASE_URL,
    community: options.communityUrl ?? process.env.COMMUNITY_DATABASE_URL,
    tutor: options.tutorUrl ?? process.env.TUTOR_DATABASE_URL,
  };
  const summary = [];
  for (const [serviceName, policies] of Object.entries(RETENTION_POLICIES)) {
    const providedClient = clients[serviceName];
    const url = envMap[serviceName];
    if (!providedClient && !url) {
      summary.push({ service: serviceName, skipped: true, policies: policies.map((p) => p.name) });
      continue;
    }
    const pool = providedClient ? null : new Pool({ connectionString: url, max: 1, statement_timeout: 30000 });
    const client = providedClient ?? pool;
    try {
      for (const policy of policies) {
        const exists = (await client.query("SELECT to_regclass($1) AS name", [policy.table])).rows[0]?.name;
        if (!exists) {
          summary.push({ service: serviceName, policy: policy.name, skipped: true });
          continue;
        }
        const candidates = Number((await client.query(policy.countSql)).rows[0]?.n ?? 0);
        let deleted = 0;
        if (apply && candidates > 0) {
          const res = await client.query(policy.deleteSql, [batchSize]);
          deleted = res.rowCount ?? 0;
        }
        summary.push({ service: serviceName, policy: policy.name, candidates, deleted, apply });
      }
    } finally {
      if (pool) await pool.end();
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
