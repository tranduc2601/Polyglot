import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { createHash } from "node:crypto";
import { randomUUID } from "node:crypto";
import test from "node:test";
import Fastify from "fastify";
import { vaultQualityTiers } from "../packages/contracts/vault.js";
import { createVaultStore, registerVaultRoutes } from "../apps/learning/vault.js";
import { signAssertion } from "../packages/runtime/security.js";
import { auditTailieuQuality } from "../scripts/audit-tailieu-quality.mjs";

const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");

test("vaultQualityTiers & createVaultStore classify graded-core, ai-academic-draft, and exam-source backwards-compatibly", async () => {
  assert.deepEqual(
    [...vaultQualityTiers],
    ["graded-core", "ai-academic-draft", "exam-source"],
  );

  const root = mkdtempSync(join(tmpdir(), "vault-tiers-"));
  const secret = "vault-tiers-secret-key-32characters!!";
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  let app: ReturnType<typeof Fastify> | undefined;
  try {
    mkdirSync(join(root, "sources"), { recursive: true });
    const items = [
      {
        id: `vault-${sha256("gr-en").slice(0, 24)}`,
        title: "English A1 Graded Reader 01: Morning Market",
        kind: "document",
        language: "en",
        level: "A1-A2",
        levels: ["A1-A2"],
        inferredLevel: false,
        category: "core-communication",
        skillTags: ["reading", "vocabulary"],
        sourceId: "src-gr-1",
        sourcePath: "graded-readers/en-a1-01.md",
        sourceHash: sha256("gr-en-body"),
        startLine: 1,
        endLine: 60,
        excerpt: "Linh goes to the morning market to buy apples and warm tea.",
        searchText: "english a1 graded reader morning market",
      },
      {
        id: `vault-${sha256("ai-draft").slice(0, 24)}`,
        title: "Chiral Multifold Semimetals RhSi CoSi Dossier",
        kind: "document",
        language: "en",
        level: "C1-C2",
        levels: ["C1-C2"],
        inferredLevel: false,
        category: "quantum-deep-science",
        skillTags: ["reading"],
        sourceId: "src-ai-1",
        sourcePath: "master-chiral-multifold-semimetals-rhsi-cosi.md",
        sourceHash: sha256("ai-draft-body"),
        startLine: 1,
        endLine: 180,
        excerpt: "Topological band crossings in chiral crystals.",
        searchText: "chiral multifold semimetals rhsi cosi",
      },
      {
        id: `vault-${sha256("exam-src").slice(0, 24)}`,
        title: "IELTS Reading Testbank Practice",
        kind: "document",
        language: "en",
        level: "B1-B2",
        levels: ["B1-B2"],
        inferredLevel: false,
        category: "exam-testbank",
        skillTags: ["reading"],
        sourceId: "src-exam-1",
        sourcePath: "testbank-sample-20-tests.md",
        sourceHash: sha256("exam-body"),
        startLine: 1,
        endLine: 90,
        excerpt: "Practice IELTS academic passages.",
        searchText: "ielts reading testbank practice",
      },
    ];
    writeFileSync(
      join(root, "catalog.json"),
      JSON.stringify({
        schemaVersion: 1,
        revision: sha256("rev-1"),
        items,
      }),
      "utf8",
    );

    const store = createVaultStore({ root });
    const allRes = await store.search({});
    assert.equal(allRes.total, 3);
    assert.equal(
      allRes.items.find((i) => i.sourcePath.startsWith("graded-readers/"))
        ?.qualityTier,
      "graded-core",
    );
    assert.equal(
      allRes.items.find((i) => i.sourcePath.startsWith("master-"))?.qualityTier,
      "ai-academic-draft",
    );
    assert.equal(
      allRes.items.find((i) => i.sourcePath.startsWith("testbank-"))
        ?.qualityTier,
      "exam-source",
    );
    for (const item of allRes.items) {
      assert.ok(
        typeof item.readingMinutes === "number" && item.readingMinutes >= 1,
      );
    }

    const noDrafts = await store.search({ includeAcademicDrafts: false });
    assert.equal(noDrafts.total, 2);
    assert.equal(
      noDrafts.items.some((i) => i.qualityTier === "ai-academic-draft"),
      false,
    );

    const gradedOnly = await store.search({ qualityTier: ["graded-core"] });
    assert.equal(gradedOnly.total, 1);
    assert.equal(gradedOnly.items[0]!.sourcePath, "graded-readers/en-a1-01.md");

    app = Fastify();
    registerVaultRoutes(app, secret, store);
    const httpNoDrafts = await app.inject({
      method: "GET",
      url: "/v1/vault?includeAcademicDrafts=false",
      headers,
    });
    assert.equal(httpNoDrafts.statusCode, 200);
    assert.equal(httpNoDrafts.json().data.total, 2);

    const httpGraded = await app.inject({
      method: "GET",
      url: "/v1/vault?qualityTier=graded-core",
      headers,
    });
    assert.equal(httpGraded.statusCode, 200);
    assert.equal(httpGraded.json().data.total, 1);
  } finally {
    await app?.close();
    rmSync(root, { recursive: true, force: true });
  }
});

test("TaiLieu/graded-readers contains 60 valid 5-part Graded Readers (30 EN + 30 ZH)", () => {
  const tailieuRoot = "D:/Desktop/t-i-2/TaiLieu";
  const readerFiles = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) return readerFiles(full);
      return /\.md$/i.test(entry.name) && !/^(readme|00-index)\.md$/i.test(entry.name) ? [full] : [];
    });
  const gradedReaderDirs = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = join(dir, entry.name);
      if (!entry.isDirectory()) return [];
      return entry.name === "graded-readers" ? [full] : gradedReaderDirs(full);
    });
  const dirs = gradedReaderDirs(tailieuRoot);
  assert.ok(dirs.length > 0, "Missing graded-readers directories in TaiLieu");
  const files = dirs.flatMap((dir) => readerFiles(dir));
  assert.equal(files.length, 60, "Expected 60 graded reader files on disk");
  const countFor = (lang: string) =>
    dirs.filter((dir) => basename(join(dir, "..")) === lang).flatMap((dir) => readerFiles(dir)).length;
  assert.equal(countFor("en"), 30);
  assert.equal(countFor("zh"), 30);

  const report = auditTailieuQuality();
  assert.equal(report.gradedReaderCount, 60, "Expected 60 graded reader files");
  assert.equal(
    report.gradedReaderValidCount,
    60,
    `Invalid graded readers: ${JSON.stringify(report.gradedReaderFailures)}`,
  );
  assert.equal(report.nonLockedDuplicateH1s.length, 0);
});
