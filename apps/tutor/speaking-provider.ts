import type { Database } from "../../packages/runtime/database.js";
import { AppError } from "../../packages/runtime/security.js";
import { pcm16WavDuration } from "../../packages/runtime/pcm-wav.js";
import { localSpeechProvider, type SpeechProvider } from "./local-speech.js";
import { readProviderResponse } from "./provider-response.js";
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
    const local = localSpeechProvider({ python: env.SPEECH_PYTHON });
    return local
      ? Object.assign(local, { processor: "local" as const })
      : undefined;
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
    "CREATE TABLE tutor_speaking_usage(day DATE PRIMARY KEY,seconds BIGINT NOT NULL CHECK(seconds>0));",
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
