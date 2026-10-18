import test from "node:test";
import assert from "node:assert/strict";
import Fastify from "fastify";
import { randomUUID } from "node:crypto";
import { createGatewayApp } from "../apps/gateway/app.js";
import { verifyAssertion } from "../packages/runtime/security.js";

test("curriculum gateway: public course GET forwards the validated cookie owner for release selection", async () => {
  const secret = "curriculum-gateway-test";
  const principal = {
    userId: randomUUID(),
    role: "learner" as const,
    sessionId: randomUUID(),
  };
  const identity = Fastify(),
    learning = Fastify();
  identity.post("/v1/auth/session", async () => ({ data: { principal } }));
  learning.get("/v1/courses", async (req) => ({
    data: {
      owner: req.headers.authorization
        ? verifyAssertion(req.headers.authorization.slice(7), secret)?.userId
        : null,
    },
  }));
  learning.get("/v1/lessons/:id/versions/:version", async (req) => ({
    data: {
      owner: verifyAssertion(req.headers.authorization?.slice(7) ?? "", secret)
        ?.userId,
    },
  }));
  const iu = await identity.listen({ port: 0, host: "127.0.0.1" }),
    lu = await learning.listen({ port: 0, host: "127.0.0.1" });
  const gateway = createGatewayApp({
    services: { identity: iu, learning: lu },
    secret,
    origin: "http://localhost:5173",
  });
  try {
    const owned = await gateway.inject({
      url: "/api/v1/courses",
      headers: { cookie: "polyglot_session=server-validated-session" },
    });
    assert.equal(owned.statusCode, 200);
    assert.equal(owned.json().data.owner, principal.userId);
    assert.match(owned.headers["cache-control"] ?? "", /no-store/);
    const anonymous = await gateway.inject({ url: "/api/v1/courses" });
    assert.equal(anonymous.statusCode, 200);
    assert.equal(anonymous.json().data.owner, null);
    assert.equal(
      (await gateway.inject({ url: "/api/v1/lessons/en-a1-01/versions/1" }))
        .statusCode,
      401,
    );
    const historical = await gateway.inject({
      url: "/api/v1/lessons/en-a1-01/versions/1",
      headers: { cookie: "polyglot_session=server-validated-session" },
    });
    assert.equal(historical.statusCode, 200);
    assert.equal(historical.json().data.owner, principal.userId);
    assert.match(historical.headers["cache-control"] ?? "", /no-store/);
  } finally {
    await gateway.close();
    await learning.close();
    await identity.close();
  }
});
