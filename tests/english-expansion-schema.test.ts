import test from "node:test";
import assert from "node:assert/strict";
import Fastify from "fastify";
import { lessonSchema } from "../apps/learning/schemas.js";
import { foundationExpansionLessons } from "../apps/learning/curriculum/expansion/en-everyday.js";
import { a1ExpansionLessons } from "../apps/learning/curriculum/expansion/en-a1.js";
import { a2ExpansionLessons } from "../apps/learning/curriculum/expansion/en-a2.js";
import { b1ExpansionLessons } from "../apps/learning/curriculum/expansion/en-b1.js";
import { b2ExpansionLessons } from "../apps/learning/curriculum/expansion/en-b2.js";
import { c1ExpansionLessons } from "../apps/learning/curriculum/expansion/en-c1.js";
import { c2ExpansionLessons } from "../apps/learning/curriculum/expansion/en-c2.js";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

test("candidate option positions vary within each lesson and stay reproducible across source loads", async () => {
  const candidates = [
    ...foundationExpansionLessons,
    ...a1ExpansionLessons,
    ...a2ExpansionLessons,
    ...b1ExpansionLessons,
    ...b2ExpansionLessons,
    ...c1ExpansionLessons,
    ...c2ExpansionLessons,
  ];
  for (const lesson of candidates) {
    const positions = lesson.questions
      .filter((q) => q.type === "choice")
      .map((q) => q.options!.indexOf(q.answer));
    assert.ok(
      new Set(positions).size > 1,
      `${lesson.id}: repeated answer position gives away the key`,
    );
    assert.ok(
      positions.every((i) => i >= 0 && i < 4),
      lesson.id,
    );
  }
  const source = `
    import { foundationExpansionLessons as f } from './apps/learning/curriculum/expansion/en-everyday.ts';
    import { a1ExpansionLessons as a } from './apps/learning/curriculum/expansion/en-a1.ts';
    import { a2ExpansionLessons as b } from './apps/learning/curriculum/expansion/en-a2.ts';
    import { b1ExpansionLessons as c } from './apps/learning/curriculum/expansion/en-b1.ts';
    import { b2ExpansionLessons as d } from './apps/learning/curriculum/expansion/en-b2.ts';
    import { c1ExpansionLessons as e } from './apps/learning/curriculum/expansion/en-c1.ts';
    import { c2ExpansionLessons as g } from './apps/learning/curriculum/expansion/en-c2.ts';
    console.log(JSON.stringify([...f,...a,...b,...c,...d,...e,...g].map(l=>[l.id,l.questions.map(q=>[q.id,q.options,q.answer])])));
  `;
  const run = () =>
    promisify(execFile)(
      process.execPath,
      ["--import", "tsx", "--input-type=module", "-e", source],
      { windowsHide: true, maxBuffer: 1048576 },
    );
  const first = await run(),
    second = await run();
  assert.deepEqual(JSON.parse(first.stdout), JSON.parse(second.stdout));
});

test("English expansion candidates pass the actual administrator authoring schema before catalog integration", async () => {
  const app = Fastify({ ajv: { customOptions: { removeAdditional: false } } });
  app.post("/candidate", { schema: { body: lessonSchema } }, async () => ({
    accepted: true,
  }));
  try {
    for (const lesson of [
      ...foundationExpansionLessons,
      ...a1ExpansionLessons,
      ...a2ExpansionLessons,
      ...b1ExpansionLessons,
      ...b2ExpansionLessons,
      ...c1ExpansionLessons,
      ...c2ExpansionLessons,
    ]) {
      const result = await app.inject({
        method: "POST",
        url: "/candidate",
        payload: lesson,
      });
      assert.equal(result.statusCode, 200, `${lesson.id}: ${result.body}`);
    }
  } finally {
    await app.close();
  }
});
