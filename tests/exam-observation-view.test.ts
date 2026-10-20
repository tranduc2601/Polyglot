import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { summarizeObservations } from "../packages/contracts/exam-observation.js";

test("learner observation summary preserves unknown timings and labels estimates in all three UI languages", async () => {
  const module =
    await import("../apps/web/src/exam-observation-summary.js").catch(
      () => null,
    );
  assert.equal(
    typeof module?.ObservationSummaryView,
    "function",
    "An owner-facing timing summary is required",
  );
  const missing = summarizeObservations(["q1", "q2"], ["q1"], []);
  for (const [locale, title, warning] of [
    ["en", "Answering time", "Some timing could not be recorded"],
    ["vi", "Thời gian làm bài", "Một phần thời gian chưa được ghi nhận"],
    ["zh", "答题时间", "部分计时未能记录"],
  ] as const) {
    const html = renderToStaticMarkup(
      createElement(module!.ObservationSummaryView, {
        summary: missing,
        locale,
      }),
    );
    assert.ok(html.includes(title));
    assert.ok(html.includes(warning));
    assert.ok(html.includes("—"));
    assert.ok(
      !html.includes("q1") && !html.includes("q2"),
      "Internal question IDs must not become learner copy",
    );
    assert.ok(!html.includes("0.0 s"), "Unknown question time is not zero");
    assert.ok(!html.includes("cheating") && !html.includes("gian lận"));
  }
});

test("observation result presents mean and active duration independently of grade", async () => {
  const module =
    await import("../apps/web/src/exam-observation-summary.js").catch(
      () => null,
    );
  assert.equal(typeof module?.ObservationSummaryView, "function");
  const summary = {
    ...summarizeObservations(["q1"], ["q1"], []),
    quality: "observed-estimate" as const,
    meanAnswerMs: 1500,
    activeVisibleMs: 4000,
    eventCount: 4,
    hiddenEpisodes: 2,
    fullscreenExits: 1,
    flags: [],
  };
  const html = renderToStaticMarkup(
    createElement(module!.ObservationSummaryView, { summary, locale: "en" }),
  );
  assert.ok(html.includes("1.5"));
  assert.ok(html.includes("4"));
  assert.ok(html.includes("Estimate"));
  assert.ok(!html.includes("100%") && !html.includes("Not passed"));
});

test("malformed timing responses cannot crash result rendering or invent a finite average", async () => {
  const module = await import("../apps/web/src/exam-observation-summary.js");
  assert.equal(typeof module.validObservationSummary, "function");
  const good = summarizeObservations(["q1"], ["q1"], []);
  assert.equal(module.validObservationSummary(good), true);
  for (const value of [
    null,
    [],
    {},
    { ...good, questions: null },
    { ...good, meanAnswerMs: Infinity },
    { ...good, eventCount: 257 },
    {
      ...good,
      questions: [{ questionId: "q1", activeMs: "0", reliable: true }],
    },
  ])
    assert.equal(module.validObservationSummary(value), false);
});
