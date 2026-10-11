import test from "node:test";
import assert from "node:assert/strict";
import { studyDays } from "../apps/web/src/study-calendar.js";

test("calendar includes the server's credited Vietnam day after local midnight", () => {
  const days = studyDays("2026-10-10T17:30:00.000Z", "Asia/Saigon");
  assert.equal(days.at(-1), "2026-10-11");
  assert.equal(days.at(-2), "2026-10-10");
  assert.equal(days.length, 28);
  assert.equal(new Set(days).size, 28);
});

test("calendar changes day at the credit timezone boundary, not UTC midnight", () => {
  assert.equal(
    studyDays("2026-12-31T16:59:59.999Z", "Asia/Saigon").at(-1),
    "2026-12-31",
  );
  assert.equal(
    studyDays("2026-12-31T17:00:00.000Z", "Asia/Saigon").at(-1),
    "2027-01-01",
  );
});

test("calendar keeps distinct consecutive civil dates across daylight saving and leap day", () => {
  const spring = studyDays("2026-03-08T08:30:00.000Z", "America/New_York");
  assert.deepEqual(spring.slice(-3), [
    "2026-03-06",
    "2026-03-07",
    "2026-03-08",
  ]);
  const fall = studyDays("2026-11-01T06:30:00.000Z", "America/New_York");
  assert.deepEqual(fall.slice(-3), ["2026-10-30", "2026-10-31", "2026-11-01"]);
  assert.equal(new Set(fall).size, 28);
  assert.deepEqual(
    studyDays("2024-02-29T17:30:00.000Z", "Asia/Saigon").slice(-3),
    ["2024-02-28", "2024-02-29", "2024-03-01"],
  );
});

test("changing the client clock cannot move the server-provided calendar", () => {
  const original = Date.now;
  try {
    Date.now = () => new Date("2099-12-31T23:59:59Z").getTime();
    assert.equal(
      studyDays("2026-10-10T17:30:00.000Z", "Asia/Saigon").at(-1),
      "2026-10-11",
    );
    assert.equal(
      studyDays("2026-10-10T01:30:00.000Z", "America/New_York").at(-1),
      "2026-10-09",
    );
  } finally {
    Date.now = original;
  }
});
