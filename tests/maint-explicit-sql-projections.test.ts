import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const GUARDED_FILES = [
  "apps/learning/repository.ts",
  "apps/learning/repo/migrations.ts",
  "apps/learning/repo/catalog-read.ts",
  "apps/learning/repo/attempts.ts",
  "apps/learning/repo/erasure.ts",
  "apps/learning/pet.ts",
  "apps/learning/testbank.ts",
  "apps/identity/product-feedback.ts",
  "apps/identity/repository.ts",
  "apps/community/repository.ts",
  "apps/community/exam-observations.ts",
  "apps/community/room-media.ts",
  "apps/learning/checkpoint-repository.ts",
  "apps/learning/exam-observations.ts",
  "apps/tutor/global-assistant.ts",
] as const;

const SELECT_STAR_RE = new RegExp("\\bSELECT\\s+(?:[a-z_][a-z0-9_]*\\.)?\\*", "gi");

function findSelectStarViolations(source: string): Array<{ line: number; snippet: string }> {
  const violations: Array<{ line: number; snippet: string }> = [];
  const matches = source.matchAll(SELECT_STAR_RE);
  for (const match of matches) {
    const index = match.index ?? 0;
    const line = source.slice(0, index).split("\n").length;
    const lineText = source.split(/\r?\n/)[line - 1]?.trim() ?? match[0];
    violations.push({ line, snippet: lineText });
  }
  return violations;
}

test("MAINT-03: SELECT * detector distinguishes wildcard projections from count(*)", () => {
  assert.equal(findSelectStarViolations("SELECT count(*) FROM languages").length, 0);
  assert.equal(findSelectStarViolations("SELECT count(*)::int AS n FROM matches").length, 0);
  assert.equal(findSelectStarViolations("SELECT code, name FROM languages").length, 0);
  assert.equal(findSelectStarViolations("SELECT * FROM languages").length, 1);
  assert.equal(findSelectStarViolations("SELECT a.*, r.result FROM learning_attempts a").length, 1);
  assert.equal(findSelectStarViolations("SELECT\n  q.*\nFROM queue_tickets q").length, 1);
});

test("MAINT-03: all five guarded backend files contain zero SELECT * or SELECT <alias>.* statements", async () => {
  const repoRoot = resolve(process.cwd());
  for (const relPath of GUARDED_FILES) {
    const content = await readFile(resolve(repoRoot, relPath), "utf8");
    const violations = findSelectStarViolations(content);
    assert.deepEqual(
      violations,
      [],
      `${relPath} must not contain SELECT * or SELECT <alias>.* projections`,
    );
  }
});
