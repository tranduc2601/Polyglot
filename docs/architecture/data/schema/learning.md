---
status: active
owner: architecture
last_verified: 2026-12-31
---

# Physical Schema — Domain `learning` (65 bảng)

> **Sinh tự động 100% từ PostgreSQL/PGlite catalog** (`pg_attribute`, `pg_constraint`, `pg_index`, `pg_trigger`) qua `npx tsx scripts/introspect-schema.ts --write-docs`. Không sửa tay các bảng bên dưới.

- **Phạm vi:** Giáo trình, học tập, FSRS-5, Mistake Clinic, Placement, Checkpoint, Mock Exam, Recommender, Vault, Pet
- **Tổng số bảng:** 65 | **Non-constraint Index:** 61 | **Trigger:** 10
- **Quay lại:** [Tổng quan Kiến trúc Dữ liệu](../overview.md) | [Cổng Data Model](../../data-model.md)

## 1. Data Dictionary (Cột & Ràng buộc thực tế từ DDL)

### `activity_events`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/repo/migrations.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `course_id` | `TEXT` | NOT NULL | — |
| `language` | `TEXT` | NOT NULL | — |
| `attempt_id` | `UUID` | NOT NULL | — |
| `kind` | `TEXT` | NOT NULL | — |
| `server_time` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (id)`; `UNIQUE (attempt_id)`

### `checkpoint_issue_receipts`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/checkpoint-migration.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `request_id` | `UUID` | NOT NULL | — |
| `payload_hash` | `TEXT` | NOT NULL | — |
| `attempt_id` | `UUID` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `FOREIGN KEY (attempt_id, user_id) REFERENCES learning_attempts(id, user_id)`; `PRIMARY KEY (user_id, request_id)`

### `checkpoint_skill_evidence`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/checkpoint-migration.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `attempt_id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `course_id` | `TEXT` | NOT NULL | — |
| `release_id` | `UUID` | NOT NULL | — |
| `bank_revision` | `TEXT` | NOT NULL | — |
| `blueprint_revision` | `TEXT` | NOT NULL | — |
| `policy_revision` | `TEXT` | NOT NULL | — |
| `assisted` | `BOOLEAN` | NOT NULL | — |
| `skills` | `JSONB` | NOT NULL | — |
| `assessed_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `CHECK (jsonb_typeof(skills) = 'object'::text)`; `FOREIGN KEY (attempt_id, user_id, course_id) REFERENCES learning_attempts(id, user_id, course_id)`; `FOREIGN KEY (release_id, course_id) REFERENCES curriculum_releases(id, course_id)`; `PRIMARY KEY (attempt_id)`

### `content_audit`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/repo/migrations.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `actor` | `UUID` | NOT NULL | — |
| `action` | `TEXT` | NOT NULL | — |
| `resource` | `TEXT` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (id)`

### `content_quality_flags`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/content-telemetry.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `content_kind` | `TEXT` | NOT NULL | — |
| `content_id` | `TEXT` | NOT NULL | — |
| `editorial_status` | `TEXT` | NOT NULL | `'ok'::text` |
| `reason_codes` | `JSONB` | NOT NULL | `'[]'::jsonb` |
| `flagged_at` | `TIMESTAMPTZ` | NULL | — |
| `reviewed_by` | `UUID` | NULL | — |
| `reviewed_at` | `TIMESTAMPTZ` | NULL | — |

- **Ràng buộc:** `CHECK (editorial_status = ANY (ARRAY['ok'::text, 'needs_review'::text, 'quarantined'::text]))`; `PRIMARY KEY (content_kind, content_id)`

### `content_quality_stats`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/content-telemetry.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `content_kind` | `TEXT` | NOT NULL | — |
| `content_id` | `TEXT` | NOT NULL | — |
| `attempts` | `INTEGER` | NOT NULL | `0` |
| `completions` | `INTEGER` | NOT NULL | `0` |
| `abandons` | `INTEGER` | NOT NULL | `0` |
| `correct_sum` | `DOUBLE PRECISION` | NOT NULL | `0` |
| `median_ms` | `INTEGER` | NULL | — |
| `flag_count` | `INTEGER` | NOT NULL | `0` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `CHECK (abandons >= 0)`; `CHECK (attempts >= 0)`; `CHECK (completions >= 0)`; `CHECK (content_kind = ANY (ARRAY['lesson'::text, 'question'::text, 'vault'::text, 'testbank'::text]))`; `CHECK (correct_sum >= 0::double precision)`; `CHECK (flag_count >= 0)`; `PRIMARY KEY (content_kind, content_id)`

### `content_quality_user_reports`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/content-telemetry.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `content_kind` | `TEXT` | NOT NULL | — |
| `content_id` | `TEXT` | NOT NULL | — |
| `reason` | `TEXT` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (user_id, content_kind, content_id)`

### `course_access_grants`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/checkpoint-migration.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `target_course_id` | `TEXT` | NOT NULL | — |
| `source_course_id` | `TEXT` | NOT NULL | — |
| `source_attempt_id` | `UUID` | NULL | — |
| `source_kind` | `TEXT` | NOT NULL | — |
| `policy_revision` | `TEXT` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `CHECK (source_kind = 'legacy'::text AND source_attempt_id IS NULL OR (source_kind = ANY (ARRAY['checkpoint'::text, 'placement'::text])) AND source_attempt_id IS NOT NULL)`; `CHECK (source_kind = ANY (ARRAY['legacy'::text, 'checkpoint'::text, 'placement'::text]))`; `FOREIGN KEY (source_attempt_id, user_id, source_course_id) REFERENCES learning_attempts(id, user_id, course_id)`; `FOREIGN KEY (source_course_id) REFERENCES courses(id)`; `FOREIGN KEY (target_course_id) REFERENCES courses(id)`; `PRIMARY KEY (user_id, target_course_id)`

### `courses`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/repo/migrations.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `TEXT` | NOT NULL | — |
| `language` | `TEXT` | NOT NULL | — |
| `content` | `JSONB` | NOT NULL | — |
| `published` | `BOOLEAN` | NOT NULL | `true` |

- **Ràng buộc:** `FOREIGN KEY (language) REFERENCES languages(code)`; `PRIMARY KEY (id)`

### `curriculum_heads`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/curriculum-releases.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `course_id` | `TEXT` | NOT NULL | — |
| `release_id` | `UUID` | NOT NULL | — |
| `revision` | `INTEGER` | NOT NULL | `1` |

- **Ràng buộc:** `CHECK (revision > 0)`; `FOREIGN KEY (course_id) REFERENCES courses(id)`; `FOREIGN KEY (release_id, course_id) REFERENCES curriculum_releases(id, course_id)`; `PRIMARY KEY (course_id)`

### `curriculum_publication_commands`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/curriculum-releases.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `actor` | `UUID` | NOT NULL | — |
| `request_id` | `UUID` | NOT NULL | — |
| `payload_hash` | `TEXT` | NOT NULL | — |
| `result` | `JSONB` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (actor, request_id)`

### `curriculum_release_lessons`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/curriculum-releases.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `release_id` | `UUID` | NOT NULL | — |
| `lesson_id` | `TEXT` | NOT NULL | — |
| `lesson_version` | `INTEGER` | NOT NULL | — |
| `ordinal` | `INTEGER` | NOT NULL | — |
| `required` | `BOOLEAN` | NOT NULL | — |

- **Ràng buộc:** `CHECK (ordinal > 0)`; `FOREIGN KEY (lesson_id, lesson_version) REFERENCES lesson_revisions(lesson_id, version)`; `FOREIGN KEY (release_id) REFERENCES curriculum_releases(id)`; `PRIMARY KEY (release_id, lesson_id)`; `UNIQUE (release_id, ordinal)`

### `curriculum_releases`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/curriculum-releases.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `course_id` | `TEXT` | NOT NULL | — |
| `revision` | `INTEGER` | NOT NULL | — |
| `content` | `JSONB` | NOT NULL | — |
| `course` | `JSONB` | NOT NULL | — |
| `sealed` | `BOOLEAN` | NOT NULL | `false` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `CHECK (revision > 0)`; `FOREIGN KEY (course_id) REFERENCES courses(id)`; `PRIMARY KEY (id)`; `UNIQUE (course_id, revision)`; `UNIQUE (id, course_id)`

### `curriculum_upgrades`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/curriculum-upgrades.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `enrollment_id` | `UUID` | NOT NULL | — |
| `request_id` | `UUID` | NOT NULL | — |
| `payload_hash` | `TEXT` | NOT NULL | — |
| `from_release_id` | `UUID` | NOT NULL | — |
| `to_release_id` | `UUID` | NOT NULL | — |
| `before_revision` | `INTEGER` | NOT NULL | — |
| `after_revision` | `INTEGER` | NOT NULL | — |
| `from_completed` | `JSONB` | NOT NULL | — |
| `result` | `JSONB` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE`; `FOREIGN KEY (from_release_id) REFERENCES curriculum_releases(id)`; `FOREIGN KEY (to_release_id) REFERENCES curriculum_releases(id)`; `PRIMARY KEY (id)`; `UNIQUE (enrollment_id, before_revision)`; `UNIQUE (user_id, request_id)`

### `daily_credits`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/repo/migrations.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `day` | `TEXT` | NOT NULL | — |
| `activity_id` | `UUID` | NOT NULL | — |

- **Ràng buộc:** `FOREIGN KEY (activity_id) REFERENCES activity_events(id)`; `PRIMARY KEY (user_id, day)`

### `enrollments`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/repo/migrations.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `course_id` | `TEXT` | NOT NULL | — |
| `language` | `TEXT` | NOT NULL | — |
| `goals` | `JSONB` | NOT NULL | `'[]'::jsonb` |
| `explanation_locale` | `TEXT` | NOT NULL | `'vi'::text` |
| `show_pinyin` | `BOOLEAN` | NOT NULL | `true` |
| `placement_level` | `INTEGER` | NULL | — |
| `completed_lessons` | `JSONB` | NOT NULL | `'[]'::jsonb` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `skill_profile` | `JSONB` | NOT NULL | `'{}'::jsonb` |
| `show_phonetics` | `BOOLEAN` | NULL | — |
| `release_id` | `UUID` | NULL | — |
| `curriculum_revision` | `INTEGER` | NOT NULL | `1` |

- **Ràng buộc:** `CHECK (curriculum_revision > 0)`; `FOREIGN KEY (release_id, course_id) REFERENCES curriculum_releases(id, course_id)`; `FOREIGN KEY (course_id) REFERENCES courses(id)`; `PRIMARY KEY (id)`; `UNIQUE (user_id, course_id)`

### `languages`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/repo/migrations.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `code` | `TEXT` | NOT NULL | — |
| `name` | `TEXT` | NOT NULL | — |
| `state` | `TEXT` | NOT NULL | — |
| `readiness` | `JSONB` | NOT NULL | `'{}'::jsonb` |

- **Ràng buộc:** `CHECK (state = ANY (ARRAY['draft'::text, 'published'::text]))`; `PRIMARY KEY (code)`

### `learner_pet_collection`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/pet.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `species` | `TEXT` | NOT NULL | — |
| `pet_name` | `TEXT` | NOT NULL | — |
| `is_active` | `BOOLEAN` | NOT NULL | `true` |
| `hunger` | `INTEGER` | NOT NULL | `80` |
| `mood_score` | `INTEGER` | NOT NULL | `85` |
| `affinity` | `INTEGER` | NOT NULL | `85` |
| `bond_xp` | `INTEGER` | NOT NULL | `0` |
| `vitals_at` | `TIMESTAMPTZ` | NOT NULL | `clock_timestamp()` |
| `last_active_at` | `TIMESTAMPTZ` | NOT NULL | `clock_timestamp()` |
| `last_fed_at` | `TIMESTAMPTZ` | NOT NULL | `clock_timestamp()` |
| `locked_at` | `TIMESTAMPTZ` | NULL | — |
| `offline_duration_ms` | `BIGINT` | NOT NULL | `0` |
| `locked_until` | `TIMESTAMPTZ` | NULL | — |
| `recovery_streak_target` | `INTEGER` | NOT NULL | `30` |
| `recovery_streak_days` | `INTEGER` | NOT NULL | `0` |
| `last_recovery_day` | `TEXT` | NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `clock_timestamp()` |

- **Ràng buộc:** `CHECK (affinity >= 0 AND affinity <= 100)`; `CHECK (bond_xp >= 0)`; `CHECK (hunger >= 0 AND hunger <= 100)`; `CHECK (mood_score >= 0 AND mood_score <= 100)`; `CHECK (offline_duration_ms >= 0)`; `CHECK (char_length(pet_name) >= 1 AND char_length(pet_name) <= 32)`; `CHECK (recovery_streak_days >= 0)`; `CHECK (recovery_streak_target >= 1)`; `CHECK (species = ANY (ARRAY['astra_fox'::text, 'ink_dragon'::text, 'celestial_owl'::text, 'dark_emperor_dragon'::text]))`; `PRIMARY KEY (id)`; `UNIQUE (user_id, species)`

### `learner_pets`

- **Trạng thái:** Legacy | **Nguồn SQL:** `apps/learning/pet.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `species` | `TEXT` | NOT NULL | — |
| `pet_name` | `TEXT` | NOT NULL | — |
| `hunger` | `INTEGER` | NOT NULL | `80` |
| `mood_score` | `INTEGER` | NOT NULL | `85` |
| `bond_xp` | `INTEGER` | NOT NULL | `0` |
| `vitals_at` | `TIMESTAMPTZ` | NOT NULL | `clock_timestamp()` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `clock_timestamp()` |

- **Ràng buộc:** `CHECK (bond_xp >= 0)`; `CHECK (hunger >= 0 AND hunger <= 100)`; `CHECK (mood_score >= 0 AND mood_score <= 100)`; `CHECK (char_length(pet_name) >= 1 AND char_length(pet_name) <= 32)`; `CHECK (species = ANY (ARRAY['astra_fox'::text, 'ink_dragon'::text, 'celestial_owl'::text, 'dark_emperor_dragon'::text]))`; `PRIMARY KEY (user_id)`

### `learner_timezones`

- **Trạng thái:** Legacy Cache | **Nguồn SQL:** `apps/learning/repo/migrations.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `timezone` | `TEXT` | NOT NULL | — |

- **Ràng buộc:** `PRIMARY KEY (user_id)`

### `learning_adaptive_preferences`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/mastery.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `onboarding_mode` | `TEXT` | NOT NULL | `'zero_start'::text` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `CHECK (onboarding_mode = ANY (ARRAY['zero_start'::text, 'standard'::text]))`; `PRIMARY KEY (user_id)`

### `learning_attempts`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/repo/migrations.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `course_id` | `TEXT` | NOT NULL | — |
| `lesson_id` | `TEXT` | NULL | — |
| `language` | `TEXT` | NOT NULL | — |
| `mode` | `TEXT` | NOT NULL | — |
| `content` | `JSONB` | NOT NULL | — |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | — |
| `submitted_at` | `TIMESTAMPTZ` | NULL | — |
| `payload_hash` | `TEXT` | NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `cancelled_at` | `TIMESTAMPTZ` | NULL | — |
| `saved_answers` | `JSONB` | NOT NULL | `'{}'::jsonb` |
| `answer_revision` | `INTEGER` | NOT NULL | `0` |
| `lesson_submitted_answers` | `JSONB` | NULL | — |
| `exam_integrity` | `JSONB` | NULL | — |
| `streak_timezone` | `TEXT` | NULL | — |
| `streak_timezone_revision` | `INTEGER` | NULL | — |
| `scope` | `TEXT` | NOT NULL | `'lesson'::text` |
| `checkpoint_release_id` | `UUID` | NULL | — |
| `answers_saved_at` | `TIMESTAMPTZ` | NULL | — |
| `submitted_answers` | `JSONB` | NULL | — |
| `observation_answered_ids` | `JSONB` | NULL | — |

- **Ràng buộc:** `CHECK (scope = 'course-checkpoint'::text AND lesson_id IS NULL AND checkpoint_release_id IS NOT NULL AND jsonb_typeof(saved_answers) = 'object'::text AND (answer_revision = 0 AND saved_answers = '{}'::jsonb AND answers_saved_at IS NULL OR answer_revision > 0 AND answers_saved_at IS NOT NULL AND answers_saved_at <= expires_at) AND (mode = ANY (ARRAY['exam'::text, 'practice'::text])) AND NOT (content ->> 'kind'::text) IS DISTINCT FROM 'course-checkpoint'::text AND NOT (content #>> '{form,releaseId}'::text[]) IS DISTINCT FROM checkpoint_release_id::text AND NOT (content #>> '{form,courseId}'::text[]) IS DISTINCT FROM course_id OR scope = 'lesson'::text AND lesson_id IS NOT NULL AND checkpoint_release_id IS NULL AND (mode = ANY (ARRAY['exam'::text, 'practice'::text])) OR scope = 'placement'::text AND lesson_id IS NOT NULL AND checkpoint_release_id IS NULL AND mode = 'placement'::text)`; `CHECK (exam_integrity IS NULL OR jsonb_typeof(exam_integrity) = 'object'::text)`; `CHECK (mode = ANY (ARRAY['practice'::text, 'exam'::text, 'placement'::text]))`; `CHECK (observation_answered_ids IS NULL OR jsonb_typeof(observation_answered_ids) = 'array'::text)`; `FOREIGN KEY (checkpoint_release_id, course_id) REFERENCES curriculum_releases(id, course_id)`; `PRIMARY KEY (id)`; `UNIQUE (id, user_id)`; `UNIQUE (id, user_id, course_id)`

### `learning_clinic_accounts`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/mistake-clinic.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |

- **Ràng buộc:** `PRIMARY KEY (user_id)`

### `learning_clinic_resolutions`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/mistake-clinic.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `mistake_id` | `TEXT` | NOT NULL | — |
| `resolved_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (user_id, mistake_id)`

### `learning_concept_mastery`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/mastery.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `concept_id` | `TEXT` | NOT NULL | — |
| `mastery_score` | `DOUBLE PRECISION` | NOT NULL | — |
| `fail_streak_7d` | `INTEGER` | NOT NULL | `0` |
| `total_attempts` | `INTEGER` | NOT NULL | `0` |
| `last_event_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `CHECK (fail_streak_7d >= 0)`; `CHECK (mastery_score >= 0::double precision AND mastery_score <= 1::double precision)`; `CHECK (total_attempts >= 0)`; `PRIMARY KEY (user_id, concept_id)`

### `learning_exam_devtools_flags`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/exam-devtools.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `attempt_id` | `UUID` | NOT NULL | — |
| `attempt_kind` | `TEXT` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `max_score` | `INTEGER` | NOT NULL | — |
| `signal_count` | `INTEGER` | NOT NULL | `1` |
| `flagged_for_review` | `BOOLEAN` | NOT NULL | `false` |
| `reasons` | `JSONB` | NOT NULL | `'[]'::jsonb` |
| `certified_exam_score` | `BOOLEAN` | NOT NULL | `false` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (attempt_id)`

### `learning_fsrs_profiles`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/srs.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `stability_scale` | `DOUBLE PRECISION` | NOT NULL | `1.0` |
| `desired_retention` | `DOUBLE PRECISION` | NOT NULL | `0.90` |
| `sample_count` | `INTEGER` | NOT NULL | `0` |
| `log_loss` | `DOUBLE PRECISION` | NULL | — |
| `calibrated_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (user_id)`

### `learning_mock_attempts`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/testbank.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `form_id` | `TEXT` | NOT NULL | — |
| `form_revision` | `TEXT` | NOT NULL | — |
| `content` | `JSONB` | NOT NULL | — |
| `answers` | `JSONB` | NOT NULL | `'{}'::jsonb` |
| `answer_revision` | `INTEGER` | NOT NULL | `0` |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | — |
| `result` | `JSONB` | NULL | — |
| `submitted_hash` | `TEXT` | NULL | — |
| `submitted_at` | `TIMESTAMPTZ` | NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (id)`

### `learning_mock_issue_commands`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/testbank.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `request_id` | `UUID` | NOT NULL | — |
| `input_hash` | `TEXT` | NOT NULL | — |
| `attempt_id` | `UUID` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `FOREIGN KEY (attempt_id) REFERENCES learning_mock_attempts(id)`; `PRIMARY KEY (user_id, request_id)`

### `learning_mock_progress`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/testbank.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `attempt_id` | `UUID` | NOT NULL | — |
| `stage` | `INTEGER` | NOT NULL | — |

- **Ràng buộc:** `CHECK (stage >= 0 AND stage <= 2)`; `FOREIGN KEY (attempt_id) REFERENCES learning_mock_attempts(id)`; `PRIMARY KEY (attempt_id)`

### `learning_mock_stage_commands`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/testbank.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `attempt_id` | `UUID` | NOT NULL | — |
| `request_id` | `UUID` | NOT NULL | — |
| `input_hash` | `TEXT` | NOT NULL | — |

- **Ràng buộc:** `FOREIGN KEY (attempt_id) REFERENCES learning_mock_attempts(id)`; `PRIMARY KEY (attempt_id, request_id)`

### `learning_notes`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/repo/migrations.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `target_kind` | `TEXT` | NOT NULL | — |
| `target_id` | `TEXT` | NOT NULL | — |
| `content` | `TEXT` | NOT NULL | — |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `CHECK (char_length(content) <= 4000)`; `CHECK (target_kind = ANY (ARRAY['lesson'::text, 'vault'::text, 'general'::text]))`; `PRIMARY KEY (user_id, target_kind, target_id)`

### `learning_onboarding_profiles`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/recommender.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `target_language` | `TEXT` | NOT NULL | `'en'::text` |
| `goal` | `TEXT` | NOT NULL | `'daily'::text` |
| `daily_minutes` | `INTEGER` | NOT NULL | `10` |
| `entry_path` | `TEXT` | NOT NULL | `'zero_start'::text` |
| `completed_at` | `TIMESTAMPTZ` | NULL | — |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `CHECK (daily_minutes >= 5 AND daily_minutes <= 120)`; `CHECK (entry_path = ANY (ARRAY['zero_start'::text, 'placement'::text]))`; `CHECK (goal = ANY (ARRAY['daily'::text, 'communication'::text, 'academic'::text, 'exam'::text, 'workplace'::text]))`; `CHECK (target_language = ANY (ARRAY['en'::text, 'zh'::text, 'vi'::text]))`; `PRIMARY KEY (user_id)`

### `learning_placement_evidence`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/placement-evidence.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `attempt_id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `section` | `TEXT` | NOT NULL | — |
| `evidence` | `JSONB` | NOT NULL | — |

- **Ràng buộc:** `CHECK (section = ANY (ARRAY['speaking'::text, 'handwriting'::text]))`; `FOREIGN KEY (attempt_id) REFERENCES learning_attempts(id)`; `PRIMARY KEY (attempt_id, section)`

### `learning_placement_evidence_commands`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/placement-evidence.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `request_id` | `UUID` | NOT NULL | — |
| `attempt_id` | `UUID` | NOT NULL | — |
| `input_hash` | `TEXT` | NOT NULL | — |
| `result` | `JSONB` | NULL | — |
| `lease_owner` | `UUID` | NULL | — |
| `lease_until` | `TIMESTAMPTZ` | NULL | — |

- **Ràng buộc:** `FOREIGN KEY (attempt_id) REFERENCES learning_attempts(id)`; `PRIMARY KEY (user_id, request_id)`

### `learning_placement_pronunciation_usage`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/placement-pronunciation.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `day` | `DATE` | NOT NULL | — |
| `seconds` | `BIGINT` | NOT NULL | — |

- **Ràng buộc:** `CHECK (seconds > 0)`; `PRIMARY KEY (day)`

### `learning_recommender_cohort`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/recommender.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `language` | `TEXT` | NOT NULL | — |
| `arm` | `TEXT` | NOT NULL | — |
| `alpha` | `DOUBLE PRECISION` | NOT NULL | `2.0` |
| `beta` | `DOUBLE PRECISION` | NOT NULL | `1.5` |
| `samples` | `INTEGER` | NOT NULL | `0` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `CHECK (arm = ANY (ARRAY['fsrs_due_review'::text, 'next_curriculum_lesson'::text, 'mistake_clinic_rescue'::text, 'root_bridge_repair'::text, 'vault_graded_reading'::text]))`; `CHECK (language = ANY (ARRAY['en'::text, 'zh'::text, 'vi'::text]))`; `PRIMARY KEY (language, arm)`

### `learning_recommender_events`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/recommender.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `language` | `TEXT` | NOT NULL | — |
| `arm` | `TEXT` | NOT NULL | — |
| `item_id` | `TEXT` | NOT NULL | — |
| `context_json` | `JSONB` | NOT NULL | — |
| `reward` | `DOUBLE PRECISION` | NULL | — |
| `outcome_kind` | `TEXT` | NOT NULL | `'impression'::text` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `resolved_at` | `TIMESTAMPTZ` | NULL | — |

- **Ràng buộc:** `CHECK (language = ANY (ARRAY['en'::text, 'zh'::text, 'vi'::text]))`; `PRIMARY KEY (id)`

### `learning_recommender_policy`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/recommender.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `language` | `TEXT` | NOT NULL | — |
| `policy_json` | `JSONB` | NOT NULL | — |
| `total_outcomes` | `INTEGER` | NOT NULL | `0` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `CHECK (language = ANY (ARRAY['en'::text, 'zh'::text, 'vi'::text]))`; `CHECK (total_outcomes >= 0)`; `PRIMARY KEY (user_id, language)`

### `learning_results`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/repo/migrations.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `attempt_id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `result` | `JSONB` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `FOREIGN KEY (attempt_id) REFERENCES learning_attempts(id)`; `PRIMARY KEY (attempt_id)`

### `learning_skill_signals`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/mastery.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `language` | `TEXT` | NOT NULL | — |
| `channel` | `TEXT` | NOT NULL | — |
| `concept_id` | `TEXT` | NULL | — |
| `accuracy` | `DOUBLE PRECISION` | NOT NULL | — |
| `latency_ms` | `INTEGER` | NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `CHECK (accuracy >= 0::double precision AND accuracy <= 1::double precision)`; `CHECK (channel = ANY (ARRAY['quiz'::text, 'srs'::text, 'dictation'::text, 'shadowing'::text, 'handwriting'::text]))`; `CHECK (language = ANY (ARRAY['en'::text, 'zh'::text, 'vi'::text]))`; `CHECK (latency_ms IS NULL OR latency_ms >= 0)`; `PRIMARY KEY (id)`

### `learning_srs_accounts`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/srs.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `total_reviews` | `INTEGER` | NOT NULL | `0` |

- **Ràng buộc:** `PRIMARY KEY (user_id)`

### `learning_srs_cards`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/srs.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `item_id` | `TEXT` | NOT NULL | — |
| `course_id` | `TEXT` | NOT NULL | — |
| `lesson_id` | `TEXT` | NOT NULL | — |
| `card` | `JSONB` | NOT NULL | — |
| `due_at` | `TIMESTAMPTZ` | NOT NULL | — |
| `last_reviewed_at` | `TIMESTAMPTZ` | NOT NULL | — |
| `state` | `TEXT` | NOT NULL | `'active'::text` |
| `buried_until` | `TIMESTAMPTZ` | NULL | — |
| `lapse_count` | `INTEGER` | NOT NULL | `0` |
| `previous_card` | `JSONB` | NULL | — |
| `previous_due_at` | `TIMESTAMPTZ` | NULL | — |
| `previous_last_reviewed_at` | `TIMESTAMPTZ` | NULL | — |

- **Ràng buộc:** `PRIMARY KEY (user_id, item_id)`

### `learning_srs_commands`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/srs.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `request_id` | `UUID` | NOT NULL | — |
| `payload_hash` | `TEXT` | NOT NULL | — |
| `result` | `JSONB` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (user_id, request_id)`

### `learning_srs_review_log`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/srs.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `item_id` | `TEXT` | NOT NULL | — |
| `rating` | `SMALLINT` | NOT NULL | — |
| `elapsed_days` | `DOUBLE PRECISION` | NOT NULL | — |
| `stability_before` | `DOUBLE PRECISION` | NOT NULL | — |
| `predicted_r` | `DOUBLE PRECISION` | NOT NULL | — |
| `recalled` | `BOOLEAN` | NOT NULL | — |
| `reviewed_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `CHECK (elapsed_days >= 0::double precision)`; `CHECK (predicted_r >= 0::double precision AND predicted_r <= 1::double precision)`; `CHECK (rating >= 1 AND rating <= 4)`; `CHECK (stability_before >= 0::double precision)`; `PRIMARY KEY (id)`

### `learning_streak_accounts`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/streak.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `timezone` | `TEXT` | NOT NULL | — |
| `revision` | `INTEGER` | NOT NULL | `0` |

- **Ràng buộc:** `CHECK (revision >= 0)`; `PRIMARY KEY (user_id)`

### `learning_streak_events`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/streak.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `kind` | `TEXT` | NOT NULL | — |
| `source_id` | `UUID` | NOT NULL | — |
| `server_time` | `TIMESTAMPTZ` | NOT NULL | — |
| `timezone` | `TEXT` | NOT NULL | — |
| `credit_day` | `TEXT` | NOT NULL | — |

- **Ràng buộc:** `CHECK (credit_day ~ '^\d{4}-\d{2}-\d{2}$'::text)`; `CHECK (kind = ANY (ARRAY['lesson'::text, 'checkpoint'::text, 'srs'::text, 'mock'::text]))`; `FOREIGN KEY (user_id) REFERENCES learning_streak_accounts(user_id)`; `PRIMARY KEY (user_id, kind, source_id)`

### `learning_streak_freezes`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/repo/migrations.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `available_count` | `INTEGER` | NOT NULL | `1` |
| `last_used_day` | `TEXT` | NULL | — |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `CHECK (available_count >= 0 AND available_count <= 10)`; `PRIMARY KEY (user_id)`

### `learning_vault_progress`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/vault-progress.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `resource_id` | `TEXT` | NOT NULL | — |
| `section_index` | `INTEGER` | NOT NULL | `0` |
| `total_sections` | `INTEGER` | NOT NULL | `1` |
| `percent` | `INTEGER` | NOT NULL | `0` |
| `completed` | `BOOLEAN` | NOT NULL | `false` |
| `last_read_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `CHECK (percent >= 0 AND percent <= 100)`; `CHECK (section_index >= 0)`; `CHECK (total_sections >= 1)`; `PRIMARY KEY (user_id, resource_id)`

### `learning_work`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/productive-work.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `lesson_id` | `TEXT` | NOT NULL | — |
| `lesson_version` | `INTEGER` | NOT NULL | — |
| `task_id` | `TEXT` | NOT NULL | — |
| `snapshot` | `JSONB` | NOT NULL | — |
| `text` | `TEXT` | NOT NULL | — |
| `checks` | `JSONB` | NOT NULL | `'[]'::jsonb` |
| `status` | `TEXT` | NOT NULL | — |
| `revision` | `INTEGER` | NOT NULL | — |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `feedback` | `JSONB` | NULL | — |
| `practice` | `JSONB` | NULL | — |

- **Ràng buộc:** `CHECK (status = ANY (ARRAY['draft'::text, 'submitted'::text, 'self-reviewed'::text]))`; `PRIMARY KEY (id)`; `UNIQUE (user_id, lesson_id, lesson_version, task_id)`

### `learning_work_accounts`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/productive-work.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |

- **Ràng buộc:** `PRIMARY KEY (user_id)`

### `learning_work_commands`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/productive-work.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `request_id` | `UUID` | NOT NULL | — |
| `payload_hash` | `TEXT` | NOT NULL | — |
| `result` | `JSONB` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (user_id, request_id)`

### `learning_work_feedback`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/productive-work.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `work_id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `revision` | `INTEGER` | NOT NULL | — |
| `feedback` | `JSONB` | NOT NULL | — |

- **Ràng buộc:** `FOREIGN KEY (work_id) REFERENCES learning_work(id)`; `PRIMARY KEY (work_id, revision)`

### `lesson_revisions`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/repo/migrations.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `lesson_id` | `TEXT` | NOT NULL | — |
| `version` | `INTEGER` | NOT NULL | — |
| `content` | `JSONB` | NOT NULL | — |
| `actor` | `UUID` | NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (lesson_id, version)`

### `lessons`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/repo/migrations.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `TEXT` | NOT NULL | — |
| `course_id` | `TEXT` | NOT NULL | — |
| `version` | `INTEGER` | NOT NULL | — |
| `content` | `JSONB` | NOT NULL | — |

- **Ràng buộc:** `FOREIGN KEY (course_id) REFERENCES courses(id)`; `PRIMARY KEY (id)`; `UNIQUE (id, version)`

### `pet_activity_receipts`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/pet.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `event_kind` | `TEXT` | NOT NULL | — |
| `source_id` | `TEXT` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (user_id, event_kind, source_id)`

### `pet_commands`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/pet.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `request_id` | `UUID` | NOT NULL | — |
| `payload_hash` | `TEXT` | NOT NULL | — |
| `result` | `JSONB` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (user_id, request_id)`

### `pet_food_inventory`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/pet.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `food_kind` | `TEXT` | NOT NULL | — |
| `quantity` | `INTEGER` | NOT NULL | `0` |

- **Ràng buộc:** `CHECK (food_kind = ANY (ARRAY['star_kibble'::text, 'ink_biscuit'::text, 'prism_nectar'::text]))`; `CHECK (quantity >= 0)`; `PRIMARY KEY (user_id, food_kind)`

### `pet_mission_progress`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/pet.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `mission_id` | `TEXT` | NOT NULL | — |
| `period_key` | `TEXT` | NOT NULL | — |
| `progress` | `INTEGER` | NOT NULL | `0` |
| `target` | `INTEGER` | NOT NULL | — |
| `claimed_at` | `TIMESTAMPTZ` | NULL | — |

- **Ràng buộc:** `CHECK (progress >= 0)`; `CHECK (target > 0)`; `PRIMARY KEY (user_id, mission_id, period_key)`

### `review_items`

- **Trạng thái:** Legacy | **Nguồn SQL:** `apps/learning/repo/migrations.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `course_id` | `TEXT` | NOT NULL | — |
| `lesson_id` | `TEXT` | NOT NULL | — |
| `question_id` | `TEXT` | NOT NULL | — |
| `due_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `mistakes` | `INTEGER` | NOT NULL | `1` |

- **Ràng buộc:** `PRIMARY KEY (id)`; `UNIQUE (user_id, course_id, question_id)`

### `study_share_cards`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/pet.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `share_day` | `TEXT` | NOT NULL | — |
| `payload` | `JSONB` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (id)`; `UNIQUE (user_id, share_day)`

### `user_study_doc_attempts`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/repo/migrations.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `doc_id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `kind` | `TEXT` | NOT NULL | — |
| `score` | `INTEGER` | NOT NULL | — |
| `submission` | `JSONB` | NOT NULL | `'{}'::jsonb` |
| `feedback` | `JSONB` | NOT NULL | `'{}'::jsonb` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `CHECK (kind = ANY (ARRAY['quiz'::text, 'dictation'::text, 'summary'::text]))`; `CHECK (score >= 0 AND score <= 100)`; `FOREIGN KEY (doc_id) REFERENCES user_study_documents(id) ON DELETE CASCADE`; `PRIMARY KEY (id)`

### `user_study_documents`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/repo/migrations.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `title` | `TEXT` | NOT NULL | — |
| `source_format` | `TEXT` | NOT NULL | — |
| `source_filename` | `TEXT` | NULL | — |
| `language` | `TEXT` | NOT NULL | — |
| `char_count` | `INTEGER` | NOT NULL | — |
| `cleaned_text` | `TEXT` | NOT NULL | — |
| `sections` | `JSONB` | NOT NULL | `'[]'::jsonb` |
| `vocabulary` | `JSONB` | NOT NULL | `'[]'::jsonb` |
| `quiz_questions` | `JSONB` | NOT NULL | `'[]'::jsonb` |
| `writing_pack` | `JSONB` | NOT NULL | `'{}'::jsonb` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `CHECK (char_count > 0 AND char_count <= 120000)`; `CHECK (language = ANY (ARRAY['en'::text, 'zh'::text]))`; `CHECK (source_format = ANY (ARRAY['txt'::text, 'md'::text, 'pdf'::text, 'docx'::text, 'paste'::text]))`; `PRIMARY KEY (id)`

### `vault_course_lessons`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/vault-lessons.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `course_id` | `TEXT` | NOT NULL | — |
| `source_path` | `TEXT` | NOT NULL | — |
| `unit_key` | `TEXT` | NOT NULL | — |
| `lesson_id` | `TEXT` | NOT NULL | — |
| `lesson_version` | `INTEGER` | NOT NULL | — |
| `resource_id` | `TEXT` | NOT NULL | — |
| `source_hash` | `TEXT` | NOT NULL | — |

- **Ràng buộc:** `FOREIGN KEY (course_id) REFERENCES courses(id)`; `FOREIGN KEY (lesson_id) REFERENCES lessons(id)`; `FOREIGN KEY (lesson_id, lesson_version) REFERENCES lesson_revisions(lesson_id, version)`; `PRIMARY KEY (course_id, source_path, unit_key)`

### `vault_lesson_completions`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/learning/vault-lessons.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `lesson_id` | `TEXT` | NOT NULL | — |
| `lesson_version` | `INTEGER` | NOT NULL | — |
| `attempt_id` | `UUID` | NOT NULL | — |
| `completed_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `FOREIGN KEY (attempt_id) REFERENCES learning_attempts(id)`; `FOREIGN KEY (lesson_id, lesson_version) REFERENCES lesson_revisions(lesson_id, version)`; `PRIMARY KEY (user_id, lesson_id, lesson_version)`; `UNIQUE (attempt_id)`


## 2. Danh mục Index (61 non-constraint indexes — giữ nguyên biểu thức & `WHERE`)

| Bảng | Tên Index | Kiểu | Biểu thức cột | Điều kiện lọc (`WHERE`) |
|---|---|---|---|---|
| `activity_events` | `activity_events_user_time_idx` | BTREE | `user_id, server_time DESC` | — |
| `checkpoint_issue_receipts` | `checkpoint_receipt_owner_time` | BTREE | `user_id, created_at DESC` | — |
| `checkpoint_skill_evidence` | `checkpoint_evidence_owner_time` | BTREE | `user_id, course_id, assisted, assessed_at DESC, attempt_id` | — |
| `content_quality_flags` | `content_quality_flags_status_idx` | BTREE | `editorial_status, content_kind, content_id` | — |
| `content_quality_stats` | `content_quality_stats_flags_idx` | BTREE | `flag_count DESC, updated_at DESC` | — |
| `content_quality_user_reports` | `content_quality_user_reports_content_idx` | BTREE | `content_kind, content_id` | — |
| `content_quality_user_reports` | `content_quality_user_reports_user_time_idx` | BTREE | `user_id, created_at DESC` | — |
| `curriculum_release_lessons` | `release_lesson_revision_idx` | BTREE | `lesson_id, lesson_version` | — |
| `curriculum_upgrades` | `curriculum_upgrades_owner_idx` | BTREE | `user_id, enrollment_id, created_at DESC, id` | — |
| `curriculum_upgrades` | `curriculum_upgrades_owner_rev_idx` | BTREE | `user_id, enrollment_id, after_revision DESC` | — |
| `enrollments` | `enrollments_owner_created_idx` | BTREE | `user_id, created_at DESC, id` | — |
| `enrollments` | `enrollments_user_created_idx` | BTREE | `user_id, created_at` | — |
| `learner_pet_collection` | `learner_pet_collection_user_active_idx` | BTREE | `user_id, is_active DESC, created_at` | — |
| `learning_attempts` | `attempts_owner_idx` | BTREE | `user_id, created_at DESC` | — |
| `learning_attempts` | `checkpoint_active_owner_course` | UNIQUE BTREE | `user_id, course_id` | `((scope = 'course-checkpoint'::text) AND (submitted_at IS NULL) AND (cancelled_at IS NULL))` |
| `learning_attempts` | `checkpoint_owner_history` | BTREE | `user_id, course_id, created_at DESC, id DESC` | `(scope = 'course-checkpoint'::text)` |
| `learning_attempts` | `learning_attempts_active_exam_idx` | BTREE | `user_id, expires_at DESC` | `((mode = ANY (ARRAY['exam'::text, 'placement'::text])) AND (submitted_at IS NULL) AND (cancelled_at IS NULL))` |
| `learning_attempts` | `learning_attempts_active_idx` | BTREE | `user_id, course_id, created_at DESC` | `((submitted_at IS NULL) AND (cancelled_at IS NULL))` |
| `learning_attempts` | `learning_attempts_active_lesson_idx` | BTREE | `user_id, lesson_id, created_at DESC, id DESC` | `((submitted_at IS NULL) AND (cancelled_at IS NULL) AND (mode <> 'placement'::text))` |
| `learning_attempts` | `learning_attempts_one_open_lesson_idx` | UNIQUE BTREE | `user_id, course_id, lesson_id` | `((submitted_at IS NULL) AND (cancelled_at IS NULL) AND (mode <> 'placement'::text))` |
| `learning_attempts` | `learning_attempts_placement_hist_idx` | BTREE | `user_id, course_id, created_at DESC, id DESC` | `(mode = 'placement'::text)` |
| `learning_attempts` | `learning_attempts_placement_lang_submitted_idx` | BTREE | `user_id, language, submitted_at DESC, id DESC` | `((mode = 'placement'::text) AND (submitted_at IS NOT NULL) AND (cancelled_at IS NULL))` |
| `learning_attempts` | `learning_attempts_submitted_idx` | BTREE | `user_id, submitted_at DESC` | `((submitted_at IS NOT NULL) AND (cancelled_at IS NULL))` |
| `learning_attempts` | `learning_attempts_user_course_lesson_idx` | BTREE | `user_id, course_id, lesson_id` | — |
| `learning_exam_devtools_flags` | `learning_exam_devtools_user_idx` | BTREE | `user_id, updated_at DESC` | — |
| `learning_mock_attempts` | `learning_mock_attempts_submitted_idx` | BTREE | `user_id, submitted_at DESC` | `((submitted_at IS NOT NULL) AND (result IS NOT NULL))` |
| `learning_mock_attempts` | `mock_attempt_owner` | BTREE | `user_id, created_at DESC, id` | — |
| `learning_mock_attempts` | `mock_attempt_owner_desc_idx` | BTREE | `user_id, created_at DESC, id DESC` | — |
| `learning_mock_attempts` | `mock_attempts_open_expiry_idx` | BTREE | `user_id, expires_at` | `(result IS NULL)` |
| `learning_mock_attempts` | `mock_attempts_open_source_hash_idx` | BTREE | `user_id, ((content ->> 'sourceHash'::text)), expires_at` | `((submitted_at IS NULL) AND (result IS NULL))` |
| `learning_mock_attempts` | `mock_one_active_form` | UNIQUE BTREE | `user_id, form_id` | `(result IS NULL)` |
| `learning_mock_issue_commands` | `learning_mock_issue_commands_created_idx` | BTREE | `created_at` | — |
| `learning_notes` | `learning_notes_user_updated_idx` | BTREE | `user_id, updated_at DESC` | — |
| `learning_placement_evidence` | `placement_evidence_owner` | BTREE | `user_id, attempt_id` | — |
| `learning_recommender_events` | `learning_recommender_events_user_idx` | BTREE | `user_id, language, created_at DESC` | — |
| `learning_results` | `learning_results_user_created_idx` | BTREE | `user_id, created_at DESC, attempt_id DESC` | — |
| `learning_skill_signals` | `learning_signals_user_lang_idx` | BTREE | `user_id, language, created_at DESC` | — |
| `learning_skill_signals` | `learning_signals_weak_idx` | BTREE | `user_id, language, created_at DESC` | `(accuracy < (0.7)::double precision)` |
| `learning_srs_cards` | `learning_srs_cards_active_due_idx` | BTREE | `user_id, due_at` | `(state = 'active'::text)` |
| `learning_srs_cards` | `learning_srs_cards_user_course_due_idx` | BTREE | `user_id, course_id, due_at` | `(state = 'active'::text)` |
| `learning_srs_cards` | `learning_srs_cards_user_due_idx` | BTREE | `user_id, due_at` | — |
| `learning_srs_cards` | `learning_srs_owner_due` | BTREE | `user_id, course_id, due_at` | — |
| `learning_srs_commands` | `learning_srs_commands_created_idx` | BTREE | `created_at` | — |
| `learning_srs_review_log` | `learning_srs_log_user_idx` | BTREE | `user_id, reviewed_at DESC` | — |
| `learning_streak_events` | `learning_streak_day` | BTREE | `user_id, credit_day` | — |
| `learning_streak_freezes` | `learning_streak_freezes_updated_idx` | BTREE | `updated_at DESC` | — |
| `learning_vault_progress` | `learning_vault_progress_user_idx` | BTREE | `user_id, last_read_at DESC` | — |
| `learning_work` | `learning_work_owner_idx` | BTREE | `user_id, updated_at DESC` | — |
| `learning_work_commands` | `learning_work_commands_time_idx` | BTREE | `user_id, created_at` | — |
| `learning_work_feedback` | `learning_work_feedback_owner` | BTREE | `user_id, work_id, revision DESC` | — |
| `lesson_revisions` | `lesson_revisions_course_id_idx` | BTREE | `((content ->> 'courseId'::text)), lesson_id` | — |
| `lessons` | `lessons_course_version_idx` | BTREE | `course_id, version DESC` | — |
| `pet_activity_receipts` | `pet_activity_receipts_lookup_idx` | BTREE | `user_id, event_kind, created_at DESC` | — |
| `pet_commands` | `pet_commands_created_idx` | BTREE | `created_at` | — |
| `pet_mission_progress` | `pet_mission_user_period` | BTREE | `user_id, period_key` | — |
| `review_items` | `review_items_user_due_idx` | BTREE | `user_id, due_at` | — |
| `review_items` | `review_owner_course_due_idx` | BTREE | `user_id, course_id, due_at` | — |
| `user_study_doc_attempts` | `user_study_doc_attempts_doc_user_idx` | BTREE | `doc_id, user_id, created_at DESC` | — |
| `user_study_doc_attempts` | `user_study_doc_attempts_user_created_idx` | BTREE | `user_id, created_at DESC` | — |
| `user_study_documents` | `user_study_documents_user_created_idx` | BTREE | `user_id, created_at DESC, id DESC` | — |
| `vault_course_lessons` | `vault_course_lesson_id` | BTREE | `lesson_id, lesson_version` | — |

## 3. Triggers PostgreSQL (10)

| Bảng | Tên Trigger | Định nghĩa thực tế (`pg_get_triggerdef`) |
|---|---|---|
| `checkpoint_issue_receipts` | `immutable_checkpoint_receipt` | `CREATE TRIGGER immutable_checkpoint_receipt BEFORE DELETE OR UPDATE ON checkpoint_issue_receipts FOR EACH ROW EXECUTE FUNCTION protect_checkpoint_record()` |
| `checkpoint_skill_evidence` | `immutable_checkpoint_evidence` | `CREATE TRIGGER immutable_checkpoint_evidence BEFORE DELETE OR UPDATE ON checkpoint_skill_evidence FOR EACH ROW EXECUTE FUNCTION protect_checkpoint_record()` |
| `course_access_grants` | `immutable_checkpoint_grant` | `CREATE TRIGGER immutable_checkpoint_grant BEFORE DELETE OR UPDATE ON course_access_grants FOR EACH ROW EXECUTE FUNCTION protect_checkpoint_record()` |
| `curriculum_release_lessons` | `immutable_release_lessons` | `CREATE TRIGGER immutable_release_lessons BEFORE INSERT OR DELETE OR UPDATE ON curriculum_release_lessons FOR EACH ROW EXECUTE FUNCTION protect_curriculum_release_lesson()` |
| `curriculum_releases` | `immutable_release` | `CREATE TRIGGER immutable_release BEFORE DELETE OR UPDATE ON curriculum_releases FOR EACH ROW EXECUTE FUNCTION protect_curriculum_release()` |
| `curriculum_upgrades` | `immutable_curriculum_upgrade` | `CREATE TRIGGER immutable_curriculum_upgrade BEFORE DELETE OR UPDATE ON curriculum_upgrades FOR EACH ROW EXECUTE FUNCTION protect_curriculum_upgrade()` |
| `learning_attempts` | `immutable_checkpoint_attempt` | `CREATE TRIGGER immutable_checkpoint_attempt BEFORE UPDATE ON learning_attempts FOR EACH ROW EXECUTE FUNCTION protect_checkpoint_attempt()` |
| `learning_attempts` | `legacy_attempt_scope` | `CREATE TRIGGER legacy_attempt_scope BEFORE INSERT ON learning_attempts FOR EACH ROW EXECUTE FUNCTION infer_legacy_attempt_scope()` |
| `learning_results` | `immutable_checkpoint_result` | `CREATE TRIGGER immutable_checkpoint_result BEFORE DELETE OR UPDATE ON learning_results FOR EACH ROW EXECUTE FUNCTION protect_checkpoint_result()` |
| `lesson_revisions` | `immutable_released_lesson_revision` | `CREATE TRIGGER immutable_released_lesson_revision BEFORE DELETE OR UPDATE ON lesson_revisions FOR EACH ROW EXECUTE FUNCTION protect_released_lesson_revision()` |

## 4. Biểu đồ phụ thuộc Khóa ngoại (Physical FK Graph — 32 cạnh)

Mũi tên `cha --> con` thể hiện bảng cha phải tồn tại trước khi chèn bảng con, và khi xóa phải xóa bảng con trước bảng cha.

```mermaid
flowchart LR
  activity_events --> daily_credits
  courses --> course_access_grants
  courses --> curriculum_heads
  courses --> curriculum_releases
  courses --> enrollments
  courses --> lessons
  courses --> vault_course_lessons
  curriculum_releases --> checkpoint_skill_evidence
  curriculum_releases --> curriculum_heads
  curriculum_releases --> curriculum_release_lessons
  curriculum_releases --> curriculum_upgrades
  curriculum_releases --> enrollments
  curriculum_releases --> learning_attempts
  enrollments --> curriculum_upgrades
  languages --> courses
  learning_attempts --> checkpoint_issue_receipts
  learning_attempts --> checkpoint_skill_evidence
  learning_attempts --> course_access_grants
  learning_attempts --> learning_placement_evidence
  learning_attempts --> learning_placement_evidence_commands
  learning_attempts --> learning_results
  learning_attempts --> vault_lesson_completions
  learning_mock_attempts --> learning_mock_issue_commands
  learning_mock_attempts --> learning_mock_progress
  learning_mock_attempts --> learning_mock_stage_commands
  learning_streak_accounts --> learning_streak_events
  learning_work --> learning_work_feedback
  lesson_revisions --> curriculum_release_lessons
  lesson_revisions --> vault_course_lessons
  lesson_revisions --> vault_lesson_completions
  lessons --> vault_course_lessons
  user_study_documents --> user_study_doc_attempts
```
