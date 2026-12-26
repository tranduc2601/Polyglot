import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import type { Database, SqlClient } from "../../packages/runtime/database.js";
import { AppError, hashJson, type Principal } from "../../packages/runtime/security.js";
import { BoundedLruCache } from "../../packages/runtime/runtime-safety.js";
import {
  objectSchema,
  stringSchema,
  principalOf,
} from "../../packages/runtime/http.js";
import type {
  Lesson,
  Locale,
  Question,
} from "../../packages/contracts/index.js";
import type {
  AssistantChat,
  AssistantReply,
  AssistantScope,
  CheckpointPracticeContext,
} from "../../packages/contracts/assistant.js";
import type { VaultResourceDetail } from "../../packages/contracts/vault.js";
import {
  productAnswer,
  productGuide,
  productHelpTopics,
} from "./product-guides.js";
import {
  courseGuidance,
  resourceGuidance,
  lessonGuidance,
  type AssistantCourseContext,
  type AssistantResourceContext,
} from "./scoped-guides.js";
import { threadFollowup } from "./thread-followup.js";
import { documentExcerpts } from "./document-excerpts.js";
import type { DocumentQuestion, DocumentAnswer } from "./document-provider.js";

const PRODUCT_SCOPE_REVISION = `product:${hashJson(
  productHelpTopics.map((topic) => [
    topic,
    productGuide(topic, "vi"),
    productGuide(topic, "en"),
    productGuide(topic, "zh"),
  ]),
)}`;
const id = { type: "string", format: "uuid" };
const revision = stringSchema(120);
const VAULT_MAX_CONTENT_CHARS = 16_000;
const LOCAL_PATH_RE = /[A-Za-z]:\\(?:[^\s`"'<>|)\]]+)/g;
const EXAM_ANSWER_KEY_LINE_RE =
  /^[\s>*-]*\*{0,2}(?:correct\s*answer|answer\s*key|answer|ans|solution|key|đáp\s*án(?:\s*đúng)?|lời\s*giải|正确答案|标准答案|答案)\*{0,2}\s*[:：].*$/gimu;
const EXAM_ANSWER_KEY_QUERY_RE =
  /(?:answer\s*key|correct\s*answer|solution\s*(?:letter|key|choice|option)|answer\s*(?:for|to)\s*(?:question|q\.?\s*\d)|which\s*(?:option|choice|letter|answer)\b[^.?!\n]{0,40}\b(?:is\s*)?(?:correct|right|true)|đáp\s*án(?:\s*đúng)?|chọn\s*đáp\s*án|lời\s*giải|正确答案|标准答案|答案)/iu;
const scopeSchema = {
  anyOf: [
    objectSchema({ kind: { const: "product" } }),
    objectSchema({
      kind: { const: "lesson" },
      lessonId: stringSchema(80),
      version: { type: "integer", minimum: 1 },
    }),
    objectSchema({
      kind: { const: "checkpointPractice" },
      attemptId: id,
      questionId: { type: "string", pattern: "^cp-[a-f0-9]{32}$" },
    }),
    objectSchema({
      kind: { const: "course" },
      courseId: stringSchema(80),
      releaseId: revision,
    }),
    objectSchema({
      kind: { const: "ownedResource" },
      resourceId: id,
      revision,
    }),
    objectSchema({
      kind: { const: "vaultResource" },
      resourceId: { type: "string", pattern: "^vault-[a-f0-9]{24}$" },
      revision,
    }),
  ],
};

interface Thread {
  id: string;
  scope: AssistantScope;
  scope_key: string;
  scope_revision: string;
  legacy_course_release_id?: string | null;
}
interface StoredMessage {
  id: string;
  thread_id: string;
  input_hash: string;
  question: string;
  locale: Locale;
  response: AssistantReply | null;
  created_at: Date;
}
export async function registerGlobalAssistant(
  app: FastifyInstance,
  deps: {
    db: Database;
    secret: string;
    budgetMs: number;
    lesson(
      id: string,
      principal?: Principal,
      version?: number,
    ): Promise<Lesson>;
    course(p: Principal, id: string): Promise<AssistantCourseContext>;
    practiceContext(
      p: Principal,
      attemptId: string,
      questionId: string,
    ): Promise<CheckpointPracticeContext>;
    resource(p: Principal, id: string): Promise<AssistantResourceContext>;
    vaultResource(
      p: Principal,
      id: string,
    ): Promise<
      Pick<
        VaultResourceDetail,
        "id" | "title" | "markdown" | "category" | "revision" | "sourceHash"
      >
    >;
    allowHelp(p: Principal, signal?: AbortSignal): Promise<void>;
    consumeRate(p: Principal): Promise<void>;
    historyGeneration(userId: string): Promise<string | null>;
    preserveHistory(
      tx: SqlClient,
      userId: string,
      generation: string | null,
    ): Promise<void>;
    run<T>(
      p: Principal,
      work: () => Promise<T>,
      signal: AbortSignal,
    ): Promise<T>;
    answerLesson(
      lesson: Lesson,
      question: string,
      locale: Locale,
      signal: AbortSignal,
      deadline: number,
      practiceQuestion?: Pick<Question, "prompt" | "options">,
      userId?: string,
    ): Promise<{ answer: string; source: string; liveAI: boolean }>;
    answerDocument(
      input: DocumentQuestion,
      deadline: number,
    ): Promise<DocumentAnswer | undefined>;
  },
) {
  const { db, secret } = deps;
  const lastCleanupAt = new BoundedLruCache<string, number>({
    maxEntries: 4096,
    ttlMs: 10 * 60_000,
  });
  await db.migrate(
    "tutor-003",
    `
    CREATE TABLE assistant_threads(id UUID PRIMARY KEY,user_id UUID NOT NULL,scope JSONB NOT NULL,scope_key TEXT NOT NULL,scope_revision TEXT NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),UNIQUE(user_id,scope_key));
    CREATE TABLE assistant_messages(id UUID PRIMARY KEY,user_id UUID NOT NULL,thread_id UUID NOT NULL REFERENCES assistant_threads(id) ON DELETE CASCADE,request_id UUID NOT NULL,input_hash TEXT NOT NULL,question TEXT,locale TEXT NOT NULL,response JSONB,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),UNIQUE(user_id,request_id));
    CREATE INDEX assistant_message_history ON assistant_messages(user_id,thread_id,created_at,id);
    CREATE INDEX assistant_replay_expiry ON assistant_messages(user_id,created_at) WHERE response IS NULL;
    CREATE TABLE assistant_daily_requests(user_id UUID NOT NULL,day DATE NOT NULL,count INTEGER NOT NULL,PRIMARY KEY(user_id,day));
  `,
  );
  await db.migrate(
    "tutor-004",
    "CREATE TABLE tutor_history_generation(user_id UUID PRIMARY KEY,generation UUID NOT NULL);",
  );
  await db.migrate(
    "tutor-005",
    "ALTER TABLE assistant_threads ADD COLUMN legacy_course_release_id UUID;",
  );
  await db.migrate(
    "tutor-indexes-v5c-001",
    `
    CREATE INDEX IF NOT EXISTS assistant_messages_thread_id_idx ON assistant_messages(thread_id);
    CREATE INDEX IF NOT EXISTS assistant_threads_user_created_idx ON assistant_threads(user_id, created_at DESC);
    `,
  );
  await db.migrate(
    "tutor-indexes-v6-001",
    "CREATE INDEX IF NOT EXISTS assistant_messages_user_recent_idx ON assistant_messages(user_id, created_at DESC, id DESC) WHERE response IS NOT NULL;",
  );
  async function resolve(
    scope: AssistantScope,
    p: Principal,
  ): Promise<{
    scope: AssistantScope;
    scopeRevision: string;
    lesson?: Lesson;
    course?: AssistantCourseContext;
    resource?: AssistantResourceContext;
    vaultCategory?: VaultResourceDetail["category"];
    practiceQuestion?: Question;
  }> {
    if (scope.kind === "product")
      return {
        scope: { kind: "product" } as AssistantScope,
        scopeRevision: PRODUCT_SCOPE_REVISION,
      };
    if (scope.kind === "lesson") {
      const lesson = await deps.lesson(scope.lessonId, p, scope.version);
      if (lesson.version !== scope.version)
        throw new AppError(
          409,
          "HELP_SCOPE_CHANGED",
          "Reopen the current lesson before asking.",
        );
      return {
        scope: {
          kind: "lesson",
          lessonId: lesson.id,
          version: lesson.version,
        } as AssistantScope,
        scopeRevision: `lesson:${lesson.id}:${lesson.version}`,
        lesson,
      };
    }
    if (scope.kind === "checkpointPractice") {
      const context = await deps.practiceContext(
        p,
        scope.attemptId,
        scope.questionId,
      );
      if (
        context.attemptId !== scope.attemptId ||
        context.question.id !== scope.questionId ||
        !/^[a-f0-9]{64}$/.test(context.contentSha256)
      )
        throw new AppError(
          409,
          "HELP_SCOPE_CHANGED",
          "Reopen the practice question before asking.",
        );
      return {
        scope: {
          kind: "checkpointPractice",
          attemptId: scope.attemptId,
          questionId: scope.questionId,
        },
        scopeRevision: `checkpoint-practice:${scope.attemptId}:${context.contentSha256}`,
        lesson: context.lesson,
        practiceQuestion: context.question,
      };
    }
    if (scope.kind === "course") {
      const course = await deps.course(p, scope.courseId);
      const {
        releaseId,
        release: _release,
        ...legacyCourse
      } = course.course as typeof course.course & { release?: unknown };
      const legacy = [
        ...new Set([
          `course:${hashJson(course.course)}`,
          `course:${hashJson(legacyCourse)}`,
        ]),
      ];
      const current = releaseId ?? legacy[0]!;
      if (
        scope.releaseId !== "current" &&
        scope.releaseId !== current &&
        !(releaseId && legacy.includes(scope.releaseId))
      )
        throw new AppError(
          409,
          "HELP_SCOPE_CHANGED",
          "The course release changed.",
        );
      const canonical = {
        kind: "course",
        courseId: course.course.id,
        releaseId: current,
      } as const;
      let selected: AssistantScope = canonical,
        scopeRevision = current;
      if (releaseId) {
        const aliases = legacy.map((revision) =>
          JSON.stringify({ ...canonical, releaseId: revision }),
        );
        const preferred =
          scope.releaseId === "current"
            ? JSON.stringify(canonical)
            : JSON.stringify({ ...canonical, releaseId: scope.releaseId });
        const thread = (
          await db.query<Thread>(
            `SELECT id,scope,scope_key,scope_revision,legacy_course_release_id FROM assistant_threads WHERE user_id=$1 AND scope_key=ANY($2::text[])
           AND (scope_key=$3 OR legacy_course_release_id IS NULL OR legacy_course_release_id=$4)
           ORDER BY CASE WHEN scope_key=$5 THEN 0 ELSE 1 END,created_at,id LIMIT 1`,
            [
              p.userId,
              [JSON.stringify(canonical), ...aliases],
              JSON.stringify(canonical),
              releaseId,
              preferred,
            ],
          )
        ).rows[0];
        if (thread && aliases.includes(thread.scope_key)) {
          // Preserve old message hashes and receipts; bind this alias to exactly one release.
          const claimed = (
            await db.query(
              `UPDATE assistant_threads SET legacy_course_release_id=$3 WHERE id=$1 AND user_id=$2
             AND (legacy_course_release_id IS NULL OR legacy_course_release_id=$3) RETURNING id`,
              [thread.id, p.userId, releaseId],
            )
          ).rows[0];
          if (!claimed)
            throw new AppError(
              409,
              "HELP_SCOPE_CHANGED",
              "The course release changed.",
            );
          selected = thread.scope;
          scopeRevision = thread.scope_revision;
        } else if (
          scope.releaseId !== "current" &&
          scope.releaseId !== current
        ) {
          throw new AppError(
            409,
            "HELP_SCOPE_CHANGED",
            "The course release changed.",
          );
        }
      }
      return {
        scope: selected,
        scopeRevision,
        course,
      };
    }
    if (scope.kind === "vaultResource") {
      const detail = await deps.vaultResource(p, scope.resourceId);
      const currentRevision = `vault:${detail.id}:${detail.sourceHash || detail.revision}`;
      if (scope.revision !== "current" && scope.revision !== currentRevision)
        throw new AppError(
          409,
          "HELP_SCOPE_CHANGED",
          "The vault resource changed.",
        );
      let safeMarkdown = (
        typeof detail.markdown === "string" ? detail.markdown : ""
      ).replace(LOCAL_PATH_RE, "[redacted-path]");
      if (detail.category === "exam-testbank") {
        safeMarkdown = safeMarkdown.replace(
          EXAM_ANSWER_KEY_LINE_RE,
          "[Redacted Answer Key]",
        );
      }
      const truncated = safeMarkdown.length > VAULT_MAX_CONTENT_CHARS;
      const content = truncated
        ? safeMarkdown.slice(0, VAULT_MAX_CONTENT_CHARS)
        : safeMarkdown;
      const safeTitle = (detail.title || "").replace(
        LOCAL_PATH_RE,
        "[redacted-path]",
      );
      return {
        scope: {
          kind: "vaultResource",
          resourceId: detail.id,
          revision: currentRevision,
        } as AssistantScope,
        scopeRevision: currentRevision,
        resource: {
          revision: currentRevision,
          title: safeTitle,
          content,
          truncated,
        },
        vaultCategory: detail.category,
      };
    }
    const resource = await deps.resource(p, scope.resourceId);
    if (scope.revision !== "current" && scope.revision !== resource.revision)
      throw new AppError(
        409,
        "HELP_SCOPE_CHANGED",
        "The saved resource changed.",
      );
    return {
      scope: {
        kind: "ownedResource",
        resourceId: scope.resourceId,
        revision: resource.revision,
      } as AssistantScope,
      scopeRevision: resource.revision,
      resource,
    };
  }
  const ownedThread = async (p: Principal, threadId: string) => {
    const row = (
      await db.query<Thread>(
        "SELECT id,scope,scope_key,scope_revision FROM assistant_threads WHERE id=$1 AND user_id=$2",
        [threadId, p.userId],
      )
    ).rows[0];
    if (!row)
      throw new AppError(
        404,
        "HELP_THREAD_NOT_FOUND",
        "Conversation not found.",
      );
    return row;
  };
  app.get<{
    Querystring: { topic: (typeof productHelpTopics)[number]; locale: Locale };
  }>(
    "/v1/tutor/product-help",
    {
      schema: {
        querystring: objectSchema({
          topic: { type: "string", enum: productHelpTopics },
          locale: { type: "string", enum: ["vi", "en", "zh"] },
        }),
      },
    },
    async (req) => ({
      data: {
        answer: productGuide(req.query.topic, req.query.locale),
        source: "product_guide",
        liveAI: false,
        topic: req.query.topic,
      },
    }),
  );
  const history = async (p: Principal, thread: Thread, skipAllowCheck = false) => {
    const rows = (
      await db.query<StoredMessage>(
        "SELECT id,thread_id,input_hash,question,locale,response,created_at FROM assistant_messages WHERE user_id=$1 AND thread_id=$2 AND response IS NOT NULL ORDER BY created_at,id LIMIT 100",
        [p.userId, thread.id],
      )
    ).rows;
    if (!skipAllowCheck) await deps.allowHelp(p);
    return {
      threadId: thread.id,
      scope: thread.scope,
      scopeRevision: thread.scope_revision,
      messages: rows.map((row) => ({
        messageId: row.id,
        question: row.question,
        locale: row.locale,
        response: row.response,
        createdAt: new Date(row.created_at).toISOString(),
      })),
    };
  };
  const rejectNonStringScopeResourceId = async (req: { body?: unknown }) => {
    const body = req.body as { scope?: { resourceId?: unknown } } | undefined;
    if (
      body &&
      typeof body === "object" &&
      body.scope &&
      typeof body.scope === "object" &&
      "resourceId" in body.scope &&
      body.scope.resourceId !== undefined &&
      typeof body.scope.resourceId !== "string"
    ) {
      throw new AppError(400, "INVALID_INPUT", "Invalid request input.");
    }
  };
  app.post<{ Body: { scope: AssistantScope } }>(
    "/v1/tutor/threads/resolve",
    {
      preValidation: rejectNonStringScopeResourceId,
      schema: { body: objectSchema({ scope: scopeSchema }) },
    },
    async (req) => {
      const p = principalOf(req, secret);
      await deps.allowHelp(p);
      const resolved = await resolve(req.body.scope, p);
      const thread = (
        await db.query<Thread>(
          "SELECT id,scope,scope_key,scope_revision,legacy_course_release_id FROM assistant_threads WHERE user_id=$1 AND scope_key=$2",
          [p.userId, JSON.stringify(resolved.scope)],
        )
      ).rows[0];
      return {
        data: thread
          ? await history(p, thread, true)
          : {
              threadId: null,
              scope: resolved.scope,
              scopeRevision: resolved.scopeRevision,
              messages: [],
            },
      };
    },
  );
  app.delete<{ Params: { id: string } }>(
    "/v1/tutor/threads/:id",
    { schema: { params: objectSchema({ id }) } },
    async (req) => {
      const p = principalOf(req, secret);
      const removed = (
        await db.query(
          "DELETE FROM assistant_threads WHERE id=$1 AND user_id=$2 RETURNING id",
          [req.params.id, p.userId],
        )
      ).rows;
      if (!removed.length)
        throw new AppError(
          404,
          "HELP_THREAD_NOT_FOUND",
          "Conversation not found.",
        );
      return { data: { deleted: true } };
    },
  );
  app.post<{ Body: AssistantChat }>(
    "/v1/tutor/chat",
    {
      preValidation: rejectNonStringScopeResourceId,
      schema: {
        body: objectSchema(
          {
            threadId: id,
            scope: scopeSchema,
            requestId: id,
            locale: { type: "string", enum: ["vi", "en", "zh"] },
            question: stringSchema(2000),
          },
          ["scope", "requestId", "locale", "question"],
        ),
      },
    },
    async (req, reply) => {
      const p = principalOf(req, secret),
        input = req.body;
      const controller = new AbortController(),
        budget = Math.min(35000, deps.budgetMs);
      const signal = AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(budget),
        ]),
        deadline = Date.now() + budget;
      const aborted = () => controller.abort();
      const closed = () => {
        if (!reply.raw.writableEnded) controller.abort();
      };
      req.raw.once("aborted", aborted);
      reply.raw.once("close", closed);
      try {
        return await deps.run(
          p,
          async () => {
            await deps.allowHelp(p, signal);
            const generation = await deps.historyGeneration(p.userId);
            const resolved = await resolve(input.scope, p),
              scopeKey = JSON.stringify(resolved.scope);
            if (input.threadId) {
              const thread = await ownedThread(p, input.threadId);
              if (
                thread.scope_key !== scopeKey ||
                thread.scope_revision !== resolved.scopeRevision
              )
                throw new AppError(
                  409,
                  "HELP_THREAD_SCOPE",
                  "Use a conversation from this study context.",
                );
            }
            const inputHash = hashJson([
              resolved.scope,
              resolved.scopeRevision,
              input.locale,
              input.question.trim(),
            ]);
            const prior = (
              await db.query<StoredMessage>(
                "SELECT id,thread_id,input_hash,question,locale,response,created_at FROM assistant_messages WHERE user_id=$1 AND request_id=$2",
                [p.userId, input.requestId],
              )
            ).rows[0];
            if (prior) {
              if (
                prior.input_hash !== inputHash ||
                (input.threadId && prior.thread_id !== input.threadId)
              )
                throw new AppError(
                  409,
                  "HELP_REPLAY_MISMATCH",
                  "The request already has different content.",
                );
              if (!prior.response)
                throw new AppError(
                  409,
                  "HELP_HISTORY_EXPIRED",
                  "This saved conversation has expired. Send a new question.",
                );
              return { data: prior.response };
            }
            await deps.consumeRate(p);
            const nowMs = Date.now();
            const lastPruned = lastCleanupAt.get(p.userId) ?? 0;
            const runPeriodicCleanup = nowMs - lastPruned >= 300_000;
            if (runPeriodicCleanup) {
              lastCleanupAt.set(p.userId, nowMs);
            }
            const count = (
              await db.query<{ count: number }>(
                runPeriodicCleanup
                  ? "WITH pruned_tombstones AS (DELETE FROM assistant_messages WHERE user_id=$1 AND response IS NULL AND created_at<clock_timestamp()-interval '30 days'), pruned_daily AS (DELETE FROM assistant_daily_requests WHERE user_id=$1 AND day<(clock_timestamp() AT TIME ZONE 'UTC')::date-35), pruned_threads AS (DELETE FROM assistant_threads t WHERE user_id=$1 AND NOT EXISTS(SELECT 1 FROM assistant_messages m WHERE m.thread_id=t.id)), quota AS (INSERT INTO assistant_daily_requests(user_id,day,count) VALUES($1,(clock_timestamp() AT TIME ZONE 'UTC')::date,1) ON CONFLICT(user_id,day) DO UPDATE SET count=assistant_daily_requests.count+1 RETURNING count) SELECT count FROM quota"
                  : "WITH pruned_tombstones AS (DELETE FROM assistant_messages WHERE user_id=$1 AND response IS NULL AND created_at<clock_timestamp()-interval '30 days'), quota AS (INSERT INTO assistant_daily_requests(user_id,day,count) VALUES($1,(clock_timestamp() AT TIME ZONE 'UTC')::date,1) ON CONFLICT(user_id,day) DO UPDATE SET count=assistant_daily_requests.count+1 RETURNING count) SELECT count FROM quota",
                [p.userId],
              )
            ).rows[0]!.count;
            if (count > 500)
              throw new AppError(
                429,
                "HELP_RATE_LIMIT",
                "The daily help limit has been reached.",
              );
            const trimmedQuestion = input.question.trim();
            const loadPreviousQuestions = async () =>
              (
                await db.query<{ question: string }>(
                  "SELECT m.question FROM assistant_messages m JOIN assistant_threads t ON t.id=m.thread_id WHERE m.user_id=$1 AND t.user_id=$1 AND t.scope_key=$2 AND m.response IS NOT NULL ORDER BY m.created_at DESC,m.id DESC LIMIT 4",
                  [p.userId, scopeKey],
                )
              ).rows.map((row) => row.question);
            let previous: string[] | undefined;
            const followup =
              resolved.lesson && !resolved.practiceQuestion
                ? threadFollowup(
                    resolved.lesson,
                    trimmedQuestion,
                    (previous = await loadPreviousQuestions()),
                    input.locale,
                  )
                : undefined;
            const prepared = resolved.practiceQuestion
              ? undefined
              : (followup ??
                (resolved.course
                  ? courseGuidance(
                      resolved.course,
                      trimmedQuestion,
                      input.locale,
                    )
                  : resolved.resource && resolved.scope.kind === "ownedResource"
                    ? resourceGuidance(
                        resolved.resource,
                        trimmedQuestion,
                        input.locale,
                      )
                    : resolved.lesson
                      ? lessonGuidance(
                          resolved.lesson,
                          trimmedQuestion,
                          input.locale,
                        )
                      : resolved.scope.kind === "product"
                        ? productAnswer(trimmedQuestion, input.locale)
                        : undefined));
            let didAsyncAnswer = false;
            let result =
              resolved.lesson && !prepared
                ? ((didAsyncAnswer = true),
                  await deps.answerLesson(
                    resolved.lesson,
                    trimmedQuestion,
                    input.locale,
                    signal,
                    deadline,
                    resolved.practiceQuestion ? {
                      prompt: resolved.practiceQuestion.prompt,
                      options: resolved.practiceQuestion.options ?? [],
                    } : undefined,
                    p.userId,
                  ))
                : {
                    answer: prepared,
                    source: resolved.course
                      ? "course_guide"
                      : resolved.resource
                        ? "saved_resource"
                        : resolved.lesson
                          ? "curriculum"
                          : "product_guide",
                    liveAI: false,
                  };
            let citations: AssistantReply["citations"];
            const blockedExamKeyQuery =
              resolved.scope.kind === "vaultResource" &&
              resolved.vaultCategory === "exam-testbank" &&
              EXAM_ANSWER_KEY_QUERY_RE.test(trimmedQuestion);
            if (resolved.resource && !prepared && !blockedExamKeyQuery) {
              const excerpts = documentExcerpts(
                resolved.resource.content,
                trimmedQuestion,
              );
              if (excerpts.length) {
                if (previous === undefined) {
                  previous = await loadPreviousQuestions();
                }
                didAsyncAnswer = true;
                const document = await deps.answerDocument(
                  {
                    title: resolved.resource.title.slice(0, 300),
                    excerpts,
                    question: trimmedQuestion,
                    locale: input.locale,
                    previousQuestions: previous,
                    signal,
                  },
                  deadline,
                );
                if (document) {
                  if (
                    !document.answer.trim() ||
                    document.answer.length > 4000 ||
                    !document.citations.length ||
                    document.citations.length > 2 ||
                    document.citations.some(
                      (index) =>
                        !Number.isInteger(index) ||
                        index < 0 ||
                        index >= excerpts.length,
                    )
                  )
                    throw new AppError(
                      503,
                      "HELP_RESPONSE_INVALID",
                      "Source citations are invalid.",
                    );
                  result = {
                    answer: document.answer,
                    source: "ai_grounded_resource",
                    liveAI: true,
                  };
                  citations = document.citations.map((index) => ({
                    title: resolved.resource!.title,
                    excerpt: excerpts[index]!,
                  }));
                }
              }
            }
            if (!result.answer)
              throw new AppError(
                422,
                resolved.resource
                  ? "HELP_DOCUMENT_CONTEXT_MISS"
                  : "HELP_SCOPE_CONTEXT_MISS",
                "Ask about the current study context.",
              );
            if (result.answer.length > 12000)
              throw new AppError(
                503,
                "HELP_RESPONSE_INVALID",
                "The answer could not be validated.",
              );
            if (didAsyncAnswer) {
              await deps.allowHelp(p, signal);
              const fresh = await resolve(input.scope, p);
              if (fresh.scopeRevision !== resolved.scopeRevision)
                throw new AppError(
                  409,
                  "HELP_SCOPE_CHANGED",
                  "The study content changed. Reopen it and ask again.",
                );
            }
            signal.throwIfAborted();
            const data = await db.transaction(async (tx) => {
              await deps.preserveHistory(tx, p.userId, generation);
              const lookup = (
                await tx.query<{
                  concurrent: StoredMessage | null;
                  thread: Thread | null;
                }>(
                  input.threadId
                    ? "SELECT (SELECT to_jsonb(m) FROM assistant_messages m WHERE m.user_id=$1 AND m.request_id=$2 LIMIT 1) AS concurrent, (SELECT to_jsonb(t) FROM assistant_threads t WHERE t.id=$3 AND t.user_id=$1 LIMIT 1) AS thread"
                    : "SELECT (SELECT to_jsonb(m) FROM assistant_messages m WHERE m.user_id=$1 AND m.request_id=$2 LIMIT 1) AS concurrent, (SELECT to_jsonb(t) FROM assistant_threads t WHERE t.user_id=$1 AND t.scope_key=$3 LIMIT 1) AS thread",
                  [p.userId, input.requestId, input.threadId ?? scopeKey],
                )
              ).rows[0]!;
              const concurrent = lookup.concurrent;
              if (concurrent) {
                if (concurrent.input_hash !== inputHash || !concurrent.response)
                  throw new AppError(
                    409,
                    "HELP_REPLAY_MISMATCH",
                    "The request already has different content.",
                  );
                return concurrent.response;
              }
              let thread = lookup.thread ?? undefined;
              if (input.threadId && !thread)
                throw new AppError(
                  404,
                  "HELP_THREAD_NOT_FOUND",
                  "Conversation not found.",
                );
              if (!thread) {
                const threads = (
                  await tx.query<{ count: number }>(
                    "SELECT count(*)::integer AS count FROM assistant_threads WHERE user_id=$1",
                    [p.userId],
                  )
                ).rows[0]!.count;
                if (threads >= 500)
                  throw new AppError(
                    429,
                    "HELP_THREAD_LIMIT",
                    "Clear an old conversation before starting another.",
                  );
                thread = {
                  id: randomUUID(),
                  scope: resolved.scope,
                  scope_key: scopeKey,
                  scope_revision: resolved.scopeRevision,
                };
                await tx.query(
                  "INSERT INTO assistant_threads(id,user_id,scope,scope_key,scope_revision) VALUES($1,$2,$3,$4,$5)",
                  [
                    thread.id,
                    p.userId,
                    JSON.stringify(thread.scope),
                    scopeKey,
                    thread.scope_revision,
                  ],
                );
              }
              const response: AssistantReply = {
                threadId: thread.id,
                messageId: randomUUID(),
                answer: result.answer!,
                source: result.source,
                liveAI: result.liveAI,
                scopeRevision: resolved.scopeRevision,
                ...(citations ? { citations } : {}),
              };
              signal.throwIfAborted();
              await tx.query(
                "WITH inserted AS (INSERT INTO assistant_messages(id,user_id,thread_id,request_id,input_hash,question,locale,response) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id), trimmed AS (UPDATE assistant_messages SET question=NULL,response=NULL WHERE user_id=$2 AND response IS NOT NULL AND id IN(SELECT id FROM assistant_messages WHERE user_id=$2 AND response IS NOT NULL ORDER BY created_at DESC,id DESC OFFSET 99)) SELECT id FROM inserted",
                [
                  response.messageId,
                  p.userId,
                  thread.id,
                  input.requestId,
                  inputHash,
                  trimmedQuestion,
                  input.locale,
                  JSON.stringify(response),
                ],
              );
              signal.throwIfAborted();
              return response;
            });
            return { data };
          },
          signal,
        );
      } finally {
        req.raw.removeListener("aborted", aborted);
        reply.raw.removeListener("close", closed);
      }
    },
  );
  app.get<{ Params: { id: string } }>(
    "/v1/tutor/threads/:id",
    { schema: { params: objectSchema({ id }) } },
    async (req) => {
      const p = principalOf(req, secret);
      await deps.allowHelp(p);
      const thread = await ownedThread(p, req.params.id);
      // A course upgrade cannot erase access to this owner's saved conversation.
      // New answers still resolve and check the current pinned release above.
      if (thread.scope.kind === "course")
        await deps.course(p, thread.scope.courseId);
      else await resolve(thread.scope, p);
      return { data: await history(p, thread) };
    },
  );
  return {
    lastCleanupCacheStats() {
      return lastCleanupAt.stats();
    },
  };
}
