import { createHash, randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { advisoryLock, runRead, type Database, type SqlClient } from "../../packages/runtime/database.js";
import { withTransaction } from "../../packages/runtime/concurrency.js";
import { objectSchema, principalOf } from "../../packages/runtime/http.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import {
  executeExternalIdempotent,
  migrateIdempotencyStore,
  optionalIdempotencyKey,
} from "../../packages/runtime/idempotency.js";
import { withoutInlineAnswer } from "../../packages/contracts/testbank-privacy.mjs";
import type {
  IssueMockExam,
  MockExamAttempt,
  MockExamQuestion,
  MockExamQuery,
  MockExamResult,
  SaveMockExam,
  SubmitMockExam,
  AdvanceMockStage,
} from "../../packages/contracts/testbank.js";
import {
  createTestbankStore,
  mockExamSummary,
  type CompiledTestbankForm,
} from "./testbank-store.js";
import {activeMockQuestions,gradedMockQuestions,visibleMockAnswers,mergeMockAnswers} from './mock-adaptive.js';
import { evaluateMockSubjective } from "./mock-subjective-rubric.js";
import { migrateStreaks, recordStreakActivity } from "./streak.js";
import { isInternalCorpusEnabled } from "./vault.js";

type Row = {
  progressStage?:number;
  id: string;
  user_id: string;
  form_id: string;
  form_revision: string;
  content: CompiledTestbankForm;
  answers: Record<string, string>;
  answer_revision: number;
  expires_at: Date | string;
  result: MockExamResult | null;
  submitted_hash: string | null;
};
const digest = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
const answerHash = (answers: Record<string, string>) =>
  digest(Object.entries(answers).sort(([a], [b]) => a.localeCompare(b)));
const iso = (date: Date | string) =>
  date instanceof Date ? date.toISOString() : new Date(date).toISOString();
const invalid = () =>
  new AppError(400, "INVALID_INPUT", "Câu trả lời không hợp lệ.");
const mockExamUnavailable = () =>
  new AppError(503, "MOCK_EXAM_UNAVAILABLE", "Ngân hàng đề chưa sẵn sàng.");
const publicQuestion = (
  question: CompiledTestbankForm["questions"][number],
): MockExamQuestion => ({
  id: question.id,
  sourceNumber: question.sourceNumber,
  prompt: question.prompt,
  options: question.options.map((option) => ({
    id: option.id,
    text: option.text,
  })),
  ...(question.passageId ? { passageId: question.passageId } : {}),
  skill: question.skill,
});
function candidateModelSections(source: string) {
  const headings = [...source.matchAll(/^(#{1,6})\s+([^\n]*)$/gmu)];
  return headings.filter(heading => /(?:candidate\s+model\s+defen[cs]e\s+response|exemplary\s+candidate\s+defen[cs]e\s+response|candidate\s+exemplary\s+response|model\s+candidate\s+viva\s+defen[cs]e|考生模范答辩陈述\s*\(exemplary\s+defen[cs]e\s+response\))/iu.test(heading[2]!)).map(heading => {
    const start = heading.index + heading[0].length;
    const end = headings.find(next => next.index >= start && next[1]!.length <= heading[1]!.length)?.index ?? source.length;
    return source.slice(start, end).normalize("NFKC").replace(/[*`]/gu, "").replace(/\s+/gu, " ").trim();
  });
}
function visibleSubjectiveForm(form: CompiledTestbankForm): CompiledTestbankForm {
  const models = candidateModelSections(form.solutionMarkdown);
  return { ...form, subjectiveTasks: form.subjectiveTasks.filter(task => {
    const prompt = task.prompt.normalize("NFKC").replace(/[*`]/gu, "").replace(/\s+/gu, " ").trim();
    return prompt.length < 12 || !models.some(model => model.includes(prompt));
  }) };
}
function view(row: Row, now: Date): MockExamAttempt {
  const form = visibleSubjectiveForm(row.content);
  return {
    id: row.id,
    scope: "mock-exam",
    form: mockExamSummary(form),
    questions: activeMockQuestions(row).map(publicQuestion),
    subjectiveTasks: form.subjectiveTasks.map((task) => ({
      id: task.id,
      kind: task.kind,
      prompt: withoutInlineAnswer(task.prompt),
      assessed: false,
      ...(task.sourceNumber ? { sourceNumber: task.sourceNumber } : {}),
      ...(task.options
        ? {
            options: task.options.map((option) => ({
              id: option.id,
              text: option.text,
            })),
          }
        : {}),
      ...(task.passageId ? { passageId: task.passageId } : {}),
    })),
    passages: row.content.passages.filter(passage=>!row.content.adaptive||activeMockQuestions(row).some(question=>question.passageId===passage.id)).map((passage) => ({
      id: passage.id,
      kind: passage.kind,
      text: passage.text,
    })),
    answers: visibleMockAnswers(row),
    ...(row.content.adaptive?{adaptive:{currentStage:(row.progressStage??0)+1,totalStages:row.content.adaptive.stages.length,maximumQuestions:row.content.questions.length}}:{}),
    revision: row.answer_revision,
    expiresAt: iso(row.expires_at),
    serverTime: now.toISOString(),
    result: row.result,
  };
}
function validateAnswers(
  form: CompiledTestbankForm,
  answers: Record<string, string>,
) {
  if (
    !answers ||
    typeof answers !== "object" ||
    Array.isArray(answers) ||
    Object.keys(answers).length > 384
  )
    throw invalid();
  const items = new Map<string, { options?: { id: string }[] }>(
    [...form.questions, ...form.subjectiveTasks].map((item) => [item.id, item]),
  );
  for (const [id, value] of Object.entries(answers)) {
    const item = items.get(id);
    if (!item || typeof value !== "string" || value.length > 8000)
      throw invalid();
    if (
      item.options &&
      value !== "" &&
      !item.options.some((option) => option.id === value)
    )
      throw invalid();
  }
}

export async function createMockExamRepository(
  db: Database,
  store = createTestbankStore(),
  options: { enabled?: boolean } = {},
) {
  const isCorpusEnabled = () => options.enabled ?? isInternalCorpusEnabled();
  await migrateStreaks(db);
  await db.migrate(
    "learning-mock-exams-001",
    `
    CREATE TABLE learning_mock_attempts(id UUID PRIMARY KEY,user_id UUID NOT NULL,form_id TEXT NOT NULL,form_revision TEXT NOT NULL,
      content JSONB NOT NULL,answers JSONB NOT NULL DEFAULT '{}',answer_revision INTEGER NOT NULL DEFAULT 0,
      expires_at TIMESTAMPTZ NOT NULL,result JSONB,submitted_hash TEXT,submitted_at TIMESTAMPTZ,created_at TIMESTAMPTZ NOT NULL DEFAULT now());
    CREATE UNIQUE INDEX mock_one_active_form ON learning_mock_attempts(user_id,form_id) WHERE result IS NULL;
    CREATE INDEX mock_attempt_owner ON learning_mock_attempts(user_id,created_at DESC,id);
    CREATE TABLE learning_mock_issue_commands(user_id UUID NOT NULL,request_id UUID NOT NULL,input_hash TEXT NOT NULL,
      attempt_id UUID NOT NULL REFERENCES learning_mock_attempts(id),created_at TIMESTAMPTZ NOT NULL DEFAULT now(),PRIMARY KEY(user_id,request_id));
  `,
  );
  await db.migrate('learning-mock-adaptive-001',`
    CREATE TABLE learning_mock_progress(attempt_id UUID PRIMARY KEY REFERENCES learning_mock_attempts(id),stage INTEGER NOT NULL CHECK(stage BETWEEN 0 AND 2));
    CREATE TABLE learning_mock_stage_commands(attempt_id UUID NOT NULL REFERENCES learning_mock_attempts(id),request_id UUID NOT NULL,input_hash TEXT NOT NULL,PRIMARY KEY(attempt_id,request_id));
  `);
  await db.migrate(
    "learning-mock-indexes-v5c-001",
    "CREATE INDEX IF NOT EXISTS mock_attempts_open_expiry_idx ON learning_mock_attempts(user_id, expires_at) WHERE result IS NULL;",
  );
  await db.migrate(
    "learning-mock-perf-001",
    `
    CREATE INDEX IF NOT EXISTS learning_mock_attempts_submitted_idx ON learning_mock_attempts(user_id, submitted_at DESC) WHERE submitted_at IS NOT NULL AND result IS NOT NULL;
    CREATE INDEX IF NOT EXISTS mock_attempt_owner_desc_idx ON learning_mock_attempts(user_id, created_at DESC, id DESC);
    CREATE INDEX IF NOT EXISTS mock_attempts_open_source_hash_idx ON learning_mock_attempts(user_id, (content->>'sourceHash'), expires_at) WHERE submitted_at IS NULL AND result IS NULL;
    CREATE INDEX IF NOT EXISTS learning_mock_issue_commands_created_idx ON learning_mock_issue_commands(created_at);
    `,
  );
  await migrateIdempotencyStore(db);
  async function hydrate(tx:SqlClient,row:Row){
    if(row.content.adaptive){const state=(await tx.query<{stage:number}>('SELECT stage FROM learning_mock_progress WHERE attempt_id=$1',[row.id])).rows[0];if(!state)throw new AppError(503,'MOCK_EXAM_UNAVAILABLE','Missing adaptive state');row.progressStage=state.stage;}
    return row;
  }
  async function clock(tx: SqlClient) {
    return new Date(
      (await tx.query<{ value: Date }>("SELECT clock_timestamp() AS value"))
        .rows[0]!.value,
    );
  }
  async function owned(tx: SqlClient, p: Principal, id: string) {
    const row = (
      await tx.query<Row>(
        "SELECT id, user_id, form_id, form_revision, content, answers, answer_revision, expires_at, result, submitted_hash FROM learning_mock_attempts WHERE id=$1 AND user_id=$2 FOR UPDATE",
        [id, p.userId],
      )
    ).rows[0];
    if (!row)
      throw new AppError(
        404,
        "MOCK_EXAM_NOT_FOUND",
        "Không tìm thấy lượt thi.",
      );
    return hydrate(tx,row);
  }
  async function finish(
    tx: SqlClient,
    row: Row,
    answers: Record<string, string>,
    reason: MockExamResult["reason"],
    now: Date,
    principal?: Principal,
  ) {
    const questions = gradedMockQuestions(row).map((question) => ({
      ...publicQuestion(question),
      submittedOption: answers[question.id] || null,
      correctOption: question.correctOption,
      correct: answers[question.id] === question.correctOption,
      rationale: question.rationale,
    }));
    const correct = questions.filter((question) => question.correct).length;
    const form = visibleSubjectiveForm(row.content);
    const result: MockExamResult = {
      attemptId: row.id,
      formId: row.form_id,
      formRevision: row.form_revision,
      submittedAt: now.toISOString(),
      reason,
      score: questions.length
        ? Math.round((correct / questions.length) * 100)
        : null,
      correct,
      total: questions.length,
      unassessedTasks: form.subjectiveTasks.length,
      independentlyCalibrated: false,
      questions,
      solutionMarkdown: row.content.solutionMarkdown,
      subjectiveFeedback: evaluateMockSubjective(form, answers),
    };
    row.answers = answers;
    row.result = result;
    row.submitted_hash = answerHash(answers);
    await tx.query(
      "UPDATE learning_mock_attempts SET answers=$2,result=$3,submitted_hash=$4,submitted_at=$5 WHERE id=$1",
      [
        row.id,
        JSON.stringify(answers),
        JSON.stringify(result),
        row.submitted_hash,
        now.toISOString(),
      ],
    );
    const completeChoices = questions.every(question => question.submittedOption !== null);
    const completeWriting = form.subjectiveTasks.every(task => !!answers[task.id]?.trim());
    if (principal && reason === "submitted" && questions.length + form.subjectiveTasks.length > 0 && completeChoices && completeWriting)
      await recordStreakActivity(tx, principal, "mock", row.id);
    return result;
  }
  async function expire(tx: SqlClient, row: Row, now: Date) {
    if (!row.result && Date.parse(iso(row.expires_at)) <= now.getTime())
      await finish(tx, row, row.answers, "deadline", now);
  }
  return {
    async search(query?: MockExamQuery) {
      if (!isCorpusEnabled()) throw mockExamUnavailable();
      return store.search(query);
    },
    async summary(id: string) {
      if (!isCorpusEnabled()) throw mockExamUnavailable();
      return store.summary(id);
    },
    async issue(p: Principal, formId: string, command: IssueMockExam) {
      if (!isCorpusEnabled()) throw mockExamUnavailable();
      const hasPrevious = (
        await db.query(
          "SELECT 1 FROM learning_mock_issue_commands WHERE user_id=$1 AND request_id=$2",
          [p.userId, command.requestId],
        )
      ).rowCount;
      const hasActive = hasPrevious
        ? 1
        : (
            await db.query(
              "SELECT 1 FROM learning_mock_attempts WHERE user_id=$1 AND form_id=$2 AND result IS NULL AND expires_at>clock_timestamp()",
              [p.userId, formId],
            )
          ).rowCount;
      const preloadedForm =
        !hasPrevious && !hasActive
          ? await store.get(formId, command.revision)
          : undefined;
      return db.transaction(async (tx) => {
        await advisoryLock(tx, db.mode, "mock-issue:" + p.userId);
        const hash = digest({ formId, revision: command.revision });
        const previous = (
          await tx.query<{ input_hash: string; attempt_id: string }>(
            "SELECT input_hash,attempt_id FROM learning_mock_issue_commands WHERE user_id=$1 AND request_id=$2",
            [p.userId, command.requestId],
          )
        ).rows[0];
        const now = await clock(tx);
        if (previous) {
          if (previous.input_hash !== hash)
            throw new AppError(
              409,
              "MOCK_SUBMIT_CONFLICT",
              "Yêu cầu đã thay đổi.",
            );
          const row = await owned(tx, p, previous.attempt_id);
          await expire(tx, row, now);
          return view(row, now);
        }
        const active = (
          await tx.query<Row>(
            "SELECT id, user_id, form_id, form_revision, content, answers, answer_revision, expires_at, result, submitted_hash FROM learning_mock_attempts WHERE user_id=$1 AND form_id=$2 AND result IS NULL FOR UPDATE",
            [p.userId, formId],
          )
        ).rows[0];
        if (active) {await hydrate(tx,active);await expire(tx, active, now);}
        let row = active && !active.result ? active : undefined;
        if (row && row.form_revision !== command.revision)
          throw new AppError(
            409,
            "MOCK_EXAM_STALE",
            "Hoàn tất lượt đang làm trước khi đổi đề.",
          );
        if (!row) {
          const form = preloadedForm ?? (await store.get(formId, command.revision));
          if (
            form.status === "unavailable" ||
            (!form.questions.length && !form.subjectiveTasks.length)
          )
            throw new AppError(
              409,
              "MOCK_EXAM_UNAVAILABLE",
              "Nguồn chưa có câu hỏi hoàn chỉnh.",
            );
          const count = Number(
            (
              await tx.query<{ n: string }>(
                "SELECT count(*)::text AS n FROM learning_mock_attempts WHERE user_id=$1 AND result IS NULL AND expires_at>$2",
                [p.userId, now.toISOString()],
              )
            ).rows[0]!.n,
          );
          if (count >= 8)
            throw new AppError(
              429,
              "MOCK_ATTEMPTS_BUSY",
              "Hãy hoàn tất các lượt đang làm.",
            );
          row = {
            id: randomUUID(),
            user_id: p.userId,
            form_id: form.id,
            form_revision: form.revision,
            content: form,
            answers: {},
            answer_revision: 0,
            expires_at: new Date(now.getTime() + form.durationSeconds * 1000),
            result: null,
            submitted_hash: null,
          };
          await tx.query(
            "INSERT INTO learning_mock_attempts(id,user_id,form_id,form_revision,content,expires_at) VALUES($1,$2,$3,$4,$5,$6)",
            [
              row.id,
              p.userId,
              form.id,
              form.revision,
              JSON.stringify(form),
              iso(row.expires_at),
            ],
          );
          if(form.adaptive){await tx.query('INSERT INTO learning_mock_progress(attempt_id,stage) VALUES($1,0)',[row.id]);row.progressStage=0;}
        }
        await tx.query(
          "INSERT INTO learning_mock_issue_commands(user_id,request_id,input_hash,attempt_id) VALUES($1,$2,$3,$4)",
          [p.userId, command.requestId, hash, row.id],
        );
        return view(row, now);
      });
    },
    async attempt(p: Principal, id: string) {
      const readRow = (
        await runRead<
          Row & { progress_stage: number | null; server_now: Date | string }
        >(
          db,
          `SELECT a.id, a.user_id, a.form_id, a.form_revision, a.content, a.answers, a.answer_revision, a.expires_at, a.result, a.submitted_hash, pr.stage AS progress_stage, clock_timestamp() AS server_now
           FROM learning_mock_attempts a
           LEFT JOIN learning_mock_progress pr ON pr.attempt_id=a.id
           WHERE a.id=$1 AND a.user_id=$2`,
          [id, p.userId],
        )
      ).rows[0];
      if (!readRow)
        throw new AppError(
          404,
          "MOCK_EXAM_NOT_FOUND",
          "Không tìm thấy lượt thi.",
        );
      if (readRow.content.adaptive) {
        if (readRow.progress_stage === null)
          throw new AppError(503, "MOCK_EXAM_UNAVAILABLE", "Missing adaptive state");
        readRow.progressStage = readRow.progress_stage;
      }
      const readNow =
        readRow.server_now instanceof Date
          ? readRow.server_now
          : new Date(readRow.server_now);
      if (!readRow.result && Date.parse(iso(readRow.expires_at)) <= readNow.getTime()) {
        return db.transaction(async (tx) => {
          const row = await owned(tx, p, id),
            now = await clock(tx);
          await expire(tx, row, now);
          return view(row, now);
        });
      }
      return view(readRow, readNow);
    },
    async save(p: Principal, id: string, command: SaveMockExam) {
      const result = await db.transaction(async (tx) => {
        const row = await owned(tx, p, id),
          now = await clock(tx);
        await expire(tx, row, now);
        if (row.result) return { closed: true as const };
        validateAnswers(row.content, command.answers);
        const merged=mergeMockAnswers(row,command.answers);if(!merged)throw invalid();
        const same = answerHash(row.answers) === answerHash(merged);
        if (command.expectedRevision !== row.answer_revision && !same)
          throw new AppError(
            409,
            "MOCK_ANSWER_CONFLICT",
            "Bản trả lời đã được cập nhật ở nơi khác.",
          );
        if (!same) {
          row.answer_revision++;
          row.answers = merged;
          await tx.query(
            "UPDATE learning_mock_attempts SET answers=$2,answer_revision=$3 WHERE id=$1",
            [id, JSON.stringify(merged), row.answer_revision],
          );
        }
        return {
          answers: visibleMockAnswers(row),
          revision: row.answer_revision,
          serverTime: now.toISOString(),
        };
      });
      if ("closed" in result)
        throw new AppError(
          409,
          "MOCK_ATTEMPT_EXPIRED",
          "Lượt thi đã kết thúc.",
        );
      return result;
    },
    async rubric(p: Principal, id: string) {
      const row = (
        await db.query<Pick<Row, "content" | "answers" | "result">>(
          "SELECT content,answers,result FROM learning_mock_attempts WHERE id=$1 AND user_id=$2",
          [id, p.userId],
        )
      ).rows[0];
      if (!row)
        throw new AppError(
          404,
          "MOCK_EXAM_NOT_FOUND",
          "Không tìm thấy lượt thi.",
        );
      if (!row.result)
        throw new AppError(
          409,
          "MOCK_ATTEMPT_ACTIVE",
          "Submit the attempt before comparing reference points.",
        );
      return (
        row.result.subjectiveFeedback ??
        evaluateMockSubjective(visibleSubjectiveForm(row.content), row.answers)
      );
    },
    async submit(p: Principal, id: string, command: SubmitMockExam) {
      return withTransaction(
        db,
        async (tx) => {
          const row = await owned(tx, p, id),
            now = await clock(tx);
        await expire(tx, row, now);
        if(row.content.adaptive){if(row.result)return row.result;throw new AppError(409,'MOCK_STAGE_CONFLICT','Complete the active stage using advance.');}
        if (row.result) {
          if (
            row.result.reason === "deadline" ||
            row.submitted_hash === answerHash(command.answers)
          )
            return row.result;
          throw new AppError(
            409,
            "MOCK_SUBMIT_CONFLICT",
            "Lượt thi đã được nộp với câu trả lời khác.",
          );
        }
        validateAnswers(row.content, command.answers);
        if (
          command.expectedRevision !== row.answer_revision &&
          answerHash(row.answers) !== answerHash(command.answers)
        )
          throw new AppError(
            409,
            "MOCK_ANSWER_CONFLICT",
            "Bản trả lời đã thay đổi.",
          );
          return finish(tx, row, command.answers, "submitted", now, p);
        },
        { lockKeys: [`mock-submit:${p.userId}:${id}`] },
      );
    },
    async advance(p:Principal,id:string,command:AdvanceMockStage){
      return db.transaction(async tx=>{
        const row=await owned(tx,p,id),now=await clock(tx);
        if(!row.content.adaptive)throw invalid();
        const hash=digest({expectedStage:command.expectedStage,expectedRevision:command.expectedRevision});
        const receipt=(await tx.query<{input_hash:string}>('SELECT input_hash FROM learning_mock_stage_commands WHERE attempt_id=$1 AND request_id=$2',[id,command.requestId])).rows[0];
        if(receipt&&receipt.input_hash!==hash)throw new AppError(409,'MOCK_STAGE_CONFLICT','Stage request changed.');
        await expire(tx,row,now);
        if(receipt||row.result)return view(row,now);
        if(command.expectedStage!==(row.progressStage??0)+1||command.expectedRevision!==row.answer_revision)throw new AppError(409,'MOCK_STAGE_CONFLICT','The active stage changed. Reload the attempt.');
        const stage=row.content.adaptive.stages[row.progressStage??0]!,questions=activeMockQuestions(row),correct=questions.filter(question=>row.answers[question.id]===question.correctOption).length;
        await tx.query('INSERT INTO learning_mock_stage_commands(attempt_id,request_id,input_hash) VALUES($1,$2,$3)',[id,command.requestId,hash]);
        if(stage.advanceCorrect===null||correct<stage.advanceCorrect){await finish(tx,row,row.answers,'submitted',now,p);}
        else{
          row.progressStage=(row.progressStage??0)+1;row.answer_revision++;
          await tx.query('UPDATE learning_mock_progress SET stage=$2 WHERE attempt_id=$1',[id,row.progressStage]);
          await tx.query('UPDATE learning_mock_attempts SET answer_revision=$2 WHERE id=$1',[id,row.answer_revision]);
        }
        return view(row,now);
      });
    },
    async history(p: Principal, page = 1, pageSize = 20) {
      if (
        !Number.isInteger(page) ||
        page < 1 ||
        page > 200 ||
        !Number.isInteger(pageSize) ||
        pageSize < 1 ||
        pageSize > 50
      )
        throw invalid();
      type HistoryRow = {
        id: string;
        form_id: string;
        form_revision: string;
        content: Parameters<typeof mockExamSummary>[0];
        expires_at: Date | string;
        result: Pick<MockExamResult, "score" | "correct" | "total" | "reason"> | null;
      };
      const [totalRow, rows] = await Promise.all([
        runRead<{ n: string }>(
          db,
          "SELECT count(*)::text AS n FROM learning_mock_attempts WHERE user_id=$1",
          [p.userId],
        ).then((r) => r.rows[0]!),
        runRead<HistoryRow>(
          db,
          `SELECT id,form_id,form_revision,
             ((content - 'questions' - 'passages' - 'subjectiveTasks' - 'solutionMarkdown') || jsonb_build_object(
               'questionCount', CASE
                 WHEN jsonb_typeof(content->'questions') = 'array' THEN jsonb_array_length(content->'questions')
                 WHEN (content->>'questionCount') ~ '^[0-9]+$' THEN (content->>'questionCount')::int
                 ELSE 0
               END,
               'subjectiveTaskCount', CASE
                 WHEN jsonb_typeof(content->'subjectiveTasks') = 'array' THEN jsonb_array_length(content->'subjectiveTasks')
                 WHEN (content->>'subjectiveTaskCount') ~ '^[0-9]+$' THEN (content->>'subjectiveTaskCount')::int
                 ELSE 0
               END,
               'passageKinds', COALESCE(
                 (SELECT jsonb_agg(kind ORDER BY first_ord)
                  FROM (
                    SELECT p->>'kind' AS kind, min(ord) AS first_ord
                    FROM jsonb_array_elements(CASE WHEN jsonb_typeof(content->'passages') = 'array' THEN content->'passages' ELSE '[]'::jsonb END) WITH ORDINALITY AS t(p, ord)
                    WHERE jsonb_typeof(p) = 'object' AND p ? 'kind'
                    GROUP BY p->>'kind'
                  ) s),
                 CASE WHEN jsonb_typeof(content->'passageKinds') = 'array' THEN content->'passageKinds' ELSE NULL END,
                 '[]'::jsonb
               )
             )) AS content,
             expires_at,
             CASE WHEN result IS NULL THEN NULL ELSE jsonb_build_object(
               'score', result->'score',
               'correct', result->'correct',
               'total', result->'total',
               'reason', result->'reason'
             ) END AS result
           FROM learning_mock_attempts
           WHERE user_id=$1
           ORDER BY created_at DESC,id DESC
           LIMIT $2 OFFSET $3`,
          [p.userId, pageSize, (page - 1) * pageSize],
        ).then((r) => r.rows),
      ]);
      const total = Number(totalRow.n);
      return {
        items: rows.map((row) => ({
          id: row.id,
          form: mockExamSummary(row.content),
          expiresAt: iso(row.expires_at),
          result: row.result
            ? {
                score: row.result.score,
                correct: row.result.correct,
                total: row.result.total,
                reason: row.result.reason,
              }
            : null,
        })),
        total,
        page,
        pageSize,
        hasNextPage: page * pageSize < total,
      };
    },
  };
}

export async function registerTestbankRoutes(
  app: FastifyInstance,
  db: Database,
  secret: string,
  options: { root?: string; errataPath?: string | null; enabled?: boolean } = {},
) {
  const repository = await createMockExamRepository(
    db,
    createTestbankStore(options),
    { enabled: options.enabled },
  );
  app.addHook("onSend", async (request, reply, payload) => {
    if (/^\/v1\/mock-(?:exams|attempts)(?:[/?]|$)/.test(request.url))
      reply.header("cache-control", "private, no-store");
    return payload;
  });
  const formParams = objectSchema({
      id: { type: "string", pattern: "^testbank-[a-f0-9]{24}$" },
    }),
    attemptParams = objectSchema({ id: { type: "string", format: "uuid" } });
  const paging = {
    page: { type: "integer", minimum: 1, maximum: 100000 },
    pageSize: { type: "integer", minimum: 1, maximum: 50 },
  };
  const attemptPaging = {
    page: { type: "integer", minimum: 1, maximum: 200 },
    pageSize: { type: "integer", minimum: 1, maximum: 50 },
  };
  const answers = {
    type: "object",
    maxProperties: 384,
    propertyNames: { maxLength: 120 },
    additionalProperties: { type: "string", maxLength: 8000 },
  };
  const draft = {
      answers,
      expectedRevision: { type: "integer", minimum: 0, maximum: 2147483646 },
    },
    requestId = { type: "string", format: "uuid" };
  app.get<{ Querystring: MockExamQuery }>(
    "/v1/mock-exams",
    {
      schema: {
        querystring: objectSchema(
          {
            ...paging,
            q: { type: "string", maxLength: 160 },
            sourcePath: { type: "string", maxLength: 240 },
            language: {
              type: "string",
              enum: ["en", "zh", "vi", "trilingual"],
            },
            includePartial: { type: "boolean" },
          },
          [],
        ),
      },
    },
    async (request) => {
      principalOf(request, secret);
      const rawInclude = (request.query as { includePartial?: boolean | string })
        .includePartial;
      return {
        data: await repository.search({
          ...request.query,
          ...(rawInclude !== undefined
            ? {
                includePartial:
                  rawInclude === true || rawInclude === "true",
              }
            : {}),
        }),
      };
    },
  );
  app.get<{ Params: { id: string } }>(
    "/v1/mock-exams/:id",
    { schema: { params: formParams } },
    async (request) => {
      principalOf(request, secret);
      return { data: await repository.summary(request.params.id) };
    },
  );
  app.post<{ Params: { id: string }; Body: IssueMockExam }>(
    "/v1/mock-exams/:id/attempts",
    {
      schema: {
        params: formParams,
        body: objectSchema({
          requestId,
          revision: { type: "string", pattern: "^[a-f0-9]{64}$" },
        }),
      },
    },
    async (request, reply) =>
      reply
        .status(201)
        .send({
          data: await repository.issue(
            principalOf(request, secret),
            request.params.id,
            request.body,
          ),
        }),
  );
  app.get<{ Querystring: { page?: number; pageSize?: number } }>(
    "/v1/mock-attempts",
    {
      schema: {
        querystring: objectSchema(attemptPaging, []),
      },
    },
    async (request) => ({
      data: await repository.history(
        principalOf(request, secret),
        request.query.page,
        request.query.pageSize,
      ),
    }),
  );
  app.get<{ Params: { id: string } }>("/v1/mock-attempts/:id/rubric", { schema: { params: attemptParams } }, async request => ({
    data: await repository.rubric(principalOf(request, secret), request.params.id),
  }));
  app.get<{ Params: { id: string } }>(
    "/v1/mock-attempts/:id",
    { schema: { params: attemptParams } },
    async (request) => ({
      data: await repository.attempt(
        principalOf(request, secret),
        request.params.id,
      ),
    }),
  );
  app.put<{ Params: { id: string }; Body: SaveMockExam }>(
    "/v1/mock-attempts/:id/answers",
    { schema: { params: attemptParams, body: objectSchema(draft) } },
    async (request) => ({
      data: await repository.save(
        principalOf(request, secret),
        request.params.id,
        request.body,
      ),
    }),
  );
  app.post<{ Params: { id: string }; Body: SubmitMockExam }>(
    "/v1/mock-attempts/:id/submit",
    {
      schema: {
        params: attemptParams,
        body: objectSchema({ ...draft, requestId }),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      const idempotencyKey = optionalIdempotencyKey(request.headers["idempotency-key"]);
      if (idempotencyKey) {
        const res = await executeExternalIdempotent(
          db,
          {
            userId: principal.userId,
            scope: "POST:/v1/mock-attempts/:id/submit",
            key: idempotencyKey,
            payload: {
              id: request.params.id,
              answers: request.body.answers,
              expectedRevision: request.body.expectedRevision,
            },
          },
          () => repository.submit(principal, request.params.id, request.body),
        );
        if (res.replayed) reply.header("x-idempotent-replay", "true");
        return { data: res.body };
      }
      return {
        data: await repository.submit(
          principal,
          request.params.id,
          request.body,
        ),
      };
    },
  );
  app.post<{Params:{id:string};Body:AdvanceMockStage}>('/v1/mock-attempts/:id/advance',{schema:{params:attemptParams,body:objectSchema({requestId,expectedStage:{type:'integer',minimum:1,maximum:3},expectedRevision:draft.expectedRevision})}},async request=>({data:await repository.advance(principalOf(request,secret),request.params.id,request.body)}));
}
