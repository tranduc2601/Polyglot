import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import Fastify from "fastify";
import { createGatewayApp } from "../apps/gateway/app.js";
import * as vaultModule from "../apps/learning/vault.js";
import { createService } from "../packages/runtime/http.js";
import { createRealtimeHub } from "../packages/runtime/realtime-webhooks.js";
import { installBackpressureGuard } from "../packages/runtime/runtime-safety.js";

function raceTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  const signal = AbortSignal.timeout(ms);
  return new Promise<T>((resolvePromise, rejectPromise) => {
    const onAbort = () => {
      rejectPromise(new Error(`${label} timed out after ${ms}ms`));
    };
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (val) => {
        signal.removeEventListener("abort", onAbort);
        resolvePromise(val);
      },
      (err) => {
        signal.removeEventListener("abort", onAbort);
        rejectPromise(err);
      },
    );
  });
}

test("PERF-11A: installBackpressureGuard releases inFlight on reply.hijack() stream close", async () => {
  const app = Fastify({ logger: false });
  const guard = installBackpressureGuard(app, {
    maxInFlight: 3,
    enableLoopMonitor: false,
  });
  app.get("/v1/hijack-stream", async (_req, reply) => {
    reply.hijack();
    reply.raw.writeHead(200, {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache",
      connection: "keep-alive",
    });
    reply.raw.write("event: tick\ndata: 1\n\n");
  });

  const baseUrl = await app.listen({ port: 0, host: "127.0.0.1" });
  try {
    for (let i = 0; i < 10; i += 1) {
      const status = await new Promise<number>((resolveStatus, rejectStatus) => {
        const req = httpRequest(`${baseUrl}/v1/hijack-stream`, (res) => {
          const code = res.statusCode ?? 0;
          if (code !== 200) {
            res.resume();
            res.once("end", () => resolveStatus(code));
            return;
          }
          res.once("data", () => {
            req.destroy();
            resolveStatus(code);
          });
          res.on("error", () => {});
        });
        req.once("error", () => {});
        req.end();
      });
      assert.equal(status, 200, `iteration ${i + 1} expected 200 without 503 leak`);
      for (let tick = 0; tick < 200 && guard.metrics().inFlight > 0; tick += 1) {
        await new Promise<void>((resolve) => setImmediate(resolve));
      }
    }

    for (let tick = 0; tick < 200 && guard.metrics().inFlight > 0; tick += 1) {
      await new Promise<void>((resolve) => setImmediate(resolve));
    }
    const runtime = guard.metrics();
    assert.equal(runtime.inFlight, 0);
    assert.equal(runtime.shedCount, 0);
  } finally {
    await raceTimeout(app.close(), 1500, "cleanup hijack app").catch(() => {});
  }
});

test("PERF-11A: realtimeHub.close() ends active hijacked SSE stream so app.close() finishes in < 1000ms", async () => {
  const app = createService("perf11a-realtime-close", undefined, 65536, {
    backpressure: { enableLoopMonitor: false },
  });
  const hub = createRealtimeHub();
  app.get("/v1/sse", async (req, reply) => {
    hub.attachSseStream(req, reply, {
      channel: "room:shutdown-test",
      userId: "u-shutdown",
      heartbeatMs: 500,
    });
    hub.broadcast("room:shutdown-test", "ready", { ok: true });
  });

  const baseUrl = await app.listen({ port: 0, host: "127.0.0.1" });
  let clientReq: ReturnType<typeof httpRequest> | undefined;
  let ended = false;
  let markEnded!: () => void;
  const endedPromise = new Promise<void>((resolve) => {
    markEnded = resolve;
  });
  let received = "";
  try {
    await new Promise<void>((resolveReady, rejectReady) => {
      clientReq = httpRequest(`${baseUrl}/v1/sse`, (res) => {
        res.setEncoding("utf8");
        res.on("data", (chunk: string) => {
          received += chunk;
          if (received.includes("event: ready")) resolveReady();
        });
        res.once("end", () => {
          ended = true;
          markEnded();
        });
        res.on("error", () => {});
      });
      clientReq.once("error", rejectReady);
      clientReq.end();
    });

    hub.close();
    await raceTimeout(app.close(), 1000, "app.close() with active SSE");
    await raceTimeout(endedPromise, 1000, "SSE end event");
    assert.equal(ended, true);
    assert.match(received, /event: shutdown/);
  } finally {
    clientReq?.destroy();
    hub.close();
    await raceTimeout(app.close(), 1500, "cleanup app.close()").catch(() => {});
  }
});

test("PERF-11A: vault default directory resolver finds data/vault from both source and dist-server paths", () => {
  const resolver = (
    vaultModule as unknown as {
      resolveDefaultVaultDir?: (moduleUrl?: string | URL, cwd?: string, envDir?: string) => string;
    }
  ).resolveDefaultVaultDir;
  assert.equal(typeof resolver, "function");

  const srcUrl = pathToFileURL(resolve("apps/learning/vault.ts"));
  const distUrl = pathToFileURL(resolve("dist-server/apps/learning/vault.js"));
  const fromSrc = resolver!(srcUrl, resolve("."), "");
  const fromDist = resolver!(distUrl, resolve("."), "");

  assert.equal(existsSync(join(fromSrc, "catalog.json")), true);
  assert.equal(existsSync(join(fromDist, "catalog.json")), true);
  assert.equal(resolve(fromDist), resolve(fromSrc));
  assert.equal(resolver!(distUrl, resolve("."), "/override/vault"), "/override/vault");
});

test("PERF-11A: gateway app.close() aborts active proxied SSE streams in < 1000ms", async () => {
  const secret = "perf11a-gw-sse-close-secret-32c!";
  const roomId = randomUUID();
  let upstreamDisconnected = false;
  let markUpstreamDisconnected!: () => void;
  const upstreamDisconnectedPromise = new Promise<void>((resolve) => {
    markUpstreamDisconnected = resolve;
  });

  const identity = createService("perf11a-gw-id");
  identity.post("/v1/auth/session", async () => ({
    data: {
      principal: { userId: randomUUID(), sessionId: randomUUID(), role: "learner" },
      user: { id: "u1" },
    },
  }));

  const community = createService("perf11a-gw-comm");
  const openReplies: Array<{ end: () => void }> = [];
  community.get("/v1/rooms/:id/events", async (req, reply) => {
    reply.hijack();
    reply.raw.writeHead(200, {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache",
      connection: "keep-alive",
    });
    reply.raw.write("id: 1\nevent: ready\ndata: {\"ok\":true}\n\n");
    openReplies.push({
      end: () => {
        if (!reply.raw.writableEnded) reply.raw.end();
      },
    });
    const onClose = () => {
      upstreamDisconnected = true;
      markUpstreamDisconnected();
      if (!reply.raw.writableEnded) reply.raw.end();
    };
    req.raw.once("close", onClose);
    reply.raw.once("close", onClose);
  });

  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const communityUrl = await community.listen({ port: 0, host: "127.0.0.1" });
  const gw = createGatewayApp({
    services: { identity: identityUrl, community: communityUrl },
    secret,
    origin: "http://localhost:5173",
    internalMetricsAuth: false,
  });
  const gwUrl = await gw.listen({ port: 0, host: "127.0.0.1" });

  let clientReq: ReturnType<typeof httpRequest> | undefined;
  try {
    await new Promise<void>((resolveReady, rejectReady) => {
      clientReq = httpRequest(
        `${gwUrl}/api/v1/rooms/${roomId}/events?mode=sse`,
        { headers: { cookie: "polyglot_session=perf11a-sse-token" } },
        (res) => {
          let buf = "";
          res.setEncoding("utf8");
          res.on("data", (chunk: string) => {
            buf += chunk;
            if (buf.includes("event: ready")) resolveReady();
          });
          res.on("error", () => {});
        },
      );
      clientReq.once("error", rejectReady);
      clientReq.end();
    });

    await raceTimeout(gw.close(), 1000, "gw.close() with active SSE");
    await raceTimeout(upstreamDisconnectedPromise, 1000, "upstream disconnect");
    assert.equal(upstreamDisconnected, true);
  } finally {
    clientReq?.destroy();
    for (const r of openReplies) r.end();
    await raceTimeout(gw.close(), 1500, "cleanup gw").catch(() => {});
    await raceTimeout(community.close(), 1500, "cleanup community").catch(() => {});
    await raceTimeout(identity.close(), 1500, "cleanup identity").catch(() => {});
  }
});
