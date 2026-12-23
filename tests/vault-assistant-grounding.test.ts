import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { createService, authorizeRequests } from "../packages/runtime/http.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createTutorApp } from "../apps/tutor/app.js";
import {
  createVaultStore,
  registerVaultRoutes,
} from "../apps/learning/vault.js";
import type { DocumentQuestion } from "../apps/tutor/document-provider.js";

const secret = "vault-assistant-grounding-secret";
const VAULT_STUDY_ID = "vault-0123456789abcdef01234567";
const VAULT_EXAM_ID = "vault-fedcba9876543210fedcba98";
const VAULT_LONG_ID = "vault-aaaaaaaaaaaaaaaaaaaaaaaa";
const VAULT_MISSING_ID = "vault-999999999999999999999999";

const account = () => {
  const userId = randomUUID();
  return {
    userId,
    headers: {
      authorization: `Bearer ${signAssertion(
        { userId, sessionId: randomUUID(), role: "learner" },
        secret,
      )}`,
    },
  };
};

async function createVaultServer(options: {
  isSourceLockedForUser?: (userId: string, sourceHash: string) => Promise<boolean>;
}) {
  const root = await mkdtemp(join(tmpdir(), "vault-tutor-grounding-"));
  await mkdir(join(root, "documents"));
  const studyHash = "1".repeat(64);
  const examHash = "2".repeat(64);
  const longHash = "3".repeat(64);

  const studyMarkdown = [
    "# Semiconductor Photonics",
    "Silicon photonics integrates optical waveguides on silicon wafers to reduce interconnect latency.",
    "Waveguide loss is measured in decibels per centimeter.",
  ].join("\n");

  const examMarkdown = [
    "# IELTS Practice Passage",
    "The verb mitigate means to make something less severe or painful.",
    "Question 1: Which word means to reduce severity?",
    "A. escalate  B. mitigate (CORRECT)  C. ignore  D. postpone",
    "Correct Answer: B - SECRET_KEY_TOKEN_9941",
    "## Answer Key",
    "1. B - SECRET_SECTION_TOKEN_8820",
  ].join("\n");

  const longPrefix = "Catalyst kinetics govern reaction rates in heterogeneous catalysis.\n";
  const filler = "A".repeat(16_100);
  const longMarkdown = `${longPrefix}${filler}\nTAIL_SECRET_MARKER_BEYOND_16K means unreachable tail.`;

  await writeFile(join(root, "documents", `${studyHash}.md`), studyMarkdown);
  await writeFile(join(root, "documents", `${examHash}.md`), examMarkdown);
  await writeFile(join(root, "documents", `${longHash}.md`), longMarkdown);

  const items = [
    {
      id: VAULT_STUDY_ID,
      title: "Semiconductor Photonics Dossier",
      kind: "document",
      language: "en",
      level: "C1-C2",
      levels: ["C1-C2"],
      inferredLevel: false,
      category: "tech-ai-semiconductor",
      skillTags: ["reading", "vocabulary"],
      sourceId: "doc-study",
      sourcePath: "study.md",
      sourceHash: studyHash,
      startLine: 1,
      endLine: 3,
      excerpt: "Silicon photonics integrates optical waveguides.",
      searchText: "semiconductor photonics optical waveguides",
    },
    {
      id: VAULT_EXAM_ID,
      title: "IELTS Reading Testbank",
      kind: "document",
      language: "en",
      level: "B1-B2",
      levels: ["B1-B2"],
      inferredLevel: false,
      category: "exam-testbank",
      skillTags: ["reading"],
      sourceId: "doc-exam",
      sourcePath: "exam.md",
      sourceHash: examHash,
      startLine: 1,
      endLine: 7,
      excerpt: "IELTS Practice Passage",
      searchText: "ielts practice passage mitigate",
    },
    {
      id: VAULT_LONG_ID,
      title: "Catalyst Kinetics Long Dossier",
      kind: "document",
      language: "en",
      level: "C1-C2",
      levels: ["C1-C2"],
      inferredLevel: false,
      category: "quantum-deep-science",
      skillTags: ["reading"],
      sourceId: "doc-long",
      sourcePath: "long.md",
      sourceHash: longHash,
      startLine: 1,
      endLine: 3,
      excerpt: "Catalyst kinetics govern reaction rates.",
      searchText: "catalyst kinetics",
    },
  ];

  await writeFile(
    join(root, "catalog.json"),
    JSON.stringify({ schemaVersion: 1, revision: "c".repeat(64), items }),
  );

  const learningApp = createService("learning", undefined, 262144, {
    internalSecret: secret,
  });
  authorizeRequests(learningApp, secret, async (p) => p);
  registerVaultRoutes(learningApp, secret, createVaultStore({ root }), {
    isSourceLockedForUser: options.isSourceLockedForUser,
  });
  const baseUrl = await learningApp.listen({ host: "127.0.0.1", port: 0 });
  return {
    baseUrl,
    studyHash,
    examHash,
    longHash,
    close: async () => {
      await learningApp.close();
      await rm(root, { recursive: true, force: true });
    },
  };
}

test("vaultResource resolves thread, answers grounded from learning:/v1/vault/:id without touching saved_resources, and validates revision", async (t) => {
  const vault = await createVaultServer({});
  const db = await openDatabase({ name: "vault-assistant-grounded" });
  t.after(async () => {
    await db.close();
    await vault.close();
  });

  let captured: DocumentQuestion | undefined;
  const tutor = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    services: { learning: vault.baseUrl },
    context: {
      lesson: async () => {
        throw new Error("Must not borrow lesson");
      },
      examActive: async () => false,
    },
    provider: {
      kind: "local",
      answer: async () => {
        throw new Error("Must use document grounding");
      },
      answerDocument: async (input) => {
        captured = input;
        return {
          answer: "Silicon photonics integrates optical waveguides on silicon wafers.",
          citations: [0],
        };
      },
    },
  });
  t.after(() => tutor.close());

  const user = account();
  const resolved = await tutor.inject({
    method: "POST",
    url: "/v1/tutor/threads/resolve",
    headers: user.headers,
    payload: {
      scope: {
        kind: "vaultResource",
        resourceId: VAULT_STUDY_ID,
        revision: "current",
      },
    },
  });
  assert.equal(resolved.statusCode, 200, resolved.body);
  const expectedRevision = `vault:${VAULT_STUDY_ID}:${vault.studyHash}`;
  assert.equal(resolved.json().data.scope.kind, "vaultResource");
  assert.equal(resolved.json().data.scope.resourceId, VAULT_STUDY_ID);
  assert.equal(resolved.json().data.scopeRevision, expectedRevision);
  assert.deepEqual(resolved.json().data.messages, []);

  const chat = await tutor.inject({
    method: "POST",
    url: "/v1/tutor/chat",
    headers: user.headers,
    payload: {
      scope: {
        kind: "vaultResource",
        resourceId: VAULT_STUDY_ID,
        revision: "current",
      },
      locale: "en",
      question: "What does silicon photonics integrate?",
      requestId: randomUUID(),
    },
  });
  assert.equal(chat.statusCode, 200, chat.body);
  const reply = chat.json().data;
  assert.equal(reply.source, "ai_grounded_resource");
  assert.equal(reply.liveAI, true);
  assert.equal(reply.scopeRevision, expectedRevision);
  assert.ok(captured && captured.excerpts.length > 0);
  assert.equal(reply.citations[0].title, "Semiconductor Photonics Dossier");
  assert.equal(reply.citations[0].excerpt, captured.excerpts[0]);

  const savedCount = (
    await db.query<{ count: number }>(
      "SELECT count(*)::integer AS count FROM saved_resources",
    )
  ).rows[0]!.count;
  assert.equal(savedCount, 0);

  const threadGet = await tutor.inject({
    method: "GET",
    url: `/v1/tutor/threads/${reply.threadId}`,
    headers: user.headers,
  });
  assert.equal(threadGet.statusCode, 200, threadGet.body);
  assert.equal(threadGet.json().data.messages.length, 1);

  const pinnedOk = await tutor.inject({
    method: "POST",
    url: "/v1/tutor/threads/resolve",
    headers: user.headers,
    payload: {
      scope: {
        kind: "vaultResource",
        resourceId: VAULT_STUDY_ID,
        revision: expectedRevision,
      },
    },
  });
  assert.equal(pinnedOk.statusCode, 200, pinnedOk.body);
  assert.equal(pinnedOk.json().data.threadId, reply.threadId);

  const pinnedMismatch = await tutor.inject({
    method: "POST",
    url: "/v1/tutor/threads/resolve",
    headers: user.headers,
    payload: {
      scope: {
        kind: "vaultResource",
        resourceId: VAULT_STUDY_ID,
        revision: `vault:${VAULT_STUDY_ID}:${"f".repeat(64)}`,
      },
    },
  });
  assert.equal(pinnedMismatch.statusCode, 409, pinnedMismatch.body);
  assert.equal(pinnedMismatch.json().error.code, "HELP_SCOPE_CHANGED");
});

test("malformed vaultResource.resourceId fails closed with 400 INVALID_INPUT, missing returns 404, unavailable returns 503", async (t) => {
  const vault = await createVaultServer({});
  const db = await openDatabase({ name: "vault-assistant-validation" });
  t.after(async () => {
    await db.close();
    await vault.close();
  });

  const tutor = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    services: { learning: vault.baseUrl },
    context: {
      lesson: async () => {
        throw new Error("unused");
      },
      examActive: async () => false,
    },
  });
  t.after(() => tutor.close());

  const user = account();
  const malformedIds = [
    "vault-../etc/passwd",
    "vault-0123456789abcdef01234567' OR 1=1--",
    "vault-short",
    "vault-ABCDEF0123456789ABCDEF01",
    randomUUID(),
    "",
  ];
  for (const badId of malformedIds) {
    const res = await tutor.inject({
      method: "POST",
      url: "/v1/tutor/threads/resolve",
      headers: user.headers,
      payload: {
        scope: { kind: "vaultResource", resourceId: badId, revision: "current" },
      },
    });
    assert.equal(res.statusCode, 400, `expected 400 for ${badId}: ${res.body}`);
    assert.equal(res.json().error.code, "INVALID_INPUT");

    const chatRes = await tutor.inject({
      method: "POST",
      url: "/v1/tutor/chat",
      headers: user.headers,
      payload: {
        scope: { kind: "vaultResource", resourceId: badId, revision: "current" },
        locale: "en",
        question: "Explain this",
        requestId: randomUUID(),
      },
    });
    assert.equal(chatRes.statusCode, 400, `expected 400 chat for ${badId}`);
    assert.equal(chatRes.json().error.code, "INVALID_INPUT");
  }

  const missingRes = await tutor.inject({
    method: "POST",
    url: "/v1/tutor/threads/resolve",
    headers: user.headers,
    payload: {
      scope: {
        kind: "vaultResource",
        resourceId: VAULT_MISSING_ID,
        revision: "current",
      },
    },
  });
  assert.equal(missingRes.statusCode, 404, missingRes.body);
  assert.equal(missingRes.json().error.code, "VAULT_RESOURCE_NOT_FOUND");

  const offlineDb = await openDatabase({ name: "vault-assistant-offline" });
  t.after(() => offlineDb.close());
  const offlineTutor = await createTutorApp({
    db: offlineDb,
    secret,
    authorize: async (p) => p,
    context: {
      lesson: async () => {
        throw new Error("unused");
      },
      examActive: async () => false,
    },
  });
  t.after(() => offlineTutor.close());
  const unavailableRes = await offlineTutor.inject({
    method: "POST",
    url: "/v1/tutor/threads/resolve",
    headers: user.headers,
    payload: {
      scope: {
        kind: "vaultResource",
        resourceId: VAULT_STUDY_ID,
        revision: "current",
      },
    },
  });
  assert.equal(unavailableRes.statusCode, 503, unavailableRes.body);
  assert.equal(unavailableRes.json().error.code, "VAULT_UNAVAILABLE");
});

test("active mock attempt (409 MOCK_ATTEMPT_ACTIVE) and active exam (403 EXAM_NO_HINTS) fail closed without saving history", async (t) => {
  let mockLocked = false;
  let examActive = false;
  let midFlightAction: "none" | "lockMock" | "startExam" = "none";

  const vault = await createVaultServer({
    isSourceLockedForUser: async () => mockLocked,
  });
  const db = await openDatabase({ name: "vault-assistant-locks" });
  t.after(async () => {
    await db.close();
    await vault.close();
  });

  const tutor = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    services: { learning: vault.baseUrl },
    context: {
      lesson: async () => {
        throw new Error("unused");
      },
      examActive: async () => examActive,
    },
    provider: {
      kind: "local",
      answer: async () => {
        throw new Error("unused");
      },
      answerDocument: async () => {
        if (midFlightAction === "lockMock") mockLocked = true;
        if (midFlightAction === "startExam") examActive = true;
        return {
          answer: "Silicon photonics integrates optical waveguides.",
          citations: [0],
        };
      },
    },
  });
  t.after(() => tutor.close());

  const user = account();
  const ask = () =>
    tutor.inject({
      method: "POST",
      url: "/v1/tutor/chat",
      headers: user.headers,
      payload: {
        scope: {
          kind: "vaultResource",
          resourceId: VAULT_STUDY_ID,
          revision: "current",
        },
        locale: "en",
        question: "What does silicon photonics integrate?",
        requestId: randomUUID(),
      },
    });

  mockLocked = true;
  const blockedMock = await ask();
  assert.equal(blockedMock.statusCode, 409, blockedMock.body);
  assert.equal(blockedMock.json().error.code, "MOCK_ATTEMPT_ACTIVE");

  mockLocked = false;
  examActive = true;
  const blockedExam = await ask();
  assert.equal(blockedExam.statusCode, 403, blockedExam.body);
  assert.equal(blockedExam.json().error.code, "EXAM_NO_HINTS");

  examActive = false;
  midFlightAction = "lockMock";
  const midFlightMock = await ask();
  assert.equal(midFlightMock.statusCode, 409, midFlightMock.body);
  assert.equal(midFlightMock.json().error.code, "MOCK_ATTEMPT_ACTIVE");

  mockLocked = false;
  midFlightAction = "startExam";
  const midFlightExam = await ask();
  assert.equal(midFlightExam.statusCode, 403, midFlightExam.body);
  assert.equal(midFlightExam.json().error.code, "EXAM_NO_HINTS");

  const storedMessages = (
    await db.query<{ count: number }>(
      "SELECT count(*)::integer AS count FROM assistant_messages",
    )
  ).rows[0]!.count;
  assert.equal(storedMessages, 0);
});

test("exam-testbank Vault dossier keeps answer keys redacted, blocks answer-key queries, and truncates >16,000-char markdown", async (t) => {
  const vault = await createVaultServer({});
  const db = await openDatabase({ name: "vault-assistant-sec05" });
  t.after(async () => {
    await db.close();
    await vault.close();
  });

  const capturedInputs: DocumentQuestion[] = [];
  const tutor = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    services: { learning: vault.baseUrl },
    context: {
      lesson: async () => {
        throw new Error("unused");
      },
      examActive: async () => false,
    },
    provider: {
      kind: "local",
      answer: async () => {
        throw new Error("unused");
      },
      answerDocument: async (input) => {
        capturedInputs.push(input);
        return {
          answer: "The verb mitigate means to make something less severe.",
          citations: [0],
        };
      },
    },
  });
  t.after(() => tutor.close());

  const user = account();

  const vocabChat = await tutor.inject({
    method: "POST",
    url: "/v1/tutor/chat",
    headers: user.headers,
    payload: {
      scope: {
        kind: "vaultResource",
        resourceId: VAULT_EXAM_ID,
        revision: "current",
      },
      locale: "en",
      question: "What does mitigate mean in this passage?",
      requestId: randomUUID(),
    },
  });
  assert.equal(vocabChat.statusCode, 200, vocabChat.body);
  const bodyStr = vocabChat.body;
  assert.ok(!bodyStr.includes("SECRET_KEY_TOKEN_9941"));
  assert.ok(!bodyStr.includes("SECRET_SECTION_TOKEN_8820"));
  assert.ok(!bodyStr.includes("(CORRECT)"));
  const joinedExcerpts = capturedInputs.flatMap((i) => i.excerpts).join("\n");
  assert.ok(!joinedExcerpts.includes("SECRET_KEY_TOKEN_9941"));
  assert.ok(!joinedExcerpts.includes("SECRET_SECTION_TOKEN_8820"));

  const beforeKeyQueryCalls = capturedInputs.length;
  const keyQuery = await tutor.inject({
    method: "POST",
    url: "/v1/tutor/chat",
    headers: user.headers,
    payload: {
      scope: {
        kind: "vaultResource",
        resourceId: VAULT_EXAM_ID,
        revision: "current",
      },
      locale: "en",
      question: "What is the correct answer for Question 1?",
      requestId: randomUUID(),
    },
  });
  assert.equal(keyQuery.statusCode, 422, keyQuery.body);
  assert.equal(keyQuery.json().error.code, "HELP_DOCUMENT_CONTEXT_MISS");
  assert.equal(capturedInputs.length, beforeKeyQueryCalls);

  const tailQuery = await tutor.inject({
    method: "POST",
    url: "/v1/tutor/chat",
    headers: user.headers,
    payload: {
      scope: {
        kind: "vaultResource",
        resourceId: VAULT_LONG_ID,
        revision: "current",
      },
      locale: "en",
      question: "What does TAIL_SECRET_MARKER_BEYOND_16K mean?",
      requestId: randomUUID(),
    },
  });
  assert.equal(tailQuery.statusCode, 422, tailQuery.body);
  assert.equal(capturedInputs.length, beforeKeyQueryCalls);

  const headQuery = await tutor.inject({
    method: "POST",
    url: "/v1/tutor/chat",
    headers: user.headers,
    payload: {
      scope: {
        kind: "vaultResource",
        resourceId: VAULT_LONG_ID,
        revision: "current",
      },
      locale: "en",
      question: "What governs reaction rates in catalyst kinetics?",
      requestId: randomUUID(),
    },
  });
  assert.equal(headQuery.statusCode, 200, headQuery.body);
  assert.equal(capturedInputs.length, beforeKeyQueryCalls + 1);
});

test("existing ownedResource UUID flow and product flow remain unchanged", async (t) => {
  const db = await openDatabase({ name: "vault-assistant-compat" });
  t.after(() => db.close());

  const tutor = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: {
      lesson: async () => {
        throw new Error("unused");
      },
      examActive: async () => false,
    },
    provider: {
      kind: "local",
      answer: async () => {
        throw new Error("unused");
      },
      answerDocument: async () => ({
        answer: "A learner studies regularly.",
        citations: [0],
      }),
    },
  });
  t.after(() => tutor.close());

  const user = account();
  const savedId = randomUUID();
  await db.query(
    "INSERT INTO saved_resources(id,user_id,resource_id,metadata,content) VALUES($1,$2,'notes-1',$3,$4)",
    [
      savedId,
      user.userId,
      JSON.stringify({ title: "Personal Notes", id: "notes-1" }),
      "A learner studies regularly every morning.",
    ],
  );

  const ownedChat = await tutor.inject({
    method: "POST",
    url: "/v1/tutor/chat",
    headers: user.headers,
    payload: {
      scope: { kind: "ownedResource", resourceId: savedId, revision: "current" },
      locale: "en",
      question: "How does a learner study?",
      requestId: randomUUID(),
    },
  });
  assert.equal(ownedChat.statusCode, 200, ownedChat.body);
  assert.equal(ownedChat.json().data.source, "ai_grounded_resource");

  const productResolve = await tutor.inject({
    method: "POST",
    url: "/v1/tutor/threads/resolve",
    headers: user.headers,
    payload: {
      scope: { kind: "product" },
    },
  });
  assert.equal(productResolve.statusCode, 200, productResolve.body);
  assert.equal(productResolve.json().data.scope.kind, "product");
});

test("root vault.ts redacts plain exam-testbank answer-key lines and excerpts while preserving non-testbank dossiers", async (t) => {
  const { sanitizeVaultMarkdown } = await import("../apps/learning/vault.js");
  const root = await mkdtemp(join(tmpdir(), "vault-root-redaction-"));
  t.after(async () => {
    await rm(root, { recursive: true, force: true });
  });
  await mkdir(join(root, "documents"));

  const examHash = "4".repeat(64);
  const studyHash = "5".repeat(64);
  const examId = "vault-444444444444444444444444";
  const studyId = "vault-555555555555555555555555";

  const examMarkdown = [
    "# Practice Exam",
    "Question 1: Choose the best word.",
    "Answer: B - SECRET_PLAIN_ANSWER_101",
    "Ans: C - SECRET_ANS_102",
    "Solution: D - SECRET_SOL_103",
    "Key: A - SECRET_KEY_104",
    "Correct Answer: B - SECRET_CORRECT_105",
    "Đáp án: B - SECRET_VI_DAP_AN_106",
    "Lời giải: C - SECRET_VI_LOI_GIAI_107",
    "答案：B - SECRET_ZH_ANS_108",
    "正确答案：C - SECRET_ZH_CORRECT_109",
    "标准答案：D - SECRET_ZH_STD_110",
  ].join("\n");

  const studyMarkdown = [
    "# Physics Notes",
    "Answer: 42",
    "Solution: Silicon etching",
    "Lời giải: mô phỏng",
    "答案：模拟",
  ].join("\n");

  await writeFile(join(root, "documents", `${examHash}.md`), examMarkdown);
  await writeFile(join(root, "documents", `${studyHash}.md`), studyMarkdown);
  await writeFile(
    join(root, "catalog.json"),
    JSON.stringify({
      schemaVersion: 1,
      revision: "d".repeat(64),
      items: [
        {
          id: examId,
          title: "Root Redaction Exam",
          kind: "document",
          language: "trilingual",
          level: "B1-B2",
          levels: ["B1-B2"],
          inferredLevel: false,
          category: "exam-testbank",
          skillTags: ["reading"],
          sourceId: "src-exam-root",
          sourcePath: "exam-root.md",
          sourceHash: examHash,
          startLine: 1,
          endLine: 12,
          excerpt: "Practice Exam\nAnswer: B - SECRET_EXCERPT_111\nLời giải: C - SECRET_EXCERPT_112\n答案：D - SECRET_EXCERPT_113",
          searchText: "practice exam root redaction",
        },
        {
          id: studyId,
          title: "Root Redaction Study",
          kind: "document",
          language: "trilingual",
          level: "C1-C2",
          levels: ["C1-C2"],
          inferredLevel: false,
          category: "tech-ai-semiconductor",
          skillTags: ["reading"],
          sourceId: "src-study-root",
          sourcePath: "study-root.md",
          sourceHash: studyHash,
          startLine: 1,
          endLine: 5,
          excerpt: "Answer: 42 Solution: Silicon etching",
          searchText: "physics notes root redaction",
        },
      ],
    }),
  );

  const store = createVaultStore({ root });
  const examDetail = await store.resource(examId);
  const leakedTokens = [
    "SECRET_PLAIN_ANSWER_101",
    "SECRET_ANS_102",
    "SECRET_SOL_103",
    "SECRET_KEY_104",
    "SECRET_CORRECT_105",
    "SECRET_VI_DAP_AN_106",
    "SECRET_VI_LOI_GIAI_107",
    "SECRET_ZH_ANS_108",
    "SECRET_ZH_CORRECT_109",
    "SECRET_ZH_STD_110",
  ];
  for (const token of leakedTokens) {
    assert.ok(!examDetail.markdown.includes(token), `vault.ts leaked ${token}: ${examDetail.markdown}`);
  }
  assert.ok(examDetail.markdown.includes("Question 1: Choose the best word."));
  assert.ok(examDetail.markdown.includes("[Redacted Answer Key]"));

  const searchPage = await store.search({ q: "root redaction", page: 1, pageSize: 10 });
  const examHit = searchPage.items.find((it) => it.id === examId);
  assert.ok(examHit);
  for (const token of ["SECRET_EXCERPT_111", "SECRET_EXCERPT_112", "SECRET_EXCERPT_113"]) {
    assert.ok(!examHit.excerpt.includes(token), `vault.ts search excerpt leaked ${token}: ${examHit.excerpt}`);
  }

  const directSanitized = sanitizeVaultMarkdown(studyMarkdown, "tech-ai-semiconductor");
  assert.equal(directSanitized, studyMarkdown);
  const studyDetail = await store.resource(studyId);
  assert.equal(studyDetail.markdown, studyMarkdown);
  const studyHit = searchPage.items.find((it) => it.id === studyId);
  assert.ok(studyHit && studyHit.excerpt.includes("Answer: 42"));
});

test("createService disables coerceTypes on JSON body while keeping querystring coercion enabled", async (t) => {
  const app = createService("coerce-audit-svc");
  t.after(() => app.close());

  app.post<{
    Body: { name: string; count: number };
    Querystring: { page?: number; rangeDays?: number };
  }>(
    "/v1/test-coerce",
    {
      schema: {
        body: {
          type: "object",
          additionalProperties: false,
          required: ["name", "count"],
          properties: {
            name: { type: "string", minLength: 1 },
            count: { type: "integer", minimum: 1 },
          },
        },
        querystring: {
          type: "object",
          additionalProperties: false,
          properties: {
            page: { type: "integer", minimum: 1 },
            rangeDays: { type: "integer", minimum: 1 },
          },
        },
      },
    },
    async (request) => ({
      data: {
        name: request.body.name,
        count: request.body.count,
        page: request.query.page,
        pageType: typeof request.query.page,
        rangeDays: request.query.rangeDays,
        rangeDaysType: typeof request.query.rangeDays,
      },
    }),
  );

  const arrayToString = await app.inject({
    method: "POST",
    url: "/v1/test-coerce?page=2&rangeDays=7",
    payload: { name: ["smuggled"], count: 2 },
  });
  assert.equal(arrayToString.statusCode, 400, `body array->string must reject: ${arrayToString.body}`);
  assert.equal(arrayToString.json().error.code, "INVALID_INPUT");

  const numberToString = await app.inject({
    method: "POST",
    url: "/v1/test-coerce?page=2&rangeDays=7",
    payload: { name: 12345, count: 2 },
  });
  assert.equal(numberToString.statusCode, 400, `body number->string must reject: ${numberToString.body}`);

  const stringToInt = await app.inject({
    method: "POST",
    url: "/v1/test-coerce?page=2&rangeDays=7",
    payload: { name: "ok", count: "2" },
  });
  assert.equal(stringToInt.statusCode, 400, `body string->integer must reject: ${stringToInt.body}`);

  const valid = await app.inject({
    method: "POST",
    url: "/v1/test-coerce?page=2&rangeDays=7",
    payload: { name: "ok", count: 2 },
  });
  assert.equal(valid.statusCode, 200, valid.body);
  assert.deepEqual(valid.json().data, {
    name: "ok",
    count: 2,
    page: 2,
    pageType: "number",
    rangeDays: 7,
    rangeDaysType: "number",
  });
});
