import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, stat, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createService } from "../packages/runtime/http.js";
import { signAssertion } from "../packages/runtime/security.js";
import {
  createVaultStore,
  registerVaultRoutes,
  sanitizeVaultMarkdown,
} from "../apps/learning/vault.js";

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

test("perf-vault: compact v4 disk cache round-trip, legacy fallback, and full multilingual search parity", async () => {
  const root = await mkdtemp(join(tmpdir(), "perf-vault-v4-"));
  const oldCacheEnv = process.env.POLYGLOT_VAULT_INDEX_CACHE;
  try {
    await mkdir(join(root, "documents"), { recursive: true });
    const rawItems = Array.from({ length: 240 }, (_, i) => {
      const lang = i % 4 === 0 ? "en" : i % 4 === 1 ? "zh" : i % 4 === 2 ? "vi" : "trilingual";
      const srcIdx = i % 40;
      const hash = sha256(`perf-vault-doc-${srcIdx}`);
      const isGrammar = i % 7 === 0;
      const isZhHello = i % 9 === 0;
      const isSemi = i % 11 === 0;
      const title = isZhHello
        ? `漢語問候與自我介紹 Unit ${i}`
        : isSemi
          ? `Semiconductor Lithography & Quantum Notes ${i}`
          : isGrammar
            ? `Programmers Grammar Essentials ${i}`
            : `Study Module ${i}`;
      const searchText = isZhHello
        ? `你好 自我介绍 问候 dialogue ni hao unit ${i}`
        : isSemi
          ? `semiconductor lithography wafer quantum physics notes ${i}`
          : isGrammar
            ? `programmers programming grammar syntax conditionals ${i}`
            : `general study practice vocabulary reading ${i}`;
      const level = lang === "zh" ? "HSK4-6" : lang === "vi" ? "VSTEP1-6" : "B1-B2";
      return {
        id: `vault-${sha256(`vault-item-${i}`).slice(0, 24)}`,
        title,
        kind: i % 2 === 0 ? ("document" as const) : ("section" as const),
        language: lang as "en" | "zh" | "vi" | "trilingual",
        level: level as "HSK4-6" | "VSTEP1-6" | "B1-B2",
        levels: [level as "HSK4-6" | "VSTEP1-6" | "B1-B2"],
        inferredLevel: false,
        category: (isSemi ? "tech-ai-semiconductor" : "core-communication") as
          | "tech-ai-semiconductor"
          | "core-communication",
        skillTags: (i % 2 === 0 ? ["reading", "grammar"] : ["vocabulary", "speaking"]) as (
          | "reading"
          | "grammar"
          | "vocabulary"
          | "speaking"
        )[],
        sourceId: `src-${srcIdx}`,
        sourcePath: `corpus/doc-${srcIdx}.md`,
        sourceHash: hash,
        startLine: 1,
        endLine: 40,
        excerpt: `Excerpt for module ${i}.`,
        searchText,
      };
    });

    await writeFile(
      join(root, "catalog.json"),
      JSON.stringify({ schemaVersion: 1, revision: sha256("perf-v4-rev"), items: rawItems }),
      "utf8",
    );

    await writeFile(
      join(root, ".vault-index-v2.json"),
      JSON.stringify({ formatVersion: 3, corrupt: true }),
      "utf8",
    );

    process.env.POLYGLOT_VAULT_INDEX_CACHE = "1";
    const builtStore = createVaultStore({ root });
    const queries = [
      { q: "grammar", pageSize: 20 },
      { q: "gram", pageSize: 20 },
      { q: "programmers", pageSize: 20 },
      { q: "semiconductor quantum", pageSize: 20 },
      { q: "語法", pageSize: 20 },
      { q: "你好", pageSize: 20 },
      { q: "ni3 hao3", pageSize: 20 },
      { q: "grammar", language: ["en" as const], skillTags: ["grammar" as const], pageSize: 20 },
      { q: "semiconductor", page: 2, pageSize: 5 },
      { pageSize: 10 },
    ];

    const builtResults = [];
    for (const q of queries) {
      builtResults.push(await builtStore.search(q));
    }

    const cachePath = join(root, ".vault-index-v2.json");
    assert.equal(existsSync(cachePath), true);
    const envelope = JSON.parse(await readFile(cachePath, "utf8")) as Record<string, unknown>;
    assert.equal(envelope.formatVersion, 4);
    assert.equal(envelope.payloadEncoding, "deflate-bin-v4");
    assert.equal(typeof envelope.payload, "string");

    const reloadedStore = createVaultStore({ root });
    for (let i = 0; i < queries.length; i++) {
      const reloaded = await reloadedStore.search(queries[i]!);
      assert.deepEqual(reloaded, builtResults[i]);
    }

    process.env.POLYGLOT_VAULT_INDEX_CACHE = "0";
    const uncachedStore = createVaultStore({ root });
    for (let i = 0; i < queries.length; i++) {
      const fresh = await uncachedStore.search(queries[i]!);
      assert.deepEqual(fresh, builtResults[i]);
    }
  } finally {
    if (oldCacheEnv === undefined) delete process.env.POLYGLOT_VAULT_INDEX_CACHE;
    else process.env.POLYGLOT_VAULT_INDEX_CACHE = oldCacheEnv;
    await rm(root, { recursive: true, force: true });
  }
});

test("perf-vault: SEC-05 redaction parity on >1.3 MB markdown preserves non-answer prose and scrubs keys/paths", async () => {
  const repeatedBlock = [
    "## Reading Passage",
    "This academic passage discusses semiconductor physics and linguistic discourse.",
    "Question 1: Which statement is supported by the text?",
    "- Option A (CORRECT)",
    "- Option B [ĐÚNG]",
    "Correct Answer: A",
    "Đáp án đúng: B",
    "正确答案：A",
    "Local source leak: C:\\Users\\secret\\exam-key.md",
    "```text",
    "## Answer Key inside code fence stays literal",
    "```",
    "## Answer Key",
    "1. A - Detailed hidden explanation",
    "### Sub-explanation hidden too",
    "2. B - Hidden",
    "## Next Safe Section",
    "Safe follow-up prompt visible to learner.",
    "",
  ].join("\n");
  const repeatCount = Math.ceil(1_350_000 / repeatedBlock.length);
  const bigMarkdown = repeatedBlock.repeat(repeatCount);
  assert.ok(Buffer.byteLength(bigMarkdown, "utf8") > 1_300_000);

  const redactedExam = sanitizeVaultMarkdown(bigMarkdown, "exam-testbank");
  assert.equal(redactedExam.includes("C:\\Users\\secret"), false);
  assert.equal(redactedExam.includes("[redacted-path]"), true);
  assert.equal(redactedExam.includes("Detailed hidden explanation"), false);
  assert.equal(redactedExam.includes("Sub-explanation hidden too"), false);
  assert.equal(redactedExam.includes("Correct Answer: A"), false);
  assert.equal(redactedExam.includes("Đáp án đúng: B"), false);
  assert.equal(redactedExam.includes("正确答案：A"), false);
  assert.equal(redactedExam.includes("(CORRECT)"), false);
  assert.equal(redactedExam.includes("[ĐÚNG]"), false);
  assert.equal(redactedExam.includes("[Redacted Answer Key]"), true);
  assert.equal(redactedExam.includes("Safe follow-up prompt visible to learner."), true);
  assert.equal(redactedExam.includes("## Answer Key inside code fence stays literal"), true);

  const nonExam = sanitizeVaultMarkdown(bigMarkdown, "core-communication");
  assert.equal(nonExam.includes("C:\\Users\\secret"), false);
  assert.equal(nonExam.includes("Detailed hidden explanation"), true);
});

test("perf-vault: bounded detail LRU invalidates on mtime change and fails closed with 409 during active mock attempt", async () => {
  const root = await mkdtemp(join(tmpdir(), "perf-vault-detail-"));
  const oldCacheEnv = process.env.POLYGLOT_VAULT_INDEX_CACHE;
  process.env.POLYGLOT_VAULT_INDEX_CACHE = "0";
  const secret = "perf-vault-detail-secret-minimum-32-chars!!";
  const app = createService("perf-vault-detail-test", undefined, 262144, {
    internalSecret: secret,
  });

  try {
    await mkdir(join(root, "documents"), { recursive: true });
    const items = [];
    for (let i = 0; i < 36; i++) {
      const hash = sha256(`detail-doc-${i}`);
      await writeFile(
        join(root, "documents", `${hash}.md`),
        `# Doc ${i}\nLine 2 for doc ${i}\nCorrect Answer: A\nLine 4`,
        "utf8",
      );
      items.push({
        id: `vault-${sha256(`detail-id-${i}`).slice(0, 24)}`,
        title: `Detail Exam ${i}`,
        kind: "document" as const,
        language: "en" as const,
        level: "B1-B2" as const,
        levels: ["B1-B2" as const],
        inferredLevel: false,
        category: "exam-testbank" as const,
        skillTags: ["reading" as const],
        sourceId: `dsrc-${i}`,
        sourcePath: `testbank-detail-${i}.md`,
        sourceHash: hash,
        startLine: 1,
        endLine: 4,
        excerpt: `Detail excerpt ${i}`,
        searchText: `detail exam ${i}`,
      });
    }
    await writeFile(
      join(root, "catalog.json"),
      JSON.stringify({ schemaVersion: 1, revision: sha256("detail-rev"), items }),
      "utf8",
    );

    const store = createVaultStore({ root });
    let locked = false;
    registerVaultRoutes(app, secret, store, {
      isSourceLockedForUser: async () => locked,
    });

    const firstItem = items[0]!;
    const detail1 = await store.resource(firstItem.id);
    assert.ok(detail1.markdown.includes("Line 2 for doc 0"));
    assert.ok(detail1.markdown.includes("[Redacted Answer Key]"));
    assert.equal(detail1.markdown.includes("Correct Answer: A"), false);

    for (let i = 1; i < items.length; i++) {
      const d = await store.resource(items[i]!.id);
      assert.ok(d.markdown.includes(`Line 2 for doc ${i}`));
    }

    const doc0Path = join(root, "documents", `${firstItem.sourceHash}.md`);
    await writeFile(
      doc0Path,
      "# Doc 0 Updated\nUpdated body content\nCorrect Answer: B\nLine 4",
      "utf8",
    );
    const doc0Stat = await stat(doc0Path);
    const futureSec = Math.ceil(doc0Stat.mtimeMs / 1000) + 5;
    await utimes(doc0Path, futureSec, futureSec);

    const detail2 = await store.resource(firstItem.id);
    assert.ok(detail2.markdown.includes("Updated body content"));
    assert.equal(detail2.markdown.includes("Line 2 for doc 0"), false);
    assert.equal(detail2.markdown.includes("Correct Answer: B"), false);

    const authHeader = `Bearer ${signAssertion(
      { userId: "00000000-0000-4000-8000-000000000777", role: "learner", sessionId: "s-v" },
      secret,
    )}`;
    const unlockedRes = await app.inject({
      method: "GET",
      url: `/v1/vault/${firstItem.id}`,
      headers: { authorization: authHeader },
    });
    assert.equal(unlockedRes.statusCode, 200);

    locked = true;
    const lockedRes = await app.inject({
      method: "GET",
      url: `/v1/vault/${firstItem.id}`,
      headers: { authorization: authHeader },
    });
    assert.equal(lockedRes.statusCode, 409);
    assert.equal(lockedRes.json().error.code, "MOCK_ATTEMPT_ACTIVE");
  } finally {
    await app.close();
    if (oldCacheEnv === undefined) delete process.env.POLYGLOT_VAULT_INDEX_CACHE;
    else process.env.POLYGLOT_VAULT_INDEX_CACHE = oldCacheEnv;
    await rm(root, { recursive: true, force: true });
  }
});
