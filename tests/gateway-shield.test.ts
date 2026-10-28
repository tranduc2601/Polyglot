import { test } from "node:test";
import assert from "node:assert/strict";
import { createGatewayApp } from "../apps/gateway/app.js";
import { TokenBuckets, gatewayGroup } from "../apps/gateway/shield.js";
import { request as httpRequest } from "node:http";
import { openDatabase } from "../packages/runtime/database.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createService } from "../packages/runtime/http.js";
import type { FastifyInstance, LightMyRequestResponse } from "fastify";
import { randomUUID } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";

const origin = "http://localhost:5173";
const gateway = () => createGatewayApp({
  services: { identity: "http://127.0.0.1:1" },
  secret: "v5a-isolated-gateway-fixture-secret", origin,
});

test("gateway shield: aborted requests keep authority work bounded and release admission after work ends", async () => {
  const identity = createService("v5a-slow-authority"), learning = createService("v5a-abort-learning");
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  let started = 0;
  const principal = { userId: randomUUID(), sessionId: randomUUID(), role: "learner" as const };
  let hold = true;
  identity.post("/v1/auth/session", async () => {
    if (hold) { started++; await gate; }
    return { data: { principal, user: { id: principal.userId } } };
  });
  learning.get("/v1/vault", async () => ({ data: { items: [] } }));
  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const learningUrl = await learning.listen({ port: 0, host: "127.0.0.1" });
  const app = createGatewayApp({ services: { identity: identityUrl, learning: learningUrl }, secret: "v5a-abort-fixture", origin });
  const address = await app.listen({ port: 0, host: "127.0.0.1" });
  const clients: ReturnType<typeof httpRequest>[] = [];
  const headers = { cookie: "polyglot_session=isolated-opaque-fixture" };
  try {
    for (let index = 0; index < 48; index++) {
      const client = httpRequest(`${address}/api/v1/vault`, { headers });
      client.on("error", () => {});
      client.on("response", response => response.resume());
      client.end(); clients.push(client);
    }
    for (let attempt = 0; attempt < 200 && started < 48; attempt++) await pause(10);
    assert.equal(started, 48, "The heavy admission budget should permit a bounded burst");
    clients.forEach(client => client.destroy());
    await pause(50);
    const busy = await app.inject({ url: "/api/v1/vault", headers });
    assert.equal(busy.statusCode, 429, busy.body);
    assert.equal(busy.json().error.code, "GATEWAY_BUSY");
    hold = false; release();
    let recovered = false;
    for (let attempt = 0; attempt < 40; attempt++) {
      await pause(25);
      const response = await app.inject({ url: "/api/v1/vault", headers });
      assert.ok([200, 429].includes(response.statusCode), response.body);
      if (response.statusCode === 200) { recovered = true; break; }
    }
    assert.ok(recovered, "Aborted sockets must not permanently leak concurrency admission");
  } finally { hold = false; release(); clients.forEach(client => client.destroy()); await app.close(); await identity.close(); await learning.close(); }
});

test("gateway shield: headers protect successful and rejected responses", async () => {
  const app = gateway();
  try {
    for (const url of ["/api/v1/time", "/api/v1/me", "/missing"]) {
      const response = await app.inject(url);
      assert.equal(response.headers["x-content-type-options"], "nosniff");
      assert.equal(response.headers["x-frame-options"], "DENY");
      assert.equal(response.headers["referrer-policy"], "strict-origin-when-cross-origin");
      assert.match(String(response.headers["content-security-policy"]), /frame-ancestors 'none'/);
      assert.match(String(response.headers["permissions-policy"]), /camera=\(self\)/);
    }
  } finally { await app.close(); }
});

for (const action of ["login", "logout"] as const) {
  test(`gateway shield: verified-user auth quota covers ${action} across socket IPs`, async () => {
    const identity = createService("v5a-auth-quota");
    const user = { id: randomUUID() }, principal = { userId: user.id, sessionId: randomUUID(), role: "learner" as const };
    let revoked = 0;
    identity.post("/v1/auth/login", async () => ({ data: { user, sessionToken: randomUUID() } }));
    identity.post("/v1/auth/session", async () => ({ data: { user, principal } }));
    identity.post("/v1/auth/logout", async () => { revoked++; return { data: { loggedOut: true } }; });
    const base = await identity.listen({ port: 0, host: "127.0.0.1" });
    const app = createGatewayApp({ services: { identity: base }, secret: "v5a-auth-quota-fixture", origin });
    try {
      const responses = [];
      for (let index = 0; index < 12; index++) responses.push(await app.inject({
        method: "POST", url: `/api/v1/auth/${action}`, remoteAddress: `192.0.2.${index + 1}`,
        headers: { origin, cookie: "polyglot_session=opaque-fixture", "x-user-id": `forged-${index}` },
        payload: action === "login" ? { email: "quota@example.invalid", password: "dummy-password" } : {},
      }));
      assert.ok(responses.slice(0, 10).every(response => response.statusCode === 200));
      assert.equal(responses[10]!.statusCode, 429, "Authenticated auth requests must charge the verified account quota");
      assert.equal(responses[10]!.json().error.code, "RATE_LIMITED");
      assert.ok(Number(responses[10]!.headers["retry-after"]) >= 1);
      if (action === "login") {
        assert.equal(responses[10]!.headers["set-cookie"]?.toString().includes("polyglot_session="), false);
        assert.equal(revoked, 2, "Denied newly-issued sessions must be revoked");
      }
    } finally { await app.close(); await identity.close(); }
  });
}

test("gateway shield: auth flood is denied before JSON parsing and cannot rotate forwarded IP", async () => {
  const app = gateway();
  try {
    let response;
    for (let index = 0; index < 30; index++) {
      response = await app.inject({ method: "POST", url: "/api/v1/auth/login",
        remoteAddress: "192.0.2.7", headers: { origin, "content-type": "application/json", "x-forwarded-for": `192.0.2.${index + 50}` }, payload: "{" });
      assert.ok([400, 429].includes(response.statusCode), response.body);
    }
    assert.equal(response!.statusCode, 429);
    assert.equal(response!.json().error.code, "RATE_LIMITED");
    assert.ok(Number(response!.headers["retry-after"]) >= 1);
    const independent = await app.inject({ method: "POST", url: "/api/v1/auth/login",
      remoteAddress: "192.0.2.8", headers: { origin, "content-type": "application/json" }, payload: "{" });
    assert.equal(independent.statusCode, 400);
  } finally { await app.close(); }
});

test("gateway shield: ordinary JSON is bounded below the WAV exception", async () => {
  const app = gateway();
  try {
    const response = await app.inject({ method: "POST", url: "/api/v1/auth/register",
      headers: { origin, "content-type": "application/json" }, payload: JSON.stringify({ extra: "x".repeat(262144) }) });
    assert.equal(response.statusCode, 413);
    assert.equal(response.json().error.code, "PAYLOAD_TOO_LARGE");
    const media = await app.inject({ method: "PUT", url: "/api/v1/attempts/00000000-0000-4000-8000-000000000001/placement/speaking",
      headers: { origin, "content-type": "application/json" }, payload: JSON.stringify({ audioBase64: "A".repeat(300000) }) });
    assert.equal(media.statusCode, 401, "A bounded WAV envelope can reach authentication");
  } finally { await app.close(); }
});

test("gateway shield: safe navigation bursts never turn into backpressure errors", async () => {
  const app = gateway();
  try {
    const responses = await Promise.all(Array.from({ length: 48 }, () => app.inject("/api/v1/time")));
    assert.ok(responses.every(response => response.statusCode === 200));
  } finally { await app.close(); }
});

test("gateway shield: token refill has exact Retry-After and saturation cannot evict exhausted keys", () => {
  const buckets = new TokenBuckets(2), policy = { burst: 2, perSecond: 0.5 };
  assert.equal(buckets.take("one", policy, 0), 0);
  assert.equal(buckets.take("one", policy, 0), 0);
  assert.equal(buckets.take("one", policy, 0), 2);
  assert.equal(buckets.take("one", policy, 1001), 1);
  assert.equal(buckets.take("two", policy, 1001), 0);
  assert.equal(buckets.take("three", policy, 1001), 1);
  assert.equal(buckets.take("one", policy, 1999), 1);
  assert.equal(buckets.take("one", policy, 2000), 0);
  assert.equal(buckets.take("three", policy, 6001), 0);
  assert.equal(gatewayGroup("/api/v1/anything/../vault"), "heavy");
  assert.equal(gatewayGroup("/api/v1/%76ault"), "heavy");
});

test("gateway shield: streamed JSON without Content-Length is rejected before authentication", async () => {
  const app = gateway();
  try {
    const address = await app.listen({ port: 0, host: "127.0.0.1" });
    const response = await new Promise<{ status: number; body: string }>((resolve, reject) => {
      const request = httpRequest(`${address}/api/v1/auth/login`, { method: "POST",
        headers: { origin, "content-type": "application/json", "transfer-encoding": "chunked" }, timeout: 5000 }, incoming => {
        let body = "";
        incoming.setEncoding("utf8");
        incoming.on("data", chunk => { body += chunk; });
        incoming.once("end", () => resolve({ status: incoming.statusCode!, body }));
        incoming.once("error", reject);
      });
      request.once("error", reject);
      request.once("timeout", () => request.destroy(new Error("Chunked upload timed out")));
      request.write("{\"extra\":\"");
      for (let index = 0; index < 20; index++) request.write("x".repeat(16384));
      request.end("\"}");
    });
    assert.equal(response.status, 413, response.body);
    assert.equal(JSON.parse(response.body).error.code, "PAYLOAD_TOO_LARGE");
    assert.equal((await app.inject("/api/v1/time")).statusCode, 200);
  } finally { await app.close(); }
});

test("gateway shield: verified user quota follows the account across IPs and ignores forged user headers", async () => {
  const db = await openDatabase({ name: "v5a-user-quota" });
  const identity = await createIdentityApp({ db, secret: "v5a-user-quota-fixture" });
  const learning = createService("v5a-heavy-fixture");
  learning.get("/v1/vault", async () => ({ data: { items: [] } }));
  let app: FastifyInstance | undefined;
  try {
    const signup = await identity.inject({ method: "POST", url: "/v1/auth/register", payload: {
      name: "Rate fixture", email: "v5a-rate@example.invalid", password: "rate-fixture-password", dateOfBirth: "2000-01-01",
    } });
    assert.equal(signup.statusCode, 201, signup.body);
    const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
    const learningUrl = await learning.listen({ port: 0, host: "127.0.0.1" });
    app = createGatewayApp({ services: { identity: identityUrl, learning: learningUrl }, secret: "v5a-user-quota-fixture", origin });
    const cookie = `polyglot_session=${signup.json().data.sessionToken}`;
    const statuses: number[] = [];
    for (let index = 0; index < 100; index++) {
      const response: LightMyRequestResponse = await app.inject({ url: "/api/v1/vault", remoteAddress: `192.0.2.${index + 1}`,
        headers: { cookie, "x-user-id": `forged-${index}` } });
      statuses.push(response.statusCode);
      if (response.statusCode === 429) {
        assert.equal(response.json().error.code, "RATE_LIMITED");
        assert.ok(Number(response.headers["retry-after"]) >= 1);
      }
    }
    assert.ok(statuses.slice(0, 48).every(status => status === 200));
    assert.ok(statuses.includes(429));
    assert.ok(statuses.every(status => status === 200 || status === 429));
  } finally { await app?.close(); await identity.close(); await learning.close(); await db.close(); }
});
