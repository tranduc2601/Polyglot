import { unavailableAnswer } from "./provider-response.js";
import { getTraceHeaders } from "../../packages/runtime/observability.js";
import { advisoryLock, type Database, type SqlClient } from "../../packages/runtime/database.js";
import type { Principal } from "../../packages/runtime/security.js";
import { signAssertion, AppError } from "../../packages/runtime/security.js";
import {
  createService,
  authorizeRequests,
  identityValidator,
  type PrincipalValidator,
  principalOf,
  requireInternalServiceAccess,
  objectSchema,
  stringSchema,
} from "../../packages/runtime/http.js";
import type {
  Lesson,
  Locale,
  Question,
  Enrollment,
} from "../../packages/contracts/index.js";
import type { StudyPlan } from "../../packages/contracts/study-plan.js";
import type { AssistantCourseContext } from "./scoped-guides.js";
import type { RedisClient } from "../../packages/runtime/redis.js";
import { FairScheduler, RedisAccountLease } from "./scheduler.js";
import type { TutorProvider } from "./providers.js";
import {
  createPronunciationProvider,
  type PronunciationProvider,
} from "./pronunciation-provider.js";
import { createTutorProvider } from "./tutor-provider.js";
import { createLibrary } from "./library.js";
import { randomUUID, createHash } from "node:crypto";
import { curriculumAnswer } from "./evidence.js";
import type { SpeechProvider } from "./local-speech.js";
import { createSpeakingProvider } from "./speaking-provider.js";
import { registerSpeaking } from "./speaking.js";
import {
  registerRoomCaptions,
  communityCaptionAccess,
} from "./room-captions.js";
import {
  createCaptionProviders,
  type CaptionProviders,
} from "./caption-providers.js";
import { registerGlobalAssistant } from "./global-assistant.js";
import type { DocumentQuestion } from "./document-provider.js";
import type { CheckpointPracticeContext } from "../../packages/contracts/assistant.js";
import type { VaultResourceDetail } from "../../packages/contracts/vault.js";
interface Context {
  lesson(id: string, principal?: Principal, version?: number): Promise<Lesson>;
  examActive(p: Principal): Promise<boolean>;
  course?(p: Principal, id: string): Promise<AssistantCourseContext>;
  practiceContext?(
    p: Principal,
    attemptId: string,
    questionId: string,
  ): Promise<CheckpointPracticeContext>;
  vaultResource?(
    p: Principal,
    id: string,
  ): Promise<
    Pick<
      VaultResourceDetail,
      "id" | "title" | "markdown" | "category" | "revision" | "sourceHash"
    >
  >;
}
export async function createTutorApp(options: {
  db: Database;
  secret: string;
  services?: Record<string, string>;
  context?: Context;
  provider?: TutorProvider;
  authorize?: PrincipalValidator;
  requestBudgetMs?: number;
  speechProvider?: SpeechProvider;
  captionProviders?: CaptionProviders;
  pronunciationProvider?: PronunciationProvider;
  redis?: RedisClient | null;
}) {
  const { db, secret } = options;
  const app = createService("tutor", db, 262144, { internalSecret: secret, requestTimeout: 32000 });
  authorizeRequests(
    app,
    secret,
    options.authorize ?? identityValidator(secret, options.services?.identity),
  );
  const provider = options.provider ?? (await createTutorProvider(db));
  const accountLease = options.redis
    ? new RedisAccountLease(options.redis)
    : undefined;
  const scheduler = new FairScheduler(provider?.kind === "local" ? 1 : 2, 4, {
    scope: "tutor-help",
    accountLease,
  });
  const pronunciationScheduler = new FairScheduler(2, 4, {
    scope: "tutor-pron",
    accountLease,
  });
  const library = await createLibrary(db);
  let failures = 0,
    openUntil = 0,
    lastRatePrune = 0;
  await db.migrate(
    "tutor-001",
    `CREATE TABLE tutor_history(id UUID PRIMARY KEY,user_id UUID NOT NULL,lesson_id TEXT NOT NULL,lesson_version INTEGER NOT NULL,question TEXT NOT NULL,response JSONB NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now());CREATE INDEX tutor_owner ON tutor_history(user_id,created_at);`,
  );
  await db.migrate(
    "tutor-002",
    `ALTER TABLE tutor_history ADD COLUMN request_id UUID; ALTER TABLE tutor_history ADD COLUMN input_hash TEXT; CREATE UNIQUE INDEX tutor_replay ON tutor_history(user_id,request_id) WHERE request_id IS NOT NULL; CREATE TABLE tutor_help_rate(user_id UUID NOT NULL,bucket TIMESTAMPTZ NOT NULL,count INTEGER NOT NULL,PRIMARY KEY(user_id,bucket)); CREATE INDEX tutor_rate_expiry ON tutor_help_rate(bucket);`,
  );
  const remote = async (
    service: string,
    path: string,
    p?: Principal,
    timeoutMs = 1000,
  ) => {
    const isVault = path.startsWith("/vault/");
    const base = options.services?.[service];
    if (!base)
      throw new AppError(
        503,
        isVault ? "VAULT_UNAVAILABLE" : "CONTEXT_UNAVAILABLE",
        isVault
          ? "Kho học liệu tạm thời không khả dụng. Hãy thử lại."
          : "Chưa kết nối dữ liệu bài học.",
      );
    try {
      const response = await fetch(`${base}/v1${path}`, {
        signal: AbortSignal.timeout(timeoutMs),
        redirect: "error",
        headers: {
          ...getTraceHeaders(),
          ...(p ? { authorization: `Bearer ${signAssertion(p, secret)}` } : {}),
        },
      });
      if (response.status === 404 && path.startsWith("/lessons/"))
        throw new AppError(
          404,
          "LESSON_NOT_FOUND",
          "Không tìm thấy phiên bản bài học được phép xem.",
        );
      if (!response.ok && path.includes("/practice-context/")) {
        if (response.status === 404)
          throw new AppError(
            404,
            "ATTEMPT_NOT_FOUND",
            "Không tìm thấy ngữ cảnh luyện tập được phép xem.",
          );
        if (response.status === 403)
          throw new AppError(
            403,
            "EXAM_NO_HINTS",
            "Không có trợ giúp trong lượt thi.",
          );
        if (response.status === 409)
          throw new AppError(
            409,
            "HELP_SCOPE_CHANGED",
            "Hãy mở lại câu hỏi luyện tập.",
          );
      }
      if (!response.ok && isVault) {
        if (response.status === 409) {
          throw new AppError(
            409,
            "MOCK_ATTEMPT_ACTIVE",
            "Không thể mở tài liệu nguồn khi đang làm bài thi thử tương ứng.",
          );
        }
        if (response.status === 404)
          throw new AppError(
            404,
            "VAULT_RESOURCE_NOT_FOUND",
            "Không tìm thấy tài liệu trong kho học liệu.",
          );
        if (response.status === 400)
          throw new AppError(
            400,
            "INVALID_INPUT",
            "Mã tài liệu kho học liệu không hợp lệ.",
          );
        throw new AppError(
          503,
          "VAULT_UNAVAILABLE",
          "Kho học liệu tạm thời không khả dụng. Hãy thử lại.",
        );
      }
      if (!response.ok) throw new Error("context unavailable");
      return ((await response.json()) as { data: unknown }).data;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        503,
        isVault ? "VAULT_UNAVAILABLE" : "CONTEXT_UNAVAILABLE",
        isVault
          ? "Kho học liệu tạm thời không khả dụng. Hãy thử lại."
          : "Chưa kiểm tra được quyền trợ giúp. Hãy thử lại.",
      );
    }
  };
  const context: Context = options.context ?? {
    lesson: async (id: string, principal?: Principal, version?: number) =>
      remote(
        "learning",
        `/lessons/${encodeURIComponent(id)}${principal && version ? `/versions/${version}` : ""}`,
        principal,
      ) as Promise<Lesson>,
    examActive: async (p: Principal) => {
      const checks: Promise<unknown>[] = [remote("learning", "/learning-policy", p)];
      if (p.communityEligible !== false) {
        checks.push(remote("community", "/matchmaking/policy", p));
      }
      const results = (await Promise.all(checks)) as { examActive: boolean }[];
      return results.some((r) => r.examActive);
    },
  };
  function alive(signal?: AbortSignal) {
    if (signal?.aborted)
      throw new AppError(
        503,
        "HELP_DEADLINE",
        "Trợ giúp hết thời gian xử lý; hãy thử lại.",
      );
  }
  async function allowHelp(p: Principal, signal?: AbortSignal) {
    alive(signal);
    const active = await context.examActive(p);
    alive(signal);
    if (active)
      throw new AppError(
        403,
        "EXAM_NO_HINTS",
        "Không có trợ giúp khi thi, kiểm tra đầu vào hoặc đấu xếp hạng. Hãy nộp hoặc dừng lượt thi trước.",
      );
  }
  async function consumeRate(p: Principal) {
    const shouldPrune = Date.now() - lastRatePrune > 60000;
    if (shouldPrune) lastRatePrune = Date.now();
    const rate = (
      await db.query<{ count: number }>(
        shouldPrune
          ? "WITH pruned AS (DELETE FROM tutor_help_rate WHERE bucket<clock_timestamp()-interval '2 minutes'), bumped AS (INSERT INTO tutor_help_rate(user_id,bucket,count) VALUES($1,date_trunc('minute',clock_timestamp()),1) ON CONFLICT(user_id,bucket) DO UPDATE SET count=tutor_help_rate.count+1 RETURNING count) SELECT count FROM bumped"
          : "INSERT INTO tutor_help_rate(user_id,bucket,count) VALUES($1,date_trunc('minute',clock_timestamp()),1) ON CONFLICT(user_id,bucket) DO UPDATE SET count=tutor_help_rate.count+1 RETURNING count",
        [p.userId],
      )
    ).rows[0]!.count;
    if (rate > 20)
      throw new AppError(429, "HELP_RATE_LIMIT", "Wait before asking again.", {
        retryAfterSeconds: 60,
      });
  }
  async function answerLesson(
    lesson: Lesson,
    question: string,
    locale: Locale,
    signal: AbortSignal,
    deadline: number,
    practiceQuestion?: Pick<Question, "prompt" | "options">,
    userId?: string,
  ) {
    let answer = curriculumAnswer(lesson, question, locale),
      source = "curriculum",
      liveAI = false;
    const needsProvider =
      provider?.shouldCall?.({ lesson, question, locale, practiceQuestion }) ??
      !!provider;
    if (
      !answer &&
      needsProvider &&
      provider?.kind === "remote" &&
      Date.now() < openUntil
    )
      throw unavailableAnswer();
    if (provider && Date.now() >= openUntil && needsProvider) {
      if (deadline - Date.now() < 500)
        throw new AppError(
          503,
          "HELP_BUSY",
          "Không còn đủ thời gian gọi AI. Hãy thử lại sau.",
        );
      try {
        if (provider.answerDetailed) {
          const detailed = await provider.answerDetailed({
            lesson,
            question,
            locale,
            signal,
            practiceQuestion,
            userId,
          });
          answer = detailed.answer;
          source = detailed.source;
          liveAI = detailed.liveAI;
        } else {
          answer = await provider.answer({
            lesson,
            question: question,
            locale: locale,
            signal,
            practiceQuestion,
            userId,
          });
          source = provider.grounded
            ? "ai_selected_curriculum"
            : provider.kind === "local"
              ? "local_ai"
              : "remote_ai";
          liveAI = true;
        }
        failures = 0;
      } catch (error) {
        alive(signal);
        if (error instanceof AppError && error.code === "HELP_AI_LIMIT") {
          if (!answer) throw error;
        } else {
          failures++;
          if (failures >= 3) openUntil = Date.now() + 30000;
          if (!answer && provider.kind === "remote") throw unavailableAnswer();
        }
      }
    }
    if (!answer)
      throw new AppError(
        422,
        "HELP_CONTEXT_MISS",
        "Hãy hỏi về từ, câu hoặc nội dung trong bài học này.",
      );
    return {
      answer,
      source,
      liveAI,
      fallback: needsProvider && !liveAI,
    };
  }
  const historyGeneration = async (userId: string, tx: SqlClient = db) =>
    (
      await tx.query<{ generation: string }>(
        "SELECT generation FROM tutor_history_generation WHERE user_id=$1",
        [userId],
      )
    ).rows[0]?.generation ?? null;
  const preserveHistory = async (
    tx: SqlClient,
    userId: string,
    generation: string | null,
  ) => {
    await advisoryLock(tx, db.mode, `assistant:${userId}`);
    if ((await historyGeneration(userId, tx)) !== generation)
      throw new AppError(
        409,
        "HELP_HISTORY_CHANGED",
        "Help history was cleared. Send a new question.",
      );
  };
  await registerGlobalAssistant(app, {
    db,
    secret,
    budgetMs:
      options.requestBudgetMs ??
      (provider?.kind === "local" || provider?.kind === "hybrid" ? 28000 : 3500),
    lesson: context.lesson,
    practiceContext:
      context.practiceContext ??
      (async (p, attemptId, questionId) =>
        remote(
          "learning",
          `/attempts/${encodeURIComponent(attemptId)}/practice-context/${encodeURIComponent(questionId)}`,
          p,
        ) as Promise<CheckpointPracticeContext>),
    allowHelp,
    consumeRate,
    historyGeneration,
    preserveHistory,
    answerLesson,
    answerDocument: async (input: DocumentQuestion, deadline: number) => {
      if (!provider?.answerDocument || Date.now() < openUntil)
        throw new AppError(
          503,
          "HELP_DOCUMENT_UNAVAILABLE",
          "Document guidance is temporarily unavailable.",
        );
      if (deadline - Date.now() < 500)
        throw new AppError(
          503,
          "HELP_BUSY",
          "There is not enough time to request guidance.",
        );
      try {
        const result = await provider.answerDocument(input);
        failures = 0;
        return result;
      } catch (error) {
        alive(input.signal);
        if (error instanceof AppError && error.code === "HELP_AI_LIMIT")
          throw error;
        failures++;
        if (failures >= 3) openUntil = Date.now() + 30000;
        throw new AppError(
          503,
          "HELP_DOCUMENT_UNAVAILABLE",
          "Document guidance is temporarily unavailable.",
        );
      }
    },
    course:
      context.course ??
      (async (p, id) => {
        const [course, plan, enrollments] = await Promise.all([
          remote(
            "learning",
            `/courses/${encodeURIComponent(id)}`,
            p,
          ) as Promise<AssistantCourseContext["course"]>,
          remote("learning", "/study-plan", p) as Promise<StudyPlan>,
          remote("learning", "/enrollments", p) as Promise<Enrollment[]>,
        ]);
        return {
          course,
          enrollment: enrollments.find((e) => e.courseId === id) ?? null,
          plan: plan.enrollments.find((e) => e.courseId === id) ?? null,
        };
      }),
    resource: library.assistantContext,
    vaultResource:
      context.vaultResource ??
      (async (p, id) =>
        remote(
          "learning",
          `/vault/${encodeURIComponent(id)}`,
          p,
          2000,
        ) as Promise<VaultResourceDetail>),
    run: (p, work, signal) => scheduler.run(p.userId, work, { signal }),
  });
  const pronunciation =
    options.pronunciationProvider ?? (await createPronunciationProvider(db));
  const speechProvider =
    options.speechProvider ?? (await createSpeakingProvider(db));
  const captions =
    options.captionProviders ?? (await createCaptionProviders(db));
  registerRoomCaptions(app, {
    secret,
    access: communityCaptionAccess(options.services?.community, secret),
    speech: captions.speech,
    translate: captions.translate,
    redis: options.redis,
    accountLease,
  });
  const speaking = await registerSpeaking(app, {
    db,
    secret,
    provider: speechProvider,
    lesson: context.lesson,
    allowHelp,
    redis: options.redis,
    accountLease,
  });
  app.get("/v1/capabilities", async (req) => {
    principalOf(req, secret);
    return {
      data: {
        tutor: {
          liveAI: !!provider,
          mode: provider
            ? `${provider.kind ?? "remote"}_with_curriculum_fallback`
            : "curriculum",
          ...scheduler.stats(),
        },
        speech: {
          recognitionAvailable: speaking.available,
          recognitionProvider: speechProvider?.processor ?? null,
          available: !!pronunciation,
          locales: ["en-US", "zh-CN"],
          calibrated: false,
        },
        media: { available: false, recording: false },
        handwriting: {
          mode: "local_stroke_geometry",
          certifiedRecognition: false,
        },
        ageAssurance: { verified: false },
      },
    };
  });
  app.post<{
    Body: {
      lessonId: string;
      question: string;
      locale: Locale;
      requestId?: string;
    };
  }>(
    "/v1/tutor/help",
    {
      schema: {
        body: objectSchema(
          {
            lessonId: stringSchema(80),
            question: stringSchema(2000),
            locale: { type: "string", enum: ["vi", "en", "zh"] },
            requestId: { type: "string", format: "uuid" },
          },
          ["lessonId", "question", "locale"],
        ),
      },
    },
    async (req, reply) => {
      const p = principalOf(req, secret);
      const budget =
          options.requestBudgetMs ??
          (provider?.kind === "local" || provider?.kind === "hybrid" ? 28000 : 3500),
        deadline = Date.now() + budget;
      const signal = AbortSignal.timeout(budget);
      const controller = new AbortController();
      const disconnected = () => controller.abort();
      const closed = () => {
        if (!reply.raw.writableEnded) controller.abort();
      };
      req.raw.once("aborted", disconnected);
      reply.raw.once("close", closed);
      const requestSignal = AbortSignal.any([signal, controller.signal]);
      try {
        return await scheduler.run(
          p.userId,
          async () => {
            const signal = requestSignal;
            await allowHelp(p, signal);
            const generation = await historyGeneration(p.userId);
            const inputHash = createHash("sha256")
              .update(
                JSON.stringify([
                  req.body.lessonId,
                  req.body.question,
                  req.body.locale,
                ]),
              )
              .digest("hex");
            if (req.body.requestId) {
              const prior = (
                await db.query<{ input_hash: string; response: unknown }>(
                  "SELECT input_hash,response FROM tutor_history WHERE user_id=$1 AND request_id=$2",
                  [p.userId, req.body.requestId],
                )
              ).rows[0];
              if (prior) {
                if (prior.input_hash !== inputHash)
                  throw new AppError(
                    409,
                    "HELP_REPLAY_MISMATCH",
                    "This request already has different content.",
                  );
                await allowHelp(p, signal);
                return { data: prior.response };
              }
            }
            await consumeRate(p);
            alive(signal);
            const lesson = await context.lesson(req.body.lessonId, p);
            alive(signal);
            const resolved = await answerLesson(
              lesson,
              req.body.question,
              req.body.locale,
              signal,
              deadline,
              undefined,
              p.userId,
            );
            await allowHelp(p, signal);
            const data = {
              ...resolved,
              requestId: req.body.requestId,
              lessonId: lesson.id,
              lessonVersion: lesson.version,
            };
            await db.transaction(async (tx) => {
              alive(signal);
              await advisoryLock(tx, db.mode, `tutor:${p.userId}`);
              await preserveHistory(tx, p.userId, generation);
              await tx.query(
                "INSERT INTO tutor_history(id,user_id,lesson_id,lesson_version,question,response,request_id,input_hash) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (user_id,request_id) WHERE request_id IS NOT NULL DO NOTHING",
                [
                  randomUUID(),
                  p.userId,
                  lesson.id,
                  lesson.version,
                  req.body.question,
                  JSON.stringify(data),
                  req.body.requestId ?? null,
                  inputHash,
                ],
              );
              await tx.query(
                "DELETE FROM tutor_history WHERE user_id=$1 AND id IN(SELECT id FROM tutor_history WHERE user_id=$1 ORDER BY created_at DESC,id DESC OFFSET 100)",
                [p.userId],
              );
              alive(signal);
            });
            return { data };
          },
          { signal: requestSignal },
        );
      } finally {
        req.raw.removeListener("aborted", disconnected);
        reply.raw.removeListener("close", closed);
      }
    },
  );
  app.get("/v1/tutor/history", async (req) => {
    const p = principalOf(req, secret);
    await allowHelp(p);
    const rows = (
      await db.query(
        'SELECT coalesce(request_id,id)::text AS id,lesson_id AS "lessonId",question,response,created_at AS "createdAt" FROM tutor_history WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100',
        [p.userId],
      )
    ).rows;
    return { data: rows };
  });
  app.delete(
    "/v1/tutor/history",
    {
      schema: {
        body: {
          type: ["object", "null"],
          additionalProperties: false,
          properties: {},
          required: [],
        },
      },
    },
    async (req) => {
    const { userId } = principalOf(req, secret);
    await db.transaction(async (tx) => {
      await advisoryLock(tx, db.mode, `assistant:${userId}`);
      await tx.query(
        "INSERT INTO tutor_history_generation(user_id,generation) VALUES($1,$2) ON CONFLICT(user_id) DO UPDATE SET generation=EXCLUDED.generation",
        [userId, randomUUID()],
      );
      await tx.query("DELETE FROM tutor_history WHERE user_id=$1", [userId]);
      await tx.query("DELETE FROM assistant_threads WHERE user_id=$1", [
        userId,
      ]);
    });
    return { data: { deleted: true } };
  });
  app.post<{ Body: { lessonId: string; wav: string; consent: true } }>(
    "/v1/tutor/pronunciation",
    {
      bodyLimit: 1400000,
      schema: {
        body: objectSchema({
          lessonId: stringSchema(80),
          wav: stringSchema(1280060),
          consent: { type: "boolean", const: true },
        }),
      },
    },
    async (req, reply) => {
      const p = principalOf(req, secret),
        disconnected = new AbortController();
      const close = () => {
        if (!reply.raw.writableEnded) disconnected.abort();
      };
      req.raw.once("aborted", close);
      reply.raw.once("close", close);
      const signal = AbortSignal.any([
        disconnected.signal,
        AbortSignal.timeout(options.requestBudgetMs ?? 3500),
      ]);
      try {
        const data = await pronunciationScheduler.run(
          p.userId,
          async () => {
            await allowHelp(p, signal);
            if (!pronunciation)
              throw new AppError(
                503,
                "SPEECH_UNAVAILABLE",
                "Pronunciation assessment is unavailable.",
              );
            const lesson = await context.lesson(req.body.lessonId, p);
            await consumeRate(p);
            const result = await pronunciation({
              wav: req.body.wav,
              reference: lesson.text,
              locale: lesson.audioLocale,
              signal,
            });
            await allowHelp(p, signal);
            return result;
          },
          { signal },
        );
        return { data };
      } catch (error) {
        if (error instanceof AppError) throw error;
        throw new AppError(
          503,
          "SPEECH_UNCERTAIN",
          "No reliable pronunciation result was returned.",
        );
      } finally {
        req.raw.off("aborted", close);
        reply.raw.off("close", close);
      }
    },
  );
  app.get<{
    Querystring: { query?: string; language?: string; remote?: string };
  }>(
    "/v1/library/search",
    {
      schema: {
        querystring: objectSchema(
          {
            query: stringSchema(200, 0),
            language: { type: "string", enum: ["en", "zh"] },
            remote: { type: "string", enum: ["true", "false"] },
          },
          [],
        ),
      },
    },
    async (req) => {
      const p = principalOf(req, secret);
      return {
        data: await library.search(
          req.query.query ?? "language learning",
          req.query.language ?? "en",
          req.query.remote === "true",
          p.userId,
        ),
      };
    },
  );
  app.get("/v1/library", async (req) => ({
    data: await library.list(principalOf(req, secret)),
  }));
  app.post<{ Body: { resourceId: string } }>(
    "/v1/library/save",
    { schema: { body: objectSchema({ resourceId: stringSchema(100) }) } },
    async (req, reply) =>
      reply.status(201).send({
        data: await library.save(principalOf(req, secret), req.body.resourceId),
      }),
  );
  app.get<{ Params: { id: string } }>(
    "/v1/library/:id/download",
    {
      schema: {
        params: objectSchema({ id: { type: "string", format: "uuid" } }),
      },
    },
    async (req) => ({
      data: await library.download(principalOf(req, secret), req.params.id),
    }),
  );
  app.delete<{ Params: { id: string } }>(
    "/v1/library/:id",
    {
      schema: {
        params: objectSchema({ id: { type: "string", format: "uuid" } }),
      },
    },
    async (req) => ({
      data: await library.remove(principalOf(req, secret), req.params.id),
    }),
  );
  app.delete<{ Params: { userId: string } }>(
    "/v1/internal/users/:userId",
    {
      schema: {
        params: objectSchema({ userId: { type: "string", format: "uuid" } }),
      },
    },
    async (req) => {
      requireInternalServiceAccess(req.headers, secret, {
        allowedCallers: ["gateway"],
        requireCallerHeader: true,
      });
      const userId = req.params.userId;
      await db.transaction(async (tx) => {
        const hasTable = async (tableName: string) =>
          Boolean(
            (await tx.query<{ name: string | null }>("SELECT to_regclass($1) AS name", [tableName]))
              .rows[0]?.name,
          );
        await tx.query("DELETE FROM assistant_messages WHERE user_id=$1", [userId]);
        await tx.query("DELETE FROM assistant_threads WHERE user_id=$1", [userId]);
        await tx.query("DELETE FROM tutor_history WHERE user_id=$1", [userId]);
        await tx.query("DELETE FROM tutor_history_generation WHERE user_id=$1", [userId]);
        await tx.query("DELETE FROM saved_resources WHERE user_id=$1", [userId]);
        await tx.query("DELETE FROM assistant_daily_requests WHERE user_id=$1", [userId]);
        await tx.query("DELETE FROM tutor_help_rate WHERE user_id=$1", [userId]);
        if (await hasTable("tutor_speaking")) {
          await tx.query("DELETE FROM tutor_speaking WHERE user_id=$1", [userId]);
        }
        if (await hasTable("tutor_speaking_rate")) {
          await tx.query("DELETE FROM tutor_speaking_rate WHERE user_id=$1", [userId]);
        }
        if (await hasTable("tutor_ai_user_daily_usage")) {
          await tx.query("DELETE FROM tutor_ai_user_daily_usage WHERE user_id=$1", [userId]);
        }
      });
      return { data: { erased: true, userId } };
    },
  );
  app.get<{ Params: { userId: string } }>(
    "/v1/internal/users/:userId/export",
    {
      schema: {
        params: objectSchema({ userId: { type: "string", format: "uuid" } }),
      },
    },
    async (req) => {
      requireInternalServiceAccess(req.headers, secret, {
        allowedCallers: ["gateway"],
        requireCallerHeader: true,
      });
      const userId = req.params.userId;
      const [threads, messages, history, savedResources] = await Promise.all([
        db
          .query<{ id: string; scope: unknown; scope_key: string; created_at: Date }>(
            "SELECT id, scope, scope_key, created_at FROM assistant_threads WHERE user_id=$1 ORDER BY created_at DESC",
            [userId],
          )
          .then((r) =>
            r.rows.map((t) => ({
              id: t.id,
              scope: t.scope,
              scopeKey: t.scope_key,
              createdAt: new Date(t.created_at).toISOString(),
            })),
          ),
        db
          .query<{
            id: string;
            thread_id: string;
            question: string | null;
            locale: string;
            response: unknown;
            created_at: Date;
          }>(
            "SELECT id, thread_id, question, locale, response, created_at FROM assistant_messages WHERE user_id=$1 ORDER BY created_at DESC",
            [userId],
          )
          .then((r) =>
            r.rows.map((m) => ({
              id: m.id,
              threadId: m.thread_id,
              question: m.question,
              locale: m.locale,
              response: m.response,
              createdAt: new Date(m.created_at).toISOString(),
            })),
          ),
        db
          .query<{
            id: string;
            lesson_id: string;
            lesson_version: number;
            question: string;
            response: unknown;
            created_at: Date;
          }>(
            "SELECT id, lesson_id, lesson_version, question, response, created_at FROM tutor_history WHERE user_id=$1 ORDER BY created_at DESC",
            [userId],
          )
          .then((r) =>
            r.rows.map((h) => ({
              id: h.id,
              lessonId: h.lesson_id,
              lessonVersion: h.lesson_version,
              question: h.question,
              response: h.response,
              createdAt: new Date(h.created_at).toISOString(),
            })),
          ),
        db
          .query<{
            id: string;
            resource_id: string;
            metadata: unknown;
            content: string;
            created_at: Date;
          }>(
            "SELECT id, resource_id, metadata, content, created_at FROM saved_resources WHERE user_id=$1 ORDER BY created_at DESC",
            [userId],
          )
          .then((r) =>
            r.rows.map((s) => ({
              id: s.id,
              resourceId: s.resource_id,
              metadata: s.metadata,
              content: s.content,
              createdAt: new Date(s.created_at).toISOString(),
            })),
          ),
      ]);
      return { data: { threads, messages, history, savedResources } };
    },
  );
  return app;
}
