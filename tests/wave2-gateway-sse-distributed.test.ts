import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { request as httpRequest } from "node:http";
import { createGatewayApp } from "../apps/gateway/app.js";
import { createService } from "../packages/runtime/http.js";
import { openDatabase } from "../packages/runtime/database.js";
import { PostgresRateLimitStore } from "../packages/runtime/rate-limit.js";

const ORIGIN = "http://localhost:5173";

test("W2 P2-A: gateway proxies SSE incrementally, propagates disconnect, releases shield slot, and keeps community:realtime breaker closed", async () => {
  const secret = "w2-p2a-sse-proxy-secret-32chars!!";
  const principal = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner" as const,
  };
  const roomId = randomUUID();
  let upstreamAborted = 0;
  const abortWaiters: Array<{ target: number; resolve: () => void }> = [];
  const waitForAborts = (target: number) =>
    upstreamAborted >= target
      ? Promise.resolve()
      : new Promise<void>((resolve) => {
          abortWaiters.push({ target, resolve });
        });
  let sseConnections = 0;
  const activeStreams: Array<{ write: (chunk: string) => void; end: () => void }> = [];

  const identity = createService("w2-p2a-sse-id");
  identity.post("/v1/auth/session", async () => ({
    data: { principal, user: { id: principal.userId } },
  }));

  const community = createService("w2-p2a-sse-community");
  community.get("/v1/rooms/:id/events", async (req, reply) => {
    const query = req.query as { mode?: string };
    const accept = String(req.headers.accept ?? "");
    if (query.mode !== "sse" && !accept.includes("text/event-stream")) {
      return { data: { events: [] } };
    }
    sseConnections += 1;
    reply.hijack();
    reply.raw.writeHead(200, {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    });
    reply.raw.write("id: 1\nevent: ready\ndata: {\"ok\":true}\n\n");
    const handle = {
      write: (chunk: string) => {
        if (!reply.raw.destroyed && !reply.raw.writableEnded) {
          reply.raw.write(chunk);
        }
      },
      end: () => {
        if (!reply.raw.writableEnded) reply.raw.end();
      },
    };
    activeStreams.push(handle);
    let counted = false;
    const onDisconnect = () => {
      if (counted) return;
      counted = true;
      upstreamAborted += 1;
      for (let i = abortWaiters.length - 1; i >= 0; i -= 1) {
        if (upstreamAborted >= abortWaiters[i]!.target) {
          abortWaiters.splice(i, 1)[0]!.resolve();
        }
      }
      const idx = activeStreams.indexOf(handle);
      if (idx >= 0) activeStreams.splice(idx, 1);
      if (!reply.raw.writableEnded) reply.raw.end();
    };
    req.raw.once("close", onDisconnect);
    reply.raw.once("close", onDisconnect);
  });

  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const communityUrl = await community.listen({ port: 0, host: "127.0.0.1" });
  const gw = createGatewayApp({
    services: { identity: identityUrl, community: communityUrl },
    secret,
    origin: ORIGIN,
    breakerCooldownMs: 10_000,
    internalMetricsAuth: false,
  });
  const gwUrl = await gw.listen({ port: 0, host: "127.0.0.1" });

  try {
    const cookie = "polyglot_session=w2-p2a-sse-token";
    const firstStream = await new Promise<{
      status: number;
      headers: Record<string, string | string[] | undefined>;
      chunks: string[];
      waitForText: (needle: string) => Promise<void>;
      abort: () => void;
    }>((resolve, reject) => {
      const req = httpRequest(
        `${gwUrl}/api/v1/rooms/${roomId}/events?mode=sse`,
        { headers: { cookie }, timeout: 3000 },
        (res) => {
          const chunks: string[] = [];
          const chunkWaiters: Array<{ needle: string; resolve: () => void }> = [];
          const waitForText = (needle: string) =>
            chunks.join("").includes(needle)
              ? Promise.resolve()
              : new Promise<void>((resText) => {
                  chunkWaiters.push({ needle, resolve: resText });
                });
          res.setEncoding("utf8");
          let resolved = false;
          res.on("data", (chunk: string) => {
            chunks.push(chunk);
            const joined = chunks.join("");
            for (let i = chunkWaiters.length - 1; i >= 0; i -= 1) {
              if (joined.includes(chunkWaiters[i]!.needle)) {
                chunkWaiters.splice(i, 1)[0]!.resolve();
              }
            }
            if (!resolved) {
              resolved = true;
              resolve({
                status: res.statusCode ?? 0,
                headers: res.headers,
                chunks,
                waitForText,
                abort: () => req.destroy(),
              });
            }
          });
          res.on("error", () => {});
          res.once("end", () => {
            if (!resolved) {
              resolved = true;
              resolve({
                status: res.statusCode ?? 0,
                headers: res.headers,
                chunks,
                waitForText,
                abort: () => req.destroy(),
              });
            }
          });
        },
      );
      req.once("error", reject);
      req.once("timeout", () => req.destroy(new Error("SSE initial chunk timed out")));
      req.end();
    });

    assert.equal(firstStream.status, 200);
    assert.match(String(firstStream.headers["content-type"]), /^text\/event-stream/i);
    assert.equal(firstStream.headers["cache-control"], "no-cache, no-store");
    assert.equal(firstStream.headers["connection"], "keep-alive");
    assert.equal(firstStream.headers["x-accel-buffering"], "no");
    assert.equal(firstStream.headers["x-content-type-options"], "nosniff");
    assert.equal(firstStream.headers["x-frame-options"], "DENY");
    assert.match(firstStream.chunks.join(""), /event: ready/);

    assert.equal(activeStreams.length, 1);
    activeStreams[0]!.write("id: 2\nevent: msg\ndata: {\"text\":\"hi\"}\n\n");
    await firstStream.waitForText("event: msg");
    assert.match(firstStream.chunks.join(""), /event: msg/);

    firstStream.abort();
    await waitForAborts(1);
    assert.equal(upstreamAborted, 1, "Client disconnect must abort upstream SSE request");

    for (let cycle = 0; cycle < 6; cycle += 1) {
      const done = await new Promise<number>((resolve, reject) => {
        const req = httpRequest(
          `${gwUrl}/api/v1/rooms/${roomId}/events`,
          {
            headers: {
              cookie,
              accept: "text/event-stream",
            },
            timeout: 2000,
          },
          (res) => {
            res.once("data", () => {
              const code = res.statusCode ?? 0;
              req.destroy();
              resolve(code);
            });
            res.on("error", () => {});
          },
        );
        req.once("error", reject);
        req.once("timeout", () => req.destroy(new Error("SSE cycle timed out")));
        req.end();
      });
      assert.equal(done, 200);
    }

    await waitForAborts(7);
    assert.equal(upstreamAborted, 7);
    assert.equal(sseConnections, 7);

    const metricsRes = await gw.inject({ method: "GET", url: "/metrics" });
    assert.equal(metricsRes.statusCode, 200);
    const breakers = metricsRes.json().data.circuitBreakers as Array<{
      target: string;
      state: string;
    }>;
    const realtime = breakers.find((entry) => entry.target === "community:realtime");
    assert.ok(realtime, "community:realtime breaker should be present");
    assert.equal(realtime.state, "closed");

    const burst = await Promise.all(
      Array.from({ length: 24 }, () =>
        gw.inject({
          method: "GET",
          url: `/api/v1/rooms/${roomId}/events`,
          headers: { cookie },
        }),
      ),
    );
    assert.ok(
      burst.every((res) => res.statusCode === 200),
      `Shield slots should not leak after SSE disconnects: ${burst.map((r) => r.statusCode).join(",")}`,
    );
  } finally {
    for (const stream of [...activeStreams]) stream.end();
    await gw.close();
    await identity.close();
    await community.close();
  }
});

test("W2 P2-A: two gateway instances sharing PostgresRateLimitStore enforce a unified rate limit", async () => {
  const secret = "w2-p2a-dist-rl-secret-32chars!!!!";
  const db = await openDatabase({ name: "w2-p2a-dist-rl" });
  const sharedStore = new PostgresRateLimitStore(db);
  await sharedStore.migrate();

  const user = { id: randomUUID() };
  const principal = {
    userId: user.id,
    sessionId: randomUUID(),
    role: "learner" as const,
  };
  const identity = createService("w2-p2a-dist-id");
  identity.post("/v1/auth/login", async (_req, reply) =>
    reply.code(401).send({ error: { code: "INVALID_CREDENTIALS", message: "bad" } }),
  );
  identity.post("/v1/auth/session", async () => ({
    data: { principal, user },
  }));
  identity.post("/v1/auth/logout", async () => ({
    data: { loggedOut: true },
  }));

  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const gwA = createGatewayApp({
    services: { identity: identityUrl },
    secret,
    origin: ORIGIN,
    rateLimitStore: sharedStore,
  });
  const gwB = createGatewayApp({
    services: { identity: identityUrl },
    secret,
    origin: ORIGIN,
    rateLimitStore: sharedStore,
  });

  try {
    const sharedIp = "198.51.100.42";
    for (let i = 0; i < 10; i += 1) {
      const resA = await gwA.inject({
        method: "POST",
        url: "/api/v1/auth/login",
        remoteAddress: sharedIp,
        headers: { origin: ORIGIN },
        payload: { email: "dist@example.invalid", password: "wrong-password" },
      });
      assert.equal(resA.statusCode, 401);
      const resB = await gwB.inject({
        method: "POST",
        url: "/api/v1/auth/login",
        remoteAddress: sharedIp,
        headers: { origin: ORIGIN },
        payload: { email: "dist@example.invalid", password: "wrong-password" },
      });
      assert.equal(resB.statusCode, 401);
    }

    const blocked = await gwA.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      remoteAddress: sharedIp,
      headers: { origin: ORIGIN },
      payload: { email: "dist@example.invalid", password: "wrong-password" },
    });
    assert.equal(blocked.statusCode, 429, blocked.body);
    assert.equal(blocked.json().error.code, "RATE_LIMITED");
    assert.ok(Number(blocked.headers["retry-after"]) >= 1);
    assert.equal(blocked.headers["ratelimit-limit"], "20");
    assert.equal(blocked.headers["ratelimit-remaining"], "0");

    for (let i = 0; i < 5; i += 1) {
      const resA = await gwA.inject({
        method: "POST",
        url: "/api/v1/auth/logout",
        remoteAddress: `198.51.101.${i + 1}`,
        headers: { origin: ORIGIN, cookie: "polyglot_session=dist-tok" },
        payload: {},
      });
      assert.equal(resA.statusCode, 200);
      const resB = await gwB.inject({
        method: "POST",
        url: "/api/v1/auth/logout",
        remoteAddress: `198.51.102.${i + 1}`,
        headers: { origin: ORIGIN, cookie: "polyglot_session=dist-tok" },
        payload: {},
      });
      assert.equal(resB.statusCode, 200);
    }

    const blockedUser = await gwB.inject({
      method: "POST",
      url: "/api/v1/auth/logout",
      remoteAddress: "198.51.103.99",
      headers: { origin: ORIGIN, cookie: "polyglot_session=dist-tok" },
      payload: {},
    });
    assert.equal(blockedUser.statusCode, 429, blockedUser.body);
    assert.equal(blockedUser.json().error.code, "RATE_LIMITED");
    assert.ok(Number(blockedUser.headers["retry-after"]) >= 1);
  } finally {
    await gwA.close();
    await gwB.close();
    await identity.close();
    await db.close();
  }
});
