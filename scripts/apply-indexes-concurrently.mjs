import pg from "pg";

const { Pool } = pg;

export const CONCURRENT_INDEX_GROUPS = {
  identity: [
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS sessions_active_user_idx ON sessions(user_id, expires_at DESC) WHERE revoked_at IS NULL",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS sessions_expires_idx ON sessions(expires_at) WHERE revoked_at IS NULL",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS auth_limits_window_idx ON auth_limits(window_start)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS account_audit_actor_idx ON account_audit(actor, created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS product_feedback_owned ON product_feedback(user_id, created_at DESC, id DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS product_feedback_queue ON product_feedback(status, created_at DESC, id DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS product_feedback_retention ON product_feedback(created_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS product_feedback_recent_idx ON product_feedback(created_at DESC, id DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS sessions_user_idx ON sessions(user_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS users_created_at_idx ON users(created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS refresh_tokens_family_idx ON refresh_tokens(family_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS refresh_tokens_user_active_idx ON refresh_tokens(user_id, revoked_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS refresh_token_families_session_idx ON refresh_token_families(session_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS refresh_token_families_user_idx ON refresh_token_families(user_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS oauth_accounts_user_idx ON oauth_accounts(user_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS api_idempotency_keys_expires_idx ON api_idempotency_keys(expires_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS transactional_outbox_pending_idx ON transactional_outbox(next_attempt_at, created_at) WHERE status IN ('pending', 'failed')",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS leader_leases_expires_idx ON leader_leases(expires_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS runtime_jobs_ready_idx ON runtime_jobs(queue_name, run_at, created_at) WHERE status IN ('queued', 'failed')",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS rate_limit_buckets_updated_idx ON rate_limit_buckets(updated_at)",
  ],
  learning: [
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_attempts_active_idx ON learning_attempts(user_id, course_id, created_at DESC) WHERE submitted_at IS NULL AND cancelled_at IS NULL",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_attempts_active_exam_idx ON learning_attempts(user_id, expires_at DESC) WHERE mode IN ('exam','placement') AND submitted_at IS NULL AND cancelled_at IS NULL",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_attempts_active_lesson_idx ON learning_attempts(user_id, lesson_id, created_at DESC, id DESC) WHERE submitted_at IS NULL AND cancelled_at IS NULL AND mode <> 'placement'",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_attempts_submitted_idx ON learning_attempts(user_id, submitted_at DESC) WHERE submitted_at IS NOT NULL AND cancelled_at IS NULL",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_attempts_placement_lang_submitted_idx ON learning_attempts(user_id, language, submitted_at DESC, id DESC) WHERE mode='placement' AND submitted_at IS NOT NULL AND cancelled_at IS NULL",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_attempts_user_course_lesson_idx ON learning_attempts(user_id, course_id, lesson_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_attempts_placement_hist_idx ON learning_attempts(user_id, course_id, created_at DESC, id DESC) WHERE mode='placement'",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_results_user_created_idx ON learning_results(user_id, created_at DESC, attempt_id DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS activity_events_user_time_idx ON activity_events(user_id, server_time DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS review_items_user_due_idx ON review_items(user_id, due_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS enrollments_user_created_idx ON enrollments(user_id, created_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS lessons_course_version_idx ON lessons(course_id, version DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS lesson_revisions_course_id_idx ON lesson_revisions((content->>'courseId'), lesson_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS curriculum_upgrades_owner_rev_idx ON curriculum_upgrades(user_id, enrollment_id, after_revision DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS vault_course_lesson_id ON vault_course_lessons(lesson_id, lesson_version)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_streak_day ON learning_streak_events(user_id, credit_day)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_work_owner_idx ON learning_work(user_id, updated_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_work_commands_time_idx ON learning_work_commands(user_id, created_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_work_feedback_owner ON learning_work_feedback(user_id, work_id, revision DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_exam_devtools_user_idx ON learning_exam_devtools_flags(user_id, updated_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS mock_attempts_open_expiry_idx ON learning_mock_attempts(user_id, expires_at) WHERE result IS NULL",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_mock_attempts_submitted_idx ON learning_mock_attempts(user_id, submitted_at DESC) WHERE submitted_at IS NOT NULL AND result IS NOT NULL",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS mock_attempt_owner_desc_idx ON learning_mock_attempts(user_id, created_at DESC, id DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS mock_attempts_open_source_hash_idx ON learning_mock_attempts(user_id, (content->>'sourceHash'), expires_at) WHERE submitted_at IS NULL AND result IS NULL",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_mock_issue_commands_created_idx ON learning_mock_issue_commands(created_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_srs_cards_user_due_idx ON learning_srs_cards(user_id, due_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_srs_cards_active_due_idx ON learning_srs_cards(user_id, due_at) WHERE state = 'active'",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_srs_commands_created_idx ON learning_srs_commands(created_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_signals_user_lang_idx ON learning_skill_signals(user_id, language, created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_signals_weak_idx ON learning_skill_signals(user_id, language, created_at DESC) WHERE accuracy < 0.7",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_srs_log_user_idx ON learning_srs_review_log(user_id, reviewed_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS pet_mission_user_period ON pet_mission_progress(user_id, period_key)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS pet_activity_receipts_lookup_idx ON pet_activity_receipts(user_id, event_kind, created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS pet_commands_created_idx ON pet_commands(created_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS content_quality_user_reports_content_idx ON content_quality_user_reports(content_kind, content_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS content_quality_user_reports_user_time_idx ON content_quality_user_reports(user_id, created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS content_quality_stats_flags_idx ON content_quality_stats(flag_count DESC, updated_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS content_quality_flags_status_idx ON content_quality_flags(editorial_status, content_kind, content_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS exam_observation_epochs_lookup_idx ON exam_observation_epochs(resource_id, user_id, started_at, session_epoch)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS exam_observation_epochs_started_idx ON exam_observation_epochs(started_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_notes_user_updated_idx ON learning_notes(user_id, updated_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_srs_cards_user_course_due_idx ON learning_srs_cards(user_id, course_id, due_at) WHERE state = 'active'",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_streak_freezes_updated_idx ON learning_streak_freezes(updated_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS user_study_documents_user_created_idx ON user_study_documents(user_id, created_at DESC, id DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS user_study_doc_attempts_doc_user_idx ON user_study_doc_attempts(doc_id, user_id, created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS user_study_doc_attempts_user_created_idx ON user_study_doc_attempts(user_id, created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS checkpoint_owner_history ON learning_attempts(user_id, course_id, created_at DESC, id DESC) WHERE scope='course-checkpoint'",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS checkpoint_receipt_owner_time ON checkpoint_issue_receipts(user_id, created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS checkpoint_evidence_owner_time ON checkpoint_skill_evidence(user_id, course_id, assisted, assessed_at DESC, attempt_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS release_lesson_revision_idx ON curriculum_release_lessons(lesson_id, lesson_version)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS curriculum_upgrades_owner_idx ON curriculum_upgrades(user_id, enrollment_id, created_at DESC, id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learner_pet_collection_user_active_idx ON learner_pet_collection(user_id, is_active DESC, created_at ASC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS placement_evidence_owner ON learning_placement_evidence(user_id, attempt_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_recommender_events_user_idx ON learning_recommender_events(user_id, language, created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS attempts_owner_idx ON learning_attempts(user_id, created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS lessons_course_idx ON lessons(course_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS review_owner_course_due_idx ON review_items(user_id, course_id, due_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS enrollments_owner_created_idx ON enrollments(user_id, created_at DESC, id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_srs_owner_due ON learning_srs_cards(user_id, course_id, due_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS mock_attempt_owner ON learning_mock_attempts(user_id, created_at DESC, id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_vault_progress_user_idx ON learning_vault_progress(user_id, last_read_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS checkpoint_issue_receipts_attempt_user_idx ON checkpoint_issue_receipts(attempt_id, user_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS checkpoint_skill_evidence_release_course_idx ON checkpoint_skill_evidence(release_id, course_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS course_access_grants_source_attempt_idx ON course_access_grants(source_attempt_id, user_id, source_course_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS course_access_grants_source_course_idx ON course_access_grants(source_course_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS course_access_grants_target_course_idx ON course_access_grants(target_course_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS courses_language_idx ON courses(language)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS curriculum_heads_release_course_idx ON curriculum_heads(release_id, course_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS curriculum_upgrades_from_release_idx ON curriculum_upgrades(from_release_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS curriculum_upgrades_to_release_idx ON curriculum_upgrades(to_release_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS daily_credits_activity_idx ON daily_credits(activity_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS enrollments_release_course_idx ON enrollments(release_id, course_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS enrollments_course_idx ON enrollments(course_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_attempts_checkpoint_release_idx ON learning_attempts(checkpoint_release_id, course_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_mock_issue_commands_attempt_idx ON learning_mock_issue_commands(attempt_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS learning_placement_evidence_commands_attempt_idx ON learning_placement_evidence_commands(attempt_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS vault_lesson_completions_lesson_rev_idx ON vault_lesson_completions(lesson_id, lesson_version)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS api_idempotency_keys_expires_idx ON api_idempotency_keys(expires_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS transactional_outbox_pending_idx ON transactional_outbox(next_attempt_at, created_at) WHERE status IN ('pending', 'failed')",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS leader_leases_expires_idx ON leader_leases(expires_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS runtime_jobs_ready_idx ON runtime_jobs(queue_name, run_at, created_at) WHERE status IN ('queued', 'failed')",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS rate_limit_buckets_updated_idx ON rate_limit_buckets(updated_at)",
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
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS ranking_preferences_optin_idx ON ranking_preferences(user_id) INCLUDE (display_mode, display_name, anonymous_label) WHERE opt_in = true",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS purged_chat_usage_created_idx ON purged_chat_usage(created_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS cooldowns_until_idx ON cooldowns(until_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS matchmaking_device_cooldowns_until_idx ON matchmaking_device_cooldowns(until_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS matchmaking_ip_cooldowns_until_idx ON matchmaking_ip_cooldowns(until_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS moderation_audit_created_idx ON moderation_audit(created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS community_room_media_signals_expires_idx ON community_room_media_signals(expires_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS community_room_media_receipts_expires_idx ON community_room_media_signal_receipts(expires_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS cancellations_device_time ON cancellations(device_fingerprint, created_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS cancellations_ip_time ON cancellations(ip_fingerprint, created_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS exam_observation_epochs_lookup_idx ON exam_observation_epochs(resource_id, user_id, started_at, session_epoch)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS exam_observation_epochs_started_idx ON exam_observation_epochs(started_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS exam_observation_reviews_queue ON exam_observation_reviews(updated_at DESC, resource_id, user_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS community_media_commands_window ON community_media_commands(user_id, created_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS queue_candidates ON queue_tickets(mode, language, created_at) WHERE state='queued'",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS cancellations_user ON cancellations(user_id, created_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS ranked_results_board ON ranked_results(language, ruleset, user_id) INCLUDE(points)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS purged_chat_usage_user ON purged_chat_usage(user_id, created_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS community_room_media_signal_read ON community_room_media_signals(room_id, recipient_id, recipient_epoch, sequence)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS community_room_media_signal_expiry ON community_room_media_signals(room_id, expires_at, sequence)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS community_room_recording_latest ON community_room_recording_requests(room_id, revision DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS community_room_recording_requester ON community_room_recording_requests(room_id, requester_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS api_idempotency_keys_expires_idx ON api_idempotency_keys(expires_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS transactional_outbox_pending_idx ON transactional_outbox(next_attempt_at, created_at) WHERE status IN ('pending', 'failed')",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS leader_leases_expires_idx ON leader_leases(expires_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS runtime_jobs_ready_idx ON runtime_jobs(queue_name, run_at, created_at) WHERE status IN ('queued', 'failed')",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS rate_limit_buckets_updated_idx ON rate_limit_buckets(updated_at)",
  ],
  tutor: [
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS assistant_messages_thread_id_idx ON assistant_messages(thread_id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS assistant_messages_user_recent_idx ON assistant_messages(user_id, created_at DESC, id DESC) WHERE response IS NOT NULL",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS assistant_message_history ON assistant_messages(user_id, thread_id, created_at, id)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS assistant_replay_expiry ON assistant_messages(user_id, created_at) WHERE response IS NULL",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS assistant_threads_user_created_idx ON assistant_threads(user_id, created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS saved_resources_user_created_idx ON saved_resources(user_id, created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS tutor_owner ON tutor_history(user_id, created_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS tutor_rate_expiry ON tutor_help_rate(bucket)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS tutor_speaking_owner ON tutor_speaking(user_id, lesson_id, lesson_version, task_id, created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS tutor_speaking_user_created_idx ON tutor_speaking(user_id, created_at DESC)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS tutor_speaking_rate_expiry ON tutor_speaking_rate(bucket)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS tutor_ai_user_daily_usage_day_idx ON tutor_ai_user_daily_usage(day)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS api_idempotency_keys_expires_idx ON api_idempotency_keys(expires_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS leader_leases_expires_idx ON leader_leases(expires_at)",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS runtime_jobs_ready_idx ON runtime_jobs(queue_name, run_at, created_at) WHERE status IN ('queued', 'failed')",
    "CREATE INDEX CONCURRENTLY IF NOT EXISTS rate_limit_buckets_updated_idx ON rate_limit_buckets(updated_at)",
  ],
};

export const HOT_TABLE_STORAGE_TUNING = [
  {
    service: "learning",
    table: "learning_attempts",
    sql: "ALTER TABLE learning_attempts SET (fillfactor = 80, autovacuum_vacuum_scale_factor = 0.05)",
  },
  {
    service: "learning",
    table: "learning_mock_attempts",
    sql: "ALTER TABLE learning_mock_attempts SET (fillfactor = 80, autovacuum_vacuum_scale_factor = 0.05)",
  },
  {
    service: "learning",
    table: "learning_srs_cards",
    sql: "ALTER TABLE learning_srs_cards SET (fillfactor = 80, autovacuum_vacuum_scale_factor = 0.05)",
  },
  {
    service: "learning",
    table: "learning_recommender_policy",
    sql: "ALTER TABLE learning_recommender_policy SET (fillfactor = 80, autovacuum_vacuum_scale_factor = 0.05)",
  },
];

async function applyGroup(serviceName, connectionString, statements) {
  const pool = new Pool({
    connectionString,
    application_name: `polyglot-index-rollout-${serviceName}`,
    max: 1,
    statement_timeout: 0,
    lock_timeout: 30000,
  });
  try {
    for (const sql of statements) {
      const tableMatch = /\bON\s+([a-zA-Z0-9_]+)\s*\(/.exec(sql);
      if (tableMatch) {
        const reg = await pool.query("SELECT to_regclass($1) AS name", [tableMatch[1]]);
        if (!reg.rows[0]?.name) {
          console.log(`[${serviceName}] SKIP (missing table ${tableMatch[1]})`);
          continue;
        }
      }
      await pool.query(sql);
      console.log(`[${serviceName}] OK: ${sql.split(" ON ")[0]}`);
    }
    for (const tuning of HOT_TABLE_STORAGE_TUNING) {
      if (tuning.service !== serviceName) continue;
      const reg = await pool.query("SELECT to_regclass($1) AS name", [tuning.table]);
      if (!reg.rows[0]?.name) {
        console.log(`[${serviceName}] SKIP tuning (missing table ${tuning.table})`);
        continue;
      }
      await pool.query(tuning.sql);
      console.log(`[${serviceName}] OK tuning: ${tuning.table}`);
    }
  } finally {
    await pool.end();
  }
}

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply") && !args.includes("--dry-run");
  const envMap = {
    identity: process.env.IDENTITY_DATABASE_URL,
    learning: process.env.LEARNING_DATABASE_URL,
    community: process.env.COMMUNITY_DATABASE_URL,
    tutor: process.env.TUTOR_DATABASE_URL,
  };
  if (!apply) {
    console.log(
      "Dry-run mode (pass --apply to execute CREATE INDEX CONCURRENTLY against configured *_DATABASE_URL):",
    );
    for (const [serviceName, statements] of Object.entries(CONCURRENT_INDEX_GROUPS)) {
      const configured = Boolean(envMap[serviceName]);
      console.log(`- ${serviceName}: ${statements.length} CONCURRENTLY indexes (configured=${configured})`);
    }
    return;
  }
  let applied = 0;
  for (const [serviceName, statements] of Object.entries(CONCURRENT_INDEX_GROUPS)) {
    const url = envMap[serviceName];
    if (!url) continue;
    await applyGroup(serviceName, url, statements);
    applied++;
  }
  if (applied === 0) {
    console.log(
      "No *_DATABASE_URL env vars set; nothing applied. Summary across 4 services:",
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
