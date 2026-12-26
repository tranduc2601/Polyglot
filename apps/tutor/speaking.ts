import { createHash } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { runRead, type Database } from "../../packages/runtime/database.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import {
  principalOf,
  objectSchema,
  stringSchema,
} from "../../packages/runtime/http.js";
import type { Lesson } from "../../packages/contracts/index.js";
import {
  type SpeakingCommand,
  type SpeakingFeedback,
  speakingSamples,
  recognizedComparison,
} from "../../packages/contracts/speaking-feedback.js";
import { workFeedback } from "../../packages/runtime/work-feedback.js";
import type { RedisClient } from "../../packages/runtime/redis.js";
import {
  FairScheduler,
  RedisAccountLease,
  type DistributedAccountLease,
} from "./scheduler.js";
import type { SpeechProvider } from "./local-speech.js";

export async function registerSpeaking(
  app: FastifyInstance,
  options: {
    db: Database;
    secret: string;
    provider?: SpeechProvider;
    lesson(
      id: string,
      principal?: Principal,
      version?: number,
    ): Promise<Lesson>;
    allowHelp(p: Principal, signal?: AbortSignal): Promise<void>;
    redis?: RedisClient | null;
    accountLease?: DistributedAccountLease;
  },
) {
  const { db, secret } = options;
  const accountLease =
    options.accountLease ??
    (options.redis ? new RedisAccountLease(options.redis) : undefined);
  const scheduler = new FairScheduler(1, 4, {
    scope: "tutor-speak",
    accountLease,
  });
  let nextRatePrune = 0;
  await db.migrate(
    "tutor-speaking-001",
    `CREATE TABLE tutor_speaking(
    user_id UUID NOT NULL,request_id UUID NOT NULL,input_hash TEXT NOT NULL,lesson_id TEXT NOT NULL,
    lesson_version INTEGER NOT NULL,task_id TEXT NOT NULL,response JSONB NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY(user_id,request_id));
    CREATE INDEX tutor_speaking_owner ON tutor_speaking(user_id,lesson_id,lesson_version,task_id,created_at DESC);
    CREATE TABLE tutor_speaking_rate(user_id UUID NOT NULL,bucket TIMESTAMPTZ NOT NULL,count INTEGER NOT NULL,PRIMARY KEY(user_id,bucket));`,
  );
  await db.migrate(
    "tutor-speaking-002",
    "CREATE INDEX tutor_speaking_rate_expiry ON tutor_speaking_rate(bucket);",
  );
  await db.migrate(
    "tutor-speaking-indexes-v5c-001",
    "CREATE INDEX IF NOT EXISTS tutor_speaking_user_created_idx ON tutor_speaking(user_id, created_at DESC);",
  );
  app.post<{ Body: SpeakingCommand }>(
    "/v1/tutor/speaking",
    {
      bodyLimit: 1400000,
      schema: {
        body: objectSchema(
          {
            requestId: { type: "string", format: "uuid" },
            clipId: { type: "string", format: "uuid" },
            lessonId: stringSchema(80),
            lessonVersion: { type: "integer", minimum: 1, maximum: 10000 },
            taskId: stringSchema(100),
            consent: { type: "boolean", const: true },
            processor: { type: "string", enum: ["local", "openai"] },
            wav: stringSchema(1280060),
            mode: { type: "string", enum: ["free", "sample"] },
            sampleIndex: { type: "integer", minimum: 0, maximum: 100 },
            segmentStartSeconds: {
              type: "integer",
              minimum: 0,
              maximum: 180,
              multipleOf: 30,
            },
          },
          [
            "requestId",
            "clipId",
            "lessonId",
            "lessonVersion",
            "taskId",
            "consent",
            "wav",
            "mode",
            "sampleIndex",
          ],
        ),
      },
    },
    async (req, reply) => {
      const p = principalOf(req, secret),
        input = req.body;
      const disconnected = new AbortController();
      const close = () => {
        if (!reply.raw.writableEnded) disconnected.abort();
      };
      req.raw.once("aborted", close);
      reply.raw.once("close", close);
      const signal = AbortSignal.any([
        disconnected.signal,
        AbortSignal.timeout(18000),
      ]);
      try {
        return await scheduler.run(
          p.userId,
          async () => {
            await options.allowHelp(p, signal);
            const lesson = await options.lesson(
              input.lessonId,
              p,
              input.lessonVersion,
            );
            if (lesson.version !== input.lessonVersion)
              throw new AppError(
                409,
                "SPEECH_VERSION",
                "Bài học đã đổi. Giữ bản thu và mở lại bài học.",
              );
            const language = lesson.audioLocale.split("-")[0]!;
            const task = lesson.unit?.tasks.find(
              (t) => t.id === input.taskId && t.kind === "speaking",
            );
            if (!task || !["en", "zh"].includes(language))
              throw new AppError(
                404,
                "WORK_TASK_NOT_FOUND",
                "Không tìm thấy bài tập này.",
              );
            const samples = speakingSamples(task.model, language);
            const sample =
              input.mode === "sample" ? samples[input.sampleIndex] : null;
            if (input.mode === "sample" && !sample)
              throw new AppError(
                400,
                "INVALID_INPUT",
                "Chọn lại đoạn đọc mẫu.",
              );
            const digest = createHash("sha256")
              .update(
                JSON.stringify([
                  input.clipId,
                  input.lessonId,
                  input.lessonVersion,
                  input.taskId,
                  input.wav,
                  input.mode,
                  input.sampleIndex,
                  ...(input.processor ? [input.processor] : []),
                  ...(input.segmentStartSeconds
                    ? [input.segmentStartSeconds]
                    : []),
                ]),
              )
              .digest("hex");
            const prior = (
              await db.query<{
                input_hash: string;
                response: SpeakingFeedback;
              }>(
                "SELECT input_hash,response FROM tutor_speaking WHERE user_id=$1 AND request_id=$2",
                [p.userId, input.requestId],
              )
            ).rows[0];
            if (prior) {
              if (prior.input_hash !== digest)
                throw new AppError(
                  409,
                  "SPEECH_REPLAY",
                  "Yêu cầu đã được dùng cho bản thu khác.",
                );
              await options.allowHelp(p, signal);
              return { data: prior.response };
            }
            if (
              options.provider &&
              ((options.provider.processor === "openai" &&
                input.processor !== "openai") ||
                (input.processor &&
                  input.processor !== (options.provider.processor ?? "local")))
            )
              throw new AppError(
                409,
                "SPEECH_PROCESSOR_CHANGED",
                "Speech processing changed. Reopen the lesson and confirm before sending.",
              );
            if (!options.provider)
              throw new AppError(
                503,
                "SPEECH_UNAVAILABLE",
                "Chưa sẵn sàng nhận dạng. Bạn có thể nghe lại bản thu và luyện theo mẫu.",
              );
            if (performance.now() >= nextRatePrune) {
              await db.query(
                "DELETE FROM tutor_speaking_rate WHERE bucket<clock_timestamp()-interval '2 minutes'",
              );
              nextRatePrune = performance.now() + 60000;
            }
            const rate = (
              await db.query<{ count: number }>(
                `INSERT INTO tutor_speaking_rate(user_id,bucket,count) VALUES($1,date_trunc('minute',clock_timestamp()),1)
           ON CONFLICT(user_id,bucket) DO UPDATE SET count=tutor_speaking_rate.count+1 WHERE tutor_speaking_rate.count<10 RETURNING count`,
                [p.userId],
              )
            ).rows[0];
            if (!rate)
              throw new AppError(
                429,
                "SPEECH_RATE",
                "Hãy chờ một phút rồi thử lại.",
                { retryAfterSeconds: 60 },
              );
            const result = await (options.provider as SpeechProvider & ((i: {
              wav: string;
              language: string;
              signal: AbortSignal;
              userId?: string;
            }) => ReturnType<SpeechProvider>))({
              wav: input.wav,
              language: language,
              signal,
              userId: p.userId,
            });
            await options.allowHelp(p, signal);
            const createdAt = new Date(
              (
                await db.query<{ clock: Date }>(
                  "SELECT clock_timestamp() AS clock",
                )
              ).rows[0]!.clock,
            ).toISOString();
            const feedback = workFeedback({
              text: result.transcript,
              language: language,
              revision: 1,
              task,
              pronunciation: lesson.unit?.pronunciation ?? [],
              createdAt,
            });
            feedback.observed = [];
            feedback.issues = feedback.issues.filter(
              (issue) => issue.code !== "length",
            );
            const data: SpeakingFeedback = {
              requestId: input.requestId,
              clipId: input.clipId,
              segmentStartSeconds: input.segmentStartSeconds ?? 0,
              sampleIndex: input.sampleIndex,
              lessonId: lesson.id,
              lessonVersion: lesson.version,
              taskId: task.id,
              language: language,
              ...result,
              createdAt,
              mode: input.mode,
              sample: sample ?? null,
              comparison: sample
                ? recognizedComparison(sample, result.transcript, language)
                : null,
              feedback,
            };
            const persisted = await db.transaction(async (tx) => {
              if (signal.aborted)
                throw new AppError(
                  503,
                  "HELP_DEADLINE",
                  "Hãy thử lại với đoạn thu ngắn hơn.",
                );
              const inserted = (
                await tx.query<{ response: SpeakingFeedback }>(
                  "INSERT INTO tutor_speaking(user_id,request_id,input_hash,lesson_id,lesson_version,task_id,response) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(user_id,request_id) DO NOTHING RETURNING response",
                  [
                    p.userId,
                    input.requestId,
                    digest,
                    lesson.id,
                    lesson.version,
                    task.id,
                    JSON.stringify(data),
                  ],
                )
              ).rows[0];
              if (!inserted) {
                const existing = (
                  await tx.query<{
                    input_hash: string;
                    response: SpeakingFeedback;
                  }>(
                    "SELECT input_hash,response FROM tutor_speaking WHERE user_id=$1 AND request_id=$2",
                    [p.userId, input.requestId],
                  )
                ).rows[0]!;
                if (existing.input_hash !== digest)
                  throw new AppError(
                    409,
                    "SPEECH_REPLAY",
                    "Yêu cầu đã được dùng cho bản thu khác.",
                  );
                return existing.response;
              }
              await tx.query(
                "DELETE FROM tutor_speaking WHERE user_id=$1 AND request_id IN(SELECT request_id FROM tutor_speaking WHERE user_id=$1 ORDER BY created_at DESC,request_id DESC OFFSET 100)",
                [p.userId],
              );
              if (signal.aborted)
                throw new AppError(
                  503,
                  "HELP_DEADLINE",
                  "Hãy thử lại với đoạn thu ngắn hơn.",
                );
              return inserted.response;
            });
            return { data: persisted };
          },
          { signal },
        );
      } finally {
        req.raw.removeListener("aborted", close);
        reply.raw.removeListener("close", close);
      }
    },
  );
  app.get<{
    Querystring: { lessonId?: string; lessonVersion?: number; taskId?: string };
  }>(
    "/v1/tutor/speaking/history",
    {
      schema: {
        querystring: objectSchema(
          {
            lessonId: stringSchema(80),
            lessonVersion: { type: "integer", minimum: 1, maximum: 10000 },
            taskId: stringSchema(100),
          },
          [],
        ),
      },
    },
    async (req) => {
      const p = principalOf(req, secret);
      await options.allowHelp(p);
      const { lessonId, lessonVersion, taskId } = req.query;
      if (
        [lessonId, lessonVersion, taskId].some(
          (value) => value !== undefined,
        ) &&
        [lessonId, lessonVersion, taskId].some((value) => value === undefined)
      )
        throw new AppError(
          400,
          "INVALID_INPUT",
          "Chọn đủ bài học, phiên bản và bài tập.",
        );
      const data = (
        await runRead<{ response: SpeakingFeedback }>(
          db,
          "SELECT response FROM tutor_speaking WHERE user_id=$1 AND ($2::text IS NULL OR lesson_id=$2) AND ($3::int IS NULL OR lesson_version=$3) AND ($4::text IS NULL OR task_id=$4) ORDER BY created_at DESC LIMIT 50",
          [p.userId, lessonId ?? null, lessonVersion ?? null, taskId ?? null],
        )
      ).rows.map((row) => row.response);
      return { data };
    },
  );
  return { available: !!options.provider, ...scheduler.stats() };
}
