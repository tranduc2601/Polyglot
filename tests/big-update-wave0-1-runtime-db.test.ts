import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { createService } from "../packages/runtime/http.js";
import { AppError, signAssertion } from "../packages/runtime/security.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { publicLesson, lessons } from "../apps/learning/content.js";
import { createPlacementPronunciation } from "../apps/learning/placement-pronunciation.js";
import { buildBorderPositions, latLngToXYZ } from "../apps/web/src/geo-coords.js";
import {
  WORLD_BORDER_SEGMENTS,
  VIETNAM_BORDER_RINGS,
  CHINA_BORDER_RINGS,
  UK_BORDER_RINGS,
  US_BORDER_RINGS,
} from "../apps/web/src/geo-borders.js";

test("DB-05: nested SAVEPOINT transaction rolls back inner failure while outer transaction commits cleanly", async () => {
  const db = await openDatabase({ name: "wave01-savepoint" });
  try {
    await db.exec("CREATE TABLE sp_items(id TEXT PRIMARY KEY)");
    await db.transaction(async (tx) => {
      await tx.query("INSERT INTO sp_items VALUES ('outer-before')");
      await assert.rejects(
        tx.transaction!(async (inner) => {
          await inner.query("INSERT INTO sp_items VALUES ('inner-should-rollback')");
          throw new Error("inner boom");
        }),
        /inner boom/,
      );
      await tx.query("INSERT INTO sp_items VALUES ('outer-after')");
    });
    const rows = (await db.query<{ id: string }>("SELECT id FROM sp_items ORDER BY id")).rows;
    assert.deepEqual(
      rows.map((r) => r.id),
      ["outer-after", "outer-before"],
    );
  } finally {
    await db.close();
  }
});

test("BE-16 & SEC-H-06: missing UUID param validation returns 400 INVALID_INPUT instead of 500", async () => {
  const db = await openDatabase({ name: "wave01-uuid-params" });
  const secret = "wave01-uuid-validation-secret-32chars";
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
  };
  const learning = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
    placement: { fourSkills: false },
  });
  const tutor = await createTutorApp({
    db,
    secret,
    authorize: async (p) => p,
    context: {
      lesson: async () => publicLesson(lessons[0]!),
      examActive: async () => false,
    },
  });
  try {
    const enrollPatch = await learning.inject({
      method: "PATCH",
      url: "/v1/enrollments/not-a-uuid/preferences",
      headers,
      payload: { showPinyin: true },
    });
    assert.equal(enrollPatch.statusCode, 400);
    assert.equal(enrollPatch.json().error.code, "INVALID_INPUT");

    const attemptCancel = await learning.inject({
      method: "POST",
      url: "/v1/attempts/not-a-uuid/cancel",
      headers,
    });
    assert.equal(attemptCancel.statusCode, 400);
    assert.equal(attemptCancel.json().error.code, "INVALID_INPUT");

    const libraryDel = await tutor.inject({
      method: "DELETE",
      url: "/v1/library/not-a-uuid",
      headers,
    });
    assert.equal(libraryDel.statusCode, 400);
    assert.equal(libraryDel.json().error.code, "INVALID_INPUT");
  } finally {
    await tutor.close();
    await learning.close();
    await db.close();
  }
});

test("SEC-H-04 & BE-14: gateway degrades expired cookies gracefully on public courses and emits metrics buckets", async () => {
  const secret = "wave01-public-fallback-secret-32chars";
  const identity = createService("wave01-id-expired");
  const learning = createService("wave01-learn-public");
  identity.post("/v1/auth/session", async (_req, reply) =>
    reply.status(401).send({ error: { code: "SESSION_EXPIRED", message: "Expired" } }),
  );
  learning.get("/v1/courses", async (req) => ({
    data: { anonymous: !req.headers.authorization, requestId: req.id },
  }));
  const idUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const learnUrl = await learning.listen({ port: 0, host: "127.0.0.1" });
  const app = createGatewayApp({
    services: { identity: idUrl, learning: learnUrl },
    secret,
    origin: "http://localhost:5173",
  });
  try {
    const res = await app.inject({
      method: "GET",
      url: "/api/v1/courses",
      headers: {
        cookie: "polyglot_session=expired-token-fixture",
        "x-request-id": "trace-wave01-123",
      },
    });
    assert.equal(res.statusCode, 200);
    assert.equal(res.json().data.anonymous, true);
    assert.equal(res.json().data.requestId, "trace-wave01-123");

    const metrics = (await app.inject("/metrics")).json().data;
    assert.ok(metrics.routes.some((r: { latencyBuckets?: unknown }) => Boolean(r.latencyBuckets)));
    const ready = await app.inject("/health/ready");
    assert.equal(ready.statusCode, 200);
  } finally {
    await app.close();
    await learning.close();
    await identity.close();
  }
});

test("BE-08: placement pronunciation circuit breaker ignores client 4xx errors", async () => {
  const db = await openDatabase({ name: "wave01-pronunciation-cb" });
  try {
    // Verify initialization stays undefined when provider is off and validates config cleanly
    assert.equal(
      await createPlacementPronunciation(db, { PLACEMENT_PRONUNCIATION_PROVIDER: "off" }),
      undefined,
    );
    const assessor = await createPlacementPronunciation(db, {
      PLACEMENT_PRONUNCIATION_PROVIDER: "azure",
      PLACEMENT_PRONUNCIATION_MAX_SECONDS_PER_DAY: "1",
      AZURE_SPEECH_KEY: "dummy-local-key",
      AZURE_SPEECH_REGION: "eastus",
    });
    assert.ok(assessor);
    // Repeated 400 SPEECH_AUDIO_INVALID and 429 SPEECH_LIMIT client errors must NOT trip the 503 circuit breaker!
    const validWav2s = (() => {
      const buf = Buffer.alloc(44 + 32000 * 2);
      buf.write("RIFF");
      buf.writeUInt32LE(buf.length - 8, 4);
      buf.write("WAVEfmt ", 8);
      buf.writeUInt32LE(16, 16);
      buf.writeUInt16LE(1, 20);
      buf.writeUInt16LE(1, 22);
      buf.writeUInt32LE(16000, 24);
      buf.writeUInt32LE(32000, 28);
      buf.writeUInt16LE(2, 32);
      buf.writeUInt16LE(16, 34);
      buf.write("data", 36);
      buf.writeUInt32LE(buf.length - 44, 40);
      return buf.toString("base64");
    })();
    for (let i = 0; i < 4; i++) {
      await assert.rejects(
        assessor({
          wav: "not-a-wav",
          reference: "Hello world",
          locale: "en-US",
          signal: AbortSignal.timeout(1000),
        }),
        (err: unknown) => err instanceof AppError && err.code === "SPEECH_AUDIO_INVALID",
      );
      await assert.rejects(
        assessor({
          wav: validWav2s,
          reference: "Hello world",
          locale: "en-US",
          signal: AbortSignal.timeout(1000),
        }),
        (err: unknown) => err instanceof AppError && err.code === "SPEECH_LIMIT",
      );
    }
  } finally {
    await db.close();
  }
});

test("3D-04: latLngToXYZ aligns prime meridian/equator/poles with Three.js SphereGeometry and includes all border sets", () => {
  const R = 7.22;
  const [x0, y0, z0] = latLngToXYZ(0, 0, R);
  assert.ok(Math.abs(x0 - R) < 1e-9);
  assert.ok(Math.abs(y0) < 1e-9);
  assert.ok(Math.abs(z0) < 1e-9);

  const [x90, y90, z90] = latLngToXYZ(0, 90, R);
  assert.ok(Math.abs(x90) < 1e-9);
  assert.ok(Math.abs(y90) < 1e-9);
  assert.ok(Math.abs(z90 + R) < 1e-9);

  const [xn, yn, zn] = latLngToXYZ(90, 0, R);
  assert.ok(Math.abs(xn) < 1e-9);
  assert.ok(Math.abs(yn - R) < 1e-9);
  assert.ok(Math.abs(zn) < 1e-9);

  const worldOnly = buildBorderPositions(WORLD_BORDER_SEGMENTS, [], R);
  const full = buildBorderPositions(
    WORLD_BORDER_SEGMENTS,
    [VIETNAM_BORDER_RINGS, CHINA_BORDER_RINGS, UK_BORDER_RINGS, US_BORDER_RINGS],
    R,
  );
  assert.ok(full.length > worldOnly.length, "Country ring borders must be emitted into unified BufferGeometry");
  assert.equal(full.length % 6, 0, "Positions array must contain complete 3D line-segment pairs");
});
