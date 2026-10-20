import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setImmediate as nextTurn } from "node:timers/promises";
import { createService, authorizeRequests } from "../packages/runtime/http.js";
import { registerObservationRoutes } from "../packages/runtime/observation-http.js";
import {
  AppError,
  signAssertion,
  type Principal,
} from "../packages/runtime/security.js";
import { createGatewayApp } from "../apps/gateway/app.js";

type Store = NonNullable<
  Awaited<ReturnType<Parameters<typeof registerObservationRoutes>[3]>>
>;

test("Gateway preserves temporary observation backpressure and its retry hint without blocking assessment results", async () => {
  const identity = createService("admission-identity-fixture"),
    learning = createService("admission-learning-fixture");
  const principal: Principal = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner",
  };
  identity.post("/v1/auth/session", async () => ({ data: { principal } }));
  learning.post("/v1/attempts/:id/observations", async (_request, reply) => {
    reply.header("retry-after", "1");
    throw new AppError(
      429,
      "OBSERVATIONS_BUSY",
      "Temporary observation pressure",
    );
  });
  learning.post("/v1/attempts/:id/submit", async () => ({
    data: { score: 70 },
  }));
  learning.get("/v1/media/preferences", async () => {
    throw new AppError(429, "MEDIA_BUSY", "Temporary media pressure");
  });
  const identityUrl = await identity.listen({ host: "127.0.0.1", port: 0 }),
    learningUrl = await learning.listen({ host: "127.0.0.1", port: 0 });
  const origin = "http://localhost:5173";
  const gateway = createGatewayApp({
    secret: "admission-gateway-secret",
    origin,
    services: {
      identity: identityUrl,
      learning: learningUrl,
      community: learningUrl,
    },
  });
  try {
    const headers = { origin, cookie: "polyglot_session=fixture-token" };
    const busy = await gateway.inject({
      method: "POST",
      url: `/api/v1/attempts/${randomUUID()}/observations`,
      headers,
      payload: {},
    });
    assert.equal(busy.statusCode, 429);
    assert.equal(busy.json().error.code, "OBSERVATIONS_BUSY");
    assert.equal(
      busy.headers["retry-after"],
      "1",
      "Browser clients must receive the domain's bounded retry hint through Gateway",
    );
    const grade = await gateway.inject({
      method: "POST",
      url: `/api/v1/attempts/${randomUUID()}/submit`,
      headers,
      payload: {},
    });
    assert.equal(grade.statusCode, 200);
    assert.equal(grade.json().data.score, 70);
    const mediaBusy = await gateway.inject({
      url: "/api/v1/media/preferences",
      headers,
    });
    assert.equal(mediaBusy.statusCode, 429);
    assert.equal(mediaBusy.json().error.code, "MEDIA_BUSY");
    assert.equal(mediaBusy.headers["retry-after"], "1");
  } finally {
    await gateway.close();
    await learning.close();
    await identity.close();
  }
});

test("observation HTTP admission bounds account and service work without queuing or blocking grade routes", async () => {
  const app = createService("observation-admission-fixture");
  const secret = "observation-admission-test-secret";
  authorizeRequests(app, secret, async (principal) => principal);
  const held = new Map<string, () => void>();
  const holding = new Set<string>(
    Array.from({ length: 4 }, () => randomUUID()),
  );
  let active = 0,
    maxActive = 0,
    calls = 0;
  const store = {
    claim: async (_: Principal, resourceId: string, sessionEpoch: string) => {
      calls++;
      active++;
      maxActive = Math.max(maxActive, active);
      try {
        if (holding.has(sessionEpoch))
          await new Promise<void>((resolve) => held.set(sessionEpoch, resolve));
        return { resourceId, sessionEpoch, storedEvents: 0 };
      } finally {
        active--;
      }
    },
  } as unknown as Store;
  registerObservationRoutes(app, secret, "/v1/attempts", async () => store);
  app.post("/v1/attempts/:id/submit", async () => ({ data: { score: 70 } }));
  const principals = Array.from({ length: 3 }, (): Principal => ({
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner",
  }));
  const resource = randomUUID();
  const claim = (p: Principal, sessionEpoch: string = randomUUID()) =>
    app.inject({
      method: "POST",
      url: `/v1/attempts/${resource}/observation-session`,
      headers: {
        authorization: `Bearer ${signAssertion(p, secret)}`,
        "accept-language": "en",
      },
      payload: { sessionEpoch },
    });
  const pending: ReturnType<typeof claim>[] = [];
  const waitForHeld = async (count: number) => {
    for (let i = 0; i < 100 && held.size < count; i++) await nextTurn();
    assert.equal(held.size, count);
  };
  try {
    const epochs = [...holding];
    pending.push(
      claim(principals[0]!, epochs[0]),
      claim(principals[0]!, epochs[1]),
    );
    await waitForHeld(2);
    const actorBusy = await claim(principals[0]!);
    assert.equal(
      actorBusy.statusCode,
      429,
      "A third in-flight observation from the same account must not start another database operation",
    );
    assert.equal(actorBusy.json().error.code, "OBSERVATIONS_BUSY");
    assert.equal(actorBusy.headers["retry-after"], "1");
    assert.equal(calls, 2);
    pending.push(
      claim(principals[1]!, epochs[2]),
      claim(principals[1]!, epochs[3]),
    );
    await waitForHeld(4);
    const globalBusy = await claim(principals[2]!);
    assert.equal(
      globalBusy.statusCode,
      429,
      "Observation traffic cannot occupy all ten PostgreSQL pool connections",
    );
    assert.equal(calls, 4);
    assert.equal(maxActive, 4);
    const grade = await app.inject({
      method: "POST",
      url: `/v1/attempts/${resource}/submit`,
      headers: {
        authorization: `Bearer ${signAssertion(principals[2]!, secret)}`,
      },
      payload: {},
    });
    assert.equal(grade.statusCode, 200);
    assert.equal(grade.json().data.score, 70);
    for (const release of held.values()) release();
    assert.ok(
      (await Promise.all(pending)).every(
        (response) => response.statusCode === 200,
      ),
    );
    assert.equal(
      (await claim(principals[0]!)).statusCode,
      200,
      "Completed work releases its admission slot",
    );
  } finally {
    for (const release of held.values()) release();
    await Promise.allSettled(pending);
    await app.close();
  }
});

test("observation admission releases capacity after service failures", async () => {
  const app = createService("observation-admission-failure-fixture");
  const secret = "observation-admission-failure-secret";
  const principal: Principal = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner",
  };
  authorizeRequests(app, secret, async (p) => p);
  let fail = true;
  registerObservationRoutes(app, secret, "/v1/attempts", async () => {
    if (fail) throw Error("Controlled unavailable store");
    return { claim: async () => ({ available: true }) } as unknown as Store;
  });
  try {
    for (let i = 0; i < 5; i++) {
      const response = await app.inject({
        method: "POST",
        url: `/v1/attempts/${randomUUID()}/observation-session`,
        headers: {
          authorization: `Bearer ${signAssertion(principal, secret)}`,
        },
        payload: { sessionEpoch: randomUUID() },
      });
      assert.equal(
        response.statusCode,
        500,
        "Failed store discovery must release its slot rather than turning later requests into permanent429",
      );
    }
    fail = false;
    const recovered = await app.inject({
      method: "POST",
      url: `/v1/attempts/${randomUUID()}/observation-session`,
      headers: { authorization: `Bearer ${signAssertion(principal, secret)}` },
      payload: { sessionEpoch: randomUUID() },
    });
    assert.equal(recovered.statusCode, 200);
  } finally {
    await app.close();
  }
});
