---
status: active
owner: architecture
last_verified: 2026-12-19
---

# Hợp đồng 60 cột JSONB (JSONB Contracts)

Hệ thống có chính xác **60 cột JSONB** (đối chiếu trực tiếp từ PostgreSQL/PGlite catalog qua `npx tsx scripts/introspect-schema.ts`: `learning` 40, `community` 8, `tutor` 5, `runtime` 7, `identity` 0). Các payload JSONB hiện được **định kiểu tĩnh tại tầng TypeScript** (compile-time interfaces trong `packages/contracts/` và `apps/`, kiểm tra đầu vào HTTP tại biên Fastify JSON Schema) — **chưa có runtime schema validator (như Zod/AJV) ở lớp repository** và mới có **9/60 cột (15%)** gắn ràng buộc `CHECK (jsonb_typeof(...) = ...)` tại tầng PostgreSQL.

> Quay lại: [Tổng quan Kiến trúc Dữ liệu](overview.md) | [Cổng Data Model](../data-model.md)

## 1. Danh mục đầy đủ 60 cột JSONB

| Domain | Bảng | Cột | Tệp nguồn định kiểu | Cấu trúc & Ràng buộc DDL |
|---|---|---|---|---|
| `learning` | `checkpoint_skill_evidence` | `skills` | `packages/contracts/course-checkpoint.ts` | `JSONB NOT NULL CHECK(jsonb_typeof(skills)='object')` — Map kỹ năng `Record<Skill, { score, correct, total, passed, assessed }>` theo từng kỹ năng checkpoint (`listening`, `reading`, `writing`, `speaking`, `grammar`, `vocabulary`). |
| `learning` | `content_quality_flags` | `reason_codes` | `apps/learning/content-telemetry.ts` | `JSONB NOT NULL DEFAULT '[]'` — Mảng mã lý do gắn cờ biên tập `ContentQualityReasonCode[]` (`high_abandon_rate`, `low_pass_rate`, `user_reported`, `audio_missing`, ...). |
| `learning` | `courses` | `content` | `packages/contracts/index.ts` | `JSONB NOT NULL` — Snapshot `Course` (`id`, `language`, `title`, `description`, `level`, `lessonCount`, `script`). |
| `learning` | `curriculum_publication_commands` | `result` | `packages/contracts/curriculum-release.ts` | `JSONB NOT NULL` — Snapshot phản hồi idempotent `CurriculumPublicationReceipt` (`release`, `headRevision`). |
| `learning` | `curriculum_releases` | `content` | `packages/contracts/curriculum-release.ts` | `JSONB NOT NULL` — Snapshot bản phát hành `CurriculumRelease` (`id`, `courseId`, `revision`, `requiredLessonIds`, `optionalLessonIds`, `frameworkRef`, `blueprintRef`, `status`, `validationPolicy`, `audioManifestSha256`). |
| `learning` | `curriculum_releases` | `course` | `packages/contracts/index.ts` | `JSONB NOT NULL` — Snapshot metadata khóa học `Course` gắn với bản phát hành (`id`, `language`, `title`, `level`, `lessonCount`). |
| `learning` | `curriculum_upgrades` | `from_completed` | `apps/learning/curriculum-upgrades.ts` | `JSONB NOT NULL` — Mảng chuỗi `lessonId: string[]` các bài đã hoàn thành trước khi nâng cấp giáo trình. |
| `learning` | `curriculum_upgrades` | `result` | `packages/contracts/curriculum-release.ts` | `JSONB NOT NULL` — Kết quả nâng cấp `CurriculumUpgradeReceipt` (`enrollmentId`, `fromReleaseId`, `toReleaseId`, `enrollmentRevision`, `carriedCompletedLessonIds`, `needsReviewLessonIds`, `previousCompletedLessonCount`). |
| `learning` | `enrollments` | `goals` | `apps/learning/repository.ts` | `JSONB NOT NULL DEFAULT '[]'` — Danh sách mục tiêu học tập của người dùng (`string[]`, ví dụ `travel`, `exam`, `work`). |
| `learning` | `enrollments` | `completed_lessons` | `apps/learning/repository.ts` | `JSONB NOT NULL DEFAULT '[]'` — Mảng định danh `lessonId: string[]` các bài học đã hoàn thành trong khóa. |
| `learning` | `enrollments` | `skill_profile` | `apps/learning/repository.ts` | `JSONB NOT NULL DEFAULT '{}'` — Hồ sơ năng lực theo kỹ năng (`listening`, `speaking`, `reading`, `writing`, `grammar`, `vocabulary` → mức điểm/độ tin cậy). |
| `learning` | `languages` | `readiness` | `apps/learning/repository.ts` | `JSONB NOT NULL DEFAULT '{}'` — Bản đồ sẵn sàng phát hành theo cờ `boolean` hoặc chuỗi trạng thái (`ui`, `lessons`, `audio`, `rubric`, `placement`, theo cấp độ ngôn ngữ). |
| `learning` | `learning_attempts` | `content` | `packages/contracts/index.ts` | `JSONB NOT NULL` — Snapshot đề bài `Attempt` (`kind?`, `form?: { releaseId, courseId }`, `questions[]`, `lessonVersion`, `scope`, `mode`, `text?`, `fourSkills?`, `diagnostic?`, `assessmentReading?`, `placementAccess?`). |
| `learning` | `learning_attempts` | `saved_answers` | `apps/learning/repository.ts` | `JSONB NOT NULL DEFAULT '{}'` + `CHECK(jsonb_typeof(saved_answers)='object')` (cho `scope='course-checkpoint'`) — Map bản nháp câu trả lời autosave `Record<questionId: string, answer: string>`. |
| `learning` | `learning_attempts` | `lesson_submitted_answers` | `apps/learning/repository.ts` | `JSONB` (nullable) — Map bài nộp cuối cùng của bài luyện thường `Record<questionId: string, answer: string>`. |
| `learning` | `learning_attempts` | `submitted_answers` | `apps/learning/checkpoint-migration.ts` | `JSONB` (nullable, ALTER) — Map bài nộp cuối cùng của lượt Checkpoint/Placement `Record<questionId: string, answer: string>`. |
| `learning` | `learning_attempts` | `observation_answered_ids` | `apps/learning/exam-observations.ts` | `JSONB` (nullable, ALTER) `CHECK(observation_answered_ids IS NULL OR jsonb_typeof(observation_answered_ids)='array')` — Mảng `questionId: string[]` đã trả lời tại thời điểm ghi nhận sự kiện giám sát thi. |
| `learning` | `learning_attempts` | `exam_integrity` | `packages/contracts/index.ts` | `JSONB` (nullable, ALTER) `CHECK(exam_integrity IS NULL OR jsonb_typeof(exam_integrity)='object')` — Tóm tắt đánh giá toàn vẹn phiên thi `ExamIntegrity` (`policyRevision`, `tabSwitchCount`, `tabSwitchLimit`, `terminationReason?`, `manualReviewRequired?`, `certifiedExamScore?`, `devtoolsMaxScore?`, `devtoolsSignalCount?`). |
| `learning` | `learning_exam_devtools_flags` | `reasons` | `packages/contracts/exam-devtools.ts` | `JSONB NOT NULL DEFAULT '[]'::jsonb` — Mảng mã tín hiệu bất thường `DevToolsSignalReason[]` (ví dụ `viewport_delta`, `debugger_pause`, `console_probe`). |
| `learning` | `learning_mock_attempts` | `content` | `packages/contracts/testbank.ts` | `JSONB NOT NULL` — Snapshot form đề thi thử (`MockExamSummary`, `questions`, `subjectiveTasks`, `passages`, `sourceHash`, `durationSeconds`, `timingBasis`). |
| `learning` | `learning_mock_attempts` | `answers` | `packages/contracts/testbank.ts` | `JSONB NOT NULL DEFAULT '{}'` — Câu trả lời thí sinh (`MockExamAttempt.answers`: `Record<string, string>` theo `questionId`). |
| `learning` | `learning_mock_attempts` | `result` | `packages/contracts/testbank.ts` | `JSONB` (nullable) — Kết quả chấm điểm server-side `MockExamResult` (`attemptId`, `formId`, `formRevision`, `reason`, `score`, `correct`, `total`, `unassessedTasks`, `subjectiveFeedback`, `questions`). |
| `learning` | `learning_placement_evidence` | `evidence` | `packages/contracts/placement.ts` | `JSONB NOT NULL` — Bằng chứng `PlacementEvidence` cho phần `speaking` hoặc `handwriting` (`section`, `score`, `passed`, `confidence`, `assessedAt`, `details` theo kỹ năng). |
| `learning` | `learning_placement_evidence_commands` | `result` | `apps/learning/placement-evidence.ts` | `JSONB` (nullable, `ALTER COLUMN result DROP NOT NULL` khi giữ lease) — Phản hồi idempotent lưu kết quả nộp bằng chứng placement (`PlacementEvidence`) theo `request_id`. |
| `learning` | `learning_recommender_events` | `context_json` | `packages/contracts/self-evolving-recommender.ts` | `JSONB NOT NULL` — Vector ngữ cảnh đề xuất `LearnerContextFeatures` (`isBeginner`, `dueLoadRatio`, `errorPressure`, `timeBudgetRatio`, `recencyGapRatio`). |
| `learning` | `learning_recommender_policy` | `policy_json` | `packages/contracts/self-evolving-recommender.ts` | `JSONB NOT NULL` — Trạng thái chính sách `RecommenderPolicyState` (`version`, `totalOutcomes`, `arms`: `alpha`/`beta`/`samples`, `recentArms`, `recentItemIds`, `updatedAt`). |
| `learning` | `learning_results` | `result` | `packages/contracts/index.ts` | `JSONB NOT NULL` — Chi tiết kết quả chấm điểm `Grade` (`attemptId`, `scoreBasis`, `outcome`, `skillBreakdown`, `feedback`, `review`, `recommendations`). |
| `learning` | `learning_srs_cards` | `card` | `packages/contracts/srs.ts` | `JSONB NOT NULL` — Trạng thái thẻ SRS `SrsCard` (`itemId`, `courseId`, `lessonId`, `lessonVersion`, `language`, `term`, `meaning`, `intervalDays`, `stability`, `difficulty`, `lapses`, `reviewCount`, `state`). |
| `learning` | `learning_srs_cards` | `previous_card` | `packages/contracts/srs.ts` | `JSONB` (nullable) — Snapshot `SrsCard` liền trước để hỗ trợ undo/khôi phục trạng thái thẻ. |
| `learning` | `learning_srs_commands` | `result` | `apps/learning/srs.ts` | `JSONB NOT NULL` — Phản hồi idempotent của lệnh SRS (`{ card: SrsCard, deck?: SrsDeck, review?: SrsReview }`) theo `(user_id, request_id)`. |
| `learning` | `learning_work` | `snapshot` | `packages/contracts/productive-work.ts` | `JSONB NOT NULL` — Snapshot bài làm tự do `ProductiveWork` (`id`, `lessonId`, `lessonVersion`, `taskId`, `kind`, `language`, `title`, `text`, `checks`, `status`, `revision`, `updatedAt`). |
| `learning` | `learning_work` | `checks` | `apps/learning/productive-work.ts` | `JSONB NOT NULL DEFAULT '[]'` — Mảng cờ kiểm tra tiêu chí tự động theo thứ tự rubric (`boolean[]`). |
| `learning` | `learning_work` | `feedback` | `packages/contracts/productive-work.ts` | `JSONB` (nullable) — Nhận xét chi tiết `WorkFeedback` theo rubric cho bài làm tự do (nullable trước khi chấm). |
| `learning` | `learning_work` | `practice` | `packages/contracts/productive-work.ts` | `JSONB` (nullable) — Ngữ cảnh bài luyện tập liên kết `WritingPractice` (`mode`: `typing`/`drawing`/`both`, `drawing?`: `guided-hanzi` `glyphs` hoặc `freehand` `strokes`). |
| `learning` | `learning_work_commands` | `result` | `apps/learning/productive-work.ts` | `JSONB NOT NULL` — Phản hồi idempotent lưu `ProductiveWork` / `WorkFeedback` theo `(user_id, request_id)`. |
| `learning` | `learning_work_feedback` | `feedback` | `packages/contracts/productive-work.ts` | `JSONB NOT NULL` — Bản ghi lịch sử phản hồi `WorkFeedback` gắn với một `work_id`. |
| `learning` | `lesson_revisions` | `content` | `packages/contracts/index.ts` | `JSONB NOT NULL` — Nội dung đầy đủ `Lesson` của một phiên bản bài học (`id`, `courseId`, `position`, `title`, `skill`, `level`, `version`, `text`, `explanation`, `vocabulary`, `unit`). |
| `learning` | `lessons` | `content` | `packages/contracts/index.ts` | `JSONB NOT NULL` — Nội dung phiên bản `Lesson` hiện hành (`id`, `courseId`, `position`, `level`, `version`, `text`, `questions`, ...). |
| `learning` | `pet_commands` | `result` | `packages/contracts/pet.ts` | `JSONB NOT NULL` — Phản hồi idempotent của lệnh tương tác Pet (`PetSnapshot` / `PetShareCard`). |
| `learning` | `study_share_cards` | `payload` | `packages/contracts/pet.ts` | `JSONB NOT NULL` — Dữ liệu thẻ chia sẻ tiến độ học tập `PetShareCard` đã lọc bỏ PII. |
| `learning` | `user_study_doc_attempts` | `feedback` | `packages/contracts/user-docs.ts` | `JSONB NOT NULL DEFAULT '{}'::jsonb` — Phản hồi chấm bài `UserDocQuizSubmitResult` / `UserDocWritingSubmitResult`. |
| `learning` | `user_study_doc_attempts` | `submission` | `apps/learning/user-docs.ts` | `JSONB NOT NULL DEFAULT '{}'::jsonb` — Dữ liệu bài nộp quiz hoặc writing (`answers` / `promptId`, `length`). |
| `learning` | `user_study_documents` | `quiz_questions` | `packages/contracts/user-docs.ts` | `JSONB NOT NULL DEFAULT '[]'::jsonb` — Danh sách câu hỏi quiz `UserDocQuizQuestionStored` kèm đáp án chỉ dùng phía server. |
| `learning` | `user_study_documents` | `sections` | `packages/contracts/user-docs.ts` | `JSONB NOT NULL DEFAULT '[]'::jsonb` — Danh sách đoạn đọc `UserDocReadingSection` tách xác định từ văn bản. |
| `learning` | `user_study_documents` | `vocabulary` | `packages/contracts/user-docs.ts` | `JSONB NOT NULL DEFAULT '[]'::jsonb` — Danh sách từ vựng `UserDocVocabItem` trích xuất từ tài liệu. |
| `learning` | `user_study_documents` | `writing_pack` | `packages/contracts/user-docs.ts` | `JSONB NOT NULL DEFAULT '{}'::jsonb` — Gói bài luyện viết `UserDocWritingPack` gồm dictation, Hanzi targets và summary rubric. |
| `community` | `community_media_commands` | `response` | `apps/community/media.ts` | `JSONB NOT NULL` — Phản hồi idempotent `{ preferences: MediaPreferences, revision: number }` theo `(user_id, request_id)`. |
| `community` | `community_media_preferences` | `preferences` | `packages/contracts/media-consent.ts` | `JSONB NOT NULL CHECK(jsonb_typeof(preferences)='object')` — Cấu trúc `MediaPreferences` (`defaultCamera`, `defaultMic`, `allowVideoInPractice`, `allowVideoInRanked`, `autoMuteOnJoin`). |
| `community` | `community_room_media_signals` | `signal` | `apps/community/room-media.ts` | `JSONB NOT NULL CHECK(jsonb_typeof(signal)='object')` — Payload WebRTC signaling (`type`: `offer`/`answer`/`ice-candidate`, `sdp?`, `candidate?`). |
| `community` | `community_room_recording_requests` | `participants` | `apps/community/room-media.ts` | `JSONB NOT NULL CHECK(jsonb_typeof(participants)='array' AND jsonb_array_length(participants)=2)` — Mảng chính xác 2 `user_id` (`[userA, userB]`) trong phòng xác nhận đồng thuận ghi hình. |
| `community` | `match_safety_events` | `snapshot` | `apps/community/safety.ts` | `JSONB NOT NULL CHECK(jsonb_typeof(snapshot)='object')` — Metadata sự kiện an toàn phòng (bất biến bởi trigger; **KHÔNG chứa `room_messages.text`**): `{ match, events: [{ id, user_id, client_id, created_at }], messageEventCount, eventsTruncated, sessions, signalReceipts, basis: "server-session-events", mediaRecorded: false, activeRankedFreeze }`. |
| `community` | `match_submissions` | `observation_answered_ids` | `apps/community/exam-observations.ts` | `JSONB` (nullable, ALTER) `CHECK(observation_answered_ids IS NULL OR jsonb_typeof(observation_answered_ids)='array')` — Mảng `questionId: string[]` đã trả lời dùng đối chiếu sự kiện giám sát trong trận xếp hạng. |
| `community` | `matches` | `questions` | `apps/community/repository.ts` | `JSONB NOT NULL` — Mảng `ContentQuestion[]` (`id`, `skill`, `prompt`, `options`, `answer`, `feedback`) chốt cho phiên ghép đôi 1:1. |
| `community` | `ranking_ratings` | `recent_form` | `apps/community/repository.ts` | `JSONB NOT NULL DEFAULT '[]'::jsonb` — Mảng kết quả các trận xếp hạng gần nhất gồm các ký tự `"W"`, `"D"`, `"L"` (`string[]`). |
| `tutor` | `assistant_messages` | `response` | `packages/contracts/assistant.ts` | `JSONB` (nullable) — Phản hồi có cấu trúc `AssistantReply` (`threadId`, `messageId`, `answer`, `source`, `liveAI`, `scopeRevision`, `citations?`). |
| `tutor` | `assistant_threads` | `scope` | `packages/contracts/assistant.ts` | `JSONB NOT NULL` — Phạm vi ngữ cảnh `AssistantScope` phân biệt theo `kind` (`product`, `course` + `courseId`/`releaseId`, `lesson` + `lessonId`/`version`, `checkpointPractice`, `ownedResource`). |
| `tutor` | `saved_resources` | `metadata` | `apps/tutor/library.ts` | `JSONB NOT NULL` — Snapshot `Resource` (`id`, `title`, `language`, `source`, `license`, `url?`, `excerpt?`) đã lưu vào thư viện cá nhân. |
| `tutor` | `tutor_history` | `response` | `packages/contracts/index.ts` | `JSONB NOT NULL` — Phản hồi `HelpResponse` đã chuẩn hóa của trợ lý trong bài học lưu theo `input_hash`. |
| `tutor` | `tutor_speaking` | `response` | `packages/contracts/speaking-feedback.ts` | `JSONB NOT NULL` — Kết quả đánh giá luyện nói & phát âm `SpeakingFeedback`. |
| `runtime` | `api_idempotency_keys` | `response_body` | `packages/runtime/idempotency.ts` | `JSONB NOT NULL` — Envelope HTTP JSON `{ data: ... }` được replay nguyên vẹn khi client gửi trùng `Idempotency-Key`. |
| `runtime` | `exam_observation_events` | `payload` | `packages/contracts/exam-observation.ts` | `JSONB NOT NULL` — Chi tiết sự kiện giám sát phiên thi `ExamObservation` (`eventId`, `sequence`, `kind`, `elapsedMs`, `questionId`). |
| `runtime` | `exam_observation_retained_summaries` | `summary` | `packages/runtime/observation-store.ts` | `JSONB NOT NULL` — Tóm tắt tổng hợp từ `summarizeObservations` (`storedEvents`, `droppedEvents`, `countsByKind`, `clampedCount`, `epochs`) giữ lại sau khi dọn sự kiện thô quá hạn 90 ngày. |
| `runtime` | `exam_observation_review_actions` | `response` | `packages/contracts/exam-observation-review.ts` | `JSONB NOT NULL` — Phản hồi idempotent `ObservationReview` cho thao tác giải trình/xử lý khiếu nại giám sát thi. |
| `runtime` | `exam_observation_reviews` | `summary` | `packages/contracts/exam-observation-review.ts` | `JSONB NOT NULL` — Tóm tắt trạng thái hồ sơ xem xét/khiếu nại `ObservationReviewCase` (`summary`). |
| `runtime` | `runtime_jobs` | `payload` | `packages/runtime/queue-pubsub-cron.ts` | `JSONB NOT NULL` — Object tham số đầu vào `Record<string, unknown>` của background job (Library-Only / Unwired). |
| `runtime` | `transactional_outbox` | `payload` | `packages/runtime/outbox-saga.ts` | `JSONB NOT NULL` — Object payload sự kiện domain (`eventId`, `userId`, ...) trong bảng outbox (Library-Only / Unwired). |

## 2. Khóa JSONB bị ràng buộc ở tầng DB & SQL (Breaking-Key Lock)

**Cấm đổi tên hoặc thay đổi kiểu dữ liệu** của bất kỳ đường dẫn JSONB nào dưới đây mà không thực hiện đủ chu trình Expand → Backfill → Switch → Contract, vì chúng bị ràng buộc trực tiếp bởi `CHECK` constraint, B-Tree Expression Index hoặc truy vấn SQL ép kiểu runtime:

### 2.1. Khóa cứng bởi PostgreSQL `CHECK` Constraint (Nổ lỗi DB ngay khi `INSERT`/`UPDATE`)

| Domain | Bảng.Cột | Biểu thức JSONB bị khóa | Nguồn DDL |
|---|---|---|---|
| `learning` | `learning_attempts.content` | `content ->> 'kind'`, `content #>> '{form,releaseId}'`, `content #>> '{form,courseId}'` | `apps/learning/checkpoint-migration.ts` (`scope = 'course-checkpoint'`) |

### 2.2. Khóa cứng bởi B-Tree Expression Index

| Domain | Bảng.Cột | Biểu thức JSONB bị khóa | Tên Index phụ thuộc |
|---|---|---|---|
| `learning` | `lesson_revisions.content` | `content ->> 'courseId'` | `lesson_revisions_course_id_idx` |
| `learning` | `learning_mock_attempts.content` | `content ->> 'sourceHash'` | `mock_attempts_open_source_hash_idx` |

### 2.3. Khóa cứng bởi SQL Query trực tiếp (`WHERE` / `ORDER BY` / `LATERAL`)

| Domain | Bảng.Cột | Đường dẫn JSONB đang bị truy vấn SQL | Tệp nguồn truy vấn |
|---|---|---|---|
| `learning` | `courses.content` | `content ->> 'level'` | `apps/learning/course-access.ts`, `apps/learning/repository.ts`, `apps/learning/study-plan.ts` |
| `learning` | `lessons.content`, `lesson_revisions.content` | `content ->> 'position'` (`::integer`), `content ->> 'id'`, `content ->> 'level'` (`::integer`), `content ->> 'courseId'`, `content -> 'title'`, `content -> 'unit'`, `content ->> 'version'`, `content ? 'version'`, `content ->> 'minutes'`, `content ->> 'skill'`, `content -> 'questions'` | `apps/learning/{adaptive-session,course-access,curriculum-publication,curriculum-releases,productive-work,recommender,repository,srs,study-plan,vault-lessons}.ts` |
| `learning` | `curriculum_releases.content`, `.course` | `content -> 'requiredLessonIds'`, `course ->> 'level'` (`='Foundation'`), `course -> 'title'` | `apps/learning/{course-access,curriculum-releases,curriculum-upgrades,repository,study-plan}.ts` |
| `learning` | `learning_srs_cards.card` | `card ->> 'term'`, `card ->> 'reviewCount'` (`::int`) | `apps/learning/adaptive-session.ts` |
| `learning` | `learning_attempts.content` | `content ->> 'kind'`, `content ->> 'language'`, `content -> 'questions'`, `content -> 'passages'`, `content -> 'fourSkills'`, `content -> 'diagnostic'`, `content -> 'assessmentReading'`, `content ? 'placementAccess'`, `content ->> 'text'` | `apps/learning/curriculum-upgrades.ts`, `apps/learning/mistake-clinic.ts`, `apps/learning/repository.ts` |
| `learning` | `learning_mock_attempts.content`, `.result` | `content ->> 'sourceHash'`, `content -> 'passageKinds'`, `content -> 'subjectiveTasks'`, `content ->> 'questionCount'` (`::int`), `content ->> 'subjectiveTaskCount'` (`::int`), `result -> 'score'`, `result -> 'correct'`, `result -> 'total'`, `result -> 'reason'` | `apps/learning/app.ts`, `apps/learning/testbank.ts` |
| `learning` | `learning_placement_evidence.evidence` | `evidence ->> 'requestId'` | `apps/learning/placement-evidence.ts` |
| `learning` | `learning_results.result` | `result ->> 'outcome'`, `result ->> 'score'`, `result -> 'feedback'`, `result -> 'review'`, `result -> 'questions'`, `result #>> '{checkpoint,releaseId}'` | `apps/learning/mistake-clinic.ts`, `apps/learning/recommender.ts`, `apps/learning/repository.ts` |
| `learning` | `learning_work.snapshot`, `.feedback` | `snapshot -> 'task'`, `snapshot ->> 'language'`, `feedback -> 'inputRevision'`, `feedback -> 'issues'`, `feedback ->> 'model'` | `apps/learning/mistake-clinic.ts`, `apps/learning/study-plan.ts` |
| `learning` | `curriculum_upgrades.result` | `result -> 'carriedCompletedLessonIds'` | `apps/learning/curriculum-upgrades.ts` |
| `learning` | Sub-element `LATERAL` / `jsonb_array_elements` aliases (`mistake-clinic.ts`, `repository.ts`, `testbank.ts`) | `q -> 'options'`, `q ->> 'id'`, `q ->> 'answer'`, `q ->> 'correct'`, `q ->> 'correctOption'`, `q ->> 'feedback'`, `q ->> 'passageId'`, `q ->> 'prompt'`, `q ->> 'rationale'`, `q ->> 'skill'`, `q ->> 'submittedOption'`, `o ->> 'id'`, `o ->> 'text'`, `p ->> 'id'`, `p ->> 'kind'`, `p ? 'kind'`, `f ->> 'correct'`, `f ->> 'questionId'`, `v ->> 'id'`, `v ->> 'selectedOption'`, `v ->> 'selectionKnown'`, `value -> 'message'`, `value ->> 'evidence'`, `value ->> 'replacement'` | `apps/learning/mistake-clinic.ts`, `apps/learning/repository.ts`, `apps/learning/testbank.ts` |
| `community` | `match_safety_events.snapshot` | `snapshot ->> 'activeRankedFreeze'` (`='true'`) | `apps/community/safety.ts` |

## 3. Ngưỡng kích thước & Kỷ luật tiến hóa JSONB

1. **Phiên bản hóa tĩnh vs tiến hóa JSONB trong DB (DB Schema Evolution Policy):**
   - **Dữ liệu tĩnh biên dịch:** `apps/learning/checkpoint-bank.ts`, `testbank-store.ts`, `vault-lessons.ts`, `vault.ts`, `writing-drills.ts` bắt buộc gắn `schemaVersion`.
   - **60 cột JSONB trong PostgreSQL:** Hiện mới có `learning_recommender_policy.policy_json.version` gắn phiên bản cấu trúc bên trong JSONB; 59 cột còn lại dựa vào kỷ luật **additive-only** và chuẩn hóa khi đọc (lazy-read defaults). Khi cần thay đổi cấu trúc có khả năng phá vỡ tương thích trên các cột dài hạn (`learning_attempts.content`, `learning_srs_cards.card`, `learning_work.feedback`, `learning_placement_evidence.evidence`), bắt buộc thêm trường nguyên dương `schemaVersion` vào payload mới, giữ nhánh đọc fallback cho bản ghi cũ (không `schemaVersion` = `v1`), và bổ sung bộ kiểm thực runtime (Zod/AJV) tại biên repository trước khi ghi DB.
2. **Ngưỡng kích thước & chống TOAST bloat:** Trần body HTTP mặc định là `256 KB`. Các cột snapshot lớn (`learning_attempts.content`, `learning_mock_attempts.content`, `curriculum_releases.content`, `lessons.content`) vượt ngưỡng TOAST `2 KB` cần tránh ghi đè toàn bộ dòng nhiều lần. **`[Target / Not Yet Applied — xem D-19]`**: cấu hình `fillfactor = 80` và `autovacuum_vacuum_scale_factor = 0.05` cho 4 bảng ghi đè thường xuyên (`learning_attempts`, `learning_mock_attempts`, `learning_srs_cards`, `learning_recommender_policy`) **chưa được áp trong bất kỳ migration/DDL hay `infra/` nào hiện tại** (xem [debt-and-readiness.md](debt-and-readiness.md) và [overview.md §5.2](overview.md)).
3. **Không lưu bí mật thô:** Tuyệt đối không lưu mật khẩu thô, JWT sống, OAuth token chưa mã hóa, hay audio PCM thô bên trong JSONB.
4. **Chống drift tự động:** `npm run docs:check` kiểm tra hai chiều danh sách 60 cột `JSONB` giữa DDL/code và §1, đồng thời quét trực tiếp các toán tử truy vấn JSONB SQL (`->`, `->>`, `#>`, `#>>`, `?`) trong `apps/` và `packages/runtime/` để đảm bảo không sót khóa ràng buộc nào trong §2.
5. **Nợ kỹ thuật kiểm thực tầng DB (51/60 cột chưa có `CHECK`):** Đúng 9 cột hiện có ràng buộc `CHECK (jsonb_typeof(...))` trong PostgreSQL catalog (`checkpoint_skill_evidence.skills`, `learning_attempts.saved_answers`, `learning_attempts.observation_answered_ids`, `learning_attempts.exam_integrity`, `community_media_preferences.preferences`, `community_room_media_signals.signal`, `community_room_recording_requests.participants`, `match_safety_events.snapshot`, `match_submissions.observation_answered_ids`). `npm run docs:check` đối chiếu trực tiếp cả tính `NOT NULL` lẫn trạng thái `CHECK (jsonb_typeof(...))` giữa bảng §1 và Physical Schema. Ở các đợt Expand tiếp theo, bổ sung `CHECK (jsonb_typeof(<col>) = 'object' | 'array') NOT VALID` rồi `VALIDATE CONSTRAINT` cho 51 cột còn lại để chặn dữ liệu sai kiểu gốc lọt qua ép kiểu TypeScript.
