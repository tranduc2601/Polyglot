import type { Database } from "../../packages/runtime/database.js";
import { AppError } from "../../packages/runtime/security.js";
import { assessPronunciation } from "../../packages/runtime/speech-providers.js";
import type { PlacementPronunciation } from "./placement-evidence.js";

export async function createPlacementPronunciation(
  db: Database,
  env: Record<string, string | undefined> = process.env,
): Promise<PlacementPronunciation | undefined> {
  const mode = env.PLACEMENT_PRONUNCIATION_PROVIDER ?? "off";
  if (mode === "off") return;
  if (mode !== "azure") throw Error("Invalid placement pronunciation provider");
  const allowance = env.PLACEMENT_PRONUNCIATION_MAX_SECONDS_PER_DAY ?? "0";
  if (!/^(0|[1-9]\d{0,8})$/.test(allowance))
    throw Error("Invalid placement pronunciation allowance");
  const limit = Number(allowance);
  if (!limit) return;
  const key = env.AZURE_SPEECH_KEY?.trim() ?? "",
    region = env.AZURE_SPEECH_REGION?.trim() ?? "";
  if (
    !/^[\x21-\x7e]{1,4096}$/.test(key) ||
    !/^[a-z][a-z0-9-]{2,39}$/.test(region)
  )
    throw Error("Incomplete placement pronunciation configuration");
  await db.migrate(
    "learning-placement-pronunciation-001",
    "CREATE TABLE learning_placement_pronunciation_usage(day DATE PRIMARY KEY,seconds BIGINT NOT NULL CHECK(seconds>0));",
  );
  let failures = 0,
    openUntil = 0,
    halfOpenProbeInFlight = false;
  return async (input) => {
    const now = Date.now();
    if (now < openUntil)
      throw new AppError(
        503,
        "SPEECH_UNAVAILABLE",
        "Chấm phát âm tạm thời chưa sẵn sàng.",
      );
    const isHalfOpenProbe = openUntil > 0;
    if (isHalfOpenProbe && halfOpenProbeInFlight)
      throw new AppError(
        503,
        "SPEECH_UNAVAILABLE",
        "Chấm phát âm tạm thời chưa sẵn sàng.",
      );
    if (isHalfOpenProbe) halfOpenProbeInFlight = true;
    try {
      const result = await assessPronunciation(input, {
        key,
        region,
        beforeRequest: async (seconds, signal) => {
          signal.throwIfAborted();
          const reserved = await db.query(
            `WITH expired AS (DELETE FROM learning_placement_pronunciation_usage WHERE day<(clock_timestamp() AT TIME ZONE 'UTC')::date-30)
          INSERT INTO learning_placement_pronunciation_usage(day,seconds) SELECT (clock_timestamp() AT TIME ZONE 'UTC')::date,$1::bigint WHERE $1::bigint<=$2::bigint
          ON CONFLICT(day) DO UPDATE SET seconds=learning_placement_pronunciation_usage.seconds+EXCLUDED.seconds
          WHERE learning_placement_pronunciation_usage.seconds+EXCLUDED.seconds<=$2::bigint RETURNING seconds`,
            [Math.ceil(seconds), limit],
          );
          if (!reserved.rows.length)
            throw new AppError(
              429,
              "SPEECH_LIMIT",
              "Đã hết hạn mức chấm phát âm trong ngày.",
            );
        },
      });
      failures = 0;
      openUntil = 0;
      return {
        score: result.score,
        provider: result.provider,
        requiresHumanCalibration: true,
      };
    } catch (error) {
      const isClientError = error instanceof AppError && error.status < 500;
      const isCallerAbort =
        input.signal.aborted &&
        error instanceof Error &&
        (error.name === "AbortError" || error.name === "TimeoutError");
      if (!isClientError && !isCallerAbort) {
        if (++failures >= 3 || isHalfOpenProbe) openUntil = Date.now() + 30000;
      }
      throw error;
    } finally {
      if (isHalfOpenProbe) halfOpenProbeInFlight = false;
    }
  };
}
