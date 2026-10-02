import { test } from "node:test";
import assert from "node:assert/strict";
import { gradeStrokes, templates } from "../packages/contracts/handwriting.js";
test("handwriting: sampled geometry distinguishes correct path, reversed direction, missing and extra strokes", () => {
  assert.equal(gradeStrokes("人", templates["人"]!).score, 100);
  assert.ok(
    gradeStrokes(
      "人",
      templates["人"]!.map((s) => [...s].reverse()),
    ).score < 80,
  );
  assert.ok(gradeStrokes("人", []).score < 10);
  assert.ok(
    gradeStrokes("人", [
      ...templates["人"]!,
      [
        [1, 1],
        [2, 2],
      ],
    ]).score < 100,
  );
});
