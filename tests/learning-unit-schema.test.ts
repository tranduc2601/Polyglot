import test from "node:test";
import assert from "node:assert/strict";
import Fastify from "fastify";
import { lessonSchema } from "../apps/learning/schemas.js";
import { lessons } from "../apps/learning/content.js";
import type { LearningUnit } from "../packages/contracts/learning-unit.js";

const l = { vi: "Giải thích", en: "Explanation", zh: "讲解" };
const unit: LearningUnit = {
  band: "A1",
  objectives: [l, l],
  readingTranslation: l,
  teachingPoints: [
    {
      title: l,
      explanation: l,
      examples: [{ text: "I am Lan.", translation: l }],
    },
  ],
  pronunciation: [{ text: "student", guide: l }],
  tasks: [
    {
      id: "introduce-writing",
      kind: "writing",
      prompt: l,
      model: "I am Lan.",
      minLength: 10,
      maxLength: 30,
      lengthUnit: "words",
      rubric: [l, l, l],
    },
    {
      id: "introduce-speaking",
      kind: "speaking",
      prompt: l,
      model: "Hello. I am Lan.",
      minLength: 10,
      maxLength: 30,
      lengthUnit: "words",
      rubric: [l, l, l],
    },
  ],
  review: [l, l],
  sources: [{ title: "CEFR", url: "https://www.coe.int/" }],
};
async function validate(value: unknown) {
  const app = Fastify();
  app.post(
    "/lesson",
    { schema: { body: lessonSchema } },
    (request) => request.body,
  );
  try {
    const reply = await app.inject({
      method: "POST",
      url: "/lesson",
      payload: value as object,
    });
    return { status: reply.statusCode, data: reply.json() };
  } finally {
    await app.close();
  }
}
test("authoring accepts rich units alongside immutable legacy lesson shape", async () => {
  assert.equal((await validate(lessons[0]!)).status, 200);
  const accepted = await validate({ ...lessons[0]!, unit });
  assert.equal(accepted.status, 200);
  assert.equal(accepted.data.unit?.tasks[0].model, "I am Lan.");
});
test("authoring rejects unsafe source links and tasks with no review rubric", async () => {
  assert.equal(
    (
      await validate({
        ...lessons[0]!,
        unit: {
          ...unit,
          sources: [{ title: "Source", url: "javascript:alert(1)" }],
        },
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await validate({
        ...lessons[0]!,
        unit: {
          ...unit,
          tasks: unit.tasks.map((task, i) =>
            i === 0 ? { ...task, rubric: [] } : task,
          ),
        },
      })
    ).status,
    400,
  );
});
