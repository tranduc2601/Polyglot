import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { deflateSync, inflateSync } from "node:zlib";
import {
  createVaultStore,
  sanitizeVaultMarkdown,
} from "../apps/learning/vault.js";

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

function unpackSections(buf: Buffer): Buffer[] {
  const count = buf.readUInt32LE(0);
  const lengths: number[] = [];
  let pos = 4;
  for (let i = 0; i < count; i++) {
    lengths.push(buf.readUInt32LE(pos));
    pos += 4;
  }
  const out: Buffer[] = [];
  for (let i = 0; i < count; i++) {
    const len = lengths[i]!;
    out.push(buf.subarray(pos, pos + len));
    pos += len;
  }
  return out;
}

function packSections(sections: Buffer[]): Buffer {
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

async function buildFixtureVault(root: string, count = 210) {
  await mkdir(join(root, "documents"), { recursive: true });
  const firstHash = sha256("p1-safe-doc-0");
  await writeFile(
    join(root, "documents", `${firstHash}.md`),
    "# Safe Document\nSafe vault content line.\n",
    "utf8",
  );
  await writeFile(join(root, "secret.md"), "TOP_SECRET_OUTSIDE_DOCUMENTS\n", "utf8");
  await writeFile(join(root, "catalog.md"), "CATALOG_TRAVERSAL_LEAK\n", "utf8");

  const items = Array.from({ length: count }, (_, i) => {
    const sourceHash = i === 0 ? firstHash : sha256(`p1-doc-${i}`);
    return {
      id: `vault-${sha256(`p1-item-${i}`).slice(0, 24)}`,
      title: i === 0 ? "Safe Primary Study Resource" : `Auxiliary Study Note ${i}`,
      kind: "document" as const,
      language: "en" as const,
      level: "B1-B2" as const,
      levels: ["B1-B2" as const],
      inferredLevel: false,
      category: "core-communication" as const,
      skillTags: ["reading" as const],
      sourceId: `p1-src-${i}`,
      sourcePath: `corpus/p1-doc-${i}.md`,
      sourceHash,
      startLine: 1,
      endLine: 20,
      excerpt: `Excerpt ${i}`,
      searchText: i === 0 ? "safe primary study resource" : `auxiliary study note ${i}`,
    };
  });

  await writeFile(
    join(root, "catalog.json"),
    JSON.stringify({
      schemaVersion: 1,
      revision: sha256("p1-vault-revision"),
      items,
    }),
    "utf8",
  );
  return { firstItem: items[0]!, firstHash };
}

test("p1-a: Vault v4 cache rejects tampered sourceHash traversal and rebuilds cleanly", async () => {
  const root = await mkdtemp(join(tmpdir(), "sec-vault-p1a-hash-"));
  const prevEnv = process.env.POLYGLOT_VAULT_INDEX_CACHE;
  try {
    process.env.POLYGLOT_VAULT_INDEX_CACHE = "1";
    const { firstItem, firstHash } = await buildFixtureVault(root, 210);
    const cachePath = join(root, ".vault-index-v2.json");

    await createVaultStore({ root }).search({ q: "safe primary", pageSize: 10 });
    const baseEnvelope = JSON.parse(await readFile(cachePath, "utf8")) as {
      payload: string;
      [key: string]: unknown;
    };

    for (const badHash of ["../secret", "../catalog", "../../etc/passwd"]) {
      const sections = unpackSections(
        inflateSync(Buffer.from(baseEnvelope.payload, "base64")),
      );
      const block = JSON.parse(sections[0]!.toString("utf8")) as {
        sources: [string, string, string][];
        rows: unknown[][];
      };
      block.sources[0]![2] = badHash;
      sections[0] = Buffer.from(JSON.stringify(block), "utf8");
      const tamperedPayload = deflateSync(packSections(sections)).toString("base64");
      await writeFile(
        cachePath,
        JSON.stringify({ ...baseEnvelope, payload: tamperedPayload }),
        "utf8",
      );

      const store = createVaultStore({ root });
      const detail = await store.resource(firstItem.id);
      assert.equal(detail.sourceHash, firstHash);
      assert.equal(detail.markdown.includes("Safe vault content line."), true);
      assert.equal(detail.markdown.includes("TOP_SECRET_OUTSIDE_DOCUMENTS"), false);
      assert.equal(detail.markdown.includes("CATALOG_TRAVERSAL_LEAK"), false);

      const rebuilt = JSON.parse(await readFile(cachePath, "utf8")) as {
        payload: string;
      };
      assert.notEqual(rebuilt.payload, tamperedPayload);
    }
  } finally {
    if (prevEnv === undefined) delete process.env.POLYGLOT_VAULT_INDEX_CACHE;
    else process.env.POLYGLOT_VAULT_INDEX_CACHE = prevEnv;
    await rm(root, { recursive: true, force: true });
  }
});

test("p1-a: Vault v4 cache rejects tampered item id and enforces resource() path containment", async () => {
  const root = await mkdtemp(join(tmpdir(), "sec-vault-p1a-id-"));
  const prevEnv = process.env.POLYGLOT_VAULT_INDEX_CACHE;
  try {
    process.env.POLYGLOT_VAULT_INDEX_CACHE = "1";
    const { firstItem } = await buildFixtureVault(root, 210);
    const cachePath = join(root, ".vault-index-v2.json");

    await createVaultStore({ root }).search({ q: "safe primary", pageSize: 10 });
    const baseEnvelope = JSON.parse(await readFile(cachePath, "utf8")) as {
      payload: string;
      [key: string]: unknown;
    };

    const sections = unpackSections(
      inflateSync(Buffer.from(baseEnvelope.payload, "base64")),
    );
    const block = JSON.parse(sections[0]!.toString("utf8")) as {
      rows: unknown[][];
    };
    block.rows[0]![0] = "../evil";
    sections[0] = Buffer.from(JSON.stringify(block), "utf8");
    const tamperedPayload = deflateSync(packSections(sections)).toString("base64");
    await writeFile(
      cachePath,
      JSON.stringify({ ...baseEnvelope, payload: tamperedPayload }),
      "utf8",
    );

    const store = createVaultStore({ root });
    const searchRes = await store.search({ q: "safe primary", pageSize: 10 });
    assert.equal(searchRes.total, 1);
    assert.equal(searchRes.items[0]!.id, firstItem.id);
    assert.match(searchRes.items[0]!.id, /^vault-[a-f0-9]{24}$/);

    const vaultSource = await readFile(resolve("apps/learning/vault.ts"), "utf8");
    assert.match(vaultSource, /resolve\(root,\s*["']documents["']\)/);
    assert.match(vaultSource, /startsWith\([^)]*\+\s*sep\)/);
  } finally {
    if (prevEnv === undefined) delete process.env.POLYGLOT_VAULT_INDEX_CACHE;
    else process.env.POLYGLOT_VAULT_INDEX_CACHE = prevEnv;
    await rm(root, { recursive: true, force: true });
  }
});

test("p1-b: exam-testbank redacts 1-3 space indented answer-key headings while keeping safe prose", () => {
  const markdown = [
    "## Reading Passage",
    "Visible introductory passage for learners.",
    " ## Answer Key",
    "1. A - One-space secret rationale",
    "## Passage Two",
    "Visible second passage.",
    "  ## Answer Key",
    "2. B - Two-space secret rationale",
    "## Passage Three",
    "Visible third passage.",
    "   ## Answer Key",
    "3. C - Three-space secret rationale",
    "   ### Sub-heading hidden",
    "4. D - Nested secret rationale",
    "## Passage Four",
    "Visible fourth passage.",
    "   ## Đa\u0301p a\u0301n",
    "5. E - NFD indented secret rationale",
    "## Final Safe Section",
    "Final visible prose remains intact.",
  ].join("\n");

  const redacted = sanitizeVaultMarkdown(markdown, "exam-testbank");
  assert.equal(redacted.includes("One-space secret rationale"), false);
  assert.equal(redacted.includes("Two-space secret rationale"), false);
  assert.equal(redacted.includes("Three-space secret rationale"), false);
  assert.equal(redacted.includes("Nested secret rationale"), false);
  assert.equal(redacted.includes("NFD indented secret rationale"), false);
  assert.equal(redacted.includes("Visible introductory passage for learners."), true);
  assert.equal(redacted.includes("Visible second passage."), true);
  assert.equal(redacted.includes("Visible third passage."), true);
  assert.equal(redacted.includes("Visible fourth passage."), true);
  assert.equal(redacted.includes("Final visible prose remains intact."), true);
});

test("p1-b: exam-testbank unclosed backtick or tilde fences cannot suppress answer-key redaction", () => {
  const unclosedBacktick = [
    "## Question Stem",
    "Carefully review this prompt.",
    "```",
    "Sample snippet without closing fence",
    "## Answer Key",
    "1. B - Secret behind unclosed backticks",
  ].join("\n");
  const redactedBacktick = sanitizeVaultMarkdown(unclosedBacktick, "exam-testbank");
  assert.equal(redactedBacktick.includes("Carefully review this prompt."), true);
  assert.equal(redactedBacktick.includes("Secret behind unclosed backticks"), false);

  const unclosedBacktickWithInfo = [
    "## Question Stem",
    "Prompt before info fence.",
    "```text",
    "Unclosed info snippet",
    "## Answer Key",
    "1. B - Secret behind unclosed info fence",
  ].join("\n");
  const redactedInfo = sanitizeVaultMarkdown(unclosedBacktickWithInfo, "exam-testbank");
  assert.equal(redactedInfo.includes("Prompt before info fence."), true);
  assert.equal(redactedInfo.includes("Secret behind unclosed info fence"), false);

  const unclosedTilde = [
    "## Question Stem",
    "Prompt before tilde fence.",
    "~~~",
    "Unclosed tilde snippet",
    "## Answer Key",
    "1. C - Secret behind unclosed tilde fence",
  ].join("\n");
  const redactedTilde = sanitizeVaultMarkdown(unclosedTilde, "exam-testbank");
  assert.equal(redactedTilde.includes("Prompt before tilde fence."), true);
  assert.equal(redactedTilde.includes("Secret behind unclosed tilde fence"), false);

  const pairedFences = [
    "## Question Stem",
    "```text",
    "## Answer Key inside paired backtick fence stays literal",
    "```",
    "~~~text",
    "## Answer Key inside paired tilde fence stays literal",
    "~~~",
    "## Answer Key",
    "1. D - Real answer after paired fences",
    "## Safe Tail",
    "Safe tail prose.",
  ].join("\n");
  const redactedPaired = sanitizeVaultMarkdown(pairedFences, "exam-testbank");
  assert.equal(
    redactedPaired.includes("## Answer Key inside paired backtick fence stays literal"),
    true,
  );
  assert.equal(
    redactedPaired.includes("## Answer Key inside paired tilde fence stays literal"),
    true,
  );
  assert.equal(redactedPaired.includes("Real answer after paired fences"), false);
  assert.equal(redactedPaired.includes("Safe tail prose."), true);
});

test("p1-b: exam-testbank redacts numbered, plus-bullet, underscore, and NFD Vietnamese answer lines", () => {
  const markdown = [
    "## Practice Questions",
    "1. Read the passage carefully before selecting a response.",
    "+ The key factor in semiconductor design is lithography.",
    "__Note__: Focus on context clues in paragraph two.",
    "Đáp án này cần được học viên tự suy luận từ ngữ cảnh.",
    "Question 1: Which statement best summarizes the author's view?",
    "1. Answer: B",
    "2) Correct Answer: C",
    "+ Answer: C",
    "+ Đáp án đúng: D",
    "__Answer__: D",
    "_Correct Answer_: A",
    "- __Answer__: B",
    "Đa\u0301p a\u0301n: A",
    "Đa\u0301p a\u0301n đu\u0301ng: B",
    "Lơ\u0300i gia\u0309i: C",
  ].join("\n");

  const redacted = sanitizeVaultMarkdown(markdown, "exam-testbank");
  assert.equal(
    redacted.includes("1. Read the passage carefully before selecting a response."),
    true,
  );
  assert.equal(
    redacted.includes("+ The key factor in semiconductor design is lithography."),
    true,
  );
  assert.equal(
    redacted.includes("__Note__: Focus on context clues in paragraph two."),
    true,
  );
  assert.equal(
    redacted.includes("Đáp án này cần được học viên tự suy luận từ ngữ cảnh."),
    true,
  );
  assert.equal(
    redacted.includes("Question 1: Which statement best summarizes the author's view?"),
    true,
  );
  assert.equal(redacted.includes("1. Answer: B"), false);
  assert.equal(redacted.includes("2) Correct Answer: C"), false);
  assert.equal(redacted.includes("+ Answer: C"), false);
  assert.equal(redacted.includes("+ Đáp án đúng: D"), false);
  assert.equal(redacted.includes("__Answer__: D"), false);
  assert.equal(redacted.includes("_Correct Answer_: A"), false);
  assert.equal(redacted.includes("- __Answer__: B"), false);
  assert.equal(redacted.includes("Đa\u0301p a\u0301n: A"), false);
  assert.equal(redacted.includes("Đa\u0301p a\u0301n đu\u0301ng: B"), false);
  assert.equal(redacted.includes("Lơ\u0300i gia\u0309i: C"), false);
  const redactedCount = redacted.match(/\[Redacted Answer Key\]/g)?.length ?? 0;
  assert.equal(redactedCount, 10);
});
