import type { Database } from "../../packages/runtime/database.js";
import { AppError } from "../../packages/runtime/security.js";
import { pcm16WavDuration } from "../../packages/runtime/pcm-wav.js";
import type { SpeechProvider } from "./local-speech.js";
import { readProviderResponse } from "./provider-response.js";
import { createHybridSpeakingProvider } from "./hybrid-speaking-provider.js";
import { migrateTutorUserQuota } from "./tutor-provider.js";
import {
  transcriptionModels,
  fetchTranscription,
  transcriptionResult,
} from "./transcription.js";

export async function createSpeakingProvider(
  db: Database,
  env: Record<string, string | undefined> = process.env,
): Promise<SpeechProvider | undefined> {
  const mode = env.SPEAKING_PROVIDER || "off";
  if (mode === "off") return;
  if (mode === "local") {
    const { localSpeechProvider } = await import("./local-speech.js");
    const local = localSpeechProvider({ python: env.SPEECH_PYTHON });
    return local
      ? Object.assign(local, { processor: "local" as const })
      : undefined;
  }
  if (mode === "hybrid" || mode === "groq" || mode === "cloudflare") {
    let local: SpeechProvider | undefined;
    if (mode === "hybrid") {
      const { localSpeechProvider } = await import("./local-speech.js");
      local = localSpeechProvider({ python: env.SPEECH_PYTHON });
    }
    const groqApiKey = mode === "cloudflare" ? "" : (env.GROQ_API_KEY?.trim() ?? "");
    const cfAccountId = mode === "groq" ? "" : (env.CF_ACCOUNT_ID?.trim() ?? "");
    const cfApiToken = mode === "groq" ? "" : (env.CF_AI_TOKEN?.trim() ?? "");
    if (!local && !groqApiKey && !(cfAccountId && cfApiToken)) {
      return undefined;
    }
    await db.migrate(
      "tutor-009",
      "CREATE TABLE IF NOT EXISTS tutor_speaking_usage(day DATE PRIMARY KEY,seconds BIGINT NOT NULL CHECK(seconds>0));",
    );
    await migrateTutorUserQuota(db);
    const orgLimit = Number(env.SPEAKING_MAX_SECONDS_PER_DAY || "28800");
    const userLimit = Number(env.SPEAKING_USER_MAX_SECONDS_PER_DAY ?? "180");
    if (!Number.isInteger(orgLimit) || orgLimit < 0 || !Number.isInteger(userLimit) || userLimit < 0) {
      throw new Error("Invalid speaking daily allowance");
    }
    return createHybridSpeakingProvider({
      localProvider: local,
      groqApiKey,
      groqModel: env.GROQ_SPEECH_MODEL,
      cfAccountId,
      cfApiToken,
      beforeRemoteRequest: async (seconds, signal, userId) => {
        signal.throwIfAborted();
        await db.transaction(async (tx) => {
          if (userId && userLimit > 0) {
            const userAdmitted = await tx.query(
              `WITH expired AS (DELETE FROM tutor_ai_user_daily_usage WHERE user_id = $1::uuid AND day < (clock_timestamp() AT TIME ZONE 'UTC')::date - 30)
               INSERT INTO tutor_ai_user_daily_usage(user_id, day, requests, speech_seconds)
               SELECT $1::uuid, (clock_timestamp() AT TIME ZONE 'UTC')::date, 0, $2::integer
               WHERE $2::integer <= $3::integer
               ON CONFLICT(user_id, day) DO UPDATE
                 SET speech_seconds = tutor_ai_user_daily_usage.speech_seconds + EXCLUDED.speech_seconds
               WHERE tutor_ai_user_daily_usage.speech_seconds <= $3::integer - EXCLUDED.speech_seconds
               RETURNING speech_seconds`,
              [userId, seconds, userLimit],
            );
            if (!userAdmitted.rows.length) {
              throw new AppError(
                429,
                "SPEECH_LIMIT",
                "Speech recognition allowance is temporarily exhausted.",
                { retryAfterSeconds: 3600 },
              );
            }
          }
          if (orgLimit > 0) {
            const admitted = await tx.query(
              `WITH expired AS (DELETE FROM tutor_speaking_usage WHERE day < (clock_timestamp() AT TIME ZONE 'UTC')::date - 30)
               INSERT INTO tutor_speaking_usage(day,seconds) SELECT (clock_timestamp() AT TIME ZONE 'UTC')::date,$1::bigint WHERE $1::bigint <= $2::bigint
               ON CONFLICT(day) DO UPDATE SET seconds=tutor_speaking_usage.seconds+EXCLUDED.seconds
               WHERE tutor_speaking_usage.seconds <= $2::bigint-EXCLUDED.seconds RETURNING seconds`,
              [seconds, orgLimit],
            );
            if (!admitted.rows.length) {
              throw new AppError(
                429,
                "SPEECH_LIMIT",
                "Speech recognition allowance is temporarily exhausted.",
                { retryAfterSeconds: 3600 },
              );
            }
          }
        });
      },
    });
  }
  if (mode !== "openai") throw new Error("Invalid speaking provider selection");
  const raw = env.SPEAKING_MAX_SECONDS_PER_DAY || "0";
  if (!/^(0|[1-9]\d{0,8})$/.test(raw))
    throw new Error("Invalid speaking daily allowance");
  const limit = Number(raw);
  if (!limit) return;
  const key = env.SPEAKING_API_KEY?.trim() ?? "",
    model = env.SPEAKING_MODEL?.trim() ?? "";
  if (!/^[\x21-\x7e]{1,4096}$/.test(key) || !model)
    throw new Error("Incomplete speaking remote configuration");
  if (!transcriptionModels.has(model))
    throw new Error("Unsupported speaking transcription model");
  await db.migrate(
    "tutor-009",
    "CREATE TABLE IF NOT EXISTS tutor_speaking_usage(day DATE PRIMARY KEY,seconds BIGINT NOT NULL CHECK(seconds>0));",
  );
  let failures = 0,
    openUntil = 0;
  const provider: SpeechProvider = async (input) => {
    input.signal.throwIfAborted();
    let durationSeconds: number;
    try {
      if (!["en", "zh"].includes(input.language))
        throw new Error("Unsupported language");
      durationSeconds = pcm16WavDuration(input.wav, 30);
    } catch {
      throw new AppError(
        400,
        "SPEECH_AUDIO_INVALID",
        "Invalid speaking recording.",
      );
    }
    if (Date.now() < openUntil)
      throw new AppError(
        503,
        "SPEECH_UNAVAILABLE",
        "Speech recognition is temporarily unavailable.",
      );
    const signal = AbortSignal.any([input.signal, AbortSignal.timeout(12000)]);
    const admitted = await db.query(
      `WITH expired AS (DELETE FROM tutor_speaking_usage WHERE day < (clock_timestamp() AT TIME ZONE 'UTC')::date - 30)
      INSERT INTO tutor_speaking_usage(day,seconds) SELECT (clock_timestamp() AT TIME ZONE 'UTC')::date,$1::bigint WHERE $1::bigint <= $2::bigint
      ON CONFLICT(day) DO UPDATE SET seconds=tutor_speaking_usage.seconds+EXCLUDED.seconds
      WHERE tutor_speaking_usage.seconds <= $2::bigint-EXCLUDED.seconds RETURNING seconds`,
      [Math.ceil(durationSeconds), limit],
    );
    signal.throwIfAborted();
    if (!admitted.rows.length)
      throw new AppError(
        429,
        "SPEECH_LIMIT",
        "Speech recognition allowance is temporarily exhausted.",
      );
    try {
      const value = await readProviderResponse(
        () => fetchTranscription({ key, model }, input, signal, "speaking.wav"),
        signal,
      );
      const result = transcriptionResult(value, durationSeconds);
      failures = 0;
      return result;
    } catch (error) {
      if (error instanceof AppError && error.status === 422) throw error;
      if (!input.signal.aborted && ++failures >= 3)
        openUntil = Date.now() + 30000;
      throw new AppError(
        503,
        "SPEECH_UNCERTAIN",
        "No reliable speech recognition result was returned.",
      );
    }
  };
  return Object.assign(provider, { processor: "openai" as const });
}
