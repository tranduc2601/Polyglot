import type { Database } from "../../packages/runtime/database.js";
import type { Principal } from "../../packages/runtime/security.js";
import { signAssertion, AppError } from "../../packages/runtime/security.js";
import {
  createService,
  authorizeRequests,
  identityValidator,
  type PrincipalValidator,
  principalOf,
  objectSchema,
  stringSchema,
} from "../../packages/runtime/http.js";
import type { Lesson, Locale } from "../../packages/contracts/index.js";
import { FairScheduler } from "./scheduler.js";
import {
  openAIProvider,
  assessPronunciation,
  type TutorProvider,
} from "./providers.js";
import { createLibrary } from "./library.js";
import { randomUUID } from "node:crypto";
interface Context {
  lesson(id: string): Promise<Lesson>;
  examActive(p: Principal): Promise<boolean>;
}
export async function createTutorApp(options: {
  db: Database;
  secret: string;
  services?: Record<string, string>;
  context?: Context;
  provider?: TutorProvider;
  authorize?: PrincipalValidator;
  requestBudgetMs?: number;
}) {
  const { db, secret } = options;
  const app = createService("tutor", db),
    scheduler = new FairScheduler();
  authorizeRequests(
    app,
    secret,
    options.authorize ?? identityValidator(secret, options.services?.identity),
  );
  const provider = options.provider ?? openAIProvider();
  const library = await createLibrary(db);
  let failures = 0,
    openUntil = 0;
  await db.migrate(
    "tutor-001",
    `CREATE TABLE tutor_history(id UUID PRIMARY KEY,user_id UUID NOT NULL,lesson_id TEXT NOT NULL,lesson_version INTEGER NOT NULL,question TEXT NOT NULL,response JSONB NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now());CREATE INDEX tutor_owner ON tutor_history(user_id,created_at);`,
  );
  const remote = async (service: string, path: string, p?: Principal) => {
    const base = options.services?.[service];
    if (!base)
      throw new AppError(
        503,
        "CONTEXT_UNAVAILABLE",
        "Chưa kết nối dữ liệu bài học.",
      );
    try {
      const response = await fetch(`${base}/v1${path}`, {
        signal: AbortSignal.timeout(1000),
        headers: p
          ? { authorization: `Bearer ${signAssertion(p, secret)}` }
          : {},
      });
      if (!response.ok) throw new Error("context unavailable");
      return ((await response.json()) as { data: unknown }).data;
    } catch {
      throw new AppError(
        503,
        "CONTEXT_UNAVAILABLE",
        "Chưa kiểm tra được quyền trợ giúp. Hãy thử lại.",
      );
    }
  };
  const context = options.context ?? {
    lesson: async (id: string) =>
      remote(
        "learning",
        `/lessons/${encodeURIComponent(id)}`,
      ) as Promise<Lesson>,
    examActive: async (p: Principal) => {
      const results = (await Promise.all([
        remote("learning", "/learning-policy", p),
        remote("community", "/matchmaking/policy", p),
      ])) as { examActive: boolean }[];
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
  app.get("/v1/capabilities", async (req) => {
    principalOf(req, secret);
    return {
      data: {
        tutor: {
          liveAI: !!provider,
          mode: provider ? "remote_with_curriculum_fallback" : "curriculum",
          ...scheduler.stats(),
        },
        speech: {
          available:
            !!process.env.AZURE_SPEECH_KEY && !!process.env.AZURE_SPEECH_REGION,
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
  app.post<{ Body: { lessonId: string; question: string; locale: Locale } }>(
    "/v1/tutor/help",
    {
      schema: {
        body: objectSchema({
          lessonId: stringSchema(80),
          question: stringSchema(2000),
          locale: { type: "string", enum: ["vi", "en", "zh"] },
        }),
      },
    },
    async (req) => {
      const p = principalOf(req, secret);
      const budget = options.requestBudgetMs ?? 3500,
        deadline = Date.now() + budget;
      const signal = AbortSignal.timeout(budget);
      await allowHelp(p, signal);
      const n = Number(
        (
          await db.query<{ n: string }>(
            "SELECT count(*)::text AS n FROM tutor_history WHERE user_id=$1 AND created_at>now()-interval '1 minute'",
            [p.userId],
          )
        ).rows[0]!.n,
      );
      if (n >= 20)
        throw new AppError(
          429,
          "HELP_RATE_LIMIT",
          "Hãy chờ trước khi gửi thêm.",
        );
      return scheduler.run(
        p.userId,
        async () => {
          alive(signal);
          const lesson = await context.lesson(req.body.lessonId);
          alive(signal);
          let answer =
              lesson.explanation[req.body.locale] ?? lesson.explanation.vi!,
            source = "curriculum",
            liveAI = false;
          if (provider && Date.now() >= openUntil) {
            if (deadline - Date.now() < 500)
              throw new AppError(
                503,
                "HELP_BUSY",
                "Không còn đủ thời gian gọi AI. Hãy thử lại sau.",
              );
            try {
              answer = await provider.answer({
                lesson,
                question: req.body.question,
                locale: req.body.locale,
                signal,
              });
              source = "remote_ai";
              liveAI = true;
              failures = 0;
            } catch {
              alive(signal);
              failures++;
              if (failures >= 3) openUntil = Date.now() + 30000;
            }
          }
          await allowHelp(p, signal);
          const data = {
            answer,
            source,
            liveAI,
            lessonId: lesson.id,
            lessonVersion: lesson.version,
            fallback: !!provider && !liveAI,
          };
          await db.transaction(async (tx) => {
            alive(signal);
            await tx.query(
              "INSERT INTO tutor_history(id,user_id,lesson_id,lesson_version,question,response) VALUES($1,$2,$3,$4,$5,$6)",
              [
                randomUUID(),
                p.userId,
                lesson.id,
                lesson.version,
                req.body.question,
                JSON.stringify(data),
              ],
            );
            await tx.query(
              "DELETE FROM tutor_history WHERE user_id=$1 AND id NOT IN(SELECT id FROM tutor_history WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100)",
              [p.userId],
            );
            alive(signal);
          });
          return { data };
        },
        { signal },
      );
    },
  );
  app.get("/v1/tutor/history", async (req) => ({
    data: (
      await db.query(
        'SELECT id,lesson_id AS "lessonId",question,response,created_at AS "createdAt" FROM tutor_history WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100',
        [principalOf(req, secret).userId],
      )
    ).rows,
  }));
  app.delete("/v1/tutor/history", async (req) => {
    await db.query("DELETE FROM tutor_history WHERE user_id=$1", [
      principalOf(req, secret).userId,
    ]);
    return { data: { deleted: true } };
  });
  app.post<{ Body: { lessonId: string; wav: string } }>(
    "/v1/tutor/pronunciation",
    {
      bodyLimit: 1400000,
      schema: {
        body: objectSchema({
          lessonId: stringSchema(80),
          wav: stringSchema(1300000),
        }),
      },
    },
    async (req) => {
      const p = principalOf(req, secret);
      const signal = AbortSignal.timeout(options.requestBudgetMs ?? 3500);
      await allowHelp(p, signal);
      if (!process.env.AZURE_SPEECH_KEY || !process.env.AZURE_SPEECH_REGION)
        throw new AppError(
          503,
          "SPEECH_UNAVAILABLE",
          "Chưa cấu hình dịch vụ chấm phát âm. Bản thu không được gửi hoặc lưu.",
        );
      const lesson = await context.lesson(req.body.lessonId);
      try {
        const data = await scheduler.run(
          p.userId,
          () =>
            assessPronunciation({
              wav: req.body.wav,
              reference: lesson.text,
              locale: lesson.audioLocale,
              signal,
            }),
          { signal },
        );
        await allowHelp(p, signal);
        return { data };
      } catch (error) {
        if (error instanceof AppError) throw error;
        throw new AppError(
          503,
          "SPEECH_UNCERTAIN",
          "Không có kết quả chấm đáng tin cậy. Hãy nghe mẫu và thử lại.",
        );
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
      principalOf(req, secret);
      return {
        data: await library.search(
          req.query.query ?? "language learning",
          req.query.language ?? "en",
          req.query.remote === "true",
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
  app.delete<{ Params: { id: string } }>("/v1/library/:id", async (req) => ({
    data: await library.remove(principalOf(req, secret), req.params.id),
  }));
  return app;
}
