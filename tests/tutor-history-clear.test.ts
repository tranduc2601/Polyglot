import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { lessons, publicLesson } from "../apps/learning/content.js";

test("Settings clears owned legacy and scoped history atomically and late inference cannot recreate either history", async () => {
  const db = await openDatabase({ name: "all-help-history-clear" }),
    secret = "history-clear-test";
  const a = randomUUID(),
    b = randomUUID();
  const headers = (userId: string) => ({
    authorization: `Bearer ${signAssertion({ userId, sessionId: randomUUID(), role: "learner" }, secret)}`,
  });
  const ah = headers(a),
    bh = headers(b),
    lesson = publicLesson(lessons[0]!);
  let release!: () => void, started!: () => void;
  let pending: Promise<any> | undefined;
  const app = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: { lesson: async () => lesson, examActive: async () => false },
    provider: {
      kind: "local",
      shouldCall: ({ question }) =>
        question === "Explain this phrase in context.",
      answer: async () => {
        started();
        await new Promise<void>((resolve) => {
          release = resolve;
        });
        return "A grounded explanation.";
      },
    },
  });
  const product = (h = ah) =>
    app.inject({
      method: "POST",
      url: "/v1/tutor/chat",
      headers: h,
      payload: {
        scope: { kind: "product" },
        locale: "en",
        question: "How do I change the interface language?",
        requestId: randomUUID(),
      },
    });
  const counts = async (user: string) =>
    (
      await db.query<{ count: number }>(
        "SELECT (SELECT count(*) FROM tutor_history WHERE user_id=$1)+(SELECT count(*) FROM assistant_messages WHERE user_id=$1) AS count",
        [user],
      )
    ).rows[0]!.count;
  try {
    assert.equal((await product(bh)).statusCode, 200);
    for (const lane of ["scoped", "legacy"]) {
      assert.equal((await product()).statusCode, 200);
      assert.equal(
        (
          await app.inject({
            method: "POST",
            url: "/v1/tutor/help",
            headers: ah,
            payload: {
              lessonId: lesson.id,
              locale: "en",
              question: "What does student mean?",
              requestId: randomUUID(),
            },
          })
        ).statusCode,
        200,
      );
      const running = new Promise<void>((resolve) => {
        started = resolve;
      });
      const input = {
        locale: "en",
        question: "Explain this phrase in context.",
        requestId: randomUUID(),
      };
      pending = Promise.resolve(
        app.inject({
          method: "POST",
          url: lane === "scoped" ? "/v1/tutor/chat" : "/v1/tutor/help",
          headers: ah,
          payload:
            lane === "scoped"
              ? {
                  ...input,
                  scope: {
                    kind: "lesson",
                    lessonId: lesson.id,
                    version: lesson.version,
                  },
                }
              : { ...input, lessonId: lesson.id },
        }),
      );
      await running;
      assert.equal(
        (
          await app.inject({
            method: "DELETE",
            url: "/v1/tutor/history",
            headers: ah,
          })
        ).statusCode,
        200,
      );
      assert.equal(
        Number(await counts(a)),
        0,
        "Settings must clear both history families",
      );
      assert.equal(
        Number(await counts(b)),
        1,
        "another account must be preserved",
      );
      release();
      const late = await pending;
      assert.equal(late.statusCode, 409, late.body);
      assert.equal(late.json().error.code, "HELP_HISTORY_CHANGED");
      assert.equal(
        Number(await counts(a)),
        0,
        "late inference must not resurrect deleted history",
      );
    }
    assert.equal(
      (await product()).statusCode,
      200,
      "new questions still work after clearing",
    );
    assert.equal(Number(await counts(a)), 1);
  } finally {
    release?.();
    await pending?.catch(() => {});
    await app.close();
    await db.close();
  }
});
