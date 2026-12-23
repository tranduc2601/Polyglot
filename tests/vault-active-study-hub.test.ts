import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { createService, authorizeRequests } from "../packages/runtime/http.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createVaultStore, registerVaultRoutes } from "../apps/learning/vault.js";
import { registerVaultProgressRoutes } from "../apps/learning/vault-progress.js";
import { registerSrsRoutes } from "../apps/learning/srs.js";
import {
  buildVaultMicroDrill,
  classifyVaultFormat,
  estimateVaultReadMinutes,
  groupVaultReadingPacks,
  parseVaultDocumentBriefing,
} from "../packages/contracts/vault-reader.js";
import type { VaultResource } from "../packages/contracts/vault.js";

const secret = "vault-active-study-hub-secret-32chars";

function authHeaderFor(userId: string) {
  return {
    authorization: `Bearer ${signAssertion(
      {
        userId,
        sessionId: randomUUID(),
        role: "learner",
        ianaTimezone: "Asia/Ho_Chi_Minh",
        timezoneRevision: 1,
      },
      secret,
    )}`,
  };
}

async function createTempVaultFixture() {
  const root = await mkdtemp(join(tmpdir(), "vault-hub-"));
  await mkdir(join(root, "documents"));
  const sourceHash = "c".repeat(64);
  const longLines = Array.from({ length: 180 }, (_, idx) => `Line ${idx + 1}: Core vocabulary sentence practice.`).join("\n");
  const mdBody = [
    "# Airport Check-In Dialogue",
    "",
    "**boarding pass** is needed before entering the departure gate.",
    "",
    "## Step 1: Baggage Drop",
    "- Present your passport and **itinerary** at counter B.",
    "",
    "## Step 2: Security Gate",
    "- Keep your **liquid pouch** ready for scanning.",
    "",
    longLines,
  ].join("\n");
  await writeFile(join(root, "documents", `${sourceHash}.md`), mdBody);

  const items: Array<VaultResource & { searchText: string }> = [
    {
      id: "vault-000000000000000000000001",
      title: "Airport Check-In Dialogue",
      kind: "document",
      language: "en",
      level: "A1-A2",
      levels: ["A1-A2"],
      inferredLevel: false,
      category: "core-communication",
      skillTags: ["reading", "vocabulary"],
      sourceId: "airport-short",
      sourcePath: "graded/airport-dialogue.md",
      sourceHash,
      startLine: 1,
      endLine: 15,
      excerpt: "Practical dialogue for checking in luggage and getting a boarding pass.",
      searchText: "airport check in dialogue boarding pass a1 a2",
    },
    {
      id: "vault-000000000000000000000002",
      title: "Complete Grammar Reference Compendium",
      kind: "document",
      language: "en",
      level: "B1-B2",
      levels: ["B1-B2"],
      inferredLevel: false,
      category: "core-communication",
      skillTags: ["grammar"],
      sourceId: "grammar-long",
      sourcePath: "reference/grammar-handbook.md",
      sourceHash,
      startLine: 1,
      endLine: 320,
      excerpt: "Comprehensive reference of English tense morphology and subordinate clauses.",
      searchText: "complete grammar reference compendium b1 b2",
    },
    {
      id: "vault-000000000000000000000003",
      title: "VSTEP Reading Mock Paper 1",
      kind: "document",
      language: "en",
      level: "VSTEP1-6",
      levels: ["VSTEP1-6"],
      inferredLevel: false,
      category: "exam-testbank",
      skillTags: ["reading"],
      sourceId: "testbank-mock-1",
      sourcePath: "testbank-vstep-01.md",
      sourceHash,
      startLine: 1,
      endLine: 60,
      excerpt: "Timed mock reading passage with 5 multiple-choice questions.",
      searchText: "vstep reading mock paper exam",
    },
  ];

  await writeFile(
    join(root, "catalog.json"),
    JSON.stringify({ schemaVersion: 1, revision: "d".repeat(64), items }),
  );
  return { root, items, mdBody, cleanup: () => rm(root, { recursive: true, force: true }) };
}

test("VAULT-HUB-01: briefing header, chunked reading split (including headingless prose), micro-drill, and reading packs", () => {
  const sampleMeta: VaultResource = {
    id: "vault-000000000000000000000010",
    title: "Coffee Shop Story",
    kind: "document",
    language: "en",
    level: "A1-A2",
    levels: ["A1-A2"],
    inferredLevel: false,
    category: "core-communication",
    skillTags: ["reading", "vocabulary"],
    sourceId: "coffee-1",
    sourcePath: "coffee-dialogue.md",
    sourceHash: "e".repeat(64),
    startLine: 1,
    endLine: 40,
    excerpt: "Short café dialogue practicing polite orders.",
  };

  const md = [
    "# At the Café",
    "Learn how to order politely with **oat milk** and ask for the **receipt**.",
    "",
    "## Ordering",
    "- Ask for a medium **espresso**.",
    "## Paying",
    "- Say **keep the change** cleanly.",
  ].join("\n");

  const briefing = parseVaultDocumentBriefing(md, sampleMeta);
  assert.equal(briefing.format, "graded-reader");
  assert.equal(briefing.difficultyLevel, "A1-A2");
  assert.ok(briefing.estimatedMinutes >= 1);
  assert.ok(briefing.sections.length >= 3);
  assert.ok(briefing.keyTerms.some((k) => k.term === "oat milk"));
  assert.ok(briefing.keyTakeaways.length >= 2);

  // Headingless long prose must still chunk into >1 digestible section
  const longProse = Array.from(
    { length: 14 },
    (_, i) => `Paragraph sentence ${i + 1} with practical vocabulary for daily study habits.`,
  ).join("\n\n");
  const chunked = parseVaultDocumentBriefing(longProse, sampleMeta);
  assert.ok(chunked.sections.length >= 2, "headingless wall-of-text must auto-chunk");

  const drill = buildVaultMicroDrill(briefing, sampleMeta);
  assert.equal(drill.length, 3);
  assert.ok(drill[0]!.options.includes(briefing.sections[0]!.heading));

  const packs = groupVaultReadingPacks([
    sampleMeta,
    {
      ...sampleMeta,
      id: "vault-000000000000000000000011",
      title: "Bank Visit Dialogue",
      endLine: 120,
    },
  ]);
  assert.equal(packs.length, 1);
  assert.equal(packs[0]!.itemCount, 2);
  assert.equal(classifyVaultFormat({ ...sampleMeta, sourcePath: "testbank-01.md" }), "exam-prep");
  assert.ok(estimateVaultReadMinutes({ ...sampleMeta, endLine: 260 }) > estimateVaultReadMinutes(sampleMeta));
});

test("VAULT-HUB-02: Vault store filters cleanly by maxReadMinutes and format", async (t) => {
  const fixture = await createTempVaultFixture();
  t.after(fixture.cleanup);
  const store = createVaultStore(fixture);

  const quickReads = await store.search({ maxReadMinutes: 5 });
  assert.equal(quickReads.total, 2);
  assert.ok(!quickReads.items.some((i) => i.id === "vault-000000000000000000000002"));

  const references = await store.search({ format: ["reference"] });
  assert.equal(references.total, 1);
  assert.equal(references.items[0]!.id, "vault-000000000000000000000002");

  const examDocs = await store.search({ format: ["exam-prep"] });
  assert.equal(examDocs.total, 1);
  assert.equal(examDocs.items[0]!.id, "vault-000000000000000000000003");
});

test("VAULT-HUB-03: PGlite progress, recommendations, FSRS-5 mining, and 503 VAULT_UNAVAILABLE safety", async (t) => {
  const fixture = await createTempVaultFixture();
  t.after(fixture.cleanup);

  const db = await openDatabase({ name: `vault-hub-${randomUUID().slice(0, 8)}` });
  const app = createService("learning-vault-test", undefined, 1_000_000, {});
  authorizeRequests(app, secret, async (p) => p);
  const store = createVaultStore(fixture);
  await registerVaultProgressRoutes(app, db, secret, store);
  registerVaultRoutes(app, secret, store);
  await registerSrsRoutes(app, db, secret);
  await app.ready();

  t.after(async () => {
    await app.close();
    await db.close();
  });

  const userId = randomUUID();
  const headers = authHeaderFor(userId);

  // 1. Save in-progress bookmark (45%, section 1/3)
  const putRes = await app.inject({
    method: "PUT",
    url: "/v1/vault/progress/vault-000000000000000000000001",
    headers,
    payload: { sectionIndex: 1, totalSections: 3, percent: 45, completed: false, language: "en" },
  });
  assert.equal(putRes.statusCode, 200, putRes.body);
  assert.equal(putRes.json().data.item.percent, 45);
  assert.equal(putRes.json().data.item.sectionIndex, 1);

  const getProg = await app.inject({ method: "GET", url: "/v1/vault/progress", headers });
  assert.equal(getProg.statusCode, 200);
  assert.equal(getProg.json().data.items.length, 1);

  // 2. Recommendations return continueReading + recommendedForLevel + readingPacks
  const recRes = await app.inject({
    method: "GET",
    url: "/v1/vault/recommendations?language=en",
    headers,
  });
  assert.equal(recRes.statusCode, 200, recRes.body);
  const recData = recRes.json().data;
  assert.equal(recData.continueReading.length, 1);
  assert.equal(recData.continueReading[0].resource.id, "vault-000000000000000000000001");
  assert.ok(recData.recommendedForLevel.length >= 1);
  assert.ok(recData.readingPacks.length >= 1);

  // 3. Mine key term directly into FSRS-5 SRS deck -> appears in GET /v1/srs/deck
  const mineRes = await app.inject({
    method: "POST",
    url: "/v1/srs/cards/mine",
    headers,
    payload: {
      term: "boarding pass",
      meaning: "Pass required before entering the departure gate",
      language: "en",
      contextSentence: "Your boarding pass is checked at counter B.",
      sourceId: "vault-000000000000000000000001",
    },
  });
  assert.equal(mineRes.statusCode, 200, mineRes.body);
  assert.equal(mineRes.json().data.created, true);

  const deckRes = await app.inject({
    method: "GET",
    url: "/v1/srs/deck",
    headers,
  });
  assert.equal(deckRes.statusCode, 200, deckRes.body);
  assert.ok(
    deckRes.json().data.items.some((card: { term: string }) => card.term === "boarding pass"),
    "Mined vault term must enter FSRS-5 review deck",
  );

  // 4. Graceful 503 VAULT_UNAVAILABLE when vault catalog is missing
  const missingRoot = join(tmpdir(), `missing-vault-${randomUUID()}`);
  const appMissing = createService("learning-vault-missing", undefined, 1_000_000, {});
  authorizeRequests(appMissing, secret, async (p) => p);
  const missingStore = createVaultStore({ root: missingRoot });
  await registerVaultProgressRoutes(appMissing, db, secret, missingStore);
  registerVaultRoutes(appMissing, secret, missingStore);
  await appMissing.ready();
  try {
    const downRes = await appMissing.inject({
      method: "GET",
      url: "/v1/vault/recommendations?language=en",
      headers,
    });
    assert.equal(downRes.statusCode, 503);
    assert.equal(downRes.json().error.code, "VAULT_UNAVAILABLE");
  } finally {
    await appMissing.close();
  }
});
