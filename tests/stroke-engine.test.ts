import test from "node:test";
import assert from "node:assert/strict";
import * as handwriting from "../packages/contracts/handwriting.js";
import {
  strokeDataUrl,
  practiceResult,
  medianToPad,
} from "../packages/contracts/handwriting.js";

test("local stroke lookup validates one Han character and never creates a remote or traversal URL", () => {
  assert.equal(strokeDataUrl("人"), "/strokes/v2.0.1/4e.json");
  assert.equal(strokeDataUrl("龍"), "/strokes/v2.0.1/9f.json");
  for (const invalid of ["", "你好", "../x", "A", "🙂"])
    assert.throws(() => strokeDataUrl(invalid));
});

test("practice accuracy penalizes retries and remains explicitly assisted", () => {
  assert.deepEqual(practiceResult("人", 2, 0, 0), {
    character: "人",
    expectedStrokes: 2,
    mistakes: 0,
    hints: 0,
    score: 100,
    assisted: true,
    certifiedRecognition: false,
    rubric: "hanzi-writer-practice-v1",
  });
  assert.equal(practiceResult("人", 2, 2, 1).score, 50);
  assert.equal(practiceResult("人", 2, 8, 0).score, 20);
});

test("stroke marker uses the actual median start with the same centered and inverted coordinates as the character", () => {
  assert.deepEqual(medianToPad([0, 900], 320, 24), { x: 24, y: 24 });
  assert.deepEqual(medianToPad([1024, -124], 320, 24), { x: 296, y: 296 });
  assert.deepEqual(medianToPad([512, 388], 320, 24), { x: 160, y: 160 });
});

test("partial stroke drafts reject corrupt, wrong-owner, changed-data and impossible progress before native quiz resume", () => {
  const parse = (
    handwriting as unknown as {
      parsePracticeDraft(
        raw: string | null,
        userId: string,
        character: string,
        expectedStrokes: number,
      ): unknown;
    }
  ).parsePracticeDraft;
  assert.equal(
    typeof parse,
    "function",
    "A validated partial-practice reader is required",
  );
  const draft = {
    version: 1,
    dataVersion: "2.0.1",
    userId: "owner-one",
    character: "学",
    expectedStrokes: 8,
    correctStrokes: 2,
    mistakes: 3,
    hints: 1,
    guided: false,
  };
  assert.deepEqual(parse(JSON.stringify(draft), "owner-one", "学", 8), draft);
  for (const raw of [null, "{", "[]", "null"])
    assert.equal(parse(raw, "owner-one", "学", 8), null);
  for (const change of [
    { version: 2 },
    { dataVersion: "2.0.2" },
    { userId: "owner-two" },
    { character: "人" },
    { expectedStrokes: 7 },
    { correctStrokes: -1 },
    { correctStrokes: 8 },
    { correctStrokes: 2.5 },
    { mistakes: -1 },
    { mistakes: 1e12 },
    { hints: "1" },
    { guided: "false" },
  ])
    assert.equal(
      parse(JSON.stringify({ ...draft, ...change }), "owner-one", "学", 8),
      null,
    );
});
