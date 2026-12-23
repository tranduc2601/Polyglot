import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

type ParsedVaultLesson = {
  id: string;
  courseId: string;
  text: string;
  vocabulary: { term: string; pinyin?: string; meaning: Record<string, string> }[];
  questions: { type: string; prompt: string; answer: string }[];
  provenance: { kind: string };
  vaultSource: { originalUnit: string };
};

async function loadParsePackagedUnits(): Promise<
  (markdown: string, sourcePath: string, sourceHash: string) => ParsedVaultLesson[]
> {
  const modUrl = pathToFileURL(resolve("scripts/compile-vault-lessons.mjs")).href;
  const mod = (await import(modUrl)) as {
    parsePackagedUnits: (markdown: string, sourcePath: string, sourceHash: string) => ParsedVaultLesson[];
  };
  return mod.parsePackagedUnits;
}

const TAILIEU_ROOT = resolve("../..", "TaiLieu");

function findTailieuFile(name: string, dir = TAILIEU_ROOT): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? findTailieuFile(name, join(dir, entry.name))
      : entry.name === name
        ? [join(dir, entry.name)]
        : [],
  );
}

function resolveTailieuFile(name: string): string {
  const matches = findTailieuFile(name);
  assert.equal(matches.length, 1, `Expected exactly one ${name} in TaiLieu, found ${matches.length}`);
  return matches[0]!;
}

test("TaiLieu Cycle 31 (Personal Finance & Cross-Border E-Commerce) compiles cleanly via parsePackagedUnits", async () => {
  const parsePackagedUnits = await loadParsePackagedUnits();
  const filePath = resolveTailieuFile("master-packaged-practical-cycle-31.md");
  const raw = readFileSync(filePath, "utf8");
  assert.match(raw, /\[PROVENANCE:\s*AI-SYNTHESIZED\]/);
  const sha = createHash("sha256").update(raw, "utf8").digest("hex");
  const lessons = parsePackagedUnits(raw, "master-packaged-practical-cycle-31.md", sha);

  assert.equal(lessons.length, 4);
  assert.deepEqual(
    lessons.map((l) => l.courseId),
    ["en-b2", "zh-4", "en-b1", "zh-3"],
  );
  for (const lesson of lessons) {
    assert.ok(lesson.text.length >= 60, `Passage too short for ${lesson.id}`);
    assert.ok(lesson.vocabulary.length >= 5, `Need >= 5 vocabulary entries for ${lesson.id}`);
    assert.ok(lesson.questions.length >= 5, `Need >= 5 practice questions for ${lesson.id}`);
    assert.equal(lesson.provenance.kind, "AI-SYNTHESIZED");
  }
});

test("TaiLieu Cycle 32 (Behavioral STAR Interviews & Campus Life) compiles cleanly via parsePackagedUnits", async () => {
  const parsePackagedUnits = await loadParsePackagedUnits();
  const filePath = resolveTailieuFile("master-packaged-practical-cycle-32.md");
  const raw = readFileSync(filePath, "utf8");
  assert.match(raw, /\[PROVENANCE:\s*AI-SYNTHESIZED\]/);
  const sha = createHash("sha256").update(raw, "utf8").digest("hex");
  const lessons = parsePackagedUnits(raw, "master-packaged-practical-cycle-32.md", sha);

  assert.equal(lessons.length, 4);
  assert.deepEqual(
    lessons.map((l) => l.courseId),
    ["en-b2", "zh-4", "en-a2", "zh-2"],
  );
  for (const lesson of lessons) {
    assert.ok(lesson.text.length >= 60, `Passage too short for ${lesson.id}`);
    assert.ok(lesson.vocabulary.length >= 5, `Need >= 5 vocabulary entries for ${lesson.id}`);
    assert.ok(lesson.questions.length >= 5, `Need >= 5 practice questions for ${lesson.id}`);
    assert.equal(lesson.provenance.kind, "AI-SYNTHESIZED");
  }
});

test("TaiLieu Simplified vs Traditional Contrast Pack contains 12 radical rules + 100 unique lexical contrast pairs with provenance", () => {
  const filePath = resolveTailieuFile("master-traditional-simplified-contrast-pack.md");
  const raw = readFileSync(filePath, "utf8");
  assert.match(raw, /\[PROVENANCE:\s*AI-SYNTHESIZED\]/);

  const [part1Raw = "", part2Raw = ""] = raw.split("## Part 2");
  const radicalRows = part1Raw
    .split(/\r?\n/)
    .filter((line) => /^\|\s*\d+\s*\|/.test(line))
    .map((line) => line.split("|").slice(1, -1).map((c) => c.trim()));
  assert.equal(radicalRows.length, 12);

  const tableRows = part2Raw
    .split(/\r?\n/)
    .filter((line) => /^\|\s*\d+\s*\|/.test(line))
    .map((line) => line.split("|").slice(1, -1).map((c) => c.trim()));

  assert.equal(tableRows.length, 100);
  const seenPairs = new Set<string>();
  for (const cells of tableRows) {
    assert.ok(cells.length >= 8, `Expected 8 columns, got ${cells.length}`);
    const simplified = cells[1]!;
    const traditional = cells[2]!;
    const pinyin = cells[3]!;
    const hanViet = cells[4]!;
    assert.ok(simplified.length > 0 && traditional.length > 0 && pinyin.length > 0 && hanViet.length > 0);
    const key = `${simplified}::${traditional}`;
    assert.equal(seenPairs.has(key), false, `Duplicate pair found: ${key}`);
    seenPairs.add(key);
  }
});
