import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildSecurityHeaders } from "../packages/runtime/security-headers.js";
import {
  resolveCombinedDatabaseTargets,
  startCombinedServer,
} from "../scripts/serve-combined.js";

function extractCookiePair(setCookies: string[], name: string): string {
  for (const header of setCookies) {
    const pair = header.split(";")[0]?.trim() ?? "";
    if (pair.startsWith(`${name}=`)) return pair;
  }
  return "";
}

test("resolveCombinedDatabaseTargets supports single DATABASE_URL and per-service overrides", () => {
  const shared = resolveCombinedDatabaseTargets({
    DATABASE_URL: "postgresql://user:pass@db.example.com:5432/polyglot",
  });
  assert.equal(
    shared.identity.postgresUrl,
    "postgresql://user:pass@db.example.com:5432/polyglot",
  );
  assert.equal(shared.learning.postgresUrl, shared.identity.postgresUrl);
  assert.equal(shared.community.postgresUrl, shared.identity.postgresUrl);
  assert.equal(shared.tutor.postgresUrl, shared.identity.postgresUrl);

  const mixed = resolveCombinedDatabaseTargets({
    DATABASE_URL: "postgresql://user:pass@db.example.com:5432/polyglot",
    LEARNING_DATABASE_URL: "postgresql://user:pass@db.example.com:5432/learning",
  });
  assert.equal(
    mixed.identity.postgresUrl,
    "postgresql://user:pass@db.example.com:5432/polyglot",
  );
  assert.equal(
    mixed.learning.postgresUrl,
    "postgresql://user:pass@db.example.com:5432/learning",
  );
  assert.equal(
    mixed.tutor.postgresUrl,
    "postgresql://user:pass@db.example.com:5432/polyglot",
  );
});

test("Combined single-process server serves SPA + strict security headers + full API lifecycle and logs RAM", async () => {
  const webDir = await mkdtemp(join(tmpdir(), "polyglot-combined-web-"));
  await mkdir(join(webDir, "assets"), { recursive: true });
  await mkdir(join(webDir, "fonts"), { recursive: true });
  await writeFile(
    join(webDir, "index.html"),
    "<!doctype html><html><head><title>Polyglot Combined</title></head><body><div id=\"root\"></div></body></html>",
    "utf8",
  );
  await writeFile(
    join(webDir, "assets", "bundle-abc123.js"),
    "console.log('polyglot-bundle');",
    "utf8",
  );
  await writeFile(join(webDir, "fonts", "font-abc.woff2"), Buffer.from([0x77, 0x4f, 0x46, 0x32]));

  const origin = "http://localhost:4100";
  const server = await startCombinedServer({
    host: "127.0.0.1",
    port: 0,
    origin,
    secret: "combined-mode-test-secret-minimum-32-chars-0123456789",
    dataDir: null,
    webDir,
    serveWeb: true,
    internalCorpusEnabled: false,
    sharedEmbeddedDb: true,
    dbPoolMax: 4,
  });

  try {
    assert.equal(server.webServed, true);
    assert.equal(server.dbMode, "embedded");
    assert.equal(server.uniqueDatabaseCount, 1);
    assert.equal(server.dbPoolMax, 4);
    assert.equal(server.internalCorpusEnabled, false);

    const expectedSecurityHeaders = buildSecurityHeaders();

    const spaRes = await fetch(`${server.url}/`);
    assert.equal(spaRes.status, 200);
    assert.match(spaRes.headers.get("content-type") ?? "", /text\/html/i);
    assert.equal(spaRes.headers.get("cache-control"), "no-cache, must-revalidate");
    for (const [headerName, headerVal] of Object.entries(expectedSecurityHeaders)) {
      assert.equal(
        spaRes.headers.get(headerName),
        headerVal,
        `Missing/mismatched security header ${headerName} on GET /`,
      );
    }
    const spaHtml = await spaRes.text();
    assert.match(spaHtml, /Polyglot Combined/);

    const fallbackRes = await fetch(`${server.url}/courses/en-a1`);
    assert.equal(fallbackRes.status, 200);
    assert.match(await fallbackRes.text(), /Polyglot Combined/);

    const assetRes = await fetch(`${server.url}/assets/bundle-abc123.js`);
    assert.equal(assetRes.status, 200);
    assert.match(assetRes.headers.get("content-type") ?? "", /javascript/i);
    assert.equal(
      assetRes.headers.get("cache-control"),
      "public, max-age=31536000, immutable",
    );

    const fontRes = await fetch(`${server.url}/fonts/font-abc.woff2`);
    assert.equal(fontRes.status, 200);
    assert.equal(fontRes.headers.get("content-type"), "font/woff2");
    assert.equal(
      fontRes.headers.get("cache-control"),
      "public, max-age=31536000, immutable",
    );

    const missingAssetRes = await fetch(`${server.url}/assets/does-not-exist.js`);
    assert.equal(missingAssetRes.status, 404);

    const liveRes = await fetch(`${server.url}/health/live`);
    assert.equal(liveRes.status, 200);
    const liveBody = (await liveRes.json()) as { data?: { status?: string } };
    assert.equal(liveBody.data?.status, "alive");

    const readyRes = await fetch(`${server.url}/health/ready`);
    assert.equal(readyRes.status, 200);

    const password = "CombinedUser!2026#Safe";
    const email = `combined-${randomUUID()}@example.com`;
    const registerRes = await fetch(`${server.url}/api/v1/auth/register`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin,
      },
      body: JSON.stringify({
        name: "Combined Tester",
        email,
        password,
        dateOfBirth: "2000-01-15",
        uiLocale: "vi",
      }),
    });
    assert.equal(registerRes.status, 201);
    const sessionCookie = extractCookiePair(
      registerRes.headers.getSetCookie(),
      "polyglot_session",
    );
    assert.ok(sessionCookie.startsWith("polyglot_session="));

    const coursesRes = await fetch(`${server.url}/api/v1/courses`, {
      headers: { cookie: sessionCookie },
    });
    assert.equal(coursesRes.status, 200);
    const coursesJson = (await coursesRes.json()) as { data?: unknown };
    assert.ok(coursesJson.data);

    const petRes = await fetch(`${server.url}/api/v1/pet`, {
      headers: { cookie: sessionCookie },
    });
    assert.equal(petRes.status, 200);
    const petJson = (await petRes.json()) as { data?: unknown };
    assert.ok(petJson.data);

    const vaultRes = await fetch(`${server.url}/api/v1/vault`, {
      headers: { cookie: sessionCookie },
    });
    assert.equal(vaultRes.status, 503);
    const vaultJson = (await vaultRes.json()) as { error?: { code?: string } };
    assert.equal(vaultJson.error?.code, "VAULT_UNAVAILABLE");

    const eraseRes = await fetch(`${server.url}/api/v1/me`, {
      method: "DELETE",
      headers: {
        "content-type": "application/json",
        origin,
        cookie: sessionCookie,
      },
      body: JSON.stringify({ currentPassword: password }),
    });
    assert.equal(eraseRes.status, 200);
    const eraseJson = (await eraseRes.json()) as {
      data?: { erased?: boolean; status?: string };
    };
    assert.equal(eraseJson.data?.erased, true);
    assert.equal(eraseJson.data?.status, "deleted");

    const mem = process.memoryUsage();
    const rssMb = Number((mem.rss / (1024 * 1024)).toFixed(2));
    const heapUsedMb = Number((mem.heapUsed / (1024 * 1024)).toFixed(2));
    assert.ok(rssMb > 0 && heapUsedMb > 0);
    console.log(
      JSON.stringify({
        benchmark: "combined-mode-corpus-disabled",
        rssBytes: mem.rss,
        heapUsedBytes: mem.heapUsed,
        rssMb,
        heapUsedMb,
        uniqueDatabaseCount: server.uniqueDatabaseCount,
      }),
    );
  } finally {
    await server.close();
    await rm(webDir, { recursive: true, force: true });
  }
});
