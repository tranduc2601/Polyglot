import { randomUUID } from "node:crypto";
import {
  advisoryLock,
  hasMigration,
  readClientOf,
  runRead,
  type Database,
} from "../../packages/runtime/database.js";
import { utcDayKey } from "../../packages/runtime/iana-timezone.js";
import {
  createAppCache,
  createCacheStoreFromEnv,
} from "../../packages/runtime/cache.js";
import { AppError } from "../../packages/runtime/security.js";
import {
  executeExternalIdempotent,
  executeIdempotent,
  migrateIdempotencyStore,
  optionalIdempotencyKey,
} from "../../packages/runtime/idempotency.js";
import { readStreakClock, streakCalendar, streakClock } from "./streak.js";
import {
  createService,
  authorizeRequests,
  identityValidator,
  type PrincipalValidator,
  objectSchema,
  principalOf,
  requireInternalServiceAccess,
  requireRole,
  stringSchema,
} from "../../packages/runtime/http.js";
import {
  GRAMMAR_LANGUAGES,
  GRAMMAR_LEVELS,
  type GrammarLanguage,
  type GrammarLevel,
} from "../../packages/contracts/grammar.js";
import {
  getGrammarPointById,
  getGrammarPointsForLesson,
  listGrammarPoints,
} from "./grammar/index.js";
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
import { createVaultStore, isInternalCorpusEnabled, registerVaultRoutes } from "./vault.js";
import { registerVaultProgressRoutes } from "./vault-progress.js";
import {
  registerPlacementEvidence,
  type PlacementPronunciation,
} from "./placement-evidence.js";
import type { SpeechProvider } from "../../packages/runtime/local-speech.js";
import { createPlacementPronunciation } from "./placement-pronunciation.js";
import { registerMasteryRoutes } from "./mastery.js";
import { registerAdaptiveSessionRoutes } from "./adaptive-session.js";
import { registerRecommenderRoutes } from "./recommender.js";
import { registerContentTelemetryRoutes } from "./content-telemetry.js";
import { registerTestbankRoutes } from "./testbank.js";
import { registerSrsRoutes } from "./srs.js";
import { registerMistakeClinicRoutes } from "./mistake-clinic.js";
import { registerPetRoutes } from "./pet.js";
import { registerExamDevToolsRoutes } from "./exam-devtools.js";
import { registerUserDocsRoutes } from "./user-docs.js";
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
  internalCorpus = { enabled: isInternalCorpusEnabled() },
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
  internalCorpus?: { enabled: boolean };
  testbank?: { root?: string; errataPath?: string | null };
}) {
  const readClient = readClientOf(db);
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
  await migrateIdempotencyStore(db);
  const catalogCache = createAppCache({
    name: "learning-catalog",
    maxEntries: 256,
    defaultTtlMs: 30_000,
    store: createCacheStoreFromEnv({
      name: "learning-catalog",
      maxEntries: 256,
      defaultTtlMs: 30_000,
    }),
  });
  const app = createService("learning", db, 262144, {
    internalSecret: secret,
    requestTimeout: 22000,
    metricsProviders: { caches: () => [catalogCache.stats()] },
  });
  app.addHook("onClose", async () => {
    await catalogCache.close();
  });
  authorizeRequests(
    app,
    secret,
    authorize ?? identityValidator(secret, services?.identity),
  );
  await registerTestbankRoutes(app, db, secret, {
    ...testbank,
    enabled: internalCorpus.enabled,
  });
  const vaultStore = createVaultStore({ enabled: internalCorpus.enabled });
  await registerVaultProgressRoutes(app, db, secret, vaultStore);
  registerVaultRoutes(app, secret, vaultStore, {
    enabled: internalCorpus.enabled,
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
  await registerUserDocsRoutes(app, db, secret);
  await registerMistakeClinicRoutes(app, db, secret);
  await registerPetRoutes(app, db, secret);
  await registerExamDevToolsRoutes(app, db, secret, services?.identity);
  await registerMasteryRoutes(app, db, secret);
  await registerAdaptiveSessionRoutes(app, db, secret);
  await registerRecommenderRoutes(app, db, secret, {
    enrollZeroStart: async (principal, courseId, goal) => {
      await repository.enroll(principal, { courseId, goals: [goal] });
    },
  });
  await registerContentTelemetryRoutes(app, db, secret);
  let resolvedSpeech = placement.speech;
  if (!resolvedSpeech && process.env.SPEECH_LOCAL === "1") {
    const { localSpeechProvider } = await import("../../packages/runtime/local-speech.js");
    resolvedSpeech = localSpeechProvider();
  }
  registerPlacementEvidence(app, db, secret, {
    speech: resolvedSpeech,
    pronunciation:
      placement.pronunciation ?? (await createPlacementPronunciation(db)),
  });
  const observationSchema =
    examObservations.enabled || (await hasMigration(db, "learning-011"));
  let observationStore = observationSchema
    ? createLearningObservations(db)
    : undefined;
  if (observationStore) await observationStore;
  registerObservationRoutes(app, secret, "/v1/attempts", async () => {
    if (!observationStore && (await hasMigration(db, "learning-011")))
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
      /^\/v1\/(?:admin\/)?(courses|lessons|enrollments|attempts|history|review|srs|clinic|dashboard|study-plan|learning-policy|adaptive-preferences|adaptive|content-quality|work|time|pet|analytics|streak|notes|user-docs|me)(?:[/?]|$)/.test(
        request.url,
      ) &&
      !/^\/v1\/lessons\/[^/]+\/grammar(?:[/?]|$)/.test(request.url)
    )
      reply.header("cache-control", "private, no-store");
    return payload;
  });
  app.get<{
    Querystring: { language?: GrammarLanguage; level?: GrammarLevel };
  }>(
    "/v1/grammar",
    {
      schema: {
        querystring: objectSchema(
          {
            language: { type: "string", enum: [...GRAMMAR_LANGUAGES] },
            level: { type: "string", enum: [...GRAMMAR_LEVELS] },
          },
          [],
        ),
      },
    },
    async (request, reply) => {
      const items = listGrammarPoints({
        language: request.query.language,
        level: request.query.level,
      });
      reply.header("cache-control", "public, max-age=300, stale-while-revalidate=3600");
      return {
        data: {
          version: 1,
          count: items.length,
          items,
        },
      };
    },
  );
  app.get<{ Params: { id: string } }>(
    "/v1/grammar/:id",
    {
      schema: {
        params: objectSchema({
          id: { type: "string", pattern: "^[a-z0-9][a-z0-9-]{2,80}$" },
        }),
      },
    },
    async (request, reply) => {
      const point = getGrammarPointById(request.params.id);
      if (!point) {
        throw new AppError(404, "LESSON_NOT_FOUND", "Grammar point not found.");
      }
      reply.header("cache-control", "public, max-age=300, stale-while-revalidate=3600");
      return { data: point };
    },
  );
  app.get("/v1/courses", async (request) => ({
      data: request.headers.authorization
        ? await repository.catalog(principalOf(request, secret))
        : await catalogCache.getOrSet("catalog:public", () => repository.catalog(undefined), {
            tags: ["catalog", "courses"],
          }),
    }),
  );
  app.get<{ Params: { id: string } }>("/v1/courses/:id", async (request) => ({
    data: request.headers.authorization
      ? await repository.course(request.params.id, principalOf(request, secret))
      : await catalogCache.getOrSet(
          `course:public:${request.params.id}`,
          () => repository.course(request.params.id, undefined),
          { tags: ["catalog", "courses", `course:${request.params.id}`] },
        ),
  }));
  app.get<{ Params: { id: string } }>(
    "/v1/courses/:id/sample-lesson",
    {
      schema: {
        params: objectSchema({
          id: { type: "string", pattern: "^[a-z0-9-]{2,80}$" },
        }),
      },
    },
    async (request) => ({
      data: await catalogCache.getOrSet(
        `sample-lesson:public:${request.params.id}`,
        () => repository.sampleLesson(request.params.id),
        { tags: ["catalog", "courses", `course:${request.params.id}`] },
      ),
    }),
  );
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
      const { attemptExpired, ...data } = await repository.placementPreparation(
        principal,
        request.params.id,
        request.query.retakeOf,
      );
      if (attemptExpired && data.attempt && !("result" in data.attempt && data.attempt.result)) {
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
    async (request, reply) => {
      const principal = principalOf(request, secret);
      const idempotencyKey = optionalIdempotencyKey(request.headers["idempotency-key"]);
      if (idempotencyKey) {
        const res = await executeExternalIdempotent(
          db,
          {
            userId: principal.userId,
            scope: "POST:/v1/courses/:id/checkpoint/attempts",
            key: idempotencyKey,
            payload: { courseId: request.params.id, ...request.body },
            statusCode: 201,
          },
          () =>
            repository.issueCheckpoint(
              principal,
              request.params.id,
              request.body,
            ),
        );
        if (res.replayed) reply.header("x-idempotent-replay", "true");
        return reply.status(res.statusCode).send({ data: res.body });
      }
      return reply.status(201).send({
        data: await repository.issueCheckpoint(
          principal,
          request.params.id,
          request.body,
        ),
      });
    },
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
  app.get<{ Params: { id: string } }>(
    "/v1/lessons/:id/grammar",
    {
      schema: {
        params: objectSchema({
          id: { type: "string", pattern: "^[a-z0-9][a-z0-9-]{1,80}$" },
        }),
      },
    },
    async (request, reply) => {
      const items = getGrammarPointsForLesson(request.params.id);
      reply.header("cache-control", "public, max-age=300, stale-while-revalidate=3600");
      return {
        data: {
          lessonId: request.params.id,
          count: items.length,
          items,
        },
      };
    },
  );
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
    async (request, reply) => {
      const principal = principalOf(request, secret);
      const idempotencyKey = optionalIdempotencyKey(request.headers["idempotency-key"]);
      if (idempotencyKey) {
        const res = await executeExternalIdempotent(
          db,
          {
            userId: principal.userId,
            scope: "POST:/v1/enrollments",
            key: idempotencyKey,
            payload: request.body,
            statusCode: 201,
          },
          () => repository.enroll(principal, request.body),
        );
        if (res.replayed) reply.header("x-idempotent-replay", "true");
        return reply.status(res.statusCode).send({ data: res.body });
      }
      return reply.status(201).send({
        data: await repository.enroll(principal, request.body),
      });
    },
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
    async (request, reply) => {
      const principal = principalOf(request, secret);
      const idempotencyKey = optionalIdempotencyKey(request.headers["idempotency-key"]);
      if (idempotencyKey) {
        const res = await executeExternalIdempotent(
          db,
          {
            userId: principal.userId,
            scope: "POST:/v1/attempts/:id/submit",
            key: idempotencyKey,
            payload: { id: request.params.id, answers: request.body.answers },
          },
          () =>
            repository.submit(
              principal,
              request.params.id,
              request.body.answers,
            ),
        );
        if (res.replayed) reply.header("x-idempotent-replay", "true");
        return { data: res.body };
      }
      return {
        data: await repository.submit(
          principal,
          request.params.id,
          request.body.answers,
        ),
      };
    },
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
    return {
      data: await catalogCache.getOrSet("admin:languages", () => repository.languages(), {
        tags: ["languages"],
      }),
    };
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
      const principal = principalOf(request, secret);
      requireRole(principal, "editor");
      reply.header("cache-control", "private, no-store");
      return {
        data: await repository.checkCurriculumRelease(
          principal,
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
      const data = await repository.publishCurriculumRelease(
        principal,
        request.params.id,
        request.body,
      );
      await catalogCache.invalidateTags(["courses", `course:${request.params.id}`]);
      return reply.status(201).send({ data });
    },
  );
  app.post<{ Params: { id: string }; Body: RollbackCurriculumRelease }>(
    "/v1/admin/courses/:id/releases/rollback",
    { schema: { body: rollbackCurriculumSchema } },
    async (request) => {
      const principal = principalOf(request, secret);
      requireRole(principal, "admin");
      const data = await repository.rollbackCurriculumRelease(
        principal,
        request.params.id,
        request.body,
      );
      await catalogCache.invalidateTags(["courses", `course:${request.params.id}`]);
      return { data };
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
      const data = await repository.addCourse(p, request.body);
      await catalogCache.invalidateTag("courses");
      return reply.status(201).send({ data });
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
      const data = await repository.saveLesson(
        p,
        request.params.id,
        request.body.expectedVersion,
        request.body.lesson,
      );
      await catalogCache.invalidateTag("courses");
      return { data };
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
      const data = await repository.readiness(p, request.params.code, request.body);
      await catalogCache.invalidateTags(["languages", "courses"]);
      return { data };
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
      const data = await repository.addLanguage(principal, request.body);
      await catalogCache.invalidateTags(["languages", "courses"]);
      return reply.status(201).send({ data });
    },
  );
  app.post<{ Params: { code: string } }>(
    "/v1/admin/languages/:code/publish",
    {
      schema: {
        params: objectSchema({
          code: {
            type: "string",
            pattern: "^[a-z]{2,3}(-[A-Za-z]{2,8})?$",
            maxLength: 20,
          },
        }),
        body: {
          type: ["object", "null"],
          additionalProperties: false,
          properties: {},
          required: [],
        },
      },
    },
    async (request) => {
      const principal = principalOf(request, secret);
      requireRole(principal, "admin");
      const data = await repository.publishLanguage(principal, request.params.code);
      await catalogCache.invalidateTags(["languages", "courses"]);
      return { data };
    },
  );

  app.get<{ Querystring: { range?: "30d" | "90d" | "365d" } }>(
    "/v1/analytics/study",
    {
      schema: {
        querystring: objectSchema(
          { range: { type: "string", enum: ["30d", "90d", "365d"] } },
          [],
        ),
      },
    },
    async (request) => {
      const principal = principalOf(request, secret);
      const rangeDays =
        request.query.range === "30d" ? 30 : request.query.range === "365d" ? 365 : 90;
      const [clock, calendar, freezeRow, eventCounts, signalStats] = await Promise.all([
        readStreakClock(readClient, principal),
        streakCalendar(db, principal),
        runRead<{ available_count: number; last_used_day: string | null }>(
          db,
          "SELECT available_count, last_used_day FROM learning_streak_freezes WHERE user_id=$1",
          [principal.userId],
        ).then((r) => r.rows[0]),
        runRead<{ day: string; count: number }>(
          db,
          `SELECT credit_day AS day, count(*)::int AS count
           FROM learning_streak_events
           WHERE user_id=$1 AND credit_day >= ((clock_timestamp() AT TIME ZONE 'UTC')::date - $2::int)::text
           GROUP BY credit_day`,
          [principal.userId, rangeDays + 2],
        ).catch(() => ({ rows: [] as Array<{ day: string; count: number }> })),
        runRead<{ channel: string; avg_acc: number; total: number }>(
          db,
          `SELECT channel, avg(accuracy)::float AS avg_acc, count(*)::int AS total
           FROM learning_skill_signals
           WHERE user_id=$1 AND created_at >= clock_timestamp() - make_interval(days => $2::int)
           GROUP BY channel`,
          [principal.userId, rangeDays],
        ).catch(() => ({ rows: [] as Array<{ channel: string; avg_acc: number; total: number }> })),
      ]);
      const countMap = new Map<string, number>();
      for (const row of eventCounts.rows) {
        countMap.set(row.day, (countMap.get(row.day) ?? 0) + Number(row.count));
      }
      for (const day of calendar.days) {
        if (!countMap.has(day)) countMap.set(day, 1);
      }
      const todayMs = Date.parse(`${clock.day}T00:00:00Z`);
      const heatmap: Array<{ day: string; count: number; intensity: 0 | 1 | 2 | 3 | 4 }> = [];
      for (let offset = rangeDays - 1; offset >= 0; offset--) {
        const d = utcDayKey(new Date(todayMs - offset * 86_400_000));
        const count = countMap.get(d) ?? 0;
        const intensity: 0 | 1 | 2 | 3 | 4 =
          count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count <= 4 ? 3 : 4;
        heatmap.push({ day: d, count, intensity });
      }
      const skills: Record<string, { accuracy: number; count: number }> = {};
      for (const row of signalStats.rows) {
        skills[row.channel] = {
          accuracy: Math.round(Number(row.avg_acc) * 100),
          count: Number(row.total),
        };
      }
      return {
        data: {
          range: request.query.range ?? "90d",
          streak: calendar.streak,
          freezeAvailable: freezeRow?.available_count ?? 1,
          lastFreezeDay: freezeRow?.last_used_day ?? null,
          heatmap,
          skills,
          serverTime: clock.now.toISOString(),
        },
      };
    },
  );

  app.post<{ Body: { action?: "use" | "claim" } }>(
    "/v1/streak/freeze",
    {
      schema: {
        body: objectSchema({ action: { type: "string", enum: ["use", "claim"] } }, []),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      const action = request.body?.action ?? "use";
      const idempotencyKey = optionalIdempotencyKey(request.headers["idempotency-key"]);
      const runFreeze = async (tx: import("../../packages/runtime/database.js").SqlClient) => {
        const clock = await streakClock(tx, principal);
        await tx.query(
          "INSERT INTO learning_streak_freezes(user_id, available_count) VALUES($1, 1) ON CONFLICT DO NOTHING",
          [principal.userId],
        );
        const row = (
          await tx.query<{ available_count: number; last_used_day: string | null }>(
            "SELECT available_count, last_used_day FROM learning_streak_freezes WHERE user_id=$1 FOR UPDATE",
            [principal.userId],
          )
        ).rows[0]!;
        if (action === "claim") {
          const nextCount = Math.min(3, row.available_count + 1);
          await tx.query(
            "UPDATE learning_streak_freezes SET available_count=$2, updated_at=now() WHERE user_id=$1",
            [principal.userId, nextCount],
          );
          return { availableCount: nextCount, lastUsedDay: row.last_used_day };
        }
        if (row.last_used_day === clock.day) {
          return { availableCount: row.available_count, lastUsedDay: row.last_used_day, activeToday: true };
        }
        if (row.available_count < 1) {
          throw new AppError(409, "STREAK_FREEZE_EMPTY", "No streak shields available.");
        }
        const nextCount = row.available_count - 1;
        await tx.query(
          "UPDATE learning_streak_freezes SET available_count=$2, last_used_day=$3, updated_at=now() WHERE user_id=$1",
          [principal.userId, nextCount, clock.day],
        );
        await tx.query(
          "INSERT INTO learning_streak_events(user_id,kind,source_id,server_time,timezone,credit_day) VALUES($1,'lesson',$2,$3,$4,$5) ON CONFLICT DO NOTHING",
          [principal.userId, randomUUID(), clock.now, clock.timezone, clock.day],
        );
        return { availableCount: nextCount, lastUsedDay: clock.day, activeToday: true };
      };
      if (idempotencyKey) {
        const res = await executeIdempotent(
          db,
          {
            userId: principal.userId,
            scope: "POST:/v1/streak/freeze",
            key: idempotencyKey,
            payload: { action },
          },
          runFreeze,
        );
        if (res.replayed) reply.header("x-idempotent-replay", "true");
        return { data: res.body };
      }
      return { data: await db.transaction(runFreeze) };
    },
  );

  app.get<{ Querystring: { targetKind?: "lesson" | "vault" | "general"; targetId?: string } }>(
    "/v1/notes",
    {
      schema: {
        querystring: objectSchema(
          {
            targetKind: { type: "string", enum: ["lesson", "vault", "general"] },
            targetId: stringSchema(160),
          },
          [],
        ),
      },
    },
    async (request) => {
      const principal = principalOf(request, secret);
      const rows = (
        await db.query<{
          target_kind: string;
          target_id: string;
          content: string;
          updated_at: Date;
        }>(
          `SELECT target_kind, target_id, content, updated_at
           FROM learning_notes
           WHERE user_id=$1
             AND ($2::text IS NULL OR target_kind=$2)
             AND ($3::text IS NULL OR target_id=$3)
           ORDER BY updated_at DESC
           LIMIT 200`,
          [principal.userId, request.query.targetKind ?? null, request.query.targetId ?? null],
        )
      ).rows;
      return {
        data: rows.map((r) => ({
          targetKind: r.target_kind,
          targetId: r.target_id,
          content: r.content,
          updatedAt: new Date(r.updated_at).toISOString(),
        })),
      };
    },
  );

  app.put<{ Body: { targetKind: "lesson" | "vault" | "general"; targetId: string; content: string } }>(
    "/v1/notes",
    {
      schema: {
        body: objectSchema({
          targetKind: { type: "string", enum: ["lesson", "vault", "general"] },
          targetId: stringSchema(160),
          content: { type: "string", maxLength: 4000 },
        }),
      },
    },
    async (request) => {
      const principal = principalOf(request, secret);
      const content = request.body.content.trim();
      const saved = await db.transaction(async (tx) => {
        await advisoryLock(tx, db.mode, `notes:${principal.userId}`);
        const countRow = (
          await tx.query<{ n: number }>(
            "SELECT count(*)::int AS n FROM learning_notes WHERE user_id=$1",
            [principal.userId],
          )
        ).rows[0]!;
        const existsRow = (
          await tx.query(
            "SELECT 1 FROM learning_notes WHERE user_id=$1 AND target_kind=$2 AND target_id=$3",
            [principal.userId, request.body.targetKind, request.body.targetId],
          )
        ).rows[0];
        if (!existsRow && countRow.n >= 200) {
          throw new AppError(429, "NOTES_LIMIT_REACHED", "Maximum 200 notes allowed.");
        }
        return (
          await tx.query<{ updated_at: Date }>(
            `INSERT INTO learning_notes(user_id, target_kind, target_id, content, updated_at)
             VALUES($1, $2, $3, $4, now())
             ON CONFLICT (user_id, target_kind, target_id) DO UPDATE
               SET content=EXCLUDED.content, updated_at=now()
             RETURNING updated_at`,
            [principal.userId, request.body.targetKind, request.body.targetId, content],
          )
        ).rows[0]!;
      });
      return {
        data: {
          targetKind: request.body.targetKind,
          targetId: request.body.targetId,
          content,
          updatedAt: new Date(saved.updated_at).toISOString(),
        },
      };
    },
  );

  app.delete<{ Params: { targetKind: string; targetId: string } }>(
    "/v1/notes/:targetKind/:targetId",
    {
      schema: {
        params: objectSchema({
          targetKind: { type: "string", enum: ["lesson", "vault", "general"] },
          targetId: stringSchema(160),
        }),
      },
    },
    async (request) => {
      const principal = principalOf(request, secret);
      await db.query(
        "DELETE FROM learning_notes WHERE user_id=$1 AND target_kind=$2 AND target_id=$3",
        [principal.userId, request.params.targetKind, request.params.targetId],
      );
      return { data: { deleted: true } };
    },
  );

  app.get("/v1/me/export", async (request) => {
    const principal = principalOf(request, secret);
    const [enrollments, history, notes, hasSrs, hasPet] = await Promise.all([
      repository.enrollments(principal),
      repository.history(principal),
      runRead<{ target_kind: string; target_id: string; content: string; updated_at: Date }>(
        db,
        "SELECT target_kind, target_id, content, updated_at FROM learning_notes WHERE user_id=$1 ORDER BY updated_at DESC",
        [principal.userId],
      ).then((r) => r.rows),
      hasMigration(db, "learning-srs-001"),
      hasMigration(db, "learning-pet-v1"),
    ]);
    const [srsCards, petRow] = await Promise.all([
      hasSrs
        ? runRead<{ item_id: string; card: unknown; due_at: Date; state: string }>(
            db,
            "SELECT item_id, card, due_at, state FROM learning_srs_cards WHERE user_id=$1 ORDER BY due_at ASC",
            [principal.userId],
          ).then((r) => r.rows)
        : Promise.resolve([]),
      hasPet
        ? runRead<{ species: string; pet_name: string; bond_xp: number }>(
            db,
            "SELECT species, pet_name, bond_xp FROM learner_pets WHERE user_id=$1",
            [principal.userId],
          ).then((r) => r.rows[0] ?? null)
        : Promise.resolve(null),
    ]);
    return {
      data: {
        exportedAt: new Date().toISOString(),
        userId: principal.userId,
        truncated: false,
        enrollments,
        history,
        notes: notes.map((n) => ({
          targetKind: n.target_kind,
          targetId: n.target_id,
          content: n.content,
          updatedAt: new Date(n.updated_at).toISOString(),
        })),
        srsCards,
        pet: petRow,
      },
    };
  });
  app.delete<{ Params: { userId: string } }>(
    "/v1/internal/users/:userId",
    {
      schema: {
        params: objectSchema({ userId: { type: "string", format: "uuid" } }),
      },
    },
    async (request) => {
      requireInternalServiceAccess(request.headers, secret, {
        allowedCallers: ["gateway"],
        requireCallerHeader: true,
      });
      return { data: await repository.eraseUserData(request.params.userId) };
    },
  );
  return app;
}
