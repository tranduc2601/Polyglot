import type { FastifyInstance } from "fastify";
import { advisoryLock, type Database, type SqlClient } from "../../packages/runtime/database.js";
import { AppError } from "../../packages/runtime/security.js";
import {
  objectSchema,
  principalOf,
  requireRole,
  stringSchema,
} from "../../packages/runtime/http.js";
import {
  evaluateContentQuality,
  type ContentEditorialStatus,
  type ContentKind,
  type ContentQualityVerdict,
} from "../../packages/contracts/content-telemetry.js";

export async function migrateContentTelemetry(db: Database): Promise<void> {
  await db.migrate(
    "learning-adaptive-003",
    `
    CREATE TABLE IF NOT EXISTS content_quality_stats (
      content_kind TEXT NOT NULL CHECK (content_kind IN ('lesson', 'question', 'vault', 'testbank')),
      content_id TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
      completions INTEGER NOT NULL DEFAULT 0 CHECK (completions >= 0),
      abandons INTEGER NOT NULL DEFAULT 0 CHECK (abandons >= 0),
      correct_sum DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK (correct_sum >= 0),
      median_ms INTEGER,
      flag_count INTEGER NOT NULL DEFAULT 0 CHECK (flag_count >= 0),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (content_kind, content_id)
    );
    CREATE TABLE IF NOT EXISTS content_quality_flags (
      content_kind TEXT NOT NULL,
      content_id TEXT NOT NULL,
      editorial_status TEXT NOT NULL DEFAULT 'ok' CHECK (editorial_status IN ('ok', 'needs_review', 'quarantined')),
      reason_codes JSONB NOT NULL DEFAULT '[]',
      flagged_at TIMESTAMPTZ,
      reviewed_by UUID,
      reviewed_at TIMESTAMPTZ,
      PRIMARY KEY (content_kind, content_id)
    );
    CREATE TABLE IF NOT EXISTS content_quality_user_reports (
      user_id UUID NOT NULL,
      content_kind TEXT NOT NULL,
      content_id TEXT NOT NULL,
      reason TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, content_kind, content_id)
    );
    `,
  );
  await db.migrate(
    "learning-telemetry-indexes-v6-001",
    "CREATE INDEX IF NOT EXISTS content_quality_user_reports_content_idx ON content_quality_user_reports(content_kind, content_id);",
  );
  await db.migrate(
    "learning-telemetry-perf-001",
    `
    CREATE INDEX IF NOT EXISTS content_quality_user_reports_user_time_idx ON content_quality_user_reports(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS content_quality_stats_flags_idx ON content_quality_stats(flag_count DESC, updated_at DESC);
    CREATE INDEX IF NOT EXISTS content_quality_flags_status_idx ON content_quality_flags(editorial_status, content_kind, content_id);
    `,
  );
}

async function recomputeAndPersistFlag(
  tx: SqlClient,
  contentKind: ContentKind,
  contentId: string,
): Promise<ContentQualityVerdict> {
  const row = (
    await tx.query<{
      attempts: number;
      completions: number;
      abandons: number;
      correct_sum: number;
      flag_count: number;
    }>(
      `SELECT attempts, completions, abandons, correct_sum, flag_count
       FROM content_quality_stats WHERE content_kind=$1 AND content_id=$2`,
      [contentKind, contentId],
    )
  ).rows[0] ?? {
    attempts: 0,
    completions: 0,
    abandons: 0,
    correct_sum: 0,
    flag_count: 0,
  };

  const verdict = evaluateContentQuality({
    attempts: Number(row.attempts),
    completions: Number(row.completions),
    abandons: Number(row.abandons),
    correctSum: Number(row.correct_sum),
    flagCount: Number(row.flag_count),
  });

  await tx.query(
    `INSERT INTO content_quality_flags(content_kind, content_id, editorial_status, reason_codes, flagged_at)
     VALUES ($1, $2, $3, $4, CASE WHEN $3 = 'ok' THEN NULL ELSE now() END)
     ON CONFLICT (content_kind, content_id) DO UPDATE SET
       editorial_status = EXCLUDED.editorial_status,
       reason_codes = EXCLUDED.reason_codes,
       flagged_at = CASE WHEN EXCLUDED.editorial_status = 'ok' THEN content_quality_flags.flagged_at ELSE COALESCE(content_quality_flags.flagged_at, now()) END`,
    [contentKind, contentId, verdict.status, JSON.stringify(verdict.reasonCodes)],
  );
  return verdict;
}

export async function recordContentOutcome(
  tx: SqlClient,
  input: {
    contentKind: ContentKind;
    contentId: string;
    completed?: boolean;
    abandoned?: boolean;
    correctDelta?: number;
    latencyMs?: number;
  },
): Promise<ContentQualityVerdict> {
  const compDelta = input.completed ? 1 : 0;
  const abanDelta = input.abandoned ? 1 : 0;
  const corrDelta = Math.max(0, Number(input.correctDelta ?? 0));
  const med =
    input.latencyMs !== undefined && Number.isFinite(input.latencyMs) && input.latencyMs >= 0
      ? Math.trunc(input.latencyMs)
      : null;

  await tx.query(
    `INSERT INTO content_quality_stats(content_kind, content_id, attempts, completions, abandons, correct_sum, median_ms, flag_count, updated_at)
     VALUES ($1, $2, 1, $3, $4, $5, $6, 0, now())
     ON CONFLICT (content_kind, content_id) DO UPDATE SET
       attempts = content_quality_stats.attempts + 1,
       completions = content_quality_stats.completions + EXCLUDED.completions,
       abandons = content_quality_stats.abandons + EXCLUDED.abandons,
       correct_sum = content_quality_stats.correct_sum + EXCLUDED.correct_sum,
       median_ms = COALESCE(EXCLUDED.median_ms, content_quality_stats.median_ms),
       updated_at = now()`,
    [input.contentKind, input.contentId, compDelta, abanDelta, corrDelta, med],
  );
  return recomputeAndPersistFlag(tx, input.contentKind, input.contentId);
}

export async function registerContentTelemetryRoutes(
  app: FastifyInstance,
  db: Database,
  secret: string,
): Promise<void> {
  await migrateContentTelemetry(db);

  app.post<{
    Body: { contentKind: ContentKind; contentId: string; reason: string };
  }>(
    "/v1/content-quality/report",
    {
      schema: {
        body: objectSchema(
          {
            contentKind: { type: "string", enum: ["lesson", "question", "vault", "testbank"] },
            contentId: stringSchema(200),
            reason: stringSchema(240),
          },
          ["contentKind", "contentId", "reason"],
        ),
      },
    },
    async (request) => {
      const principal = principalOf(request, secret);
      const { contentKind, contentId, reason } = request.body;
      if (!/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,199}$/.test(contentId)) {
        throw new AppError(400, "INVALID_INPUT", "Invalid contentId format.");
      }
      return {
        data: await db.transaction(async (tx) => {
          await advisoryLock(tx, db.mode, `content-report:${principal.userId}`);
          const dailyCount = Number(
            (
              await tx.query<{ count: string }>(
                `SELECT count(*)::text AS count FROM content_quality_user_reports
                 WHERE user_id=$1 AND created_at >= clock_timestamp() - interval '24 hours'`,
                [principal.userId],
              )
            ).rows[0]?.count ?? 0,
          );
          if (dailyCount >= 20) {
            throw new AppError(
              429,
              "RATE_LIMITED",
              "Daily content quality report limit reached.",
              { retryAfterSeconds: 3600 },
            );
          }
          const inserted = await tx.query<{ user_id: string }>(
            `INSERT INTO content_quality_user_reports(user_id, content_kind, content_id, reason)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (user_id, content_kind, content_id) DO NOTHING
             RETURNING user_id`,
            [principal.userId, contentKind, contentId, reason],
          );
          const duplicate = inserted.rows.length === 0;
          if (!duplicate) {
            await tx.query(
              `INSERT INTO content_quality_stats(content_kind, content_id, flag_count, updated_at)
               VALUES ($1, $2, 1, now())
               ON CONFLICT (content_kind, content_id) DO UPDATE SET
                 flag_count = content_quality_stats.flag_count + 1,
                 updated_at = now()`,
              [contentKind, contentId],
            );
          }
          const verdict = await recomputeAndPersistFlag(tx, contentKind, contentId);
          return {
            reported: true,
            duplicate,
            status: verdict.status,
            reasonCodes: verdict.reasonCodes,
          };
        }),
      };
    },
  );

  app.get<{
    Querystring: { status?: ContentEditorialStatus; kind?: ContentKind; limit?: number };
  }>(
    "/v1/admin/content-quality",
    {
      schema: {
        querystring: objectSchema(
          {
            status: { type: "string", enum: ["ok", "needs_review", "quarantined"] },
            kind: { type: "string", enum: ["lesson", "question", "vault", "testbank"] },
            limit: { type: "integer", minimum: 1, maximum: 200 },
          },
          [],
        ),
      },
    },
    async (request) => {
      requireRole(principalOf(request, secret), "admin");
      const limit = request.query.limit ?? 50;
      const rows = (
        await db.query<{
          content_kind: ContentKind;
          content_id: string;
          editorial_status: ContentEditorialStatus;
          reason_codes: string[];
          attempts: number;
          completions: number;
          abandons: number;
          correct_sum: number;
          flag_count: number;
          flagged_at: Date | null;
          reviewed_by: string | null;
          reviewed_at: Date | null;
        }>(
          `SELECT s.content_kind, s.content_id,
                  COALESCE(f.editorial_status, 'ok') AS editorial_status,
                  COALESCE(f.reason_codes, '[]'::jsonb) AS reason_codes,
                  s.attempts, s.completions, s.abandons, s.correct_sum, s.flag_count,
                  f.flagged_at, f.reviewed_by, f.reviewed_at
           FROM content_quality_stats s
           LEFT JOIN content_quality_flags f
             ON f.content_kind = s.content_kind AND f.content_id = s.content_id
           WHERE ($1::text IS NULL OR COALESCE(f.editorial_status, 'ok') = $1)
             AND ($2::text IS NULL OR s.content_kind = $2)
           ORDER BY s.flag_count DESC, s.updated_at DESC
           LIMIT $3`,
          [request.query.status ?? null, request.query.kind ?? null, limit],
        )
      ).rows;
      return {
        data: {
          items: rows.map((r) => ({
            contentKind: r.content_kind,
            contentId: r.content_id,
            editorialStatus: r.editorial_status,
            reasonCodes: Array.isArray(r.reason_codes) ? r.reason_codes : [],
            attempts: Number(r.attempts),
            completions: Number(r.completions),
            abandons: Number(r.abandons),
            correctSum: Number(r.correct_sum),
            flagCount: Number(r.flag_count),
            flaggedAt: r.flagged_at ? new Date(r.flagged_at).toISOString() : null,
            reviewedBy: r.reviewed_by,
            reviewedAt: r.reviewed_at ? new Date(r.reviewed_at).toISOString() : null,
          })),
        },
      };
    },
  );

  app.post<{ Params: { kind: ContentKind; id: string } }>(
    "/v1/admin/content-quality/:kind/:id/resolve",
    {
      schema: {
        params: objectSchema({
          kind: { type: "string", enum: ["lesson", "question", "vault", "testbank"] },
          id: stringSchema(200),
        }),
      },
    },
    async (request) => {
      const principal = principalOf(request, secret);
      requireRole(principal, "admin");
      const { kind, id } = request.params;
      return {
        data: await db.transaction(async (tx) => {
          const now = (await tx.query<{ now: Date }>("SELECT now() AS now")).rows[0]!.now;
          await tx.query(
            "DELETE FROM content_quality_user_reports WHERE content_kind=$1 AND content_id=$2",
            [kind, id],
          );
          await tx.query(
            `UPDATE content_quality_stats
             SET flag_count = 0, updated_at = $3
             WHERE content_kind=$1 AND content_id=$2`,
            [kind, id, now.toISOString()],
          );
          await tx.query(
            `INSERT INTO content_quality_flags(content_kind, content_id, editorial_status, reason_codes, reviewed_by, reviewed_at)
             VALUES ($1, $2, 'ok', '[]'::jsonb, $3, $4)
             ON CONFLICT (content_kind, content_id) DO UPDATE SET
               editorial_status = 'ok',
               reason_codes = '[]'::jsonb,
               reviewed_by = EXCLUDED.reviewed_by,
               reviewed_at = EXCLUDED.reviewed_at`,
            [kind, id, principal.userId, now.toISOString()],
          );
          return {
            contentKind: kind,
            contentId: id,
            status: "ok" as const,
            reviewedBy: principal.userId,
            reviewedAt: now.toISOString(),
          };
        }),
      };
    },
  );
}
