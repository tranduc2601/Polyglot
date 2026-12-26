import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion, type Principal } from "../packages/runtime/security.js";
import { createCommunityRepository } from "../apps/community/repository.js";
import { createLegacyLearningRepository as createLearningRepository } from "./fixtures/legacy-curriculum.js";
import { lessons } from "../apps/learning/content.js";

const person = (): Principal => ({
  userId: randomUUID(),
  sessionId: randomUUID(),
  role: "learner",
});
test("review: retired question identities cannot be reused by a different lesson and redirect review history", async () => {
  const db = await openDatabase({ name: "review-question-lifetime" }),
    r = await createLearningRepository(db),
    admin = { ...person(), role: "admin" as const };
  try {
    const original = {
      ...structuredClone(lessons[0]!),
      id: "identity-owner",
      questions: [{ ...lessons[0]!.questions[0]!, id: "retired-id" }],
    };
    await r.saveLesson(admin, original.id, 0, original);
    await r.saveLesson(admin, original.id, 1, {
      ...original,
      questions: [{ ...original.questions[0]!, id: "replacement-id" }],
    });
    await assert.rejects(
      r.saveLesson(admin, "new-owner", 0, { ...original, id: "new-owner" }),
      /duy nhất/,
    );
  } finally {
    await db.close();
  }
});
const answers = Object.fromEntries(
  lessons[0]!.questions.map((q) => [q.id, q.answer]),
);
test("review: offer leave and repeated no-ready expiry preserve innocent priority and enforce cooldown", async () => {
  const db = await openDatabase({ name: "review-offer" }),
    r = await createCommunityRepository(db),
    a = person(),
    b = person();
  try {
    await r.enqueue(b, { mode: "ranked", language: "en" });
    const original = (await r.current(b)).ticket!.createdAt;
    for (let i = 0; i < 3; i++) {
      const s = await r.enqueue(a, { mode: "ranked", language: "en" });
      await r.leave(a, s.match!.id);
      const innocent = await r.current(b);
      assert.equal(innocent.ticket!.state, "queued");
      assert.equal(innocent.ticket!.createdAt, original);
    }
    await assert.rejects(
      r.enqueue(a, { mode: "ranked", language: "en" }),
      /chờ/i,
    );
    const c = person();
    for (let i = 0; i < 3; i++) {
      const s = await r.enqueue(c, { mode: "ranked", language: "en" });
      await r.ready(b, s.match!.id);
      await db.query(
        "UPDATE matches SET deadline=now()-interval '1 second' WHERE id=$1",
        [s.match!.id],
      );
      const innocent = await r.current(b);
      assert.equal(innocent.ticket!.state, "queued");
      assert.equal(innocent.ticket!.createdAt, original);
    }
    await assert.rejects(
      r.enqueue(c, { mode: "ranked", language: "en" }),
      /chờ/i,
    );
  } finally {
    await db.close();
  }
});
test("review: ranked departure/block settles one forfeit even against concurrent submit, and restriction revokes a live room", async () => {
  const db = await openDatabase({ name: "review-forfeit" }),
    r = await createCommunityRepository(db);
  try {
    for (const action of ["leave", "block", "restrict"]) {
      const a = person(),
        b = person();
      await r.enqueue(a, { mode: "ranked", language: "en" });
      const m = (await r.enqueue(b, { mode: "ranked", language: "en" })).match!;
      await r.ready(a, m.id);
      await r.ready(b, m.id);
      const stop = () =>
        action === "leave"
          ? r.leave(a, m.id)
          : action === "block"
            ? r.block(a, b.userId)
            : r.restrict(
                { ...person(), role: "admin" },
                { userId: a.userId, reason: "confirmed abuse", hours: 1 },
              );
      await Promise.allSettled([r.submit(b, m.id, answers), stop(), stop()]);
      const rows = (
        await db.query<{ user_id: string; points: number }>(
          "SELECT * FROM ranked_results WHERE match_id=$1",
          [m.id],
        )
      ).rows;
      assert.equal(rows.length, 2);
      assert.equal(rows.find((x) => x.user_id === a.userId)!.points, 0);
      assert.equal(rows.find((x) => x.user_id === b.userId)!.points, 3);
      await assert.rejects(
        r.send(a, m.id, { clientId: "after-close", text: "not allowed" }),
      );
      if (action === "restrict")
        await assert.rejects(r.submit(a, m.id, answers));
    }
  } finally {
    await db.close();
  }
});
test("review: restriction removes queued and offered participation without punishing the peer", async () => {
  const db = await openDatabase({ name: "review-restrict" }),
    r = await createCommunityRepository(db),
    a = person(),
    b = person();
  try {
    await r.enqueue(a, { mode: "ranked", language: "en" });
    const m = (await r.enqueue(b, { mode: "ranked", language: "en" })).match!;
    await r.ready(a, m.id);
    await r.restrict(
      { ...person(), role: "admin" },
      { userId: a.userId, reason: "confirmed abuse", hours: 1 },
    );
    assert.equal((await r.current(b)).ticket!.state, "queued");
    await assert.rejects(r.ready(b, m.id));
    assert.equal((await r.current(a)).ticket!.state, "cancelled");
    const c = person();
    await r.enqueue(c, { mode: "practice", language: "en" });
    await r.restrict(
      { ...person(), role: "admin" },
      { userId: c.userId, reason: "confirmed abuse", hours: 1 },
    );
    assert.equal((await r.current(c)).ticket!.state, "cancelled");
  } finally {
    await db.close();
  }
});
test("review: a room beyond 100 messages returns the newest bounded window including equal timestamps", async () => {
  const db = await openDatabase({ name: "review-messages" }),
    r = await createCommunityRepository(db),
    a = person(),
    b = person();
  try {
    await r.enqueue(a, { mode: "practice", language: "en" });
    const m = (await r.enqueue(b, { mode: "practice", language: "en" })).match!;
    await r.ready(a, m.id);
    await r.ready(b, m.id);
    for (let i = 0; i < 105; i++)
      await db.query(
        "INSERT INTO room_messages(id,match_id,user_id,client_id,text,created_at) VALUES($1,$2,$3,$4,$4,now()+$5*interval '1 second')",
        [randomUUID(), m.id, a.userId, `message-${i}`, Math.floor(i / 2)],
      );
    const messages = await r.messages(b, m.id, null);
    assert.equal(messages.length, 100);
    assert.ok(messages.some((x) => x.text === "message-104"));
    assert.equal(new Set(messages.map((x) => x.id)).size, 100);
  } finally {
    await db.close();
  }
});
test("review: repeated issue recovers one owned immutable attempt and concurrent authoring rejects course-wide question collisions", async () => {
  const db = await openDatabase({ name: "review-learning" }),
    r = await createLearningRepository(db),
    a = person(),
    b = person();
  try {
    await r.enroll(a, { courseId: "en-everyday", goals: [] });
    const issued = await Promise.all(
      Array.from({ length: 6 }, () => r.issuePlacement(a, "en-everyday")),
    );
    assert.equal(new Set(issued.map((x) => x.id)).size, 1);
    const active = await (r as any).activeAttempt(a, {
      courseId: "en-everyday",
    });
    assert.equal(active.id, issued[0]!.id);
    assert.equal(active.expiresAt, issued[0]!.expiresAt);
    assert.equal(
      await (r as any).activeAttempt(b, { courseId: "en-everyday" }),
      null,
    );
    await r.cancelAttempt(a, active.id);
    const admin = { ...person(), role: "admin" as const };
    const copies = ["copy-one", "copy-two"].map((id) => ({
      ...structuredClone(lessons[0]!),
      id,
      questions: [{ ...lessons[0]!.questions[0]!, id: "shared-q" }],
    }));
    const outcomes = await Promise.allSettled(
      copies.map((l) => r.saveLesson(admin, l.id, 0, l)),
    );
    assert.equal(outcomes.filter((x) => x.status === "fulfilled").length, 1);
    assert.equal(outcomes.filter((x) => x.status === "rejected").length, 1);
  } finally {
    await db.close();
  }
});
test("review: captured internal assertions are rejected immediately after logout and role refresh or disable", async () => {
  const { createIdentityApp } = await import("../apps/identity/app.js");
  const { createLegacyLearningApp: createLearningApp } =
    await import("./fixtures/legacy-curriculum.js");
  const identityDb = await openDatabase({ name: "review-identity" }),
    learningDb = await openDatabase({ name: "review-revoked-learning" }),
    secret = "review-internal-secret";
  const identity = await createIdentityApp({ db: identityDb, secret });
  await identity.listen({ host: "127.0.0.1", port: 0 });
  const address = identity.server.address();
  assert.ok(address && typeof address === "object");
  const learning = await createLearningApp({
    db: learningDb,
    secret,
    services: { identity: `http://127.0.0.1:${address.port}` },
  } as any);
  try {
    const reg = async (email: string) =>
      (
        await identity.inject({
          method: "POST",
          url: "/v1/auth/register",
          payload: {
            dateOfBirth: "2000-01-01",
            name: "Fixture",
            email,
            password: "long-password-fixture",
          },
        })
      ).json().data;
    const u = await reg("revoked@example.invalid");
    const session = (
      await identity.inject({
        method: "POST",
        url: "/v1/auth/session",
        headers: { "x-internal-key": secret, "x-service-name": "gateway" },
        payload: { token: u.sessionToken },
      })
    ).json().data;
    const headers = {
      authorization: `Bearer ${signAssertion(session.principal, secret)}`,
    };
    assert.equal(
      (await learning.inject({ url: "/v1/enrollments", headers })).statusCode,
      200,
    );
    await identity.inject({
      method: "POST",
      url: "/v1/auth/logout",
      payload: { token: u.sessionToken },
    });
    assert.equal(
      (await learning.inject({ url: "/v1/enrollments", headers })).statusCode,
      401,
    );
    const admin = await reg("revoked-admin@example.invalid");
    await identityDb.query("UPDATE users SET role='admin' WHERE id=$1", [
      admin.user.id,
    ]);
    const s = (
      await identity.inject({
        method: "POST",
        url: "/v1/auth/session",
        headers: { "x-internal-key": secret, "x-service-name": "gateway" },
        payload: { token: admin.sessionToken },
      })
    ).json().data;
    const ah = {
      authorization: `Bearer ${signAssertion(s.principal, secret)}`,
    };
    assert.equal(
      (await identity.inject({ url: "/v1/admin/accounts", headers: ah }))
        .statusCode,
      200,
    );
    await identityDb.query("UPDATE users SET role='learner' WHERE id=$1", [
      admin.user.id,
    ]);
    assert.equal(
      (await identity.inject({ url: "/v1/admin/accounts", headers: ah }))
        .statusCode,
      403,
    );
    await identityDb.query("UPDATE users SET status='disabled' WHERE id=$1", [
      admin.user.id,
    ]);
    assert.equal(
      (await learning.inject({ url: "/v1/enrollments", headers: ah }))
        .statusCode,
      401,
    );
  } finally {
    await learning.close();
    await identity.close();
    await learningDb.close();
    await identityDb.close();
  }
});
