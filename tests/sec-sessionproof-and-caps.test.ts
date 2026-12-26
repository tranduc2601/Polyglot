import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { createServer, type RequestListener, type Server } from "node:http";
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { deflateSync } from "node:zlib";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createLearningRepository } from "../apps/learning/repository.js";
import { createTestbankStore } from "../apps/learning/testbank-store.js";
import { createVaultStore } from "../apps/learning/vault.js";
import * as libraryModule from "../apps/tutor/library.js";
import { registerGlobalAssistant } from "../apps/tutor/global-assistant.js";
import { isSafeUrl, parseInlineTokens, SafeMarkdown } from "../apps/web/src/safe-markdown.js";
import { openDatabase } from "../packages/runtime/database.js";
import { createService, identityValidator } from "../packages/runtime/http.js";
import { BoundedLruCache, type BoundedLruCacheStats } from "../packages/runtime/runtime-safety.js";
import {
  extractVerifiedSessionProof,
  signAssertion,
  signSessionProof,
  verifySessionProof,
  type Principal,
} from "../packages/runtime/security.js";

const SECRET = "sec-s2-redteam-sessionproof-secret-32c!!";
const WRONG_SECRET = "sec-s2-wrong-sessionproof-secret-32ch!!";
const SLASH2 = String.fromCharCode(47, 47);

const sha256 = (value: string | Buffer) =>
  createHash("sha256").update(value).digest("hex");

function makePrincipal(overrides: Partial<Principal> = {}): Principal {
  return {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner",
    ianaTimezone: "UTC",
    timezoneRevision: 1,
    ...overrides,
  };
}

async function listenHttp(
  handler: RequestListener,
): Promise<{ server: Server; url: string }> {
  const server = createServer(handler);
  await new Promise<void>((resolveListen) =>
    server.listen(0, "127.0.0.1", resolveListen),
  );
  const { port } = server.address() as AddressInfo;
  return { server, url: `http:${SLASH2}127.0.0.1:${port}` };
}

async function closeServer(server: Server): Promise<void> {
  server.closeAllConnections?.();
  await new Promise<void>((resolveClose) => server.close(() => resolveClose()));
}

function packSections(sections: readonly Buffer[]): Buffer {
  let total = 4 + sections.length * 4;
  for (const s of sections) total += s.length;
  const out = Buffer.allocUnsafe(total);
  let pos = 0;
  out.writeUInt32LE(sections.length, pos);
  pos += 4;
  for (const s of sections) {
    out.writeUInt32LE(s.length, pos);
    pos += 4;
  }
  for (const s of sections) {
    s.copy(out, pos);
    pos += s.length;
  }
  return out;
}

function writeVarintTo(arr: number[], value: number) {
  let x = value >>> 0;
  while (x >= 0x80) {
    arr.push((x & 0x7f) | 0x80);
    x >>>= 7;
  }
  arr.push(x);
}

async function buildTempVault(root: string, count = 210) {
  await mkdir(join(root, "documents"), { recursive: true });
  const rawItems = Array.from({ length: count }, (_, i) => ({
    id: `vault-${sha256(`sec-vault-item-${i}`).slice(0, 24)}`,
    title: i === 0 ? "Quantum Lithography Primer" : `Vault Resource ${i}`,
    kind: "document" as const,
    language: "en" as const,
    level: "B1-B2" as const,
    levels: ["B1-B2" as const],
    inferredLevel: false,
    category: "tech-ai-semiconductor" as const,
    skillTags: ["reading" as const],
    sourceId: `src-${i % 10}`,
    sourcePath: `corpus/doc-${i % 10}.md`,
    sourceHash: sha256(`src-doc-${i % 10}`),
    startLine: 1,
    endLine: 30,
    excerpt: `Excerpt for vault item ${i}.`,
    searchText: i === 0 ? "quantum lithography wafer optics primer" : `general reading text ${i}`,
  }));
  const revision = sha256("sec-vault-revision-v1");
  await writeFile(
    join(root, "catalog.json"),
    JSON.stringify({ schemaVersion: 1, revision, items: rawItems }),
    "utf8",
  );
  return { revision };
}

test("cap-01: lessonSearchCache enforces BoundedLruCache cap (256) without dropping lessons from search", async () => {
  const repoSource = await readFile(
    resolve("apps/learning/repository.ts"),
    "utf8",
  );
  assert.match(repoSource, /BoundedLruCache/);
  assert.doesNotMatch(repoSource, /lessonSearchCache\s*=\s*new Map/);

  const db = await openDatabase({ name: `sec-cap-lesson-${randomUUID().slice(0, 8)}` });
  try {
    const repo = await createLearningRepository(db);
    const statsFn = (
      repo as unknown as { lessonSearchCacheStats?: () => BoundedLruCacheStats }
    ).lessonSearchCacheStats;
    assert.equal(typeof statsFn, "function");

    const courseId = "en-cap-course";
    const releaseId = randomUUID();
    const courseObj = {
      id: courseId,
      language: "en",
      level: "A1",
      title: { vi: "Cap Course", en: "Cap Course", zh: "Cap Course" },
      description: { vi: "desc", en: "desc", zh: "desc" },
      published: true,
    };
    await db.query(
      "INSERT INTO courses(id,language,content,published) VALUES($1,'en',$2,true) ON CONFLICT(id) DO NOTHING",
      [courseId, JSON.stringify(courseObj)],
    );
    await db.query(
      "INSERT INTO curriculum_releases(id,course_id,revision,sealed,course,content) VALUES($1,$2,1,false,$3,$4)",
      [
        releaseId,
        courseId,
        JSON.stringify(courseObj),
        JSON.stringify({ validationPolicy: "curriculum-v1", requiredLessonIds: [] }),
      ],
    );

    const totalExtra = 270;
    for (let i = 0; i < totalExtra; i++) {
      const lid = `cap-lesson-${String(i).padStart(3, "0")}`;
      const lesson = {
        id: lid,
        courseId,
        title: { vi: `CapLesson ${i}`, en: `CapLesson ${i}`, zh: `CapLesson ${i}` },
        skill: "reading",
        level: 1,
        minutes: 5,
        position: i + 1,
        text: `capsearchmarker token_${i} unique_${i}`,
        explanation: { vi: "e", en: "e", zh: "e" },
        vocabulary: [],
        questions: [],
      };
      await db.query(
        "INSERT INTO lesson_revisions(lesson_id,version,content) VALUES($1,1,$2)",
        [lid, JSON.stringify(lesson)],
      );
      await db.query(
        "INSERT INTO curriculum_release_lessons(release_id,lesson_id,lesson_version,ordinal,required) VALUES($1,$2,1,$3,true)",
        [releaseId, lid, i + 1],
      );
    }
    await db.query(
      "UPDATE curriculum_releases SET sealed=true WHERE id=$1",
      [releaseId],
    );
    await db.query(
      "INSERT INTO curriculum_heads(course_id,release_id,revision) VALUES($1,$2,1) ON CONFLICT(course_id) DO UPDATE SET release_id=EXCLUDED.release_id",
      [courseId, releaseId],
    );

    const resFirst = await repo.searchLessons({ q: "token_0", language: "en", limit: 10 });
    assert.ok(resFirst.items.some((item) => item.lessonId === "cap-lesson-000"));
    const resLast = await repo.searchLessons({ q: "token_269", language: "en", limit: 10 });
    assert.ok(resLast.items.some((item) => item.lessonId === "cap-lesson-269"));

    const stats = statsFn!();
    assert.equal(stats.maxEntries, 256);
    assert.ok(stats.size <= 256);
    assert.ok(stats.evictions > 0);
  } finally {
    await db.close();
  }
});

test("cap-02: formCache enforces BoundedLruCache cap with LRU promotion and preserves errata invalidation", async () => {
  const storeSource = await readFile(
    resolve("apps/learning/testbank-store.ts"),
    "utf8",
  );
  assert.match(storeSource, /BoundedLruCache/);
  assert.doesNotMatch(storeSource, /formCache\s*=\s*new Map/);

  const root = await mkdtemp(join(tmpdir(), "sec-cap-testbank-"));
  try {
    await mkdir(join(root, "forms"), { recursive: true });
    const errataPath = join(root, "overlay.json");
    const formsMeta = [];
    const totalForms = 60;
    for (let i = 0; i < totalForms; i++) {
      const id = `testbank-${sha256(`tb-form-${i}`).slice(0, 24)}`;
      const revision = sha256(`tb-rev-${i}`);
      const sourceHash = sha256(`tb-src-${i}`);
      const formObj = {
        id,
        revision,
        title: `Mock Exam ${i}`,
        language: "en",
        examFamily: "ielts",
        level: "B1",
        status: "ready",
        sourcePath: `mock-${i}.md`,
        sourceHash,
        questionCount: 1,
        subjectiveTaskCount: 0,
        passageKinds: [],
        questions: [
          {
            id: `q-${i}`,
            label: "1",
            skill: "reading",
            prompt: "Choose A",
            options: [
              { id: "A", text: "Alpha" },
              { id: "B", text: "Beta" },
            ],
            correctOption: "A",
            rationale: null,
          },
        ],
        passages: [],
        subjectiveTasks: [],
        solutionMarkdown: "",
        issues: [],
      };
      const raw = Buffer.from(JSON.stringify(formObj), "utf8");
      const contentSha256 = sha256(raw);
      await writeFile(join(root, "forms", `${id}.${revision}.json`), raw);
      formsMeta.push({
        id,
        revision,
        title: formObj.title,
        language: "en",
        examFamily: "ielts",
        level: "B1",
        status: "ready",
        sourcePath: formObj.sourcePath,
        sourceHash,
        questionCount: 1,
        subjectiveTaskCount: 0,
        passageKinds: [],
        contentSha256,
        issues: [],
      });
    }
    await writeFile(
      join(root, "index.json"),
      JSON.stringify({
        schemaVersion: 1,
        revision: sha256("tb-index"),
        sources: [{ sourcePath: "mock-0.md" }],
        forms: formsMeta,
      }),
      "utf8",
    );
    await writeFile(
      errataPath,
      JSON.stringify({
        schemaVersion: 1,
        entries: {
          [formsMeta[0]!.id]: {
            formId: formsMeta[0]!.id,
            sourceHash: formsMeta[0]!.sourceHash,
            questionPatches: { "q-0": { rationale: "Overlay v1" } },
          },
        },
      }),
      "utf8",
    );

    const store = createTestbankStore({ root, errataPath });
    const statsFn = (
      store as unknown as { formCacheStats?: () => BoundedLruCacheStats }
    ).formCacheStats;
    assert.equal(typeof statsFn, "function");

    const maxEntries = statsFn!().maxEntries;
    assert.ok(maxEntries >= 16 && maxEntries <= 256);

    const first = await store.get(formsMeta[0]!.id, formsMeta[0]!.revision);
    assert.equal(first.questions[0]!.rationale, "Overlay v1");

    for (let i = 1; i < Math.min(totalForms, maxEntries); i++) {
      await store.get(formsMeta[i]!.id, formsMeta[i]!.revision);
    }
    await store.get(formsMeta[0]!.id, formsMeta[0]!.revision);
    for (let i = maxEntries; i < totalForms; i++) {
      await store.get(formsMeta[i]!.id, formsMeta[i]!.revision);
    }

    const stats = statsFn!();
    assert.ok(stats.size <= maxEntries);
    assert.ok(stats.evictions >= totalForms - maxEntries);

    await writeFile(
      errataPath,
      JSON.stringify({
        schemaVersion: 1,
        entries: {
          [formsMeta[0]!.id]: {
            formId: formsMeta[0]!.id,
            sourceHash: formsMeta[0]!.sourceHash,
            questionPatches: { "q-0": { rationale: "Overlay v2 updated" } },
          },
        },
      }),
      "utf8",
    );
    const updated = await store.get(formsMeta[0]!.id, formsMeta[0]!.revision);
    assert.equal(updated.questions[0]!.rationale, "Overlay v2 updated");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("cap-03: wikiCache uses BoundedLruCache (256, TTL) with monotonic eviction", async () => {
  const libSource = await readFile(resolve("apps/tutor/library.ts"), "utf8");
  assert.match(libSource, /BoundedLruCache/);
  assert.doesNotMatch(libSource, /wikiCache\s*=\s*new Map/);

  const statsFn = (
    libraryModule as unknown as { getWikiCacheStats?: () => BoundedLruCacheStats }
  ).getWikiCacheStats;
  assert.equal(typeof statsFn, "function");
  const stats = statsFn!();
  assert.equal(stats.maxEntries, 256);
  assert.ok(stats.size <= 256);

  let clock = 1000;
  const cache = new BoundedLruCache<string, number>({
    maxEntries: 256,
    ttlMs: 300_000,
    now: () => clock,
  });
  for (let i = 0; i < 600; i++) {
    cache.set(`k-${i}`, i);
  }
  assert.equal(cache.size, 256);
  assert.equal(cache.stats().evictions, 344);
  assert.equal(cache.get("k-0"), undefined);
  assert.equal(cache.get("k-599"), 599);
  clock += 300_001;
  assert.equal(cache.get("k-599"), undefined);
  assert.equal(cache.stats().expirations, 1);
});

test("cap-04: lastCleanupAt uses BoundedLruCache (4096, 10m TTL) and throttles repeat cleanup", async () => {
  const gaSource = await readFile(
    resolve("apps/tutor/global-assistant.ts"),
    "utf8",
  );
  assert.match(gaSource, /BoundedLruCache/);
  assert.doesNotMatch(gaSource, /lastCleanupAt\s*=\s*new Map/);

  const db = await openDatabase({ name: `sec-cap-ga-${randomUUID().slice(0, 8)}` });
  const app = createService("tutor-cap-test", db);
  let periodicPrunes = 0;
  const origQuery = db.query.bind(db);
  db.query = (async <T>(sql: string, params?: unknown[]) => {
    if (sql.includes("pruned_daily")) periodicPrunes += 1;
    return origQuery<T>(sql, params);
  }) as typeof db.query;

  try {
    const handle = (await registerGlobalAssistant(app, {
      db,
      secret: SECRET,
      budgetMs: 2000,
      async lesson() {
        throw new Error("unused");
      },
      async course() {
        throw new Error("unused");
      },
      async practiceContext() {
        throw new Error("unused");
      },
      async resource() {
        throw new Error("unused");
      },
      async vaultResource() {
        throw new Error("unused");
      },
      async allowHelp() {},
      async consumeRate() {},
      async historyGeneration() {
        return null;
      },
      async preserveHistory() {},
      async run(_p, work) {
        return work();
      },
      async answerLesson() {
        return { answer: "ok", source: "guide", liveAI: false };
      },
      async answerDocument() {
        return undefined;
      },
    })) as unknown as { lastCleanupCacheStats?: () => BoundedLruCacheStats } | undefined;

    assert.ok(handle && typeof handle.lastCleanupCacheStats === "function");
    assert.equal(handle.lastCleanupCacheStats().maxEntries, 4096);

    const userA = makePrincipal();
    const userB = makePrincipal();
    const send = (p: Principal, question: string) =>
      app.inject({
        method: "POST",
        url: "/v1/tutor/chat",
        headers: {
          authorization: `Bearer ${signAssertion(p, SECRET)}`,
          "content-type": "application/json",
        },
        payload: {
          requestId: randomUUID(),
          scope: { kind: "product" },
          locale: "en",
          question,
        },
      });

    const r1 = await send(userA, "How do I change the interface language?");
    assert.equal(r1.statusCode, 200);
    assert.equal(periodicPrunes, 1);

    const r2 = await send(userA, "How do I change the interface language?");
    assert.equal(r2.statusCode, 200);
    assert.equal(periodicPrunes, 1);

    const r3 = await send(userB, "How do I change the interface language?");
    assert.equal(r3.statusCode, 200);
    assert.equal(periodicPrunes, 2);
    assert.equal(handle.lastCleanupCacheStats().size, 2);
  } finally {
    await app.close();
    await db.close();
  }
});

test("vault-sec-01: Vault v4 cache rejects deflate bomb via maxOutputLength and falls back cleanly", async () => {
  const vaultSource = await readFile(resolve("apps/learning/vault.ts"), "utf8");
  assert.match(vaultSource, /maxOutputLength/);

  const root = await mkdtemp(join(tmpdir(), "sec-vault-bomb-"));
  const prevEnv = process.env.POLYGLOT_VAULT_INDEX_CACHE;
  try {
    process.env.POLYGLOT_VAULT_INDEX_CACHE = "1";
    const { revision } = await buildTempVault(root, 210);
    const catStat = await stat(join(root, "catalog.json"));
    const bombCompressed = deflateSync(Buffer.alloc(12 * 1024 * 1024), { level: 9 });
    assert.ok(bombCompressed.length < 100_000);

    const bombEnvelope = {
      formatVersion: 4,
      catalogSize: catStat.size,
      catalogMtimeMs: Math.trunc(catStat.mtimeMs),
      schemaVersion: 1,
      revision,
      defaultFacets: { languages: {}, categories: {}, levels: {}, skills: {} },
      payloadEncoding: "deflate-bin-v4",
      payload: bombCompressed.toString("base64"),
    };
    const cachePath = join(root, ".vault-index-v2.json");
    await writeFile(cachePath, JSON.stringify(bombEnvelope), "utf8");

    const store = createVaultStore({ root });
    const res = await store.search({ q: "quantum lithography", pageSize: 10 });
    assert.equal(res.total, 1);
    assert.equal(res.items[0]!.title, "Quantum Lithography Primer");

    const rebuilt = JSON.parse(await readFile(cachePath, "utf8")) as { payload: string };
    assert.notEqual(rebuilt.payload, bombEnvelope.payload);
  } finally {
    if (prevEnv === undefined) delete process.env.POLYGLOT_VAULT_INDEX_CACHE;
    else process.env.POLYGLOT_VAULT_INDEX_CACHE = prevEnv;
    await rm(root, { recursive: true, force: true });
  }
});

test("vault-sec-02: Vault v4 cache rejects malformed sections, giant varint allocations, and out-of-bounds postings", async () => {
  const root = await mkdtemp(join(tmpdir(), "sec-vault-malformed-"));
  const prevEnv = process.env.POLYGLOT_VAULT_INDEX_CACHE;
  try {
    process.env.POLYGLOT_VAULT_INDEX_CACHE = "1";
    await buildTempVault(root, 210);
    const cachePath = join(root, ".vault-index-v2.json");

    const baselineStore = createVaultStore({ root });
    const baselineRes = await baselineStore.search({ q: "quantum lithography", pageSize: 10 });
    assert.equal(baselineRes.total, 1);
    const validEnvelope = JSON.parse(await readFile(cachePath, "utf8")) as Record<string, unknown>;

    const badCountBuf = Buffer.alloc(8);
    badCountBuf.writeUInt32LE(0x7fffffff, 0);
    await writeFile(
      cachePath,
      JSON.stringify({
        ...validEnvelope,
        payload: deflateSync(badCountBuf).toString("base64"),
      }),
      "utf8",
    );
    const afterBadCount = await createVaultStore({ root }).search({
      q: "quantum lithography",
      pageSize: 10,
    });
    assert.equal(afterBadCount.total, 1);

    const truncatedSection = Buffer.alloc(4 + 7 * 4 + 4);
    truncatedSection.writeUInt32LE(7, 0);
    truncatedSection.writeUInt32LE(0x10000000, 4);
    await writeFile(
      cachePath,
      JSON.stringify({
        ...validEnvelope,
        payload: deflateSync(truncatedSection).toString("base64"),
      }),
      "utf8",
    );
    const afterTruncated = await createVaultStore({ root }).search({
      q: "quantum lithography",
      pageSize: 10,
    });
    assert.equal(afterTruncated.total, 1);

    const validBin = (await import("node:zlib")).inflateSync(
      Buffer.from(String(validEnvelope.payload), "base64"),
    );
    const secCount = validBin.readUInt32LE(0);
    const sections: Buffer[] = [];
    let pos = 4 + secCount * 4;
    for (let i = 0; i < secCount; i++) {
      const l = validBin.readUInt32LE(4 + i * 4);
      sections.push(validBin.subarray(pos, pos + l));
      pos += l;
    }

    const giantVarintBytes: number[] = [];
    writeVarintTo(giantVarintBytes, 0x10000000);
    writeVarintTo(giantVarintBytes, 0x10000000);
    const giantPayload = packSections([
      sections[0]!,
      sections[1]!,
      sections[2]!,
      sections[3]!,
      Buffer.from(giantVarintBytes),
      sections[5]!,
      sections[6]!,
    ]);
    await writeFile(
      cachePath,
      JSON.stringify({
        ...validEnvelope,
        payload: deflateSync(giantPayload).toString("base64"),
      }),
      "utf8",
    );
    const afterGiantVarint = await createVaultStore({ root }).search({
      q: "quantum lithography",
      pageSize: 10,
    });
    assert.equal(afterGiantVarint.total, 1);

    const vocabCount = sections[3]!.toString("utf8").split("\n").length;
    const oobVarints: number[] = [];
    writeVarintTo(oobVarints, vocabCount);
    writeVarintTo(oobVarints, vocabCount);
    for (let i = 0; i < vocabCount; i++) {
      writeVarintTo(oobVarints, 1);
      writeVarintTo(oobVarints, 999999);
    }
    const oobPayload = packSections([
      sections[0]!,
      sections[1]!,
      sections[2]!,
      sections[3]!,
      Buffer.from(oobVarints),
      sections[5]!,
      sections[6]!,
    ]);
    await writeFile(
      cachePath,
      JSON.stringify({
        ...validEnvelope,
        payload: deflateSync(oobPayload).toString("base64"),
      }),
      "utf8",
    );
    const afterOob = await createVaultStore({ root }).search({
      q: "quantum lithography",
      pageSize: 10,
    });
    assert.equal(afterOob.total, 1);
    assert.equal(afterOob.items[0]!.title, "Quantum Lithography Primer");
  } finally {
    if (prevEnv === undefined) delete process.env.POLYGLOT_VAULT_INDEX_CACHE;
    else process.env.POLYGLOT_VAULT_INDEX_CACHE = prevEnv;
    await rm(root, { recursive: true, force: true });
  }
});

test("sessionproof-sec-01: rejects tampered payload/HMAC, wrong secret, expiry, negative skew, and forged principal", () => {
  const nowMs = Date.now();
  const nowSec = Math.floor(nowMs / 1000);
  const learner = makePrincipal({ role: "learner" });
  const proof = signSessionProof(learner, SECRET, nowMs, 5000);

  assert.ok(verifySessionProof(proof, learner, SECRET, nowMs));
  assert.equal(verifySessionProof({ ...proof, jti: `${proof.jti}x` }, learner, SECRET, nowMs), null);
  assert.equal(verifySessionProof({ ...proof, expMs: proof.expMs + 1 }, learner, SECRET, nowMs), null);
  assert.equal(
    verifySessionProof(
      { ...proof, sig: `${proof.sig.slice(0, -1)}${proof.sig.endsWith("A") ? "B" : "A"}` },
      learner,
      SECRET,
      nowMs,
    ),
    null,
  );
  assert.equal(
    verifySessionProof({ ...proof, sig: `${proof.sig}!!` }, learner, SECRET, nowMs),
    null,
  );
  assert.equal(verifySessionProof(proof, learner, WRONG_SECRET, nowMs), null);
  assert.equal(verifySessionProof(proof, learner, SECRET, proof.expMs), null);
  assert.equal(verifySessionProof(proof, learner, SECRET, proof.expMs + 500), null);
  assert.equal(verifySessionProof(proof, learner, SECRET, nowMs - 10_000), null);
  assert.equal(verifySessionProof(proof, learner, SECRET, Number.NaN), null);

  const forgedAdmin: Principal = { ...learner, role: "admin" };
  const swappedUser: Principal = { ...learner, userId: randomUUID() };
  const swappedSession: Principal = { ...learner, sessionId: randomUUID() };
  assert.equal(verifySessionProof(proof, forgedAdmin, SECRET, nowMs), null);
  assert.equal(verifySessionProof(proof, swappedUser, SECRET, nowMs), null);
  assert.equal(verifySessionProof(proof, swappedSession, SECRET, nowMs), null);

  const forgedAdminAssertion = signAssertion(forgedAdmin, SECRET, nowSec - 1, {
    sessionProof: proof,
  });
  assert.equal(
    extractVerifiedSessionProof(forgedAdminAssertion, SECRET, nowSec, nowMs),
    null,
  );

  const validAssertion = signAssertion(learner, SECRET, nowSec - 1, {
    sessionProof: proof,
  });
  const [body, sig] = validAssertion.split(".");
  assert.equal(
    extractVerifiedSessionProof(`${body}.${sig}!!`, SECRET, nowSec, nowMs),
    null,
  );
});

test("sessionproof-sec-02: enforces single-use jti replay protection and fail-closed fallback on consumedProofs saturation", async () => {
  let assertionHits = 0;
  let revokeSession = false;
  const { server, url } = await listenHttp((req, res) => {
    if (req.url === "/v1/auth/assertion") {
      assertionHits += 1;
      if (revokeSession) {
        res.writeHead(401, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: { code: "SESSION_EXPIRED" } }));
        return;
      }
      const auth = String(req.headers.authorization ?? "");
      const body = auth.slice(7).split(".")[0]!;
      const claims = JSON.parse(Buffer.from(body, "base64url").toString()) as Principal;
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          data: {
            userId: claims.userId,
            sessionId: claims.sessionId,
            role: claims.role,
            ianaTimezone: claims.ianaTimezone,
            timezoneRevision: claims.timezoneRevision,
          },
        }),
      );
      return;
    }
    res.writeHead(404);
    res.end();
  });

  try {
    const validate = identityValidator(SECRET, url);
    const learner = makePrincipal({ role: "learner" });
    const nowMs = Date.now();
    const proof = signSessionProof(learner, SECRET, nowMs, 5000);
    const token = signAssertion(learner, SECRET, Math.floor(nowMs / 1000) - 1, {
      sessionProof: proof,
    });
    const authHeader = `Bearer ${token}`;

    const first = await validate(learner, "req-1", authHeader);
    assert.equal(first.userId, learner.userId);
    assert.equal(assertionHits, 0);

    revokeSession = true;
    await assert.rejects(
      () => validate(learner, "req-2", authHeader),
      (err: unknown) =>
        Boolean(
          err &&
            typeof err === "object" &&
            "status" in err &&
            (err as { status: number }).status === 401 &&
            "code" in err &&
            (err as { code: string }).code === "SESSION_EXPIRED",
        ),
    );
    assert.equal(assertionHits, 1);

    revokeSession = false;
    const saturatedValidator = identityValidator(SECRET, url);
    assertionHits = 0;
    const batchNowMs = Date.now();
    const batchNowSec = Math.floor(batchNowMs / 1000) - 1;
    for (let i = 0; i < 20_000; i++) {
      const p = signSessionProof(learner, SECRET, batchNowMs, 5000);
      const t = signAssertion(learner, SECRET, batchNowSec, { sessionProof: p });
      await saturatedValidator(learner, undefined, `Bearer ${t}`);
    }
    assert.equal(assertionHits, 0);

    const overflowProof = signSessionProof(learner, SECRET, Date.now(), 5000);
    const overflowToken = signAssertion(
      learner,
      SECRET,
      Math.floor(Date.now() / 1000) - 1,
      { sessionProof: overflowProof },
    );
    const overflowResult = await saturatedValidator(
      learner,
      "req-overflow",
      `Bearer ${overflowToken}`,
    );
    assert.equal(overflowResult.userId, learner.userId);
    assert.equal(assertionHits, 1);
  } finally {
    await closeServer(server);
  }
});

test("safemarkdown-sec-01: scanner completes 10,000-char nested/unclosed delimiter stress inputs under 50ms", () => {
  const inputs = [
    "*".repeat(10_000),
    "**".repeat(5_000),
    "`".repeat(10_000),
    "$".repeat(10_000),
    "[".repeat(10_000),
    "~~".repeat(5_000),
    "[".repeat(10_000) + "]",
    "[".repeat(10_000) + "]()",
    "[".repeat(40_000) + "]()",
    "$a\n".repeat(3_334),
    "[*`$~~a\n".repeat(1_250) + "]()",
  ];

  for (const input of inputs) {
    const t0 = performance.now();
    const tokens = parseInlineTokens(input);
    const elapsedMs = performance.now() - t0;
    assert.ok(Array.isArray(tokens));
    assert.ok(
      elapsedMs < 50,
      `parseInlineTokens took ${elapsedMs.toFixed(2)}ms on length=${input.length} prefix=${JSON.stringify(input.slice(0, 16))}`,
    );
  }
});

test("safemarkdown-sec-02: neutralizes obfuscated dangerous protocols, control-char URLs, external rel bypass, and raw HTML", () => {
  const blockedUrls = [
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "  javascript:alert(1)",
    "java\tscript:alert(1)",
    "java\nscript:alert(1)",
    "java\u0000script:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "DaTa:text/html;base64,PHNjcmlwdD4=",
    "vbscript:msgbox(1)",
    "VBSCRIPT:msgbox(1)",
    `file:${SLASH2}/etc/passwd`,
    `blob:https:${SLASH2}example.com/1`,
    `${SLASH2}evil.example/phish`,
    "/\\evil.example/phish",
    "/\\\\evil.example/phish",
    `ht\u0000tp:${SLASH2}evil.example`,
    `https:${SLASH2}evil.example\r\n`,
    `\u0001https:${SLASH2}evil.example`,
  ];

  for (const url of blockedUrls) {
    assert.equal(isSafeUrl(url), false, `expected unsafe URL to be rejected: ${JSON.stringify(url)}`);
  }

  const md = [
    "[JS](JaVaScRiPt:alert(1))",
    "[TabJS](java\tscript:alert(1))",
    "[Data](data:text/html,<script>alert(1)</script>)",
    "[VBS](vbscript:msgbox(1))",
    `[Ctrl](https:${SLASH2}evil.example\u0000)`,
    `[UpperExt](HTTPS:${SLASH2}example.com/path)`,
    `[TrimExt]( https:${SLASH2}example.com/trimmed )`,
    `<svg onload="alert(1)"><script>alert(2)</script></svg>`,
    `<img src=x onerror=alert(3)><iframe src="javascript:alert(4)"></iframe>`,
  ].join("\n\n");

  const html = renderToStaticMarkup(React.createElement(SafeMarkdown, { content: md }));
  assert.doesNotMatch(html, /href="javascript:/i);
  assert.doesNotMatch(html, /href="data:/i);
  assert.doesNotMatch(html, /href="vbscript:/i);
  assert.doesNotMatch(html, /<script\b/i);
  assert.doesNotMatch(html, /<svg\b/i);
  assert.doesNotMatch(html, /<img\b/i);
  assert.doesNotMatch(html, /<iframe\b/i);

  assert.match(
    html,
    /<a href="HTTPS:[^"]*example\.com\/path"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/,
  );
  assert.match(
    html,
    /<a href="https:[^"]*example\.com\/trimmed"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/,
  );
});
