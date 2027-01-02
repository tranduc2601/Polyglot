import { createHash, randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { advisoryLock, runRead, type Database } from "../../packages/runtime/database.js";
import {
  executeExternalIdempotent,
  optionalIdempotencyKey,
} from "../../packages/runtime/idempotency.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import {
  objectSchema,
  stringSchema,
  principalOf,
  requireRole,
} from "../../packages/runtime/http.js";
import {
  feedbackCategories,
  feedbackStatuses,
  type ProductFeedbackInput,
  type ProductFeedback,
  type FeedbackStatus,
} from "../../packages/contracts/product-feedback.js";

interface Row {
  id: string;
  user_id: string;
  input_hash: string;
  category: ProductFeedback["category"];
  message: string;
  page_ref: string | null;
  status: FeedbackStatus;
  revision: number;
  created_at: Date;
}
const view = (r: Row): ProductFeedback => ({
  id: r.id,
  category: r.category,
  message: r.message,
  pageRef: r.page_ref,
  status: r.status,
  revision: r.revision,
  createdAt: new Date(r.created_at).toISOString(),
});
const uuid = { type: "string", format: "uuid" };
const route = (input?: string) => {
  if (input === undefined) return null;
  const path = input.trim().split(/[?#]/u)[0]!;
  if (
    !/^\/(?:home|settings|courses|lesson|library|history|community|rankings|workshop|admin)(?:\/[a-zA-Z0-9-]{1,80})?$/u.test(
      path,
    )
  )
    throw new AppError(
      400,
      "FEEDBACK_PAGE_INVALID",
      "Choose a page in this application.",
    );
  return path;
};

export async function registerProductFeedback(
  app: FastifyInstance,
  db: Database,
  secret: string,
) {
  const retentionDays = Number(
    process.env.PRODUCT_FEEDBACK_RETENTION_DAYS ?? 365,
  );
  if (
    !Number.isInteger(retentionDays) ||
    retentionDays < 30 ||
    retentionDays > 3650
  )
    throw new Error(
      "PRODUCT_FEEDBACK_RETENTION_DAYS must be an integer from 30 to 3650",
    );
  await db.migrate(
    "identity-005",
    `
    CREATE TABLE product_feedback(
      id UUID PRIMARY KEY,user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      request_id UUID NOT NULL,input_hash TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('bug','suggestion','content','other')),
      message TEXT NOT NULL CHECK(char_length(message) BETWEEN 10 AND 4000),page_ref TEXT,
      status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','triaged','closed')),
      revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>=1),created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
      UNIQUE(user_id,request_id)
    );
    CREATE INDEX product_feedback_owned ON product_feedback(user_id,created_at DESC,id DESC);
    CREATE INDEX product_feedback_queue ON product_feedback(status,created_at DESC,id DESC);
    CREATE INDEX product_feedback_retention ON product_feedback(created_at);
  `,
  );
  await db.migrate(
    "identity-perf-001",
    "CREATE INDEX IF NOT EXISTS product_feedback_recent_idx ON product_feedback(created_at DESC, id DESC);",
  );
  const purge = async () => {
    await db.query(
      "DELETE FROM product_feedback WHERE id IN (SELECT id FROM product_feedback WHERE created_at<clock_timestamp()-$1*interval '24 hours' LIMIT 500)",
      [retentionDays],
    );
  };
  await purge();
  const list = async (
    p: Principal,
    admin: boolean,
    query: {
      status?: FeedbackStatus;
      before?: string;
      limit?: number;
      page?: number;
      pageSize?: number;
    },
  ) => {
    let cursor: Row | undefined;
    if (query.before) {
      cursor = (
        await runRead<Row>(
          db,
          "SELECT id, user_id, input_hash, category, message, page_ref, status, revision, created_at FROM product_feedback WHERE id=$1 AND ($2::uuid IS NULL OR user_id=$2) AND created_at>=clock_timestamp()-$3*interval '24 hours'",
          [query.before, admin ? null : p.userId, retentionDays],
        )
      ).rows[0];
      if (!cursor)
        throw new AppError(404, "FEEDBACK_NOT_FOUND", "Feedback not found.");
    }
    const limit = query.pageSize ?? query.limit ?? 20;
    const currentPage = query.before ? 1 : (query.page ?? 1);
    const offset = query.before ? 0 : (currentPage - 1) * limit;
    const totalRow = (
      await runRead<{ total: number }>(
        db,
        "SELECT count(*)::int AS total FROM product_feedback WHERE ($1::uuid IS NULL OR user_id=$1) AND ($2::text IS NULL OR status=$2) AND created_at>=clock_timestamp()-$3*interval '24 hours'",
        [admin ? null : p.userId, query.status ?? null, retentionDays],
      )
    ).rows[0];
    const totalCount = Number(totalRow?.total ?? 0);
    const totalPages = Math.max(1, Math.ceil(totalCount / limit));
    const rows = (
      await runRead<Row>(
        db,
        "SELECT id, user_id, input_hash, category, message, page_ref, status, revision, created_at FROM product_feedback WHERE ($1::uuid IS NULL OR user_id=$1) AND ($2::text IS NULL OR status=$2) AND ($3::timestamptz IS NULL OR (created_at,id)<($3::timestamptz,$4::uuid)) AND created_at>=clock_timestamp()-$6*interval '24 hours' ORDER BY created_at DESC,id DESC LIMIT $5 OFFSET $7",
        [
          admin ? null : p.userId,
          query.status ?? null,
          cursor?.created_at ?? null,
          cursor?.id ?? null,
          limit + 1,
          retentionDays,
          offset,
        ],
      )
    ).rows;
    const hasMore = rows.length > limit;
    const selected = rows.slice(0, limit);
    return {
      items: selected.map(view),
      nextCursor: hasMore ? selected.at(-1)!.id : null,
      page: currentPage,
      pageSize: limit,
      totalCount,
      totalPages,
    };
  };
  app.post<{ Body: ProductFeedbackInput }>(
    "/v1/feedback",
    {
      schema: {
        body: objectSchema(
          {
            requestId: uuid,
            category: { type: "string", enum: feedbackCategories },
            message: stringSchema(4000, 10),
            pageRef: stringSchema(200),
          },
          ["requestId", "category", "message"],
        ),
      },
    },
    async (req, reply) => {
      const p = principalOf(req, secret),
        input = req.body;
      const message = input.message
          .normalize("NFC")
          .replace(/\r\n?/g, "\n")
          .trim(),
        pageRef = route(input.pageRef);
      if (
        [...message].length < 10 ||
        [...message].length > 4000 ||
        /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(message)
      )
        throw new AppError(
          400,
          "FEEDBACK_MESSAGE_INVALID",
          "Enter 10–4000 characters.",
        );
      const inputHash = createHash("sha256")
        .update(JSON.stringify([input.category, message, pageRef]))
        .digest("hex");
      await purge();
      const idempotencyKey = optionalIdempotencyKey(req.headers["idempotency-key"]);
      const runMutation = () =>
        db.transaction(async (tx) => {
          await advisoryLock(tx, db.mode, `feedback:${p.userId}`);
          const prior = (
            await tx.query<Row>(
              "SELECT id, user_id, input_hash, category, message, page_ref, status, revision, created_at FROM product_feedback WHERE user_id=$1 AND request_id=$2",
              [p.userId, input.requestId],
            )
          ).rows[0];
          if (prior) {
            if (prior.input_hash !== inputHash)
              throw new AppError(
                409,
                "FEEDBACK_REPLAY_MISMATCH",
                "This request already has different content.",
              );
            return { record: view(prior), replay: true };
          }
          const quota = (
            await tx.query<{ daily: string; recent: string }>(
              "SELECT count(*) FILTER(WHERE (created_at AT TIME ZONE 'UTC')::date=(clock_timestamp() AT TIME ZONE 'UTC')::date) AS daily,count(*) FILTER(WHERE created_at>clock_timestamp()-interval '1 minute') AS recent FROM product_feedback WHERE user_id=$1 AND created_at>=clock_timestamp()-interval '24 hours'",
              [p.userId],
            )
          ).rows[0]!;
          if (Number(quota.daily) >= 20)
            throw new AppError(
              429,
              "FEEDBACK_DAILY_LIMIT",
              "The daily feedback limit has been reached.",
              { retryAfterSeconds: 3600 },
            );
          if (Number(quota.recent) >= 3)
            throw new AppError(
              429,
              "FEEDBACK_RATE_LIMIT",
              "Wait a minute before sending another suggestion.",
              { retryAfterSeconds: 60 },
            );
          const row = (
            await tx.query<Row>(
              "INSERT INTO product_feedback(id,user_id,request_id,input_hash,category,message,page_ref) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *",
              [
                randomUUID(),
                p.userId,
                input.requestId,
                inputHash,
                input.category,
                message,
                pageRef,
              ],
            )
          ).rows[0]!;
          return { record: view(row), replay: false };
        });

      if (idempotencyKey) {
        const res = await executeExternalIdempotent(
          db,
          {
            userId: p.userId,
            scope: "POST:/v1/feedback",
            key: idempotencyKey,
            payload: { category: input.category, message, pageRef },
            statusCode: 201,
          },
          async () => (await runMutation()).record,
        );
        if (res.replayed) reply.header("x-idempotent-replay", "true");
        return reply.status(res.statusCode).send({ data: res.body });
      }
      const result = await runMutation();
      return reply
        .status(result.replay ? 200 : 201)
        .send({ data: result.record });
    },
  );
  const querySchema = objectSchema(
    {
      status: { type: "string", enum: feedbackStatuses },
      before: uuid,
      limit: { type: "integer", minimum: 1, maximum: 50 },
      page: { type: "integer", minimum: 1, maximum: 10000 },
      pageSize: { type: "integer", minimum: 1, maximum: 50 },
    },
    [],
  );
  for (const admin of [false, true]) {
    const prefix = admin ? "/v1/admin/feedback" : "/v1/feedback";
    app.get<{
      Querystring: {
        status?: FeedbackStatus;
        before?: string;
        limit?: number;
        page?: number;
        pageSize?: number;
      };
    }>(prefix, { schema: { querystring: querySchema } }, async (req) => {
      const p = principalOf(req, secret);
      if (admin) requireRole(p, "admin");
      return { data: await list(p, admin, req.query) };
    });
    app.get<{ Params: { id: string } }>(
      `${prefix}/:id`,
      { schema: { params: objectSchema({ id: uuid }) } },
      async (req) => {
        const p = principalOf(req, secret);
        if (admin) requireRole(p, "admin");
        const row = (
          await runRead<Row>(
            db,
            "SELECT id, user_id, input_hash, category, message, page_ref, status, revision, created_at FROM product_feedback WHERE id=$1 AND ($2::uuid IS NULL OR user_id=$2) AND created_at>=clock_timestamp()-$3*interval '24 hours'",
            [req.params.id, admin ? null : p.userId, retentionDays],
          )
        ).rows[0];
        if (!row)
          throw new AppError(404, "FEEDBACK_NOT_FOUND", "Feedback not found.");
        return { data: view(row) };
      },
    );
  }
  app.patch<{
    Params: { id: string };
    Body: { status: FeedbackStatus; expectedRevision: number };
  }>(
    "/v1/admin/feedback/:id",
    {
      schema: {
        params: objectSchema({ id: uuid }),
        body: objectSchema({
          status: { type: "string", enum: feedbackStatuses },
          expectedRevision: { type: "integer", minimum: 1 },
        }),
      },
    },
    async (req) => {
      const p = principalOf(req, secret);
      requireRole(p, "admin");
      await purge();
      return {
        data: await db.transaction(async (tx) => {
          const row = (
            await tx.query<Row>(
              "SELECT id, user_id, input_hash, category, message, page_ref, status, revision, created_at FROM product_feedback WHERE id=$1 FOR UPDATE",
              [req.params.id],
            )
          ).rows[0];
          if (!row)
            throw new AppError(
              404,
              "FEEDBACK_NOT_FOUND",
              "Feedback not found.",
            );
          if (row.revision !== req.body.expectedRevision)
            throw new AppError(
              409,
              "FEEDBACK_REVISION_CONFLICT",
              "This feedback was updated. Reload it before changing its status.",
            );
          const next =
            row.status === "new"
              ? "triaged"
              : row.status === "triaged"
                ? "closed"
                : undefined;
          if (req.body.status !== next)
            throw new AppError(
              409,
              "FEEDBACK_STATE",
              "This status transition is not available.",
            );
          const updated = (
            await tx.query<Row>(
              "UPDATE product_feedback SET status=$2,revision=revision+1 WHERE id=$1 RETURNING *",
              [row.id, req.body.status],
            )
          ).rows[0]!;
          await tx.query(
            "INSERT INTO account_audit(id,actor,target,action) VALUES($1,$2,$3,$4)",
            [
              randomUUID(),
              p.userId,
              row.user_id,
              `feedback:${row.id}:${updated.status}:${updated.revision}`,
            ],
          );
          return view(updated);
        }),
      };
    },
  );
}
