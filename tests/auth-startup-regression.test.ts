import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { readFileSync } from "node:fs";
import { createServer as createHttpServer } from "node:http";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import viteConfig from "../apps/web/vite.config.js";
import { openDatabase } from "../packages/runtime/database.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";

test("vite dev config ignores massive static audio dirs to prevent startup proxy freeze", () => {
  const ignored = viteConfig.server?.watch?.ignored;
  const patterns = Array.isArray(ignored) ? ignored : ignored ? [ignored] : [];
  assert.ok(
    patterns.some((p) => String(p).includes("public/audio/")),
    `Expected server.watch.ignored to exclude public/audio/**, got: ${JSON.stringify(patterns)}`,
  );
  assert.ok(
    patterns.some((p) => String(p).includes("public/audio-compressed/")),
    `Expected server.watch.ignored to exclude public/audio-compressed/**, got: ${JSON.stringify(patterns)}`,
  );
});

test("dev runner fails fast instead of serving 503 when identity or gateway is not ready", () => {
  const src = readFileSync("scripts/dev.mjs", "utf8");
  assert.match(src, /failedDomains\.includes\("identity"\)/);
  assert.match(src, /\/health\/live/);
  assert.match(src, /if \(!gatewayReady\)/);
  const waitGatewayIdx = src.indexOf("/health/live");
  const startWebIdx = src.indexOf("node_modules/vite/bin/vite.js");
  assert.ok(waitGatewayIdx > 0 && startWebIdx > waitGatewayIdx, "gateway readiness check must run before spawning Vite");
});

test("auth flow through real Vite proxy responds promptly with 401/201/200 and zero 503", async () => {
  const db = await openDatabase({ name: "auth-startup-regression" });
  const secret = "auth-startup-regression-secret-0123456789abcdef";
  const identity = await createIdentityApp({ db, secret });
  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const gateway = createGatewayApp({
    services: { identity: identityUrl },
    secret,
    origin: "http://localhost:5173",
  });
  await gateway.listen({ port: 4100, host: "127.0.0.1" }).catch(async () => {
    await gateway.close();
    await identity.close();
    await db.close();
    throw new Error("Port 4100 must be free to run the real Vite proxy regression test.");
  });

  // Ensure port 5173 is free or fail loudly instead of colliding.
  const probe = createHttpServer();
  await new Promise<void>((resolve, reject) => {
    probe.once("error", () => reject(new Error("Port 5173 must be free to run the real Vite proxy regression test.")));
    probe.listen(5173, "127.0.0.1", () => probe.close(() => resolve()));
  });

  const vite = spawn(
    process.execPath,
    ["node_modules/vite/bin/vite.js", "--config", "apps/web/vite.config.ts", "--host", "127.0.0.1"],
    { stdio: ["ignore", "pipe", "pipe"], windowsHide: true },
  );
  let ready = false;
  vite.stdout.on("data", (chunk) => {
    if (String(chunk).includes("ready in")) ready = true;
  });

  try {
    for (let i = 0; i < 40 && !ready; i++) {
      if (vite.exitCode !== null) throw new Error(`Vite exited early (${vite.exitCode})`);
      await delay(100);
    }
    assert.ok(ready, "Vite did not print ready within 4s");

    // Must answer promptly (well under the old ~14.5s event-loop freeze) with 401, never 503.
    const started = performance.now();
    const unauth = await fetch("http://127.0.0.1:5173/api/v1/me", {
      signal: AbortSignal.timeout(4000),
    });
    const elapsedMs = Math.round(performance.now() - started);
    assert.equal(unauth.status, 401, `Expected 401 unauthenticated, got ${unauth.status}`);
    assert.ok(elapsedMs < 4000, `Vite proxy stalled for ${elapsedMs}ms`);

    const stale = await fetch("http://127.0.0.1:5173/api/v1/me", {
      headers: { cookie: "polyglot_session=stale-invalid-token" },
      signal: AbortSignal.timeout(4000),
    });
    assert.equal(stale.status, 401);

    const reg = await fetch("http://127.0.0.1:5173/api/v1/auth/register", {
      method: "POST",
      headers: {
        origin: "http://localhost:5173",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        name: "Auth Smoke",
        email: "auth-smoke@example.invalid",
        password: "safe-regression-password-1",
        dateOfBirth: "2000-01-01",
      }),
      signal: AbortSignal.timeout(4000),
    });
    assert.equal(reg.status, 201);
    const setCookie = reg.headers.get("set-cookie") ?? "";
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Lax/i);

    const login = await fetch("http://127.0.0.1:5173/api/v1/auth/login", {
      method: "POST",
      headers: {
        origin: "http://localhost:5173",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        email: "auth-smoke@example.invalid",
        password: "safe-regression-password-1",
      }),
      signal: AbortSignal.timeout(4000),
    });
    assert.equal(login.status, 200);
    const cookiePair = (login.headers.get("set-cookie") ?? "").split(";")[0]!;
    assert.ok(cookiePair.startsWith("polyglot_session="));

    const authedMe = await fetch("http://127.0.0.1:5173/api/v1/me", {
      headers: { cookie: cookiePair },
      signal: AbortSignal.timeout(4000),
    });
    assert.equal(authedMe.status, 200);
    const meJson = (await authedMe.json()) as { data?: { email?: string } };
    assert.equal(meJson.data?.email, "auth-smoke@example.invalid");
  } finally {
    if (vite.exitCode === null) vite.kill("SIGTERM");
    await gateway.close();
    await identity.close();
    await db.close();
  }
});

test("openDatabase recovers from Windows ReadOnly directory attributes on PGlite data dirs", {
  skip: process.platform !== "win32",
}, async () => {
  const root = mkdtempSync(join(tmpdir(), "polyglot-pglite-ro-"));
  const dbDir = join(root, "rodb");
  try {
    const first = await openDatabase({ name: "rodb", dataDir: root });
    await first.exec("CREATE TABLE IF NOT EXISTS probe(id INT PRIMARY KEY)");
    await first.query("INSERT INTO probe(id) VALUES (1) ON CONFLICT DO NOTHING");
    await first.close();

    // Simulate Windows ReadOnly directory attributes (matches real .data/* failure).
    execFileSync("attrib", ["+R", root], { windowsHide: true });
    execFileSync("attrib", ["+R", dbDir], { windowsHide: true });

    const reopened = await openDatabase({ name: "rodb", dataDir: root });
    try {
      const res = await reopened.query<{ id: number }>("SELECT id FROM probe");
      assert.equal(res.rows[0]?.id, 1);
    } finally {
      await reopened.close();
    }
  } finally {
    execFileSync("attrib", ["-R", dbDir], { windowsHide: true });
    execFileSync("attrib", ["-R", root], { windowsHide: true });
    rmSync(root, { recursive: true, force: true });
  }
});
