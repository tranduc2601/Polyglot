import pg from "pg";

const { Pool } = pg;

export const CONCURRENT_INDEX_GROUPS = {
  identity: [
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS sessions_active_user_idx ON sessions(user_id, expires_at DESC) WHERE revoked_at IS NULL",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS sessions_expires_idx ON sessions(expires_at) WHERE revoked_at IS NULL",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS auth_limits_window_idx ON auth_limits(window_start)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS account_audit_actor_idx ON account_audit(actor, created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS product_feedback_retention ON product_feedback(created_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS users_created_at_idx ON users(created_at DESC)",
  ],
  learning: [
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_attempts_active_idx ON learning_attempts(user_id, course_id, created_at DESC) WHERE submitted_at IS NULL AND cancelled_at IS NULL",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_attempts_active_exam_idx ON learning_attempts(user_id, expires_at DESC) WHERE mode IN ('exam','placement') AND submitted_at IS NULL AND cancelled_at IS NULL",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_attempts_user_course_lesson_idx ON learning_attempts(user_id, course_id, lesson_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_attempts_placement_hist_idx ON learning_attempts(user_id, course_id, created_at DESC, id DESC) WHERE mode='placement'",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_results_user_created_idx ON learning_results(user_id, created_at DESC, attempt_id DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS activity_events_user_time_idx ON activity_events(user_id, server_time DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS review_items_user_due_idx ON review_items(user_id, due_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS enrollments_user_created_idx ON enrollments(user_id, created_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS lessons_course_version_idx ON lessons(course_id, version DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS mock_attempts_open_expiry_idx ON learning_mock_attempts(user_id, expires_at) WHERE result IS NULL",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_srs_cards_user_due_idx ON learning_srs_cards(user_id, due_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_signals_user_lang_idx ON learning_skill_signals(user_id, language, created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_srs_log_user_idx ON learning_srs_review_log(user_id, reviewed_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS pet_mission_user_period ON pet_mission_progress(user_id, period_key)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS pet_activity_receipts_lookup_idx ON pet_activity_receipts(user_id, event_kind, created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS content_quality_user_reports_content_idx ON content_quality_user_reports(content_kind, content_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS exam_observation_epochs_lookup_idx ON exam_observation_epochs(resource_id, user_id, started_at, session_epoch)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS exam_observation_epochs_started_idx ON exam_observation_epochs(started_at)",
  ],
  community: [
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS matches_active_deadline ON matches(deadline) WHERE state IN ('offered','active')",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS matches_active_user_a ON matches(user_a) WHERE state IN ('offered','active')",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS matches_active_user_b ON matches(user_b) WHERE state IN ('offered','active')",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS matches_ranked_finished_pair_idx ON matches(LEAST(user_a, user_b), GREATEST(user_a, user_b), language, created_at DESC) WHERE mode='ranked' AND state='finished'",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS blocks_target_user_idx ON blocks(target_id, user_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS match_safety_events_actor_created_idx ON match_safety_events(actor, created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS restrictions_user_until ON restrictions(user_id, until_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS queue_tickets_match_idx ON queue_tickets(match_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS queue_tickets_user_recent ON queue_tickets(user_id, created_at DESC, id DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS queue_tickets_queued_expires ON queue_tickets(expires_at) WHERE state='queued'",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS room_messages_match_recent ON room_messages(match_id, created_at DESC, id DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS room_messages_user_time ON room_messages(user_id, created_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS reports_reporter_time ON reports(reporter, created_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS reports_recent ON reports(created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS ranking_standings_board ON ranking_standings(language, ruleset, points DESC, matches DESC, user_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS ranking_ratings_board ON ranking_ratings(language, ruleset, rating DESC, wins DESC, user_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS cancellations_ip_time ON cancellations(ip_fingerprint, created_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS exam_observation_epochs_lookup_idx ON exam_observation_epochs(resource_id, user_id, started_at, session_epoch)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS exam_observation_epochs_started_idx ON exam_observation_epochs(started_at)",
  ],
  tutor: [
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS assistant_messages_thread_id_idx ON assistant_messages(thread_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS assistant_messages_user_recent_idx ON assistant_messages(user_id, created_at DESC, id DESC) WHERE response IS NOT NULL",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS assistant_threads_user_created_idx ON assistant_threads(user_id, created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS saved_resources_user_created_idx ON saved_resources(user_id, created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS tutor_speaking_user_created_idx ON tutor_speaking(user_id, created_at DESC)",
  ],
};

async function applyGroup(serviceName, connectionString, statements) {
  const pool = new Pool({
    connectionString,
    application_name: `polyglot-index-rollout-${serviceName}`,
    max: 1,
  });
  try {
    for (const sql of statements) {
      await pool.query(sql);
      console.log(`[${serviceName}] OK: ${sql.split(" ON ")[0]}`);
    }
  } finally {
    await pool.end();
  }
}

async function main() {
  const envMap = {
    identity: process.env.IDENTITY_DATABASE_URL,
    learning: process.env.LEARNING_DATABASE_URL,
    community: process.env.COMMUNITY_DATABASE_URL,
    tutor: process.env.TUTOR_DATABASE_URL,
  };
  let applied = 0;
  for (const [serviceName, statements] of Object.entries(CONCURRENT_INDEX_GROUPS)) {
    const url = envMap[serviceName];
    if (!url) continue;
    await applyGroup(serviceName, url, statements);
    applied++;
  }
  if (applied === 0) {
    console.log(
      "No *_DATABASE_URL env vars set; printing dry-run summary across 4 services:",
    );
    for (const [serviceName, statements] of Object.entries(CONCURRENT_INDEX_GROUPS)) {
      console.log(`- ${serviceName}: ${statements.length} CONCURRENTLY indexes`);
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("apply-indexes-concurrently.mjs")) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
