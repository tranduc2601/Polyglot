import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { summarizeObservations } from "../packages/contracts/exam-observation.js";
import type { ObservationReview } from "../packages/contracts/exam-observation-review.js";

test("review history displays the learner explanation and staff decision in every UI locale without changing a grade", async () => {
  const module = await import("../apps/web/src/exam-review.js").catch(
    () => null,
  );
  assert.equal(
    typeof module?.ObservationReviewView,
    "function",
    "An owned explanation and review history surface is required",
  );
  const review: ObservationReview = {
    case: {
      resourceId: "resource",
      ownerId: "private-owner",
      state: "appealed",
      revision: 2,
      summary: summarizeObservations(["q"], ["q"], []),
      createdAt: "2026-10-20T12:00:00Z",
      updatedAt: "2026-10-20T12:01:00Z",
    },
    actions: [
      {
        action: "open",
        note: "Please explain this interruption.",
        revision: 1,
        actorRole: "admin",
        createdAt: "2026-10-20T12:00:00Z",
      },
      {
        action: "explain",
        note: "My microphone permission window appeared.",
        revision: 2,
        actorRole: "learner",
        createdAt: "2026-10-20T12:01:00Z",
      },
    ],
  };
  for (const [locale, label] of [
    ["en", "Examination review"],
    ["vi", "Rà soát bài thi"],
    ["zh", "测评复核"],
  ] as const) {
    const html = renderToStaticMarkup(
      createElement(module!.ObservationReviewView, { review, locale }),
    );
    assert.ok(html.includes(label));
    assert.ok(html.includes(review.actions[1]!.note));
    assert.ok(
      !html.includes("private-owner"),
      "Learner copy should not disclose internal account IDs",
    );
    assert.ok(
      !html.includes("cheating") &&
        !html.includes("gian lận") &&
        !html.includes("100%"),
    );
  }
});
