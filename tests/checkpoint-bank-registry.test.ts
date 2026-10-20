import test from "node:test";
import assert from "node:assert/strict";
import {
  courses,
  lessons,
  preEditorialLessons,
} from "../apps/learning/content.js";
import { validateCheckpointBank } from "../apps/learning/checkpoint-bank.js";

test("checkpoint bank registry: all current courses resolve an authored bank matching the exact pinned required source", async () => {
  const { loadCheckpointBank } =
    await import("../apps/learning/checkpoint-bank-registry.js");
  for (const course of courses) {
    const units = lessons.filter((l) => l.courseId === course.id);
    const bank = await loadCheckpointBank(course.id, units);
    assert.equal(bank.courseId, course.id);
    assert.equal(bank.entries.length, 20);
    assert.deepEqual(validateCheckpointBank(bank, units), []);
  }
});

test("checkpoint bank registry: retained C1 and Chinese8 source revisions remain assessable after immutable clarifications", async () => {
  const { loadCheckpointBank } =
    await import("../apps/learning/checkpoint-bank-registry.js");
  for (const courseId of ["en-c1", "zh-8"]) {
    const old = preEditorialLessons.filter((l) => l.courseId === courseId);
    const current = lessons.filter((l) => l.courseId === courseId);
    const before = await loadCheckpointBank(courseId, old);
    const after = await loadCheckpointBank(courseId, current);
    assert.equal(before.revision, `p08-${courseId}-items-1`);
    assert.equal(after.revision, `p08-${courseId}-items-2`);
    assert.deepEqual(validateCheckpointBank(before, old), []);
    assert.deepEqual(validateCheckpointBank(after, current), []);
    assert.notDeepEqual(
      before.entries.map((e) => e.sourceSha256),
      after.entries.map((e) => e.sourceSha256),
    );
  }
});

test("checkpoint bank registry: a pinned subset stays bounded and unknown, foreign or altered sources never fall back to practice keys", async () => {
  const { loadCheckpointBank } =
    await import("../apps/learning/checkpoint-bank-registry.js");
  const units = lessons.filter((l) => l.courseId === "en-c1").slice(0, 12);
  const bank = await loadCheckpointBank("en-c1", units);
  assert.equal(bank.entries.length, 12);
  assert.deepEqual(validateCheckpointBank(bank, units), []);
  await assert.rejects(loadCheckpointBank("../en-c1", units));
  await assert.rejects(loadCheckpointBank("new-admin-course", units));
  await assert.rejects(loadCheckpointBank("zh-1", units));
  await assert.rejects(loadCheckpointBank("en-c1", []));
  const changed = structuredClone(units);
  changed[0]!.text += " An unreviewed change.";
  await assert.rejects(loadCheckpointBank("en-c1", changed));
  bank.entries[0]!.reading.answer = "Mutated caller state";
  assert.deepEqual(
    validateCheckpointBank(await loadCheckpointBank("en-c1", units), units),
    [],
  );
});
