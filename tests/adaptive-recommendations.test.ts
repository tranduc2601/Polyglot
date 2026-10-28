import test from "node:test";
import assert from "node:assert/strict";
import { prioritizeAdaptiveRecommendations } from "../apps/web/src/enrollment-focus.js";

test("real recommendation prioritization never invents a numeric score for string labels", () => {
  assert.deepEqual(prioritizeAdaptiveRecommendations([], ["writing", "speaking"]), []);
  assert.deepEqual(prioritizeAdaptiveRecommendations([{ skill: "listening", score: -10 }, { skill: "writing", score: NaN }, { skill: "reading", score: Infinity }], []), []);
  const result = prioritizeAdaptiveRecommendations([{ skill: "writing", score: 40 }], [{ skill: "writing", score: 10 }, { skill: "reading", score: 20 }]);
  assert.deepEqual(result.map(item => [item.skill, item.score]), [["reading", 20], ["writing", 40]], "Current server plan takes precedence over an earlier grade");
});
