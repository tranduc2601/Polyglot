import test from "node:test";
import assert from "node:assert/strict";
import {
  ZERO_START_MASTERY_NODES,
  ZERO_START_MASTERY_EDGES,
  validateMasteryDag,
  computeUpdatedMastery,
  detectRootBridge,
  lessonConceptIdsFor,
  type ConceptMasteryState,
} from "../packages/contracts/mastery-graph.js";

test("validateMasteryDag accepts ZERO_START graph and rejects cycles or dangling refs", () => {
  assert.ok(ZERO_START_MASTERY_NODES.length >= 10);
  assert.ok(ZERO_START_MASTERY_EDGES.length >= 8);
  assert.doesNotThrow(() =>
    validateMasteryDag(ZERO_START_MASTERY_NODES, ZERO_START_MASTERY_EDGES),
  );

  // Cycle A -> B -> A must throw MASTERY_GRAPH_CYCLE
  const cycleNodes = ZERO_START_MASTERY_NODES.slice(0, 2);
  const [n0, n1] = cycleNodes;
  assert.ok(n0 && n1);
  assert.throws(
    () =>
      validateMasteryDag(cycleNodes, [
        { prerequisiteId: n0.id, dependentId: n1.id },
        { prerequisiteId: n1.id, dependentId: n0.id },
      ]),
    /MASTERY_GRAPH_CYCLE/,
  );

  // Self-loop A -> A must also throw MASTERY_GRAPH_CYCLE
  assert.throws(
    () =>
      validateMasteryDag([n0], [{ prerequisiteId: n0.id, dependentId: n0.id }]),
    /MASTERY_GRAPH_CYCLE/,
  );

  // Missing endpoint node must throw
  assert.throws(
    () =>
      validateMasteryDag([n0], [{ prerequisiteId: n0.id, dependentId: "nonexistent:node" }]),
    /MASTERY_GRAPH_INVALID_EDGE/,
  );
});

test("computeUpdatedMastery enforces EWMA weights (0.30 pass / 0.40 fail) and 7-day fail streak", () => {
  // First attempt fail (0.0 -> alpha=0.40 => 0.5*0.6 + 0.4*0 = 0.30, failStreak7d=1)
  const s1 = computeUpdatedMastery(undefined, 0, true, "2026-12-10T01:00:00Z");
  assert.ok(Math.abs(s1.masteryScore - 0.3) < 1e-9);
  assert.equal(s1.failStreak7d, 1);
  assert.equal(s1.totalAttempts, 1);

  // 2nd & 3rd fails within 7 days
  const s2 = computeUpdatedMastery({ conceptId: "c1", ...s1 }, false, true, "2026-12-10T02:00:00Z");
  const s3 = computeUpdatedMastery({ conceptId: "c1", ...s2 }, false, true, "2026-12-10T03:00:00Z");
  assert.equal(s3.failStreak7d, 3);
  assert.equal(s3.totalAttempts, 3);
  assert.ok(Math.abs(s3.masteryScore - 0.108) < 1e-9);

  // Out-of-7d failure resets streak to 1 instead of stacking stale failures
  const staleFail = computeUpdatedMastery({ conceptId: "c1", ...s3 }, 0.2, false, "2026-12-20T03:00:00Z");
  assert.equal(staleFail.failStreak7d, 1);

  // Pass (outcome >= 0.7 -> alpha=0.30, resets failStreak7d to 0)
  const passed = computeUpdatedMastery({ conceptId: "c1", ...s3 }, true, true, "2026-12-10T04:00:00Z");
  assert.equal(passed.failStreak7d, 0);
  assert.ok(Math.abs(passed.masteryScore - (0.3 * 1 + 0.7 * s3.masteryScore)) < 1e-9);
});

test("detectRootBridge surfaces nearest root prerequisite bridge with enforcedInZeroStart flag", () => {
  const zhConcepts = lessonConceptIdsFor("zh-hsk0-04");
  assert.ok(zhConcepts.length > 0);

  const states: Record<string, ConceptMasteryState> = {
    "zh:tone:pair-2-3": {
      conceptId: "zh:tone:pair-2-3",
      masteryScore: 0.25,
      failStreak7d: 3,
      totalAttempts: 4,
      lastEventAt: "2026-12-10T05:00:00Z",
    },
  };

  const zeroModeBridges = detectRootBridge(
    zhConcepts,
    ZERO_START_MASTERY_EDGES,
    states,
    "zero_start",
    ZERO_START_MASTERY_NODES,
  );
  assert.ok(zeroModeBridges.length >= 1);
  const b0 = zeroModeBridges[0]!;
  assert.equal(b0.prerequisiteConceptId, "zh:tone:pair-2-3");
  assert.equal(b0.reasonCode, "FAIL_STREAK_ROOT");
  assert.equal(b0.estimatedMinutes, 2);
  assert.equal(b0.enforcedInZeroStart, true);
  assert.equal(b0.bridgeLessonId, "zh-hsk0-01");

  const stdBridges = detectRootBridge(
    zhConcepts,
    ZERO_START_MASTERY_EDGES,
    {
      "zh:tone:pair-2-3": {
        conceptId: "zh:tone:pair-2-3",
        masteryScore: 0.45,
        failStreak7d: 1,
        totalAttempts: 2,
        lastEventAt: "2026-12-10T05:00:00Z",
      },
    },
    "standard",
    ZERO_START_MASTERY_NODES,
  );
  assert.ok(stdBridges.length >= 1);
  assert.equal(stdBridges[0]!.reasonCode, "LOW_PREREQ_MASTERY");
  assert.equal(stdBridges[0]!.enforcedInZeroStart, false);
});
