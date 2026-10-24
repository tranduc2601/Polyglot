import type { Database } from "../../packages/runtime/database.js";
import { AppError } from "../../packages/runtime/security.js";
import {
  openAIProvider,
  ollamaProvider,
  type TutorProvider,
} from "./providers.js";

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
    `CREATE TABLE tutor_ai_daily_usage(day DATE PRIMARY KEY,requests BIGINT NOT NULL CHECK(requests>0));`,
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
