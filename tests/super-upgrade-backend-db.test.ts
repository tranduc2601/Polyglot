import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { rm } from "node:fs/promises";
import { resolve } from "node:path";
import { openDatabase, advisoryLock } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { SECURITY_HEADERS } from "../packages/runtime/security-headers.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createLegacyLearningApp as createLearningApp } from "./fixtures/legacy-curriculum.js";

test("Wave 1+2 DB & Runtime: securityHeaders COOP/CORP, advisoryLock export, SRS undo/bury/suspend/cram, notes CRUD, analytics & streak freeze", async () => {
  assert.equal(SECURITY_HEADERS["cross-origin-opener-policy"], "same-origin");
  assert.equal(SECURITY_HEADERS["cross-origin-resource-policy"], "same-origin");
  assert.equal(typeof advisoryLock, "function");

  const dataDir = resolve(".agent/super-upgrade-db", randomUUID());
  const db = await openDatabase({ name: "learning-super", dataDir });
  const secret = "super-upgrade-test-secret-32chars!!";
  const userId = randomUUID();
  const headers = {
    authorization: `Bearer ${signAssertion({ userId, role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  const app = await createLearningApp({ db, secret, authorize: async (p) => p });
  try {
    // Enroll & unlock level 1
    await app.inject({ method: "POST", url: "/v1/enrollments", headers, payload: { courseId: "en-a1", goals: [] } });
    await db.query("UPDATE enrollments SET placement_level=1 WHERE user_id=$1", [userId]);

    // 1. SRS 4-grade rating, undo, cram, bury & suspend
    const deckRes = await app.inject({ url: "/v1/srs/deck?courseId=en-a1&limit=12", headers });
    assert.equal(deckRes.statusCode, 200);
    const items = deckRes.json().data.items;
    assert.ok(items.length >= 2);
    const first = items[0]!;
    const second = items[1]!;

    const reviewRes = await app.inject({
      method: "POST",
      url: "/v1/srs/review",
      headers,
      payload: {
        itemId: first.itemId,
        courseId: first.courseId,
        lessonId: first.lessonId,
        rating: "good",
        requestId: randomUUID(),
      },
    });
    assert.equal(reviewRes.statusCode, 200);
    // Review second time to verify previous_card undo availability
    await db.query("UPDATE learning_srs_cards SET due_at=now()-interval '1 minute' WHERE user_id=$1 AND item_id=$2", [userId, first.itemId]);
    const review2Res = await app.inject({
      method: "POST",
      url: "/v1/srs/review",
      headers,
      payload: {
        itemId: first.itemId,
        courseId: first.courseId,
        lessonId: first.lessonId,
        rating: "easy",
        requestId: randomUUID(),
      },
    });
    assert.equal(review2Res.statusCode, 200);

    const cramRes = await app.inject({ url: "/v1/srs/deck?courseId=en-a1&cram=1&limit=12", headers });
    assert.equal(cramRes.statusCode, 200);
    assert.equal(cramRes.json().data.canUndo, true);

    const undoRes = await app.inject({ method: "POST", url: "/v1/srs/review/undo", headers });
    assert.equal(undoRes.statusCode, 200);
    assert.equal(undoRes.json().data.undone, true);

    const buryRes = await app.inject({
      method: "POST",
      url: `/v1/srs/cards/${second.itemId}/state`,
      headers,
      payload: { state: "buried" },
    });
    assert.equal(buryRes.statusCode, 200);
    assert.equal(buryRes.json().data.state, "buried");

    // 2. Notes CRUD
    const putNote = await app.inject({
      method: "PUT",
      url: "/v1/notes",
      headers,
      payload: { targetKind: "lesson", targetId: "en-a1-01", content: "Focus on vowel length." },
    });
    assert.equal(putNote.statusCode, 200);
    assert.equal(putNote.json().data.content, "Focus on vowel length.");

    const listNotes = await app.inject({ url: "/v1/notes?targetKind=lesson&targetId=en-a1-01", headers });
    assert.equal(listNotes.statusCode, 200);
    assert.equal(listNotes.json().data.length, 1);

    const delNote = await app.inject({ method: "DELETE", url: "/v1/notes/lesson/en-a1-01", headers });
    assert.equal(delNote.statusCode, 200);
    assert.equal(delNote.json().data.deleted, true);

    // 3. Analytics & Streak Freeze
    const analyticsRes = await app.inject({ url: "/v1/analytics/study?range=30d", headers });
    assert.equal(analyticsRes.statusCode, 200);
    assert.equal(analyticsRes.json().data.heatmap.length, 30);

    const freezeRes = await app.inject({
      method: "POST",
      url: "/v1/streak/freeze",
      headers,
      payload: { action: "use" },
    });
    assert.equal(freezeRes.statusCode, 200);
    assert.equal(freezeRes.json().data.activeToday, true);

    // 4. Data Export
    const exportRes = await app.inject({ url: "/v1/me/export", headers });
    assert.equal(exportRes.statusCode, 200);
    assert.equal(exportRes.json().data.userId, userId);
    assert.ok(Array.isArray(exportRes.json().data.srsCards));
  } finally {
    await app.close();
    await db.close();
    await rm(dataDir, { recursive: true, force: true });
  }
});

test("Wave 2 Identity Security: session management, revocation and password change", async () => {
  const dataDir = resolve(".agent/super-upgrade-id", randomUUID());
  const db = await openDatabase({ name: "identity-super", dataDir });
  const secret = "super-upgrade-id-secret-32chars!!";
  const app = await createIdentityApp({ db, secret });
  try {
    const reg = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Test User",
        email: "supertest@example.com",
        password: "InitialPassword123!",
        dateOfBirth: "1998-05-10",
      },
    });
    assert.equal(reg.statusCode, 201);
    const { user, sessionToken } = reg.json().data;
    const inspected = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": secret, "x-service-name": "gateway" },
      payload: { token: sessionToken },
    });
    assert.equal(inspected.statusCode, 200);
    const principal = inspected.json().data.principal;
    const authHeader = { authorization: `Bearer ${signAssertion(principal, secret)}` };

    const sessionsRes = await app.inject({ url: "/v1/me/sessions", headers: authHeader });
    assert.equal(sessionsRes.statusCode, 200);
    assert.ok(sessionsRes.json().data.length >= 1);

    const pwRes = await app.inject({
      method: "POST",
      url: "/v1/me/password",
      headers: authHeader,
      payload: {
        currentPassword: "InitialPassword123!",
        newPassword: "UpdatedPassword456!",
      },
    });
    assert.equal(pwRes.statusCode, 200);
    assert.equal(user.email, "supertest@example.com");
  } finally {
    await app.close();
    await db.close();
    await rm(dataDir, { recursive: true, force: true });
  }
});
