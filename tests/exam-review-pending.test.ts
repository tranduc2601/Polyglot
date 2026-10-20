import test from "node:test";
import assert from "node:assert/strict";

test("unknown-ack review requests remain bound to the account resource owner and exact immutable command", async () => {
  const module = await import("../apps/web/src/exam-review-pending.js").catch(
    () => null,
  );
  assert.equal(
    typeof module?.parsePendingReview,
    "function",
    "A review request must survive reload without borrowing another account's UUID or explanation",
  );
  const scope = {
    userId: "admin",
    resourceId: "resource",
    ownerId: "learner",
    prefix: "attempts" as const,
  };
  const body = {
    requestId: "11111111-1111-4111-8111-111111111111",
    note: "Please reconsider.",
    expectedRevision: 3,
    action: "explain",
  };
  const packet = { version: 1, ...scope, body };
  assert.deepEqual(
    module!.parsePendingReview(JSON.stringify(packet), scope),
    body,
  );
  for (const patch of [
    { userId: "other" },
    { resourceId: "other" },
    { ownerId: "other" },
    { prefix: "matches" },
  ])
    assert.equal(
      module!.parsePendingReview(
        JSON.stringify({ ...packet, ...patch }),
        scope,
      ),
      null,
    );
  for (const changed of [
    { ...body, clipboard: "private" },
    { ...body, requestId: "bad" },
    { ...body, expectedRevision: 0 },
    { ...body, note: "x".repeat(2001) },
    { ...body, action: "ban" },
  ])
    assert.equal(
      module!.parsePendingReview(
        JSON.stringify({ ...packet, body: changed }),
        scope,
      ),
      null,
    );
  assert.notEqual(
    module!.reviewPendingKey(scope),
    module!.reviewPendingKey({ ...scope, userId: "other" }),
  );
});

test("logout removes only the current account's pending explanations and preserves answer drafts", async () => {
  const module = await import("../apps/web/src/exam-review-pending.js");
  const data = new Map<string, string>();
  for (const userId of ["one", "one:other"]) {
    data.set(
      module.reviewPendingKey({
        userId,
        resourceId: "r",
        ownerId: "owner",
        prefix: "attempts",
      }),
      "pending",
    );
    data.set(
      module.reviewPendingKey({
        userId,
        resourceId: "r2",
        ownerId: "owner",
        prefix: "matches",
      }),
      "pending",
    );
  }
  data.set("polyglot.draft.one:r", "answer");
  const storage = {
    get length() {
      return data.size;
    },
    key: (index: number) => [...data.keys()][index] ?? null,
    removeItem: (key: string) => {
      data.delete(key);
    },
  };
  module.discardAccountReviewRequests(storage, "one");
  assert.equal(data.size, 3);
  assert.equal(data.get("polyglot.draft.one:r"), "answer");
  assert.ok(
    data.has(
      module.reviewPendingKey({
        userId: "one:other",
        resourceId: "r",
        ownerId: "owner",
        prefix: "attempts",
      }),
    ),
  );
});
