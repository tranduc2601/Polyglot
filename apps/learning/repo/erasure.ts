import type { Database } from "../../../packages/runtime/database.js";

export async function eraseLearningUserData(db: Database, userId: string) {
  return db.transaction(async (tx) => {
    const hasTable = async (tableName: string) =>
      Boolean(
        (await tx.query<{ name: string | null }>("SELECT to_regclass($1) AS name", [tableName]))
          .rows[0]?.name,
      );
    if (await hasTable("exam_observation_events")) {
      await tx.query("DELETE FROM exam_observation_events WHERE user_id=$1", [userId]);
    }
    if (await hasTable("exam_observation_epochs")) {
      await tx.query("DELETE FROM exam_observation_epochs WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_srs_review_log")) {
      await tx.query("DELETE FROM learning_srs_review_log WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_srs_cards")) {
      await tx.query("DELETE FROM learning_srs_cards WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_srs_commands")) {
      await tx.query("DELETE FROM learning_srs_commands WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_srs_accounts")) {
      await tx.query("DELETE FROM learning_srs_accounts WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_fsrs_profiles")) {
      await tx.query("DELETE FROM learning_fsrs_profiles WHERE user_id=$1", [userId]);
    }
    if (await hasTable("pet_activity_receipts")) {
      await tx.query("DELETE FROM pet_activity_receipts WHERE user_id=$1", [userId]);
    }
    if (await hasTable("pet_commands")) {
      await tx.query("DELETE FROM pet_commands WHERE user_id=$1", [userId]);
    }
    if (await hasTable("pet_mission_progress")) {
      await tx.query("DELETE FROM pet_mission_progress WHERE user_id=$1", [userId]);
    }
    if (await hasTable("pet_food_inventory")) {
      await tx.query("DELETE FROM pet_food_inventory WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learner_pet_collection")) {
      await tx.query("DELETE FROM learner_pet_collection WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learner_pets")) {
      await tx.query("DELETE FROM learner_pets WHERE user_id=$1", [userId]);
    }
    if (await hasTable("study_share_cards")) {
      await tx.query("DELETE FROM study_share_cards WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_work_feedback")) {
      await tx.query("DELETE FROM learning_work_feedback WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_work_commands")) {
      await tx.query("DELETE FROM learning_work_commands WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_work")) {
      await tx.query("DELETE FROM learning_work WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_work_accounts")) {
      await tx.query("DELETE FROM learning_work_accounts WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_clinic_resolutions")) {
      await tx.query("DELETE FROM learning_clinic_resolutions WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_clinic_accounts")) {
      await tx.query("DELETE FROM learning_clinic_accounts WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_streak_events")) {
      await tx.query("DELETE FROM learning_streak_events WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_streak_freezes")) {
      await tx.query("DELETE FROM learning_streak_freezes WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_streak_accounts")) {
      await tx.query("DELETE FROM learning_streak_accounts WHERE user_id=$1", [userId]);
    }
    await tx.query("DELETE FROM daily_credits WHERE user_id=$1", [userId]);
    await tx.query("DELETE FROM activity_events WHERE user_id=$1", [userId]);
    await tx.query("DELETE FROM learner_timezones WHERE user_id=$1", [userId]);
    if (await hasTable("learning_notes")) {
      await tx.query("DELETE FROM learning_notes WHERE user_id=$1", [userId]);
    }
    if (await hasTable("user_study_doc_attempts")) {
      await tx.query("DELETE FROM user_study_doc_attempts WHERE user_id=$1", [userId]);
    }
    if (await hasTable("user_study_documents")) {
      await tx.query("DELETE FROM user_study_documents WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_onboarding_profiles")) {
      await tx.query("DELETE FROM learning_onboarding_profiles WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_adaptive_preferences")) {
      await tx.query("DELETE FROM learning_adaptive_preferences WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_concept_mastery")) {
      await tx.query("DELETE FROM learning_concept_mastery WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_skill_signals")) {
      await tx.query("DELETE FROM learning_skill_signals WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_recommender_events")) {
      await tx.query("DELETE FROM learning_recommender_events WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_recommender_policy")) {
      await tx.query("DELETE FROM learning_recommender_policy WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_vault_progress")) {
      await tx.query("DELETE FROM learning_vault_progress WHERE user_id=$1", [userId]);
    }
    if (await hasTable("vault_lesson_completions")) {
      await tx.query("DELETE FROM vault_lesson_completions WHERE user_id=$1", [userId]);
    }
    if (await hasTable("content_quality_user_reports")) {
      await tx.query("DELETE FROM content_quality_user_reports WHERE user_id=$1", [userId]);
    }
    await tx.query("DELETE FROM review_items WHERE user_id=$1", [userId]);
    if (await hasTable("learning_mock_stage_commands")) {
      await tx.query(
        "DELETE FROM learning_mock_stage_commands WHERE attempt_id IN (SELECT id FROM learning_mock_attempts WHERE user_id=$1)",
        [userId],
      );
    }
    if (await hasTable("learning_mock_issue_commands")) {
      await tx.query("DELETE FROM learning_mock_issue_commands WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_mock_progress")) {
      await tx.query(
        "DELETE FROM learning_mock_progress WHERE attempt_id IN (SELECT id FROM learning_mock_attempts WHERE user_id=$1)",
        [userId],
      );
    }
    if (await hasTable("learning_mock_attempts")) {
      await tx.query("DELETE FROM learning_mock_attempts WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_placement_evidence_commands")) {
      await tx.query("DELETE FROM learning_placement_evidence_commands WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_placement_evidence")) {
      await tx.query("DELETE FROM learning_placement_evidence WHERE user_id=$1", [userId]);
    }
    if (await hasTable("learning_exam_devtools_flags")) {
      await tx.query("DELETE FROM learning_exam_devtools_flags WHERE user_id=$1", [userId]);
    }
    if (await hasTable("api_idempotency_keys")) {
      await tx.query("DELETE FROM api_idempotency_keys WHERE user_id=$1::text", [userId]);
    }
    if (await hasTable("checkpoint_issue_receipts")) {
      await tx.query(
        "DELETE FROM learning_results WHERE user_id=$1 AND attempt_id NOT IN (SELECT id FROM learning_attempts WHERE user_id=$1 AND scope='course-checkpoint')",
        [userId],
      );
      await tx.query(
        "DELETE FROM learning_attempts WHERE user_id=$1 AND scope<>'course-checkpoint' AND id NOT IN (SELECT attempt_id FROM checkpoint_issue_receipts WHERE user_id=$1) AND id NOT IN (SELECT source_attempt_id FROM course_access_grants WHERE user_id=$1 AND source_attempt_id IS NOT NULL) AND id NOT IN (SELECT attempt_id FROM checkpoint_skill_evidence WHERE user_id=$1)",
        [userId],
      );
    } else {
      await tx.query("DELETE FROM learning_results WHERE user_id=$1", [userId]);
      await tx.query("DELETE FROM learning_attempts WHERE user_id=$1", [userId]);
    }
    if (await hasTable("curriculum_upgrades")) {
      await tx.query(
        "DELETE FROM enrollments WHERE user_id=$1 AND id NOT IN (SELECT enrollment_id FROM curriculum_upgrades WHERE user_id=$1)",
        [userId],
      );
    } else {
      await tx.query("DELETE FROM enrollments WHERE user_id=$1", [userId]);
    }
    return { erased: true, userId };
  });
}
