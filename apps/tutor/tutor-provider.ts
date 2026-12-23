import type { Database } from "../../packages/runtime/database.js";
import { AppError } from "../../packages/runtime/security.js";
import {
  openAIProvider,
  ollamaProvider,
  type TutorProvider,
} from "./providers.js";
import { createHybridTutorProvider } from "./hybrid-tutor-provider.js";

export async function migrateTutorUserQuota(db: Database): Promise<void> {
  await db.migrate(
    "tutor-010",
    `CREATE TABLE IF NOT EXISTS tutor_ai_user_daily_usage (
      user_id UUID NOT NULL,
      day DATE NOT NULL,
      requests INTEGER NOT NULL DEFAULT 0 CHECK (requests >= 0),
      speech_seconds INTEGER NOT NULL DEFAULT 0 CHECK (speech_seconds >= 0),
      PRIMARY KEY (user_id, day)
    );`,
  );
  await db.migrate(
    "tutor-perf-001",
    "CREATE INDEX IF NOT EXISTS tutor_ai_user_daily_usage_day_idx ON tutor_ai_user_daily_usage(day);",
  );
}

export async function consumeUserRemoteTutorQuota(
  db: Database,
  userId: string | undefined,
  userDailyLimit: number,
  signal: AbortSignal,
): Promise<void> {
  if (!userId || userDailyLimit <= 0) return;
  signal.throwIfAborted();
  const row = await db.query<{ requests: number }>(
    `WITH expired AS (DELETE FROM tutor_ai_user_daily_usage WHERE user_id = $1::uuid AND day < (clock_timestamp() AT TIME ZONE 'UTC')::date - 30)
     INSERT INTO tutor_ai_user_daily_usage(user_id, day, requests, speech_seconds)
     VALUES ($1::uuid, (clock_timestamp() AT TIME ZONE 'UTC')::date, 1, 0)
     ON CONFLICT (user_id, day) DO UPDATE
       SET requests = tutor_ai_user_daily_usage.requests + 1
     WHERE tutor_ai_user_daily_usage.requests < $2::integer
     RETURNING requests`,
    [userId, userDailyLimit],
  );
  signal.throwIfAborted();
  if (!row.rows.length) {
    throw new AppError(
      429,
      "HELP_AI_LIMIT",
      "AI guidance is temporarily unavailable. The lesson remains available.",
    );
  }
}

export async function createTutorProvider(
  db: Database,
  env: Record<string, string | undefined> = process.env,
): Promise<TutorProvider | undefined> {
  const mode = env.TUTOR_PROVIDER || "none";
  if (mode === "none" || mode === "off") return;
  if (mode === "ollama")
    return ollamaProvider({
      url: env.TUTOR_OLLAMA_URL ?? "",
      model: env.TUTOR_OLLAMA_MODEL ?? "",
    });
  if (mode === "hybrid") {
    await migrateTutorUserQuota(db);
    const userLimitRaw = env.TUTOR_USER_MAX_REMOTE_REQUESTS_PER_DAY ?? "40";
    if (!/^(0|[1-9]\d{0,8})$/.test(userLimitRaw)) {
      throw new Error("Invalid per-user Tutor daily allowance");
    }
    const userLimit = Number(userLimitRaw);
    const orgLimitRaw = env.TUTOR_MAX_REMOTE_REQUESTS_PER_DAY ?? "0";
    if (!/^(0|[1-9]\d{0,8})$/.test(orgLimitRaw)) {
      throw new Error("Invalid Tutor daily allowance");
    }
    const orgLimit = Number(orgLimitRaw);
    if (orgLimit > 0) {
      await db.migrate(
        "tutor-007",
        `CREATE TABLE IF NOT EXISTS tutor_ai_daily_usage(day DATE PRIMARY KEY,requests BIGINT NOT NULL CHECK(requests>0));`,
      );
    }
    return createHybridTutorProvider({
      ollamaUrl: env.TUTOR_OLLAMA_URL,
      ollamaModel: env.TUTOR_OLLAMA_MODEL,
      groqApiKey: env.GROQ_API_KEY,
      groqModel: env.GROQ_TUTOR_MODEL,
      geminiApiKey: env.GEMINI_API_KEY,
      geminiModel: env.GEMINI_MODEL,
      beforeRemoteRequest: async (signal, userId) => {
        await db.transaction(async (tx) => {
          if (userId && userLimit > 0) {
            const userAdmitted = await tx.query<{ requests: number }>(
              `WITH expired AS (DELETE FROM tutor_ai_user_daily_usage WHERE user_id = $1::uuid AND day < (clock_timestamp() AT TIME ZONE 'UTC')::date - 30)
               INSERT INTO tutor_ai_user_daily_usage(user_id, day, requests, speech_seconds)
               VALUES ($1::uuid, (clock_timestamp() AT TIME ZONE 'UTC')::date, 1, 0)
               ON CONFLICT (user_id, day) DO UPDATE
                 SET requests = tutor_ai_user_daily_usage.requests + 1
               WHERE tutor_ai_user_daily_usage.requests < $2::integer
               RETURNING requests`,
              [userId, userLimit],
            );
            if (!userAdmitted.rows.length) {
              throw new AppError(
                429,
                "HELP_AI_LIMIT",
                "AI guidance is temporarily unavailable. The lesson remains available.",
                { retryAfterSeconds: 3600 },
              );
            }
          }
          if (orgLimit > 0) {
            const admitted = await tx.query(
              `WITH expired AS (DELETE FROM tutor_ai_daily_usage WHERE day < (clock_timestamp() AT TIME ZONE 'UTC')::date - 30)
               INSERT INTO tutor_ai_daily_usage(day,requests) VALUES((clock_timestamp() AT TIME ZONE 'UTC')::date,1)
               ON CONFLICT(day) DO UPDATE SET requests=tutor_ai_daily_usage.requests+1
               WHERE tutor_ai_daily_usage.requests < $1::bigint RETURNING requests`,
              [orgLimit],
            );
            if (!admitted.rows.length) {
              throw new AppError(
                429,
                "HELP_AI_LIMIT",
                "AI guidance is temporarily unavailable. The lesson remains available.",
                { retryAfterSeconds: 3600 },
              );
            }
          }
        });
      },
    });
  }
  if (mode !== "openai") throw new Error("Invalid Tutor provider selection");
  const raw = env.TUTOR_MAX_REMOTE_REQUESTS_PER_DAY || "0";
  if (!/^(0|[1-9]\d{0,8})$/.test(raw))
    throw new Error("Invalid Tutor daily allowance");
  const limit = Number(raw);
  if (limit === 0) return;
  const key = env.OPENAI_API_KEY?.trim() ?? "",
    model = env.OPENAI_MODEL?.trim() ?? "";
  if (
    !/^[\x21-\x7e]{1,4096}$/.test(key) ||
    !/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,199}$/.test(model)
  )
    throw new Error("Incomplete Tutor remote configuration");
  await db.migrate(
    "tutor-007",
    `CREATE TABLE IF NOT EXISTS tutor_ai_daily_usage(day DATE PRIMARY KEY,requests BIGINT NOT NULL CHECK(requests>0));`,
  );
  return openAIProvider({
    key,
    model,
    beforeRequest: async (signal) => {
      signal.throwIfAborted();
      const admitted = await db.query(
        `WITH expired AS (DELETE FROM tutor_ai_daily_usage WHERE day < (clock_timestamp() AT TIME ZONE 'UTC')::date - 30)
      INSERT INTO tutor_ai_daily_usage(day,requests) VALUES((clock_timestamp() AT TIME ZONE 'UTC')::date,1)
      ON CONFLICT(day) DO UPDATE SET requests=tutor_ai_daily_usage.requests+1
      WHERE tutor_ai_daily_usage.requests < $1::bigint RETURNING requests`,
        [limit],
      );
      signal.throwIfAborted();
      if (!admitted.rows.length)
        throw new AppError(
          429,
          "HELP_AI_LIMIT",
          "AI guidance is temporarily unavailable. The lesson remains available.",
        );
    },
  });
}
