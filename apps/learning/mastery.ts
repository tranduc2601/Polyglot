import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import type { Database, SqlClient } from "../../packages/runtime/database.js";
import { AppError } from "../../packages/runtime/security.js";
import {
  objectSchema,
  principalOf,
  stringSchema,
} from "../../packages/runtime/http.js";
import {
  ZERO_START_MASTERY_EDGES,
  ZERO_START_MASTERY_NODES,
  computeUpdatedMastery,
  detectRootBridge,
  lessonConceptIdsFor,
  type ConceptMasteryState,
  type MasteryLanguage,
  type OnboardingMode,
} from "../../packages/contracts/mastery-graph.js";

export type SignalChannel =
  | "quiz"
  | "srs"
  | "dictation"
  | "shadowing"
  | "handwriting";

export interface RecordSkillSignalInput {
  language?: MasteryLanguage;
  channel: SignalChannel;
  conceptId?: string;
  accuracy: number;
  latencyMs?: number;
}

const SEVEN_DAYS_MS = 7 * 86_400_000;
const VALID_MASTERY_CONCEPT_IDS = new Set(ZERO_START_MASTERY_NODES.map((n) => n.id));

export async function migrateMastery(db: Database): Promise<void> {
  await db.migrate(
    "learning-adaptive-001",
    `
    CREATE TABLE IF NOT EXISTS learning_concept_mastery (
      user_id UUID NOT NULL,
      concept_id TEXT NOT NULL,
      mastery_score DOUBLE PRECISION NOT NULL CHECK (mastery_score BETWEEN 0 AND 1),
      fail_streak_7d INTEGER NOT NULL DEFAULT 0 CHECK (fail_streak_7d >= 0),
      total_attempts INTEGER NOT NULL DEFAULT 0 CHECK (total_attempts >= 0),
      last_event_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, concept_id)
    );
    CREATE TABLE IF NOT EXISTS learning_adaptive_preferences (
      user_id UUID PRIMARY KEY,
      onboarding_mode TEXT NOT NULL DEFAULT 'zero_start' CHECK (onboarding_mode IN ('zero_start', 'standard')),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS learning_skill_signals (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL,
      language TEXT NOT NULL CHECK (language IN ('en', 'zh')),
      channel TEXT NOT NULL CHECK (channel IN ('quiz', 'srs', 'dictation', 'shadowing', 'handwriting')),
      concept_id TEXT,
      accuracy DOUBLE PRECISION NOT NULL CHECK (accuracy BETWEEN 0 AND 1),
      latency_ms INTEGER CHECK (latency_ms IS NULL OR latency_ms >= 0),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS learning_signals_user_lang_idx
      ON learning_skill_signals(user_id, language, created_at DESC);
    `,
  );
  await db.migrate(
    "learning-mastery-perf-001",
    `
    CREATE INDEX IF NOT EXISTS learning_signals_weak_idx ON learning_skill_signals(user_id, language, created_at DESC) WHERE accuracy < 0.7;
    ALTER TABLE learning_skill_signals DROP CONSTRAINT IF EXISTS learning_skill_signals_language_check;
    ALTER TABLE learning_skill_signals ADD CONSTRAINT learning_skill_signals_language_check CHECK (language IN ('en', 'zh', 'vi'));
    `,
  );
}

export async function readOnboardingMode(
  tx: SqlClient,
  userId: string,
): Promise<{ onboardingMode: OnboardingMode; updatedAt: string | null }> {
  const row = (
    await tx.query<{ onboarding_mode: OnboardingMode; updated_at: Date }>(
      "SELECT onboarding_mode, updated_at FROM learning_adaptive_preferences WHERE user_id=$1",
      [userId],
    )
  ).rows[0];
  return {
    onboardingMode: row?.onboarding_mode ?? "zero_start",
    updatedAt: row?.updated_at ? new Date(row.updated_at).toISOString() : null,
  };
}

function inferLanguage(input: RecordSkillSignalInput): MasteryLanguage {
  if (input.language === "en" || input.language === "zh" || input.language === "vi") return input.language;
  if (input.conceptId?.startsWith("zh:")) return "zh";
  if (input.conceptId?.startsWith("vi:")) return "vi";
  return "en";
}

export async function recordConceptSignal(
  tx: SqlClient,
  userId: string,
  input: RecordSkillSignalInput,
): Promise<{
  signalId: string;
  language: MasteryLanguage;
  conceptState: ConceptMasteryState | null;
}> {
  const accuracy = Number(input.accuracy);
  if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 1) {
    throw new AppError(400, "INVALID_INPUT", "accuracy must be between 0 and 1.");
  }
  const latencyMs =
    input.latencyMs === undefined || input.latencyMs === null
      ? null
      : Math.trunc(Number(input.latencyMs));
  if (latencyMs !== null && (!Number.isFinite(latencyMs) || latencyMs < 0)) {
    throw new AppError(400, "INVALID_INPUT", "latencyMs must be non-negative.");
  }

  const language = inferLanguage(input);
  const conceptId = input.conceptId?.trim() || null;
  if (conceptId && !VALID_MASTERY_CONCEPT_IDS.has(conceptId)) {
    throw new AppError(400, "INVALID_INPUT", "Unknown adaptive mastery conceptId.");
  }
  const now = (await tx.query<{ now: Date }>("SELECT clock_timestamp() AS now")).rows[0]!.now;
  const signalId = randomUUID();

  await tx.query(
    `INSERT INTO learning_skill_signals(id, user_id, language, channel, concept_id, accuracy, latency_ms, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [signalId, userId, language, input.channel, conceptId, accuracy, latencyMs, now.toISOString()],
  );

  if (!conceptId) {
    return { signalId, language, conceptState: null };
  }

  const existing = (
    await tx.query<{
      concept_id: string;
      mastery_score: number;
      fail_streak_7d: number;
      total_attempts: number;
      last_event_at: Date;
    }>(
      `SELECT concept_id, mastery_score, fail_streak_7d, total_attempts, last_event_at
       FROM learning_concept_mastery WHERE user_id=$1 AND concept_id=$2 FOR UPDATE`,
      [userId, conceptId],
    )
  ).rows[0];

  const prevState: ConceptMasteryState | undefined = existing
    ? {
        conceptId: existing.concept_id,
        masteryScore: Number(existing.mastery_score),
        failStreak7d: Number(existing.fail_streak_7d),
        totalAttempts: Number(existing.total_attempts),
        lastEventAt: new Date(existing.last_event_at).toISOString(),
      }
    : undefined;

  const within7Days = prevState
    ? now.getTime() - Date.parse(prevState.lastEventAt) <= SEVEN_DAYS_MS
    : true;
  const updated = computeUpdatedMastery(prevState, accuracy, within7Days, now.toISOString());

  await tx.query(
    `INSERT INTO learning_concept_mastery(user_id, concept_id, mastery_score, fail_streak_7d, total_attempts, last_event_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $6)
     ON CONFLICT (user_id, concept_id) DO UPDATE SET
       mastery_score = EXCLUDED.mastery_score,
       fail_streak_7d = EXCLUDED.fail_streak_7d,
       total_attempts = EXCLUDED.total_attempts,
       last_event_at = EXCLUDED.last_event_at,
       updated_at = EXCLUDED.updated_at`,
    [
      userId,
      conceptId,
      updated.masteryScore,
      updated.failStreak7d,
      updated.totalAttempts,
      updated.lastEventAt,
    ],
  );

  return {
    signalId,
    language,
    conceptState: { conceptId, ...updated },
  };
}

export async function getMasterySnapshot(
  tx: SqlClient,
  userId: string,
  language?: MasteryLanguage,
  lessonId?: string,
) {
  const { onboardingMode } = await readOnboardingMode(tx, userId);
  const rows = (
    await tx.query<{
      concept_id: string;
      mastery_score: number;
      fail_streak_7d: number;
      total_attempts: number;
      last_event_at: Date;
    }>(
      "SELECT concept_id, mastery_score, fail_streak_7d, total_attempts, last_event_at FROM learning_concept_mastery WHERE user_id=$1",
      [userId],
    )
  ).rows;

  const states: Record<string, ConceptMasteryState> = {};
  for (const row of rows) {
    states[row.concept_id] = {
      conceptId: row.concept_id,
      masteryScore: Number(row.mastery_score),
      failStreak7d: Number(row.fail_streak_7d),
      totalAttempts: Number(row.total_attempts),
      lastEventAt: new Date(row.last_event_at).toISOString(),
    };
  }

  const nodes = language
    ? ZERO_START_MASTERY_NODES.filter((n) => n.language === language)
    : [...ZERO_START_MASTERY_NODES];
  const nodeIds = new Set(nodes.map((n) => n.id));
  const edges = ZERO_START_MASTERY_EDGES.filter(
    (e) => nodeIds.has(e.prerequisiteId) && nodeIds.has(e.dependentId),
  );
  const targetConcepts = lessonId
    ? lessonConceptIdsFor(lessonId)
    : nodes.map((n) => n.id);
  const activeBridges = detectRootBridge(
    targetConcepts,
    ZERO_START_MASTERY_EDGES,
    states,
    onboardingMode,
    ZERO_START_MASTERY_NODES,
  );

  return {
    onboardingMode,
    nodes,
    edges,
    states,
    activeBridges,
  };
}

export async function registerMasteryRoutes(
  app: FastifyInstance,
  db: Database,
  secret: string,
): Promise<void> {
  await migrateMastery(db);

  app.get<{ Querystring: { language?: MasteryLanguage; lessonId?: string } }>(
    "/v1/adaptive/mastery",
    {
      schema: {
        querystring: objectSchema(
          {
            language: { type: "string", enum: ["en", "zh", "vi"] },
            lessonId: stringSchema(80),
          },
          [],
        ),
      },
    },
    async (request) => {
      const principal = principalOf(request, secret);
      return {
        data: await db.transaction((tx) =>
          getMasterySnapshot(
            tx,
            principal.userId,
            request.query.language,
            request.query.lessonId,
          ),
        ),
      };
    },
  );

  app.post<{ Body: RecordSkillSignalInput }>(
    "/v1/adaptive/signals",
    {
      schema: {
        body: objectSchema(
          {
            language: { type: "string", enum: ["en", "zh", "vi"] },
            channel: {
              type: "string",
              enum: ["quiz", "srs", "dictation", "shadowing", "handwriting"],
            },
            conceptId: stringSchema(120),
            accuracy: { type: "number", minimum: 0, maximum: 1 },
            latencyMs: { type: "integer", minimum: 0, maximum: 3_600_000 },
          },
          ["channel", "accuracy"],
        ),
      },
    },
    async (request) => {
      const principal = principalOf(request, secret);
      return {
        data: await db.transaction((tx) =>
          recordConceptSignal(tx, principal.userId, request.body),
        ),
      };
    },
  );

  app.get("/v1/adaptive/preferences", async (request) => {
    const principal = principalOf(request, secret);
    return {
      data: await db.transaction((tx) => readOnboardingMode(tx, principal.userId)),
    };
  });

  app.put<{ Body: { onboardingMode: OnboardingMode } }>(
    "/v1/adaptive/preferences",
    {
      schema: {
        body: objectSchema({
          onboardingMode: { type: "string", enum: ["zero_start", "standard"] },
        }),
      },
    },
    async (request) => {
      const principal = principalOf(request, secret);
      const { onboardingMode } = request.body;
      return {
        data: await db.transaction(async (tx) => {
          const row = (
            await tx.query<{ onboarding_mode: OnboardingMode; updated_at: Date }>(
              `INSERT INTO learning_adaptive_preferences(user_id, onboarding_mode, updated_at)
               VALUES ($1, $2, now())
               ON CONFLICT (user_id) DO UPDATE SET onboarding_mode = EXCLUDED.onboarding_mode, updated_at = now()
               RETURNING onboarding_mode, updated_at`,
              [principal.userId, onboardingMode],
            )
          ).rows[0]!;
          return {
            onboardingMode: row.onboarding_mode,
            updatedAt: new Date(row.updated_at).toISOString(),
          };
        }),
      };
    },
  );
}
