import { randomUUID } from "node:crypto";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { advisoryLock, hasMigration, runRead, type Database } from "../../packages/runtime/database.js";
import { withTransaction } from "../../packages/runtime/concurrency.js";
import { AppError, hashJson } from "../../packages/runtime/security.js";
import { objectSchema, principalOf, stringSchema } from "../../packages/runtime/http.js";
import type { SrsCard } from "../../packages/contracts/srs.js";
import {
  USER_DOC_MAX_BYTES,
  USER_DOC_MAX_CHARS,
  USER_DOC_MAX_DOCS_PER_USER,
  type UserDocAttemptKind,
  type UserDocAttemptSummary,
  type UserDocDetail,
  type UserDocFormat,
  type UserDocLanguage,
  type UserDocLanguageInput,
  type UserDocQuizQuestionStored,
  type UserDocReadingSection,
  type UserDocSummary,
  type UserDocVocabItem,
  type UserDocWritingPack,
} from "../../packages/contracts/user-docs.js";
import { extractUserDocumentText, sanitizeStudyText } from "./user-docs-extractor.js";
import {
  generateStudyPack,
  gradeQuizSubmission,
  gradeWritingSubmission,
  publicQuizQuestions,
  sanitizeStudySections,
  sanitizeStudyVocabulary,
} from "./user-docs-generator.js";

const HEADER_CTRL_RE = /[\u0000-\u001f\u007f]+/g;
const USER_DOC_MAX_ATTEMPTS_PER_DOC = 100;
const rawUploads = new WeakMap<FastifyRequest, Buffer>();

async function recordBoundedAttempt(
  db: Database,
  attemptId: string,
  docId: string,
  userId: string,
  kind: UserDocAttemptKind,
  score: number,
  submission: unknown,
  feedback: unknown,
): Promise<void> {
  await withTransaction(db, async (tx) => {
    await tx.query(
      `INSERT INTO user_study_doc_attempts(id, doc_id, user_id, kind, score, submission, feedback)
       VALUES($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb)`,
      [attemptId, docId, userId, kind, score, JSON.stringify(submission), JSON.stringify(feedback)],
    );
    await tx.query(
      `DELETE FROM user_study_doc_attempts
       WHERE doc_id=$1 AND user_id=$2
         AND id NOT IN (
           SELECT id FROM user_study_doc_attempts
           WHERE doc_id=$1 AND user_id=$2
           ORDER BY created_at DESC, id DESC
           LIMIT $3
         )`,
      [docId, userId, USER_DOC_MAX_ATTEMPTS_PER_DOC],
    );
  });
}

function safeHeaderString(raw: string | string[] | undefined, maxLen: number): string {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (!first) return "";
  let decoded = first;
  try {
    decoded = decodeURIComponent(first);
  } catch {
    decoded = first;
  }
  return decoded.replace(HEADER_CTRL_RE, "").trim().slice(0, maxLen);
}

function parseLanguageHeader(raw: string | string[] | undefined): UserDocLanguageInput {
  const value = safeHeaderString(raw, 16).toLowerCase();
  if (!value || value === "auto") return "auto";
  if (value === "en" || value === "zh") return value;
  throw new AppError(400, "INVALID_INPUT", "Invalid document language header.");
}

function defaultTitle(filename: string | null, text: string): string {
  if (filename) {
    const base = filename.replace(/\.[^.]+$/, "").trim();
    if (base) return base.slice(0, 120);
  }
  const firstLine = text
    .split("\n")
    .map((l) => l.replace(/^#+/, "").replace(/[*_`~]+/g, "").trim())
    .find(Boolean);
  return (firstLine ?? "Study Document").slice(0, 120);
}

function toDetail(
  row: {
    id: string;
    title: string;
    source_format: UserDocFormat;
    source_filename: string | null;
    language: UserDocLanguage;
    char_count: number;
    sections: UserDocReadingSection[];
    vocabulary: UserDocVocabItem[];
    quiz_questions: UserDocQuizQuestionStored[];
    writing_pack: UserDocWritingPack;
    created_at: Date;
    updated_at: Date;
  },
  attempts: UserDocAttemptSummary[],
): UserDocDetail {
  return {
    id: row.id,
    title: row.title,
    sourceFormat: row.source_format,
    sourceFilename: row.source_filename,
    language: row.language,
    charCount: row.char_count,
    sections: sanitizeStudySections(row.sections),
    vocabulary: sanitizeStudyVocabulary(row.vocabulary),
    quizQuestions: publicQuizQuestions(row.quiz_questions),
    writingPack: row.writing_pack,
    attempts,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

async function persistDocument(
  db: Database,
  userId: string,
  input: {
    title: string;
    sourceFormat: UserDocFormat;
    sourceFilename: string | null;
    text: string;
    languageHint: UserDocLanguageInput;
  },
): Promise<UserDocDetail> {
  const pack = generateStudyPack(input.text, input.languageHint);
  const id = randomUUID();
  const title = input.title.trim().slice(0, 120) || defaultTitle(input.sourceFilename, input.text);
  const row = await withTransaction(db, async (tx) => {
    await advisoryLock(tx, db.mode, `user-docs:${userId}`);
    const countRow = (
      await tx.query<{ n: number }>(
        "SELECT count(*)::int AS n FROM user_study_documents WHERE user_id=$1",
        [userId],
      )
    ).rows[0]!;
    if (countRow.n >= USER_DOC_MAX_DOCS_PER_USER) {
      throw new AppError(409, "USER_DOC_LIMIT_REACHED", "Maximum 20 personal study documents reached.");
    }
    return (
      await tx.query<{
        id: string;
        title: string;
        source_format: UserDocFormat;
        source_filename: string | null;
        language: UserDocLanguage;
        char_count: number;
        sections: UserDocReadingSection[];
        vocabulary: UserDocVocabItem[];
        quiz_questions: UserDocQuizQuestionStored[];
        writing_pack: UserDocWritingPack;
        created_at: Date;
        updated_at: Date;
      }>(
        `INSERT INTO user_study_documents(
           id, user_id, title, source_format, source_filename, language,
           char_count, cleaned_text, sections, vocabulary, quiz_questions, writing_pack
         )
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11::jsonb,$12::jsonb)
         RETURNING id, title, source_format, source_filename, language, char_count,
                   sections, vocabulary, quiz_questions, writing_pack, created_at, updated_at`,
        [
          id,
          userId,
          title,
          input.sourceFormat,
          input.sourceFilename,
          pack.language,
          input.text.length,
          input.text,
          JSON.stringify(pack.sections),
          JSON.stringify(pack.vocabulary),
          JSON.stringify(pack.quizQuestions),
          JSON.stringify(pack.writingPack),
        ],
      )
    ).rows[0]!;
  });
  return toDetail(row, []);
}

export async function registerUserDocsRoutes(
  app: FastifyInstance,
  db: Database,
  secret: string,
) {
  app.get("/v1/user-docs", async (request) => {
    const principal = principalOf(request, secret);
    const rows = (
      await runRead<{
        id: string;
        title: string;
        source_format: UserDocFormat;
        source_filename: string | null;
        language: UserDocLanguage;
        char_count: number;
        section_count: number;
        vocab_count: number;
        quiz_count: number;
        attempt_count: number;
        created_at: Date;
        updated_at: Date;
      }>(
        db,
        `SELECT d.id, d.title, d.source_format, d.source_filename, d.language, d.char_count,
                jsonb_array_length(d.sections) AS section_count,
                jsonb_array_length(d.vocabulary) AS vocab_count,
                jsonb_array_length(d.quiz_questions) AS quiz_count,
                (SELECT count(*)::int FROM user_study_doc_attempts a WHERE a.doc_id=d.id AND a.user_id=d.user_id) AS attempt_count,
                d.created_at, d.updated_at
         FROM user_study_documents d
         WHERE d.user_id=$1
         ORDER BY d.created_at DESC, d.id DESC
         LIMIT 50`,
        [principal.userId],
      )
    ).rows;
    const data: UserDocSummary[] = rows.map((r) => ({
      id: r.id,
      title: r.title,
      sourceFormat: r.source_format,
      sourceFilename: r.source_filename,
      language: r.language,
      charCount: r.char_count,
      sectionCount: r.section_count,
      vocabCount: r.vocab_count,
      quizCount: r.quiz_count,
      attemptCount: r.attempt_count,
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    }));
    return { data };
  });

  app.post<{ Body: { title?: string; text: string; language?: UserDocLanguageInput } }>(
    "/v1/user-docs",
    {
      schema: {
        body: objectSchema(
          {
            title: { type: "string", maxLength: 120 },
            text: { type: "string", minLength: 1, maxLength: USER_DOC_MAX_CHARS },
            language: { type: "string", enum: ["en", "zh", "auto"] },
          },
          ["text"],
        ),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      const cleaned = sanitizeStudyText(request.body.text);
      if (cleaned.replace(/\s+/g, "").length === 0) {
        throw new AppError(422, "DOCUMENT_NO_EXTRACTABLE_TEXT", "No extractable text found in document.");
      }
      const doc = await persistDocument(db, principal.userId, {
        title: request.body.title ?? "",
        sourceFormat: "paste",
        sourceFilename: null,
        text: cleaned,
        languageHint: request.body.language ?? "auto",
      });
      return reply.status(201).send({ data: doc });
    },
  );

  await app.register(async (app) => {
    app.addContentTypeParser(
      "application/octet-stream",
      { parseAs: "buffer", bodyLimit: USER_DOC_MAX_BYTES },
      (request, body, done) => {
        if (!Buffer.isBuffer(body)) {
          done(new AppError(400, "INVALID_DOCUMENT_FORMAT", "Binary payload required."));
          return;
        }
        rawUploads.set(request, body);
        done(null, undefined);
      },
    );
    app.post(
      "/v1/user-docs/upload",
      { bodyLimit: USER_DOC_MAX_BYTES },
      async (request, reply) => {
        const principal = principalOf(request, secret);
        const bytes = rawUploads.get(request);
        try {
          if (!bytes) {
            throw new AppError(400, "INVALID_DOCUMENT_FORMAT", "Binary payload required.");
          }
          const filename = safeHeaderString(request.headers["x-doc-filename"], 180);
          if (!filename) {
            throw new AppError(400, "INVALID_DOCUMENT_FORMAT", "Missing document filename header.");
          }
          const title = safeHeaderString(request.headers["x-doc-title"], 120);
          const languageHint = parseLanguageHeader(request.headers["x-doc-language"]);
          const extracted = await extractUserDocumentText(bytes, filename);
          const doc = await persistDocument(db, principal.userId, {
            title,
            sourceFormat: extracted.format,
            sourceFilename: filename,
            text: extracted.text,
            languageHint,
          });
          return reply.status(201).send({ data: doc });
        } finally {
          rawUploads.delete(request);
        }
      },
    );
  });

  app.get<{ Params: { id: string } }>(
    "/v1/user-docs/:id",
    {
      schema: {
        params: objectSchema({ id: { type: "string", format: "uuid" } }),
      },
    },
    async (request) => {
      const principal = principalOf(request, secret);
      const docRow = (
        await runRead<{
          id: string;
          title: string;
          source_format: UserDocFormat;
          source_filename: string | null;
          language: UserDocLanguage;
          char_count: number;
          sections: UserDocReadingSection[];
          vocabulary: UserDocVocabItem[];
          quiz_questions: UserDocQuizQuestionStored[];
          writing_pack: UserDocWritingPack;
          created_at: Date;
          updated_at: Date;
        }>(
          db,
          `SELECT id, title, source_format, source_filename, language, char_count,
                  sections, vocabulary, quiz_questions, writing_pack, created_at, updated_at
           FROM user_study_documents
           WHERE id=$1 AND user_id=$2`,
          [request.params.id, principal.userId],
        )
      ).rows[0];
      if (!docRow) throw new AppError(404, "USER_DOC_NOT_FOUND", "Study document not found.");
      const attemptRows = (
        await runRead<{
          id: string;
          kind: UserDocAttemptKind;
          score: number;
          created_at: Date;
        }>(
          db,
          `SELECT id, kind, score, created_at
           FROM user_study_doc_attempts
           WHERE doc_id=$1 AND user_id=$2
           ORDER BY created_at DESC
           LIMIT 30`,
          [request.params.id, principal.userId],
        )
      ).rows;
      const attempts: UserDocAttemptSummary[] = attemptRows.map((a) => ({
        id: a.id,
        kind: a.kind,
        score: a.score,
        createdAt: new Date(a.created_at).toISOString(),
      }));
      return { data: toDetail(docRow, attempts) };
    },
  );

  app.post<{ Params: { id: string }; Body: { answers: Record<string, string | number> } }>(
    "/v1/user-docs/:id/quiz-submit",
    {
      schema: {
        params: objectSchema({ id: { type: "string", format: "uuid" } }),
        body: objectSchema(
          {
            answers: { type: "object", maxProperties: 40, additionalProperties: true },
          },
          ["answers"],
        ),
      },
    },
    async (request) => {
      const principal = principalOf(request, secret);
      const docRow = (
        await runRead<{ id: string; quiz_questions: UserDocQuizQuestionStored[] }>(
          db,
          "SELECT id, quiz_questions FROM user_study_documents WHERE id=$1 AND user_id=$2",
          [request.params.id, principal.userId],
        )
      ).rows[0];
      if (!docRow) throw new AppError(404, "USER_DOC_NOT_FOUND", "Study document not found.");
      const sanitizedAnswers: Record<string, string | number> = {};
      for (const [k, v] of Object.entries(request.body.answers)) {
        if (typeof v === "string" || typeof v === "number") {
          sanitizedAnswers[k.slice(0, 32)] = typeof v === "string" ? v.slice(0, 200) : v;
        }
      }
      const graded = gradeQuizSubmission(docRow.quiz_questions, sanitizedAnswers);
      const attemptId = randomUUID();
      await recordBoundedAttempt(
        db,
        attemptId,
        docRow.id,
        principal.userId,
        "quiz",
        graded.score,
        { answers: sanitizedAnswers },
        { correct: graded.correct, total: graded.total },
      );
      return { data: { attemptId, ...graded } };
    },
  );

  app.post<{
    Params: { id: string };
    Body: { kind: "dictation" | "summary"; promptId?: string; text: string };
  }>(
    "/v1/user-docs/:id/writing-submit",
    {
      schema: {
        params: objectSchema({ id: { type: "string", format: "uuid" } }),
        body: objectSchema(
          {
            kind: { type: "string", enum: ["dictation", "summary"] },
            promptId: stringSchema(64),
            text: { type: "string", minLength: 1, maxLength: 4000 },
          },
          ["kind", "text"],
        ),
      },
    },
    async (request) => {
      const principal = principalOf(request, secret);
      const docRow = (
        await runRead<{ id: string; language: UserDocLanguage; writing_pack: UserDocWritingPack }>(
          db,
          "SELECT id, language, writing_pack FROM user_study_documents WHERE id=$1 AND user_id=$2",
          [request.params.id, principal.userId],
        )
      ).rows[0];
      if (!docRow) throw new AppError(404, "USER_DOC_NOT_FOUND", "Study document not found.");
      const graded = gradeWritingSubmission(docRow.writing_pack, docRow.language, request.body);
      const attemptId = randomUUID();
      await recordBoundedAttempt(
        db,
        attemptId,
        docRow.id,
        principal.userId,
        request.body.kind,
        graded.score,
        { promptId: request.body.promptId ?? null, length: request.body.text.length },
        graded,
      );
      return { data: { attemptId, kind: request.body.kind, ...graded } };
    },
  );

  app.post<{ Params: { id: string }; Body: { terms?: string[] } }>(
    "/v1/user-docs/:id/push-srs",
    {
      schema: {
        params: objectSchema({ id: { type: "string", format: "uuid" } }),
        body: objectSchema(
          {
            terms: { type: "array", maxItems: 30, items: stringSchema(120) },
          },
          [],
        ),
      },
    },
    async (request) => {
      const principal = principalOf(request, secret);
      const docRow = (
        await runRead<{ id: string; language: UserDocLanguage; vocabulary: UserDocVocabItem[] }>(
          db,
          "SELECT id, language, vocabulary FROM user_study_documents WHERE id=$1 AND user_id=$2",
          [request.params.id, principal.userId],
        )
      ).rows[0];
      if (!docRow) throw new AppError(404, "USER_DOC_NOT_FOUND", "Study document not found.");
      const filterTerms = request.body.terms && request.body.terms.length > 0
        ? new Set(request.body.terms.map((t) => t.trim().toLowerCase()))
        : null;
      const vocabList = Array.isArray(docRow.vocabulary) ? docRow.vocabulary : [];
      const selected = filterTerms
        ? vocabList.filter((v) => typeof v?.term === "string" && filterTerms.has(v.term.toLowerCase()))
        : vocabList.filter((v) => typeof v?.term === "string" && v.term.trim().length > 0);
      const result = await withTransaction(db, async (tx) => {
        const now = (await tx.query<{ now: Date }>("SELECT clock_timestamp() AS now")).rows[0]!.now;
        await tx.query(
          "INSERT INTO learning_srs_accounts(user_id) VALUES($1) ON CONFLICT DO NOTHING",
          [principal.userId],
        );
        let pushed = 0;
        let skipped = 0;
        const itemIds: string[] = [];
        for (const vocab of selected) {
          const term = vocab.term.trim();
          const itemId = hashJson(["user-doc", docRow.language, term.toLowerCase(), docRow.id]);
          const meaningText = (vocab.contextSentence ?? "").trim().slice(0, 280) || term;
          const card: SrsCard = {
            itemId,
            courseId: "user-doc",
            lessonId: docRow.id,
            lessonVersion: 1,
            language: docRow.language,
            term,
            ...(typeof vocab.pinyin === "string" && vocab.pinyin.trim() ? { pinyin: vocab.pinyin.trim() } : {}),
            meaning: { vi: meaningText, en: meaningText, zh: meaningText },
            intervalDays: 0,
            stability: 0,
            difficulty: 5,
            dueAt: now.toISOString(),
            reviewCount: 0,
            algorithm: "fsrs-lite-v1",
            state: "active",
            buriedUntil: null,
            lapseCount: 0,
            isLeech: false,
          };
          const inserted = await tx.query<{ item_id: string }>(
            `INSERT INTO learning_srs_cards(user_id,item_id,course_id,lesson_id,card,due_at,last_reviewed_at,state,buried_until,lapse_count)
             VALUES($1,$2,'user-doc',$3,$4,$5,$6,'active',NULL,0)
             ON CONFLICT(user_id,item_id) DO NOTHING
             RETURNING item_id`,
            [
              principal.userId,
              itemId,
              docRow.id,
              JSON.stringify(card),
              now.toISOString(),
              now.toISOString(),
            ],
          );
          if (inserted.rows.length > 0) pushed++;
          else skipped++;
          itemIds.push(itemId);
        }
        return { pushed, skipped, totalSelected: selected.length, itemIds };
      });
      return { data: result };
    },
  );

  app.delete<{ Params: { id: string } }>(
    "/v1/user-docs/:id",
    {
      schema: {
        params: objectSchema({ id: { type: "string", format: "uuid" } }),
      },
    },
    async (request) => {
      const principal = principalOf(request, secret);
      await withTransaction(db, async (tx) => {
        const deleted = await tx.query<{ id: string }>(
          "DELETE FROM user_study_documents WHERE id=$1 AND user_id=$2 RETURNING id",
          [request.params.id, principal.userId],
        );
        if (deleted.rows.length === 0) {
          throw new AppError(404, "USER_DOC_NOT_FOUND", "Study document not found.");
        }
        if (await hasMigration(tx, "learning-srs-001")) {
          await tx.query(
            "DELETE FROM learning_srs_cards WHERE user_id=$1 AND course_id='user-doc' AND lesson_id=$2",
            [principal.userId, request.params.id],
          );
        }
      });
      return { data: { deleted: true, id: request.params.id } };
    },
  );
}
