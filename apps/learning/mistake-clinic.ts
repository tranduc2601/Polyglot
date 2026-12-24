import type { FastifyInstance } from "fastify";
import type { Database, SqlClient } from "../../packages/runtime/database.js";
import { AppError } from "../../packages/runtime/security.js";
import { executeIdempotent, optionalIdempotencyKey } from "../../packages/runtime/idempotency.js";
import { objectSchema, principalOf } from "../../packages/runtime/http.js";
import type { ClinicMistakes, ClinicResolution } from "../../packages/contracts/mistake-clinic.js";

const candidates = `WITH recent_lesson_attempts AS (
  SELECT a.id, a.lesson_id, a.language, a.mode, a.content, a.lesson_submitted_answers, a.submitted_at, r.result
  FROM learning_attempts a JOIN learning_results r ON r.attempt_id=a.id AND r.user_id=a.user_id
  WHERE a.user_id=$1 AND a.submitted_at IS NOT NULL AND a.cancelled_at IS NULL
    AND NOT (a.mode='placement' AND a.content ? 'placementAccess' AND r.result->>'outcome' IN ('abandoned','tab-switch-limit'))
  ORDER BY a.submitted_at DESC, a.id DESC
  LIMIT 100
), recent_mock_attempts AS (
  SELECT a.id, a.content, a.result, a.submitted_at
  FROM learning_mock_attempts a
  WHERE a.user_id=$1 AND a.submitted_at IS NOT NULL AND a.result IS NOT NULL
  ORDER BY a.submitted_at DESC, a.id DESC
  LIMIT 100
), recent_work_feedback AS (
  SELECT w.id, w.lesson_id, w.task_id, w.snapshot, w.updated_at, f.revision, f.feedback
  FROM learning_work w JOIN learning_work_feedback f ON f.work_id=w.id AND f.user_id=w.user_id
  WHERE w.user_id=$1
  ORDER BY w.updated_at DESC, w.id DESC, f.revision DESC
  LIMIT 100
), mistakes AS (
  SELECT md5('lesson:'||a.id::text||':'||(q->>'id')) AS id,'lesson' AS "sourceType",
    a.id::text AS "sourceId",q->>'id' AS "sourceItemId",a.language,q->>'skill' AS skill,
    q->>'prompt' AS prompt,
    coalesce((SELECT p FROM jsonb_array_elements(
      coalesce(a.content->'fourSkills'->'listeningPassages','[]') ||
      coalesce(a.content->'diagnostic'->'passages','[]') || coalesce(a.content->'assessmentReading'->'passages','[]')) p
      WHERE p->>'id'=coalesce(q->>'passageId',a.content->'fourSkills'->'questionPassages'->>(q->>'id'),
        a.content->'diagnostic'->'questionPassages'->>(q->>'id'),a.content->'assessmentReading'->'questionPassages'->>(q->>'id')) LIMIT 1),
      jsonb_build_object('text',coalesce(a.content->>'text',''))) AS context,
    coalesce(q->'options','[]') AS options,
    CASE WHEN a.lesson_submitted_answers IS NOT NULL THEN coalesce(a.lesson_submitted_answers->>(q->>'id'),'')
      ELSE (SELECT v->>'selectedOption' FROM jsonb_array_elements(coalesce(a.result->'review','[]')) v WHERE v->>'id'=q->>'id' LIMIT 1) END AS "learnerAnswer",
    (a.lesson_submitted_answers IS NOT NULL OR EXISTS(SELECT 1 FROM jsonb_array_elements(coalesce(a.result->'review','[]')) v WHERE v->>'id'=q->>'id' AND coalesce((v->>'selectionKnown')::boolean,true))) AS "answerKnown",
    q->>'answer' AS "expectedAnswer",q->>'feedback' AS rationale,
    'lesson/'||a.lesson_id AS "sourceRoute",a.submitted_at AS "occurredAt"
  FROM recent_lesson_attempts a
  CROSS JOIN LATERAL jsonb_array_elements(a.content->'questions') q
  WHERE EXISTS(SELECT 1 FROM jsonb_array_elements(a.result->'feedback') f WHERE f->>'questionId'=q->>'id' AND f->>'correct'='false')
  UNION ALL
  SELECT md5('mock:'||a.id::text||':'||(q->>'id')),'mock',a.id::text,q->>'id',
    a.content->>'language',q->>'skill',q->>'prompt',
    (SELECT p FROM jsonb_array_elements(coalesce(a.content->'passages','[]')) p WHERE p->>'id'=q->>'passageId' LIMIT 1),
    (SELECT coalesce(jsonb_agg(o->>'text'),'[]') FROM jsonb_array_elements(coalesce(q->'options','[]')) o),
    coalesce((SELECT o->>'text' FROM jsonb_array_elements(q->'options') o WHERE o->>'id'=q->>'submittedOption'),q->>'submittedOption',''),
    true,coalesce((SELECT o->>'text' FROM jsonb_array_elements(q->'options') o WHERE o->>'id'=q->>'correctOption'),q->>'correctOption',''),
    coalesce(q->>'rationale',''),'mock-attempt/'||a.id::text,a.submitted_at
  FROM recent_mock_attempts a CROSS JOIN LATERAL jsonb_array_elements(a.result->'questions') q
  WHERE q->>'correct'='false'
  UNION ALL
  SELECT md5('work:'||w.id::text||':'||w.revision::text||':'||issue.ordinality::text),'productive-work',w.id::text,
    w.task_id||':'||w.revision::text||':'||issue.ordinality::text,w.snapshot->>'language',
    CASE WHEN w.snapshot->'task'->>'kind'='speaking' THEN 'speaking' ELSE 'typing' END,
    coalesce(w.snapshot->'task'->'prompt'->>(w.snapshot->>'language'),w.snapshot->'task'->'prompt'->>'en',''),
    NULL::jsonb,'[]'::jsonb,
    issue.value->>'evidence',true,coalesce(issue.value->>'replacement',w.feedback->>'model',''),
    coalesce(issue.value->'message'->>(w.snapshot->>'language'),issue.value->'message'->>'en',''),
    'lesson/'||w.lesson_id,w.updated_at
  FROM recent_work_feedback w
  CROSS JOIN LATERAL jsonb_array_elements(w.feedback->'issues') WITH ORDINALITY issue(value,ordinality)
)`;

function runRead<T = Record<string, unknown>>(
  db: Database,
  sql: string,
  parameters?: unknown[],
) {
  return typeof db.queryRead === "function"
    ? db.queryRead<T>(sql, parameters)
    : db.query<T>(sql, parameters);
}

export async function registerMistakeClinicRoutes(app: FastifyInstance, db: Database, secret: string) {
  await db.migrate("learning-clinic-001", `
    CREATE TABLE learning_clinic_accounts(user_id UUID PRIMARY KEY);
    CREATE TABLE learning_clinic_resolutions(user_id UUID NOT NULL,mistake_id TEXT NOT NULL,
      resolved_at TIMESTAMPTZ NOT NULL DEFAULT now(),PRIMARY KEY(user_id,mistake_id));
  `);
  app.get<{ Querystring: { language?: string; skill?: string; sourceType?: string; limit?: number } }>("/v1/clinic/mistakes", {
    schema: { querystring: objectSchema({
      language: { type: "string", enum: ["en", "zh", "vi", "trilingual"] },
      skill: { type: "string", enum: ["reading", "listening", "writing", "speaking", "typing"] },
      sourceType: { type: "string", enum: ["lesson", "mock", "productive-work"] },
      limit: { type: "integer", minimum: 1, maximum: 100 },
    }, []) },
  }, async request => {
    const principal = principalOf(request, secret);
    const row = (await runRead<{ total_count: number; items: ClinicMistakes["items"] }>(db, candidates + `, pending AS (
      SELECT id, "sourceType", "sourceId", "sourceItemId", language, skill, prompt, context, options, "learnerAnswer", "answerKnown", "expectedAnswer", rationale, "sourceRoute", "occurredAt", 'clinic/'||m.id AS "retryRoute" FROM mistakes m
      WHERE ($2::text IS NULL OR m.language=$2)
        AND ($3::text IS NULL OR m.skill=$3)
        AND ($4::text IS NULL OR m."sourceType"=$4)
        AND NOT EXISTS(SELECT 1 FROM learning_clinic_resolutions r WHERE r.user_id=$1 AND r.mistake_id=m.id)
    ) SELECT (SELECT count(*)::int FROM pending) AS total_count,
      (SELECT coalesce(jsonb_agg(to_jsonb(p)),'[]') FROM (SELECT id, "sourceType", "sourceId", "sourceItemId", language, skill, prompt, context, options, "learnerAnswer", "answerKnown", "expectedAnswer", rationale, "sourceRoute", "occurredAt", "retryRoute" FROM pending ORDER BY "occurredAt" DESC,id LIMIT $5) p) AS items`,
    [
      principal.userId,
      request.query.language ?? null,
      request.query.skill ?? null,
      request.query.sourceType ?? null,
      request.query.limit ?? 20,
    ])).rows[0]!;
    return { data: { totalCount: row.total_count, items: row.items } satisfies ClinicMistakes };
  });
  app.post<{ Body: { ids: string[] } }>("/v1/clinic/mistakes/bulk-resolve", {
    schema: {
      body: objectSchema({
        ids: {
          type: "array",
          minItems: 1,
          maxItems: 50,
          items: { type: "string", pattern: "^[a-f0-9]{32}$" },
        },
      }),
    },
  }, async (request, reply) => {
    const principal = principalOf(request, secret);
    const uniqueIds = [...new Set(request.body.ids)];
    const idempotencyKey = optionalIdempotencyKey(request.headers["idempotency-key"]);
    const runBulkResolve = async (tx: SqlClient) => {
      await tx.query("INSERT INTO learning_clinic_accounts(user_id) VALUES($1) ON CONFLICT DO NOTHING", [principal.userId]);
      await tx.query("SELECT user_id FROM learning_clinic_accounts WHERE user_id=$1 FOR UPDATE", [principal.userId]);
      const validIds = (
        await tx.query<{ id: string }>(
          `${candidates} SELECT id FROM mistakes WHERE id = ANY($2::text[])`,
          [principal.userId, uniqueIds],
        )
      ).rows.map(r => r.id);
      if (validIds.length > 0) {
        await tx.query(
          `INSERT INTO learning_clinic_resolutions(user_id, mistake_id)
           SELECT $1, unnest($2::text[])
           ON CONFLICT (user_id, mistake_id) DO NOTHING`,
          [principal.userId, validIds],
        );
      }
      return { resolvedIds: validIds, count: validIds.length };
    };
    if (idempotencyKey) {
      const res = await executeIdempotent(
        db,
        {
          userId: principal.userId,
          scope: "POST:/v1/clinic/mistakes/bulk-resolve",
          key: idempotencyKey,
          payload: { ids: uniqueIds.slice().sort() },
        },
        runBulkResolve,
      );
      if (res.replayed) reply.header("x-idempotent-replay", "true");
      return { data: res.body };
    }
    return { data: await db.transaction(runBulkResolve) };
  });
  app.get<{ Params: { id: string } }>("/v1/clinic/mistakes/:id", {
    schema: { params: objectSchema({ id: { type: "string", pattern: "^[a-f0-9]{32}$" } }) },
  }, async request => {
    const principal = principalOf(request, secret);
    const item = (await runRead(db, candidates + ` SELECT id, "sourceType", "sourceId", "sourceItemId", language, skill, prompt, context, options, "learnerAnswer", "answerKnown", "expectedAnswer", rationale, "sourceRoute", "occurredAt", 'clinic/'||m.id AS "retryRoute" FROM mistakes m WHERE id=$2 LIMIT 1`, [principal.userId, request.params.id])).rows[0];
    if (!item) throw new AppError(404, "CLINIC_MISTAKE_NOT_FOUND", "This mistake is not in your submitted work.");
    return { data: item };
  });
  app.post<{ Params: { id: string }; Body: Record<string, never> }>("/v1/clinic/mistakes/:id/resolve", {
    schema: { params: objectSchema({ id: { type: "string", pattern: "^[a-f0-9]{32}$" } }), body: objectSchema({}, []) },
  }, async request => {
    const principal = principalOf(request, secret), id = request.params.id;
    const data = await db.transaction(async tx => {
      await tx.query("INSERT INTO learning_clinic_accounts(user_id) VALUES($1) ON CONFLICT DO NOTHING", [principal.userId]);
      await tx.query("SELECT user_id FROM learning_clinic_accounts WHERE user_id=$1 FOR UPDATE", [principal.userId]);
      const old = (await tx.query<{ resolved_at: Date }>("SELECT resolved_at FROM learning_clinic_resolutions WHERE user_id=$1 AND mistake_id=$2", [principal.userId, id])).rows[0];
      if (old) return { id, resolvedAt: old.resolved_at.toISOString() };
      if (!(await tx.query(`${candidates} SELECT id FROM mistakes WHERE id=$2 LIMIT 1`, [principal.userId, id])).rows.length)
        throw new AppError(404, "CLINIC_MISTAKE_NOT_FOUND", "This mistake is not in your submitted work.");
      const saved = (await tx.query<{ resolved_at: Date }>("INSERT INTO learning_clinic_resolutions(user_id,mistake_id) VALUES($1,$2) RETURNING resolved_at", [principal.userId, id])).rows[0]!;
      return { id, resolvedAt: saved.resolved_at.toISOString() };
    });
    return { data: data satisfies ClinicResolution };
  });
}
