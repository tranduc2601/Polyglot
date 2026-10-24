import type { Database } from "../../packages/runtime/database.js";
import { AppError } from "../../packages/runtime/security.js";
import { assessPronunciation } from "./providers.js";

export type PronunciationProvider = (
  input: Parameters<typeof assessPronunciation>[0],
) => ReturnType<typeof assessPronunciation>;

export async function createPronunciationProvider(
  db: Database,
  env: Record<string, string | undefined> = process.env,
): Promise<PronunciationProvider | undefined> {
  const mode = env.PRONUNCIATION_PROVIDER || "off";
  if (mode === "off") return;
  if (mode !== "azure")
    throw new Error("Invalid pronunciation provider selection");
  const raw = env.PRONUNCIATION_MAX_SECONDS_PER_DAY || "0";
  if (!/^(0|[1-9]\d{0,8})$/.test(raw))
    throw new Error("Invalid pronunciation daily allowance");
  const limit = Number(raw);
  if (!limit) return;
  const key = env.AZURE_SPEECH_KEY?.trim() ?? "",
    region = env.AZURE_SPEECH_REGION?.trim() ?? "";
  if (
    !/^[\x21-\x7e]{1,4096}$/.test(key) ||
    !/^[a-z][a-z0-9-]{2,39}$/.test(region)
  )
    throw new Error("Incomplete pronunciation remote configuration");
  await db.migrate(
    "tutor-008",
    "CREATE TABLE tutor_pronunciation_usage(day DATE PRIMARY KEY,seconds BIGINT NOT NULL CHECK(seconds>0));",
  );
  let failures = 0,
    openUntil = 0;
  return async (input) => {
    input.signal?.throwIfAborted();
    if (Date.now() < openUntil)
      throw new AppError(
        503,
        "SPEECH_UNAVAILABLE",
        "Pronunciation assessment is temporarily unavailable.",
      );
    try {
      const result = await assessPronunciation(input, {
        key,
        region,
        beforeRequest: async (seconds, signal) => {
          signal.throwIfAborted();
          const admitted = await db.query(
            `WITH expired AS (DELETE FROM tutor_pronunciation_usage WHERE day < (clock_timestamp() AT TIME ZONE 'UTC')::date - 30)
            INSERT INTO tutor_pronunciation_usage(day,seconds) SELECT (clock_timestamp() AT TIME ZONE 'UTC')::date,$1::bigint WHERE $1::bigint <= $2::bigint
            ON CONFLICT(day) DO UPDATE SET seconds=tutor_pronunciation_usage.seconds+EXCLUDED.seconds
            WHERE tutor_pronunciation_usage.seconds+EXCLUDED.seconds <= $2::bigint RETURNING seconds`,
            [Math.ceil(seconds), limit],
          );
          signal.throwIfAborted();
          if (!admitted.rows.length)
            throw new AppError(
              429,
              "SPEECH_LIMIT",
              "Pronunciation allowance is temporarily exhausted.",
            );
        },
      });
      failures = 0;
      return result;
    } catch (error) {
      if (
        error instanceof AppError &&
        error.status === 503 &&
        !input.signal?.aborted &&
        ++failures >= 3
      )
        openUntil = Date.now() + 30000;
      throw error;
    }
  };
}
