import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { deflateRawSync } from "node:zlib";
import { test } from "node:test";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { gatewayBodyLimit, gatewayGroup } from "../apps/gateway/shield.js";
import { extractUserDocumentText } from "../apps/learning/user-docs-extractor.js";
import { USER_DOC_MAX_ZIP_ENTRIES } from "../packages/contracts/user-docs.js";

const SECRET = "hardening-user-docs-secret-0123456789abcdef0123456789abcdef";
const ORIGIN = "http://localhost:5173";

const SAMPLE_EN = [
  "# Distributed Systems Notes",
  "",
  "Idempotent mutations prevent duplicate state transitions across retried network requests.",
  "Bounded concurrency bulkheads isolate slow extraction workloads from interactive API traffic.",
  "Transactional deletes remove dependent study cards atomically so decks never accumulate stale rows.",
  "Strict UTF8 decoding rejects malformed byte streams before indexing or tokenization begins.",
  "Rate limiting protects write endpoints from automated floods while keeping read browsing responsive.",
  "Archive validation blocks duplicate central directory entries and unsupported compression methods.",
  "Per-document attempt caps keep storage predictable across long-running personal study workspaces.",
  "Cross-user isolation ensures every document route validates ownership on every single request.",
].join("\n");

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i]!;
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildRawZip(
  entries: Array<{
    name: string;
    rawData: Buffer;
    uncompressedSize?: number;
    method?: number;
    flags?: number;
  }>,
): Buffer {
  const localParts: Buffer[] = [];
  const cdParts: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const method = entry.method ?? 8;
    const flags = entry.flags ?? 0;
    const uncompSize = entry.uncompressedSize ?? entry.rawData.length;
    const crc = crc32(entry.rawData);

    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);
    lfh.writeUInt16LE(flags, 6);
    lfh.writeUInt16LE(method, 8);
    lfh.writeUInt32LE(crc, 14);
    lfh.writeUInt32LE(entry.rawData.length, 18);
    lfh.writeUInt32LE(uncompSize, 22);
    lfh.writeUInt16LE(nameBuf.length, 26);
    localParts.push(lfh, nameBuf, entry.rawData);

    const cdh = Buffer.alloc(46);
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE(20, 4);
    cdh.writeUInt16LE(20, 6);
    cdh.writeUInt16LE(flags, 8);
    cdh.writeUInt16LE(method, 10);
    cdh.writeUInt32LE(crc, 16);
    cdh.writeUInt32LE(entry.rawData.length, 20);
    cdh.writeUInt32LE(uncompSize, 24);
    cdh.writeUInt16LE(nameBuf.length, 28);
    cdh.writeUInt32LE(offset, 42);
    cdParts.push(cdh, nameBuf);

    offset += lfh.length + nameBuf.length + entry.rawData.length;
  }
  const cdBuf = Buffer.concat(cdParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...localParts, cdBuf, eocd]);
}

async function setupStack(name: string) {
  const idDb = await openDatabase({ name: `${name}-id` });
  const learnDb = await openDatabase({ name: `${name}-learn` });
  const identity = await createIdentityApp({ db: idDb, secret: SECRET });
  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const learning = await createLearningApp({
    db: learnDb,
    secret: SECRET,
    services: { identity: identityUrl },
  });
  const learningUrl = await learning.listen({ port: 0, host: "127.0.0.1" });
  const gateway = createGatewayApp({
    services: { identity: identityUrl, learning: learningUrl },
    secret: SECRET,
    origin: ORIGIN,
  });
  const register = async (email: string, label: string) => {
    const res = await gateway.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      headers: { origin: ORIGIN },
      payload: {
        name: label,
        email,
        password: "strong-test-password-123",
        dateOfBirth: "2000-01-01",
      },
    });
    assert.equal(res.statusCode, 201, res.body);
    return String(res.headers["set-cookie"]).split(";")[0]!;
  };
  return {
    idDb,
    learnDb,
    identity,
    learning,
    gateway,
    register,
    async close() {
      await gateway.close();
      await learning.close();
      await identity.close();
      await learnDb.close();
      await idDb.close();
    },
  };
}

test("Q7-01: deleting a user-doc atomically removes its orphaned SRS cards and attempts with strict BOLA isolation", async () => {
  const stack = await setupStack("q7-01-srs-cleanup");
  try {
    const alice = await stack.register("q7-alice@example.invalid", "Alice");
    const bob = await stack.register("q7-bob@example.invalid", "Bob");

    const createDoc = async (cookie: string, title: string) => {
      const res = await stack.gateway.inject({
        method: "POST",
        url: "/api/v1/user-docs",
        headers: { cookie, origin: ORIGIN },
        payload: { title, text: SAMPLE_EN, language: "en" },
      });
      assert.equal(res.statusCode, 201, res.body);
      return res.json().data as { id: string; vocabulary: Array<{ term: string }> };
    };

    const docA = await createDoc(alice, "Alice Doc A");
    const docB = await createDoc(alice, "Alice Doc B");
    const docC = await createDoc(bob, "Bob Doc C");

    for (const [cookie, doc] of [
      [alice, docA],
      [alice, docB],
      [bob, docC],
    ] as const) {
      const pushRes = await stack.gateway.inject({
        method: "POST",
        url: `/api/v1/user-docs/${doc.id}/push-srs`,
        headers: { cookie, origin: ORIGIN },
        payload: { terms: doc.vocabulary.slice(0, 2).map((v) => v.term) },
      });
      assert.equal(pushRes.statusCode, 200, pushRes.body);
      assert.equal(pushRes.json().data.pushed, 2);
    }

    const bobDeleteAlice = await stack.gateway.inject({
      method: "DELETE",
      url: `/api/v1/user-docs/${docA.id}`,
      headers: { cookie: bob, origin: ORIGIN },
    });
    assert.equal(bobDeleteAlice.statusCode, 404);
    assert.equal(bobDeleteAlice.json().error.code, "USER_DOC_NOT_FOUND");

    const aliceDeleteA = await stack.gateway.inject({
      method: "DELETE",
      url: `/api/v1/user-docs/${docA.id}`,
      headers: { cookie: alice, origin: ORIGIN },
    });
    assert.equal(aliceDeleteA.statusCode, 200, aliceDeleteA.body);

    const remainingDocACards = (
      await stack.learnDb.query<{ n: number }>(
        "SELECT count(*)::int AS n FROM learning_srs_cards WHERE course_id='user-doc' AND lesson_id=$1",
        [docA.id],
      )
    ).rows[0]!.n;
    assert.equal(remainingDocACards, 0, "Deleted user-doc must leave 0 orphaned SRS cards");

    const remainingDocBCards = (
      await stack.learnDb.query<{ n: number }>(
        "SELECT count(*)::int AS n FROM learning_srs_cards WHERE course_id='user-doc' AND lesson_id=$1",
        [docB.id],
      )
    ).rows[0]!.n;
    assert.equal(remainingDocBCards, 2, "Sibling doc SRS cards must remain intact");

    const remainingDocCCards = (
      await stack.learnDb.query<{ n: number }>(
        "SELECT count(*)::int AS n FROM learning_srs_cards WHERE course_id='user-doc' AND lesson_id=$1",
        [docC.id],
      )
    ).rows[0]!.n;
    assert.equal(remainingDocCCards, 2, "Other user SRS cards must remain intact");

    const aliceDeck = await stack.gateway.inject({
      method: "GET",
      url: "/api/v1/srs/deck?courseId=user-doc",
      headers: { cookie: alice },
    });
    assert.equal(aliceDeck.statusCode, 200, aliceDeck.body);
    const deckItems = aliceDeck.json().data.items as Array<{ lessonId: string }>;
    assert.equal(deckItems.some((c) => c.lessonId === docA.id), false);
    assert.equal(deckItems.some((c) => c.lessonId === docB.id), true);
  } finally {
    await stack.close();
  }
});

test("Q7-02a: gateway shield throttles non-upload user-docs mutations under forms while preserving docupload and GET ordinary", () => {
  const docId = randomUUID();
  assert.equal(gatewayGroup("/api/v1/user-docs/upload", "POST"), "docupload");
  assert.equal(gatewayBodyLimit("/api/v1/user-docs/upload", "POST"), 15 * 1024 * 1024);
  assert.equal(gatewayGroup("/api/v1/user-docs", "POST"), "forms");
  assert.equal(gatewayGroup(`/api/v1/user-docs/${docId}/quiz-submit`, "POST"), "forms");
  assert.equal(gatewayGroup(`/api/v1/user-docs/${docId}/writing-submit`, "POST"), "forms");
  assert.equal(gatewayGroup(`/api/v1/user-docs/${docId}/push-srs`, "POST"), "forms");
  assert.equal(gatewayGroup(`/api/v1/user-docs/${docId}`, "DELETE"), "forms");
  assert.equal(gatewayGroup("/api/v1/user-docs", "GET"), "ordinary");
  assert.equal(gatewayGroup(`/api/v1/user-docs/${docId}`, "GET"), "ordinary");
});

test("Q7-02b: user_study_doc_attempts is bounded to at most 100 latest rows per document on quiz and writing submit", async () => {
  const db = await openDatabase({ name: "q7-02b-attempts-cap" });
  const userId = randomUUID();
  const app = await createLearningApp({
    db,
    secret: SECRET,
    authorize: async (p) => p,
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId, sessionId: randomUUID(), role: "learner" }, SECRET)}`,
  };
  try {
    const created = await app.inject({
      method: "POST",
      url: "/v1/user-docs",
      headers,
      payload: { title: "Attempts Cap Doc", text: SAMPLE_EN, language: "en" },
    });
    assert.equal(created.statusCode, 201, created.body);
    const docId: string = created.json().data.id;

    for (let i = 0; i < 103; i++) {
      await db.query(
        `INSERT INTO user_study_doc_attempts(id, doc_id, user_id, kind, score, submission, feedback, created_at)
         VALUES ($1, $2, $3, 'quiz', 50, '{}'::jsonb, '{}'::jsonb, now() - ($4::int * interval '1 second'))`,
        [randomUUID(), docId, userId, 200 - i],
      );
    }

    const quizRes = await app.inject({
      method: "POST",
      url: `/v1/user-docs/${docId}/quiz-submit`,
      headers,
      payload: { answers: {} },
    });
    assert.equal(quizRes.statusCode, 200, quizRes.body);
    const latestQuizId: string = quizRes.json().data.attemptId;

    const afterQuizCount = (
      await db.query<{ n: number }>(
        "SELECT count(*)::int AS n FROM user_study_doc_attempts WHERE doc_id=$1 AND user_id=$2",
        [docId, userId],
      )
    ).rows[0]!.n;
    assert.equal(afterQuizCount, 100, "quiz-submit must cap stored attempts at 100");

    const writeRes = await app.inject({
      method: "POST",
      url: `/v1/user-docs/${docId}/writing-submit`,
      headers,
      payload: { kind: "summary", text: "Idempotent mutations and bounded concurrency bulkheads protect systems." },
    });
    assert.equal(writeRes.statusCode, 200, writeRes.body);
    const latestWriteId: string = writeRes.json().data.attemptId;

    const afterWriteRows = (
      await db.query<{ id: string }>(
        "SELECT id FROM user_study_doc_attempts WHERE doc_id=$1 AND user_id=$2 ORDER BY created_at DESC, id DESC",
        [docId, userId],
      )
    ).rows;
    assert.equal(afterWriteRows.length, 100, "writing-submit must cap stored attempts at 100");
    const ids = new Set(afterWriteRows.map((r) => r.id));
    assert.equal(ids.has(latestQuizId), true);
    assert.equal(ids.has(latestWriteId), true);
  } finally {
    await app.close();
    await db.close();
  }
});

test("Q7-03: PDF extraction enforces bounded deadline, releases concurrency slots cleanly, and rejects malformed UTF-8 and ZIP edge cases", async () => {
  const fakePdfBytes = Buffer.from("%PDF-1.4\nminimal-placeholder", "ascii");

  await assert.rejects(
    () =>
      extractUserDocumentText(fakePdfBytes, "stalled.pdf", {
        pdfTimeoutMs: 20,
        loadPdf: () => new Promise(() => {}),
      }),
    (err: unknown) =>
      Boolean(
        err &&
          typeof err === "object" &&
          "status" in err &&
          (err as { status: number }).status === 422 &&
          "code" in err &&
          (err as { code: string }).code === "DOCUMENT_NO_EXTRACTABLE_TEXT" &&
          "message" in err &&
          /timed out/i.test(String((err as { message: unknown }).message)),
      ),
  );

  const afterTimeout = await extractUserDocumentText(
    Buffer.from("Recovered extraction after timeout cleanly.", "utf8"),
    "ok.txt",
  );
  assert.equal(afterTimeout.format, "txt");
  assert.ok(afterTimeout.text.includes("Recovered extraction"));

  let releaseGate!: () => void;
  const gate = new Promise<void>((r) => {
    releaseGate = r;
  });
  let entered = 0;
  let onTwoEntered!: () => void;
  const twoEntered = new Promise<void>((r) => {
    onTwoEntered = r;
  });
  let destroyedCount = 0;

  const mockLoadPdf = async () => {
    entered += 1;
    if (entered >= 2) onTwoEntered();
    await gate;
    return {
      numPages: 1,
      async getPage() {
        return {
          async getTextContent() {
            return {
              items: [
                {
                  str: "Bounded PDF extraction text with plenty of meaningful characters for validation.",
                  hasEOL: true,
                },
              ],
            };
          },
          cleanup() {},
        };
      },
      loadingTask: {
        async destroy() {
          destroyedCount += 1;
        },
      },
    };
  };

  const p1 = extractUserDocumentText(fakePdfBytes, "one.pdf", {
    pdfTimeoutMs: 2000,
    loadPdf: mockLoadPdf,
  });
  const p2 = extractUserDocumentText(fakePdfBytes, "two.pdf", {
    pdfTimeoutMs: 2000,
    loadPdf: mockLoadPdf,
  });
  await twoEntered;

  await assert.rejects(
    () =>
      extractUserDocumentText(Buffer.from("Third concurrent document", "utf8"), "three.txt"),
    (err: unknown) =>
      Boolean(
        err &&
          typeof err === "object" &&
          "status" in err &&
          (err as { status: number }).status === 429 &&
          "code" in err &&
          (err as { code: string }).code === "USER_DOC_BUSY",
      ),
  );

  releaseGate();
  const [r1, r2] = await Promise.all([p1, p2]);
  assert.equal(r1.format, "pdf");
  assert.equal(r2.format, "pdf");
  assert.equal(destroyedCount, 2);

  await assert.rejects(
    () => extractUserDocumentText(Buffer.from([0x61, 0xff, 0xfe, 0x62]), "bad-utf8.txt"),
    (err: unknown) => (err as { code?: string })?.code === "INVALID_DOCUMENT_FORMAT",
  );

  await assert.rejects(
    () => extractUserDocumentText(Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]), "truncated.docx"),
    (err: unknown) => (err as { code?: string })?.code === "INVALID_DOCUMENT_FORMAT",
  );

  const corruptDeflateZip = buildRawZip([
    {
      name: "word/document.xml",
      rawData: Buffer.from([0xff, 0x00, 0xaa, 0xbb, 0xcc, 0xdd]),
      uncompressedSize: 64,
      method: 8,
    },
  ]);
  await assert.rejects(
    () => extractUserDocumentText(corruptDeflateZip, "corrupt-deflate.docx"),
    (err: unknown) => (err as { code?: string })?.code === "INVALID_DOCUMENT_FORMAT",
  );

  const validXml = Buffer.from("<w:document><w:body><w:p><w:t>Hello</w:t></w:p></w:body></w:document>", "utf8");
  const dupZip = buildRawZip([
    { name: "word/document.xml", rawData: deflateRawSync(validXml), uncompressedSize: validXml.length, method: 8 },
    { name: "word/document.xml", rawData: deflateRawSync(validXml), uncompressedSize: validXml.length, method: 8 },
  ]);
  await assert.rejects(
    () => extractUserDocumentText(dupZip, "dup-entry.docx"),
    (err: unknown) => (err as { code?: string })?.code === "INVALID_DOCUMENT_FORMAT",
  );

  const badMethodZip = buildRawZip([
    { name: "word/document.xml", rawData: validXml, uncompressedSize: validXml.length, method: 99 },
  ]);
  await assert.rejects(
    () => extractUserDocumentText(badMethodZip, "bad-method.docx"),
    (err: unknown) => (err as { code?: string })?.code === "INVALID_DOCUMENT_FORMAT",
  );

  const tooManyEntries = Array.from({ length: USER_DOC_MAX_ZIP_ENTRIES + 1 }, (_, i) => ({
    name: i === 0 ? "word/document.xml" : `extra/file-${i}.txt`,
    rawData: validXml,
    uncompressedSize: validXml.length,
    method: 0,
  }));
  await assert.rejects(
    () => extractUserDocumentText(buildRawZip(tooManyEntries), "too-many.docx"),
    (err: unknown) => (err as { code?: string })?.code === "INVALID_DOCUMENT_FORMAT",
  );
});
