import type { Database } from "../../packages/runtime/database.js";
import { AppError } from "../../packages/runtime/security.js";
import {
  createService,
  authorizeRequests,
  identityValidator,
  type PrincipalValidator,
  objectSchema,
  principalOf,
  requireRole,
  stringSchema,
} from "../../packages/runtime/http.js";
import { createLearningRepository } from "./repository.js";
import { createProductiveWorkRepository } from "./productive-work.js";
import type { SaveProductiveWork } from "../../packages/contracts/productive-work.js";
import {
  courseSchema,
  lessonSchema,
  writingPracticeSchema,
  publishCurriculumSchema,
  rollbackCurriculumSchema,
  enrollmentIdSchema,
  upgradeCurriculumSchema,
  upgradeHistoryQuerySchema,
} from "./schemas.js";
import type {
  PublishCurriculumRelease,
  RollbackCurriculumRelease,
  UpgradeCurriculum,
} from "../../packages/contracts/curriculum-release.js";
import type { Course } from "../../packages/contracts/index.js";
import type { ContentLesson } from "./content.js";
import type { IssueCheckpoint } from "../../packages/contracts/course-checkpoint.js";
import { createLearningObservations } from "./exam-observations.js";
import { registerObservationRoutes } from "../../packages/runtime/observation-http.js";
import { registerVaultRoutes } from "./vault.js";
import {
  registerPlacementEvidence,
  type PlacementPronunciation,
} from "./placement-evidence.js";
import {
  localSpeechProvider,
  type SpeechProvider,
} from "../tutor/local-speech.js";
import { createPlacementPronunciation } from "./placement-pronunciation.js";
import { registerMasteryRoutes } from "./mastery.js";
import { registerAdaptiveSessionRoutes } from "./adaptive-session.js";
import { registerContentTelemetryRoutes } from "./content-telemetry.js";
import { registerTestbankRoutes } from "./testbank.js";
import { registerSrsRoutes } from "./srs.js";
import { registerMistakeClinicRoutes } from "./mistake-clinic.js";
import { registerPetRoutes } from "./pet.js";
import { preloadWritingCharacterIndex } from "./writing-drills.js";

export async function createLearningApp({
  db,
  secret,
  services,
  authorize,
  courseCheckpoints = {
    enabled: process.env.COURSE_CHECKPOINTS_ENABLED === "1",
  },
  examObservations = { enabled: process.env.EXAM_OBSERVATIONS_ENABLED === "1" },
  placement = { fourSkills: true },
  zeroStart = { enabled: process.env.ZERO_START_BOOT_ENABLED === "1" },
  testbank = {},
}: {
  db: Database;
  secret: string;
  services?: Record<string, string>;
  authorize?: PrincipalValidator;
  courseCheckpoints?: { enabled: boolean; publicRoot?: string };
  examObservations?: { enabled: boolean };
  placement?: {
    fourSkills?: boolean;
    publicRoot?: string;
    speech?: SpeechProvider;
    pronunciation?: PlacementPronunciation;
  };
  zeroStart?: { enabled: boolean };
  testbank?: { root?: string; errataPath?: string | null };
}) {
  const repository = await createLearningRepository(
    db,
    courseCheckpoints,
    {
      ...placement,
      publicRoot: placement.publicRoot ?? courseCheckpoints.publicRoot,
    },
    zeroStart,
  );
  void preloadWritingCharacterIndex();
  const work = await createProductiveWorkRepository(db);
  const app = createService("learning", db, 262144, { internalSecret: secret });
  authorizeRequests(
    app,
    secret,
    authorize ?? identityValidator(secret, services?.identity),
  );
  await registerTestbankRoutes(app, db, secret, testbank);
  registerVaultRoutes(app, secret, undefined, {
    isSourceLockedForUser: async (userId, sourceHash) => {
      const active = await db.query(
        `SELECT 1 FROM learning_mock_attempts
         WHERE user_id=$1 AND submitted_at IS NULL AND result IS NULL
           AND expires_at>clock_timestamp() AND content->>'sourceHash'=$2
         LIMIT 1`,
        [userId, sourceHash],
      );
      return active.rows.length > 0;
    },
  });
  await registerSrsRoutes(app, db, secret);
  await registerMistakeClinicRoutes(app, db, secret);
  await registerPetRoutes(app, db, secret);
  await registerMasteryRoutes(app, db, secret);
  await registerAdaptiveSessionRoutes(app, db, secret);
  await registerContentTelemetryRoutes(app, db, secret);
  registerPlacementEvidence(app, db, secret, {
    speech: placement.speech ?? localSpeechProvider(),
    pronunciation:
      placement.pronunciation ?? (await createPlacementPronunciation(db)),
  });
  const observationSchema =
    examObservations.enabled ||
    (
      await db.query(
        "SELECT 1 FROM schema_migrations WHERE version='learning-011'",
      )
    ).rows.length > 0;
  let observationStore = observationSchema
    ? createLearningObservations(db)
    : undefined;
  if (observationStore) await observationStore;
  registerObservationRoutes(app, secret, "/v1/attempts", async () => {
    if (
      !observationStore &&
      (
        await db.query(
          "SELECT 1 FROM schema_migrations WHERE version='learning-011'",
        )
      ).rows.length
    )
      observationStore ??= createLearningObservations(db);
    return observationStore ?? null;
  });
  const goals = { type: "array", maxItems: 8, items: stringSchema(40) };
  app.get<{
    Querystring: {
      lessonId?: string;
      courseId?: string;
      scope?: "course-checkpoint";
    };
  }>(
    "/v1/attempts/active",
    {
      schema: {
        querystring: objectSchema(
          {
            lessonId: stringSchema(80),
            courseId: stringSchema(80),
            scope: { type: "string", enum: ["course-checkpoint"] },
          },
          [],
        ),
      },
    },
    async (request) => ({
      data: await repository.activeAttempt(
        principalOf(request, secret),
        request.query,
      ),
    }),
  );
  app.addHook("onSend", async (request, reply, payload) => {
    if (
      /^\/v1\/(?:admin\/)?(courses|lessons|enrollments|attempts|history|review|srs|clinic|dashboard|study-plan|learning-policy|adaptive-preferences|adaptive|content-quality|work|time|pet)(?:[/?]|$)/.test(
        request.url,
      )
    )
      reply.header("cache-control", "private, no-store");
    return payload;
  });
  app.get("/v1/courses", async (request) => ({
    data: await repository.catalog(
      request.headers.authorization ? principalOf(request, secret) : undefined,
    ),
  }));
  app.get<{ Params: { id: string } }>("/v1/courses/:id", async (request) => ({
    data: await repository.course(
      request.params.id,
      request.headers.authorization ? principalOf(request, secret) : undefined,
    ),
  }));
  app.get<{
    Params: { id: string };
    Querystring: { page?: number; pageSize?: number };
  }>(
    "/v1/courses/:id/supplemental-lessons",
    {
      schema: {
        querystring: objectSchema(
          {
            page: { type: "integer", minimum: 1, maximum: 100000 },
            pageSize: { type: "integer", minimum: 1, maximum: 50 },
          },
          [],
        ),
      },
    },
    async (request) => ({
      data: await repository.supplementalLessons(
        request.params.id,
        request.headers.authorization
          ? principalOf(request, secret)
          : undefined,
        request.query.page,
        request.query.pageSize,
      ),
    }),
  );
  const checkpointCourseParams = objectSchema({
    id: { type: "string", pattern: "^[a-z0-9-]{2,80}$" },
  });
  app.get<{ Params: { id: string }; Querystring: { retakeOf?: string } }>(
    "/v1/courses/:id/placement/preparation",
    {
      schema: {
        params: checkpointCourseParams,
        querystring: objectSchema(
          { retakeOf: { type: "string", format: "uuid" } },
          [],
        ),
      },
    },
    async (request) => {
      const principal = principalOf(request, secret);
      const data = await repository.placementPreparation(principal, request.params.id, request.query.retakeOf);
      if (data.attempt && !("result" in data.attempt && data.attempt.result)) {
        try {
          const result = await repository.submit(principal, data.attempt.id, {}, true);
          return { data: { ...data, attempt: { ...data.attempt, state: "submitted" as const, result } } };
        } catch (error) {
          if (!(error instanceof AppError) || error.code !== "ATTEMPT_NOT_EXPIRED") throw error;
        }
      }
      return { data };
    },
  );
  app.get<{ Params: { id: string; questionId: string } }>(
    "/v1/attempts/:id/practice-context/:questionId",
    {
      schema: {
        params: objectSchema({
          id: { type: "string", format: "uuid" },
          questionId: { type: "string", pattern: "^cp-[a-f0-9]{32}$" },
        }),
      },
    },
    async (request) => ({
      data: await repository.checkpointPracticeContext(
        principalOf(request, secret),
        request.params.id,
        request.params.questionId,
      ),
    }),
  );
  app.post<{ Params: { id: string }; Body: { attemptId: string } }>(
    "/v1/courses/:id/placement-access",
    {
      schema: {
        params: checkpointCourseParams,
        body: objectSchema({ attemptId: { type: "string", format: "uuid" } }),
      },
    },
    async (request) => ({
      data: await repository.reusePlacementAccess(
        principalOf(request, secret),
        request.params.id,
        request.body.attemptId,
      ),
    }),
  );
  app.get<{
    Params: { id: string };
    Querystring: { mode?: "exam" | "practice" };
  }>(
    "/v1/courses/:id/checkpoint/eligibility",
    {
      schema: {
        params: checkpointCourseParams,
        querystring: objectSchema(
          { mode: { type: "string", enum: ["exam", "practice"] } },
          [],
        ),
      },
    },
    async (request) => ({
      data: await repository.checkpointEligibility(
        principalOf(request, secret),
        request.params.id,
        request.query.mode,
      ),
    }),
  );
  app.get<{ Params: { id: string; requestId: string } }>(
    "/v1/courses/:id/checkpoint/receipts/:requestId",
    {
      schema: {
        params: objectSchema({
          id: stringSchema(80),
          requestId: { type: "string", format: "uuid" },
        }),
      },
    },
    async (request) => ({
      data: await repository.checkpointIssueReceipt(
        principalOf(request, secret),
        request.params.id,
        request.params.requestId,
      ),
    }),
  );
  app.post<{ Params: { id: string }; Body: IssueCheckpoint }>(
    "/v1/courses/:id/checkpoint/attempts",
    {
      schema: {
        params: checkpointCourseParams,
        body: objectSchema(
          {
            requestId: { type: "string", format: "uuid" },
            releaseId: { type: "string", format: "uuid" },
            previewId: { type: "string", pattern: "^[a-f0-9]{64}$" },
            retakeOf: { type: "string", format: "uuid" },
            mode: { type: "string", enum: ["exam", "practice"] },
          },
          ["requestId", "releaseId", "previewId"],
        ),
      },
    },
    async (request, reply) =>
      reply.status(201).send({
        data: await repository.issueCheckpoint(
          principalOf(request, secret),
          request.params.id,
          request.body,
        ),
      }),
  );
  app.get<{ Params: { id: string } }>(
    "/v1/courses/:id/skill-profile",
    {
      schema: {
        params: checkpointCourseParams,
        querystring: objectSchema({}, []),
      },
    },
    async (request) => ({
      data: await repository.checkpointSkillProfile(
        principalOf(request, secret),
        request.params.id,
      ),
    }),
  );
  app.get<{ Params: { id: string } }>(
    "/v1/attempts/:id",
    {
      schema: {
        params: objectSchema({ id: { type: "string", format: "uuid" } }),
        querystring: objectSchema({}, []),
      },
    },
    async (request) => ({
      data: await repository.attempt(
        principalOf(request, secret),
        request.params.id,
      ),
    }),
  );
  app.get<{
    Querystring: { q?: string; language?: "en" | "zh" | "vi"; limit?: number };
  }>(
    "/v1/lessons/search",
    {
      schema: {
        querystring: objectSchema(
          {
            q: stringSchema(160, 0),
            language: { type: "string", enum: ["en", "zh", "vi"] },
            limit: { type: "integer", minimum: 1, maximum: 30 },
          },
          [],
        ),
      },
    },
    async (request) => ({
      data: await repository.searchLessons(
        request.query,
        request.headers.authorization ? principalOf(request, secret) : undefined,
      ),
    }),
  );
  app.get<{ Params: { id: string } }>("/v1/lessons/:id", async (request) => ({
    data: await repository.lesson(
      request.params.id,
      request.headers.authorization ? principalOf(request, secret) : undefined,
    ),
  }));
  app.get<{ Params: { id: string; version: number } }>(
    "/v1/lessons/:id/versions/:version",
    {
      schema: {
        params: objectSchema({
          id: stringSchema(80),
          version: { type: "integer", minimum: 1, maximum: 2147483646 },
        }),
      },
    },
    async (request) => ({
      data: await repository.ownedLessonVersion(
        principalOf(request, secret),
        request.params.id,
        request.params.version,
      ),
    }),
  );
  app.get("/v1/enrollments", async (request) => ({
    data: await repository.enrollments(principalOf(request, secret)),
  }));
  app.get<{ Params: { id: string } }>(
    "/v1/enrollments/:id/curriculum-upgrade",
    { schema: { params: enrollmentIdSchema } },
    async (request) => ({
      data: await repository.curriculumUpgradePreview(
        principalOf(request, secret),
        request.params.id,
      ),
    }),
  );
  app.post<{ Params: { id: string }; Body: UpgradeCurriculum }>(
    "/v1/enrollments/:id/curriculum-upgrade",
    { schema: { params: enrollmentIdSchema, body: upgradeCurriculumSchema } },
    async (request) => ({
      data: await repository.upgradeCurriculum(
        principalOf(request, secret),
        request.params.id,
        request.body,
      ),
    }),
  );
  app.get<{ Params: { id: string }; Querystring: { beforeRevision?: number } }>(
    "/v1/enrollments/:id/curriculum-upgrade/history",
    {
      schema: {
        params: enrollmentIdSchema,
        querystring: upgradeHistoryQuerySchema,
      },
    },
    async (request) => ({
      data: await repository.curriculumUpgradeHistory(
        principalOf(request, secret),
        request.params.id,
        request.query.beforeRevision,
      ),
    }),
  );
  app.post<{ Body: { courseId: string; goals: string[] } }>(
    "/v1/enrollments",
    { schema: { body: objectSchema({ courseId: stringSchema(80), goals }) } },
    async (request, reply) =>
      reply.status(201).send({
        data: await repository.enroll(
          principalOf(request, secret),
          request.body,
        ),
      }),
  );
  app.patch<{
    Params: { id: string };
    Body: {
      explanationLocale?: string;
      showPinyin?: boolean;
      showPhonetics?: boolean;
      goals?: string[];
    };
  }>(
    "/v1/enrollments/:id/preferences",
    {
      schema: {
        params: objectSchema({ id: { type: "string", format: "uuid" } }),
        body: {
          ...objectSchema(
            {
              explanationLocale: { type: "string", enum: ["vi", "en", "zh"] },
              showPinyin: { type: "boolean" },
              showPhonetics: { type: "boolean" },
              goals,
            },
            [],
          ),
          minProperties: 1,
        },
      },
    },
    async (request) => ({
      data: await repository.preferences(
        principalOf(request, secret),
        request.params.id,
        request.body,
      ),
    }),
  );
  app.post<{ Body: { lessonId: string; mode: "practice" | "exam" } }>(
    "/v1/attempts",
    {
      schema: {
        body: objectSchema({
          lessonId: stringSchema(80),
          mode: { type: "string", enum: ["practice", "exam"] },
        }),
      },
    },
    async (request, reply) =>
      reply.status(201).send({
        data: await repository.issue(
          principalOf(request, secret),
          request.body,
        ),
      }),
  );
  app.post<{
    Body: { courseId: string; retakeOf?: string; previewId?: string };
  }>(
    "/v1/placement",
    {
      schema: {
        body: objectSchema(
          {
            courseId: stringSchema(80),
            retakeOf: { type: "string", format: "uuid" },
            previewId: { type: "string", pattern: "^[a-f0-9]{64}$" },
          },
          ["courseId"],
        ),
      },
    },
    async (request, reply) =>
      reply.status(201).send({
        data: await repository.issuePlacement(
          principalOf(request, secret),
          request.body.courseId,
          request.body.retakeOf,
          request.body.previewId,
        ),
      }),
  );
  app.post<{
    Params: { id: string };
    Body: { answers: Record<string, string> };
  }>(
    "/v1/attempts/:id/submit",
    {
      schema: {
        params: objectSchema({ id: { type: "string", format: "uuid" } }),
        body: objectSchema({
          answers: {
            type: "object",
            maxProperties: 30,
            additionalProperties: stringSchema(2000, 0),
          },
        }),
      },
    },
    async (request) => ({
      data: await repository.submit(
        principalOf(request, secret),
        request.params.id,
        request.body.answers,
      ),
    }),
  );
  app.put<{
    Params: { id: string };
    Body: { answers: Record<string, string>; expectedRevision: number };
  }>(
    "/v1/attempts/:id/answers",
    {
      schema: {
        params: objectSchema({ id: { type: "string", format: "uuid" } }),
        body: objectSchema({
          answers: {
            type: "object",
            maxProperties: 30,
            additionalProperties: stringSchema(2000, 0),
          },
          expectedRevision: { type: "integer", minimum: 0, maximum: 1000000 },
        }),
      },
    },
    async (request) => ({
      data: await repository.savePlacementAnswers(
        principalOf(request, secret),
        request.params.id,
        request.body.answers,
        request.body.expectedRevision,
      ),
    }),
  );
  app.post<{ Params: { id: string } }>(
    "/v1/attempts/:id/finish",
    {
      schema: {
        params: objectSchema({ id: { type: "string", format: "uuid" } }),
        body: objectSchema({}, []),
      },
    },
    async (request) => ({
      data: await repository.submit(
        principalOf(request, secret),
        request.params.id,
        {},
        true,
      ),
    }),
  );
  app.get("/v1/review", async (request) => ({
    data: await repository.review(principalOf(request, secret)),
  }));
  app.get("/v1/study-plan", async (request) => ({
    data: await repository.studyPlan(principalOf(request, secret)),
  }));
  app.get<{ Params: { id: string } }>(
    "/v1/attempts/:id/answer-review",
    {
      schema: {
        params: objectSchema({ id: { type: "string", format: "uuid" } }),
      },
    },
    async (request) => ({
      data: await repository.placementAnswerReview(
        principalOf(request, secret),
        request.params.id,
      ),
    }),
  );
  app.post<{ Params: { id: string }; Body: Record<string, never> }>(
    "/v1/attempts/:id/abandon",
    {
      schema: {
        params: objectSchema({ id: { type: "string", format: "uuid" } }),
        body: objectSchema({}, []),
      },
    },
    async (request) => ({
      data: await repository.abandonPlacement(
        principalOf(request, secret),
        request.params.id,
      ),
    }),
  );
  app.post<{ Params: { id: string } }>(
    "/v1/attempts/:id/cancel",
    {
      schema: {
        params: objectSchema({ id: { type: "string", format: "uuid" } }),
      },
    },
    async (request) => ({
      data: await repository.cancelAttempt(
        principalOf(request, secret),
        request.params.id,
      ),
    }),
  );
  app.get("/v1/history", async (request) => ({
    data: await repository.history(principalOf(request, secret)),
  }));
  app.get<{ Querystring: { lessonId: string } }>(
    "/v1/work",
    {
      schema: { querystring: objectSchema({ lessonId: stringSchema(80) }) },
    },
    async (request) => ({
      data: await work.list(
        principalOf(request, secret),
        request.query.lessonId,
      ),
    }),
  );
  app.get("/v1/work/history", async (request) => ({
    data: await work.history(principalOf(request, secret)),
  }));
  app.get<{ Params: { id: string } }>(
    "/v1/work/:id/feedback",
    {
      schema: {
        params: objectSchema({ id: { type: "string", format: "uuid" } }),
      },
    },
    async (request) => ({
      data: await work.feedbackHistory(
        principalOf(request, secret),
        request.params.id,
      ),
    }),
  );
  app.post<{ Body: SaveProductiveWork }>(
    "/v1/work",
    {
      schema: {
        body: objectSchema(
          {
            requestId: { type: "string", format: "uuid" },
            lessonId: stringSchema(80),
            taskId: stringSchema(100),
            lessonVersion: { type: "integer", minimum: 1, maximum: 10000 },
            expectedRevision: { type: "integer", minimum: 0, maximum: 1000000 },
            text: stringSchema(20000, 0),
            checks: { type: "array", maxItems: 8, items: { type: "boolean" } },
            action: { type: "string", enum: ["save", "submit", "self-review"] },
            practice: writingPracticeSchema,
          },
          [
            "requestId",
            "lessonId",
            "taskId",
            "lessonVersion",
            "expectedRevision",
            "text",
            "checks",
            "action",
          ],
        ),
      },
    },
    async (request) => ({
      data: await work.save(principalOf(request, secret), request.body),
    }),
  );
  app.get("/v1/dashboard", async (request) => ({
    data: await repository.dashboard(principalOf(request, secret)),
  }));
  app.get("/v1/learning-policy", async (request) => ({
    data: {
      examActive: await repository.activeExam(principalOf(request, secret)),
    },
  }));
  app.get("/v1/adaptive-preferences", async (request) => ({
    data: await repository.adaptivePreferences(principalOf(request, secret)),
  }));
  app.put<{ Body: { onboardingMode: "zero_start" | "standard" } }>(
    "/v1/adaptive-preferences",
    {
      schema: {
        body: objectSchema({
          onboardingMode: { type: "string", enum: ["zero_start", "standard"] },
        }),
      },
    },
    async (request) => ({
      data: await repository.saveAdaptivePreferences(
        principalOf(request, secret),
        request.body,
      ),
    }),
  );
  app.get("/v1/admin/languages", async (request) => {
    requireRole(principalOf(request, secret), "editor");
    return { data: await repository.languages() };
  });
  app.get("/v1/admin/courses", async (request) => {
    requireRole(principalOf(request, secret), "editor");
    return { data: await repository.adminCourses() };
  });
  app.get<{ Params: { id: string } }>(
    "/v1/admin/courses/:id/releases",
    async (request) => {
      requireRole(principalOf(request, secret), "editor");
      return { data: await repository.curriculumReleases(request.params.id) };
    },
  );
  app.post<{ Params: { id: string }; Body: PublishCurriculumRelease }>(
    "/v1/admin/courses/:id/releases/validate",
    { schema: { body: publishCurriculumSchema } },
    async (request, reply) => {
      reply.header("cache-control", "private, no-store");
      return {
        data: await repository.checkCurriculumRelease(
          principalOf(request, secret),
          request.params.id,
          request.body,
        ),
      };
    },
  );
  app.post<{ Params: { id: string }; Body: PublishCurriculumRelease }>(
    "/v1/admin/courses/:id/releases",
    { schema: { body: publishCurriculumSchema } },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      requireRole(principal, "admin");
      return reply.status(201).send({
        data: await repository.publishCurriculumRelease(
          principal,
          request.params.id,
          request.body,
        ),
      });
    },
  );
  app.post<{ Params: { id: string }; Body: RollbackCurriculumRelease }>(
    "/v1/admin/courses/:id/releases/rollback",
    { schema: { body: rollbackCurriculumSchema } },
    async (request) => {
      const principal = principalOf(request, secret);
      requireRole(principal, "admin");
      return {
        data: await repository.rollbackCurriculumRelease(
          principal,
          request.params.id,
          request.body,
        ),
      };
    },
  );
  app.get<{ Params: { id: string } }>(
    "/v1/admin/lessons/:id",
    async (request) => {
      requireRole(principalOf(request, secret), "editor");
      return { data: await repository.adminLesson(request.params.id) };
    },
  );
  app.post<{ Body: Course }>(
    "/v1/admin/courses",
    { schema: { body: courseSchema } },
    async (request, reply) => {
      const p = principalOf(request, secret);
      requireRole(p, "editor");
      return reply
        .status(201)
        .send({ data: await repository.addCourse(p, request.body) });
    },
  );
  app.put<{
    Params: { id: string };
    Body: { expectedVersion: number; lesson: ContentLesson };
  }>(
    "/v1/admin/lessons/:id",
    {
      schema: {
        body: objectSchema({
          expectedVersion: { type: "integer", minimum: 0 },
          lesson: lessonSchema,
        }),
      },
    },
    async (request) => {
      const p = principalOf(request, secret);
      requireRole(p, "editor");
      return {
        data: await repository.saveLesson(
          p,
          request.params.id,
          request.body.expectedVersion,
          request.body.lesson,
        ),
      };
    },
  );
  app.put<{
    Params: { code: string };
    Body: {
      curriculum: boolean;
      translations: boolean;
      audio: boolean;
      assessment: boolean;
      evidence: string;
    };
  }>(
    "/v1/admin/languages/:code/readiness",
    {
      schema: {
        body: objectSchema({
          curriculum: { type: "boolean" },
          translations: { type: "boolean" },
          audio: { type: "boolean" },
          assessment: { type: "boolean" },
          evidence: stringSchema(2000, 20),
        }),
      },
    },
    async (request) => {
      const p = principalOf(request, secret);
      requireRole(p, "admin");
      return {
        data: await repository.readiness(p, request.params.code, request.body),
      };
    },
  );
  app.post<{ Body: { code: string; name: string } }>(
    "/v1/admin/languages",
    {
      schema: {
        body: objectSchema({
          code: {
            type: "string",
            pattern: "^[a-z]{2,3}(-[A-Za-z]{2,8})?$",
            maxLength: 20,
          },
          name: stringSchema(80),
        }),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      requireRole(principal, "editor");
      return reply
        .status(201)
        .send({ data: await repository.addLanguage(principal, request.body) });
    },
  );
  app.post<{ Params: { code: string } }>(
    "/v1/admin/languages/:code/publish",
    async (request) => {
      const principal = principalOf(request, secret);
      requireRole(principal, "admin");
      return {
        data: await repository.publishLanguage(principal, request.params.code),
      };
    },
  );
  return app;
}
