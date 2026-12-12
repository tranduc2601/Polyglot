import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  INACTIVITY_REVISIT_MS,
  completeTour,
  evaluateTourTrigger,
  readTourState,
  writeTourState,
  type SimpleStorage,
} from "../apps/web/src/tour-state.js";
import { GuidedTour } from "../apps/web/src/guided-tour.js";

(globalThis as unknown as { React: typeof React }).React = React;

function createMemoryStorage(): SimpleStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
  };
}

test("Guided tour triggers on first visit, per-route first visit, and >=30-day inactivity return", () => {
  const store = createMemoryStorage();
  const t0 = 1_700_000_000_000;

  assert.deepEqual(evaluateTourTrigger(null, "home", t0), {
    trigger: "first_visit",
    tourId: "welcome",
  });

  const afterWelcome = completeTour(null, "welcome", "home", t0);
  writeTourState("u-1", afterWelcome, store);
  assert.deepEqual(readTourState("u-1", store), afterWelcome);

  assert.equal(evaluateTourTrigger(afterWelcome, "home", t0 + 60_000), null);

  assert.deepEqual(evaluateTourTrigger(afterWelcome, "courses", t0 + 120_000), {
    trigger: "first_route",
    tourId: "courses",
  });

  const afterCourses = completeTour(afterWelcome, "courses", "courses", t0 + 180_000);
  assert.equal(evaluateTourTrigger(afterCourses, "courses", t0 + 240_000), null);

  assert.equal(
    evaluateTourTrigger(afterCourses, "courses", t0 + INACTIVITY_REVISIT_MS - 1_000),
    null,
  );
  assert.deepEqual(
    evaluateTourTrigger(afterCourses, "courses", t0 + INACTIVITY_REVISIT_MS + 180_000),
    {
      trigger: "returning_30d",
      tourId: "welcome",
    },
  );
});

test("GuidedTour strictly renders empty string when examMode is true", () => {
  const html = renderToStaticMarkup(
    React.createElement(GuidedTour, {
      userId: "u-1",
      page: "home",
      locale: "vi",
      examMode: true,
      studyFocus: false,
    }),
  );
  assert.equal(html, "");
});
