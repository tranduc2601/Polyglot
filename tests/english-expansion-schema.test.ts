import test from "node:test";
import assert from "node:assert/strict";
import Fastify from "fastify";
import { lessonSchema } from "../apps/learning/schemas.js";
import { foundationExpansionLessons } from "../apps/learning/curriculum/expansion/en-everyday.js";
import { a1ExpansionLessons } from "../apps/learning/curriculum/expansion/en-a1.js";

test("English expansion candidates pass the actual administrator authoring schema before catalog integration", async () => {
  const app = Fastify();
  app.post("/candidate", { schema: { body: lessonSchema } }, async () => ({
    accepted: true,
  }));
  try {
    for (const lesson of [
      ...foundationExpansionLessons,
      ...a1ExpansionLessons,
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
