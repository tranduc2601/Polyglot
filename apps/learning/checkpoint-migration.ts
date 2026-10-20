import type { Database } from "../../packages/runtime/database.js";

export async function migrateCourseCheckpoints(db: Database) {
  await db.migrate(
    "learning-010",
    `
    ALTER TABLE learning_attempts ADD COLUMN scope TEXT NOT NULL DEFAULT 'lesson';
    UPDATE learning_attempts SET scope='placement' WHERE mode='placement';
    CREATE FUNCTION infer_legacy_attempt_scope() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF NEW.mode='placement' AND NEW.scope='lesson' THEN NEW.scope='placement'; END IF;
      RETURN NEW;
    END $$;
    CREATE TRIGGER legacy_attempt_scope BEFORE INSERT ON learning_attempts
      FOR EACH ROW EXECUTE FUNCTION infer_legacy_attempt_scope();
    ALTER TABLE learning_attempts ALTER COLUMN lesson_id DROP NOT NULL;
    ALTER TABLE learning_attempts ADD COLUMN checkpoint_release_id UUID;
    ALTER TABLE learning_attempts ADD COLUMN answers_saved_at TIMESTAMPTZ;
    ALTER TABLE learning_attempts ADD COLUMN submitted_answers JSONB;
    ALTER TABLE learning_attempts ADD CONSTRAINT checkpoint_release_course_fk
      FOREIGN KEY(checkpoint_release_id,course_id) REFERENCES curriculum_releases(id,course_id);
    ALTER TABLE learning_attempts ADD CONSTRAINT checkpoint_scope_valid CHECK(
      (scope='course-checkpoint' AND lesson_id IS NULL AND checkpoint_release_id IS NOT NULL
        AND jsonb_typeof(saved_answers)='object'
        AND ((answer_revision=0 AND saved_answers='{}'::jsonb AND answers_saved_at IS NULL)
          OR (answer_revision>0 AND answers_saved_at IS NOT NULL AND answers_saved_at<=expires_at))
        AND mode IN ('exam','practice') AND content->>'kind' IS NOT DISTINCT FROM 'course-checkpoint'
        AND content#>>'{form,releaseId}' IS NOT DISTINCT FROM checkpoint_release_id::text
        AND content#>>'{form,courseId}' IS NOT DISTINCT FROM course_id)
      OR (scope='lesson' AND lesson_id IS NOT NULL AND checkpoint_release_id IS NULL AND mode IN ('exam','practice'))
      OR (scope='placement' AND lesson_id IS NOT NULL AND checkpoint_release_id IS NULL AND mode='placement')
    );
    ALTER TABLE learning_attempts ADD CONSTRAINT checkpoint_attempt_owner_course UNIQUE(id,user_id,course_id);
    ALTER TABLE learning_attempts ADD CONSTRAINT checkpoint_attempt_owner UNIQUE(id,user_id);
    CREATE UNIQUE INDEX checkpoint_active_owner_course ON learning_attempts(user_id,course_id)
      WHERE scope='course-checkpoint' AND submitted_at IS NULL AND cancelled_at IS NULL;
    CREATE INDEX checkpoint_owner_history ON learning_attempts(user_id,course_id,created_at DESC,id DESC)
      WHERE scope='course-checkpoint';
    CREATE TABLE checkpoint_issue_receipts (
      user_id UUID NOT NULL, request_id UUID NOT NULL, payload_hash TEXT NOT NULL,
      attempt_id UUID NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY(user_id,request_id),
      FOREIGN KEY(attempt_id,user_id) REFERENCES learning_attempts(id,user_id)
    );
    CREATE INDEX checkpoint_receipt_owner_time ON checkpoint_issue_receipts(user_id,created_at DESC);
    CREATE TABLE course_access_grants (
      user_id UUID NOT NULL, target_course_id TEXT NOT NULL REFERENCES courses(id),
      source_course_id TEXT NOT NULL REFERENCES courses(id), source_attempt_id UUID,
      source_kind TEXT NOT NULL CHECK(source_kind IN ('legacy','checkpoint','placement')),
      policy_revision TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY(user_id,target_course_id),
      FOREIGN KEY(source_attempt_id,user_id,source_course_id) REFERENCES learning_attempts(id,user_id,course_id),
      CHECK((source_kind='legacy' AND source_attempt_id IS NULL)
         OR (source_kind IN ('checkpoint','placement') AND source_attempt_id IS NOT NULL))
    );
    INSERT INTO course_access_grants(user_id,target_course_id,source_course_id,source_kind,policy_revision,created_at)
      SELECT user_id,course_id,course_id,'legacy','legacy-preserved',created_at FROM enrollments;
    CREATE TABLE checkpoint_skill_evidence (
      attempt_id UUID PRIMARY KEY, user_id UUID NOT NULL, course_id TEXT NOT NULL,
      release_id UUID NOT NULL, bank_revision TEXT NOT NULL, blueprint_revision TEXT NOT NULL,
      policy_revision TEXT NOT NULL, assisted BOOLEAN NOT NULL, skills JSONB NOT NULL CHECK(jsonb_typeof(skills)='object'),
      assessed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      FOREIGN KEY(attempt_id,user_id,course_id) REFERENCES learning_attempts(id,user_id,course_id),
      FOREIGN KEY(release_id,course_id) REFERENCES curriculum_releases(id,course_id)
    );
    CREATE INDEX checkpoint_evidence_owner_time ON checkpoint_skill_evidence(user_id,course_id,assisted,assessed_at DESC,attempt_id);
    CREATE FUNCTION protect_checkpoint_record() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN RAISE EXCEPTION 'Checkpoint evidence, receipts and access grants are immutable'; END $$;
    CREATE TRIGGER immutable_checkpoint_receipt BEFORE UPDATE OR DELETE ON checkpoint_issue_receipts
      FOR EACH ROW EXECUTE FUNCTION protect_checkpoint_record();
    CREATE TRIGGER immutable_checkpoint_grant BEFORE UPDATE OR DELETE ON course_access_grants
      FOR EACH ROW EXECUTE FUNCTION protect_checkpoint_record();
    CREATE TRIGGER immutable_checkpoint_evidence BEFORE UPDATE OR DELETE ON checkpoint_skill_evidence
      FOR EACH ROW EXECUTE FUNCTION protect_checkpoint_record();
    CREATE FUNCTION protect_checkpoint_attempt() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF OLD.scope='course-checkpoint' AND (OLD.submitted_at IS NOT NULL OR OLD.cancelled_at IS NOT NULL)
        AND NEW IS DISTINCT FROM OLD THEN RAISE EXCEPTION 'Closed checkpoint state is immutable'; END IF;
      IF OLD.scope='course-checkpoint' AND
        ROW(NEW.id,NEW.user_id,NEW.course_id,NEW.lesson_id,NEW.language,NEW.mode,NEW.content,NEW.scope,NEW.checkpoint_release_id,NEW.expires_at,NEW.created_at)
        IS DISTINCT FROM
        ROW(OLD.id,OLD.user_id,OLD.course_id,OLD.lesson_id,OLD.language,OLD.mode,OLD.content,OLD.scope,OLD.checkpoint_release_id,OLD.expires_at,OLD.created_at)
      THEN RAISE EXCEPTION 'Issued checkpoint scope, content and deadline are immutable'; END IF;
      RETURN NEW;
    END $$;
    CREATE TRIGGER immutable_checkpoint_attempt BEFORE UPDATE ON learning_attempts
      FOR EACH ROW EXECUTE FUNCTION protect_checkpoint_attempt();
    CREATE FUNCTION protect_checkpoint_result() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF EXISTS(SELECT 1 FROM learning_attempts WHERE id=OLD.attempt_id AND scope='course-checkpoint')
      THEN RAISE EXCEPTION 'Checkpoint results are immutable'; END IF;
      IF TG_OP='UPDATE' THEN
        IF EXISTS(SELECT 1 FROM learning_attempts WHERE id=NEW.attempt_id AND scope='course-checkpoint')
        THEN RAISE EXCEPTION 'Checkpoint results are immutable'; END IF;
        RETURN NEW;
      END IF;
      RETURN OLD;
    END $$;
    CREATE TRIGGER immutable_checkpoint_result BEFORE UPDATE OR DELETE ON learning_results
      FOR EACH ROW EXECUTE FUNCTION protect_checkpoint_result();
  `,
  );
}
