import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { brotliDecompressSync, gunzipSync } from "node:zlib";
import { startCombinedServer } from "../scripts/serve-combined.js";

function extractCookiePair(setCookies: string[], name: string): string {
  for (const header of setCookies) {
    const pair = header.split(";")[0]?.trim() ?? "";
    if (pair.startsWith(`${name}=`)) return pair;
  }
  return "";
}

async function rawBodyAndEncoding(res: Response): Promise<{ text: string; encoding: string | null }> {
  const encoding = res.headers.get("content-encoding");
  const text = await res.text();
  return { text, encoding };
}

test("LH-COMP-01: gateway COMPRESSIBLE_CTYPE_RE covers html, css, js, svg, xml, json, and text/plain", async () => {
  const src = await readFile(join(process.cwd(), "apps", "gateway", "app.ts"), "utf8");
  const match = src.match(/const COMPRESSIBLE_CTYPE_RE\s*=\s*(\/[^;]+\/[a-z]*);/);
  assert.ok(match, "COMPRESSIBLE_CTYPE_RE must be declared in apps/gateway/app.ts");
  const expr = match[1]!;
  const lastSlash = expr.lastIndexOf("/");
  const re = new RegExp(expr.slice(1, lastSlash), expr.slice(lastSlash + 1));
  for (const ctype of [
    "text/html; charset=utf-8",
    "text/css; charset=utf-8",
    "application/javascript; charset=utf-8",
    "image/svg+xml",
    "application/xml; charset=utf-8",
    "text/xml; charset=utf-8",
    "text/plain; charset=utf-8",
    "application/json; charset=utf-8",
    "application/manifest+json; charset=utf-8",
  ]) {
    assert.equal(re.test(ctype), true, `Expected COMPRESSIBLE_CTYPE_RE to match ${ctype}`);
  }
  assert.equal(re.test("font/woff2"), false);
  assert.equal(re.test("image/png"), false);
});

test("LH-COMP-02: serve-combined compresses static html/js/css/svg/txt with br and gzip while leaving woff2 uncompressed", async () => {
  const webDir = await mkdtemp(join(tmpdir(), "polyglot-lh-comp-"));
  const repeated = "polyglot-compression-payload-".repeat(120);
  await mkdir(join(webDir, "assets"), { recursive: true });
  await mkdir(join(webDir, "fonts"), { recursive: true });
  const indexHtml = `<!doctype html><html><head><title>Polyglot</title></head><body><div id="root">${repeated}</div></body></html>`;
  const jsBody = `export const data = "${repeated}";`;
  const cssBody = `.card { content: "${repeated}"; }`;
  const svgBody = `<svg xmlns="http://www.w3.org/2000/svg"><desc>${repeated}</desc></svg>`;
  const llmsBody = `# Polyglot\n${repeated}\n`;
  await writeFile(join(webDir, "index.html"), indexHtml, "utf8");
  await writeFile(join(webDir, "assets", "app-lh.js"), jsBody, "utf8");
  await writeFile(join(webDir, "assets", "app-lh.css"), cssBody, "utf8");
  await writeFile(join(webDir, "og-cover.svg"), svgBody, "utf8");
  await writeFile(join(webDir, "llms.txt"), llmsBody, "utf8");
  await writeFile(join(webDir, "fonts", "font-lh.woff2"), Buffer.concat([Buffer.from([0x77, 0x4f, 0x46, 0x32]), Buffer.alloc(1024, 7)]));

  const server = await startCombinedServer({
    host: "127.0.0.1",
    port: 0,
    origin: "http://localhost:4100",
    secret: "lh-compression-test-secret-minimum-32-chars-0123456789",
    dataDir: null,
    webDir,
    serveWeb: true,
    internalCorpusEnabled: false,
    sharedEmbeddedDb: true,
    dbPoolMax: 2,
  });

  try {
    const http = await import("node:http");
    const fetchRaw = (path: string, acceptEncoding?: string) =>
      new Promise<{ status: number; headers: Record<string, string | string[] | undefined>; body: Buffer }>((resolve, reject) => {
        const u = new URL(path, server.url);
        const req = http.request(
          {
            hostname: u.hostname,
            port: u.port,
            path: u.pathname,
            method: "GET",
            headers: acceptEncoding ? { "accept-encoding": acceptEncoding } : {},
          },
          (res) => {
            const chunks: Buffer[] = [];
            res.on("data", (chunk: Buffer) => chunks.push(chunk));
            res.on("end", () =>
              resolve({
                status: res.statusCode ?? 0,
                headers: res.headers,
                body: Buffer.concat(chunks),
              }),
            );
          },
        );
        req.on("error", reject);
        req.end();
      });

    const brIndex = await fetchRaw("/", "br, gzip");
    assert.equal(brIndex.status, 200);
    assert.equal(brIndex.headers["content-encoding"], "br");
    assert.match(String(brIndex.headers["vary"] ?? ""), /accept-encoding/i);
    assert.equal(brotliDecompressSync(brIndex.body).toString("utf8"), indexHtml);

    const gzIndex = await fetchRaw("/", "gzip");
    assert.equal(gzIndex.status, 200);
    assert.equal(gzIndex.headers["content-encoding"], "gzip");
    assert.match(String(gzIndex.headers["vary"] ?? ""), /accept-encoding/i);
    assert.equal(gunzipSync(gzIndex.body).toString("utf8"), indexHtml);

    const plainIndex = await fetchRaw("/");
    assert.equal(plainIndex.status, 200);
    assert.equal(plainIndex.headers["content-encoding"], undefined);
    assert.equal(plainIndex.body.toString("utf8"), indexHtml);

    for (const [assetPath, expected] of [
      ["/assets/app-lh.js", jsBody],
      ["/assets/app-lh.css", cssBody],
      ["/og-cover.svg", svgBody],
      ["/llms.txt", llmsBody],
    ] as const) {
      const brRes = await fetchRaw(assetPath, "br, gzip");
      assert.equal(brRes.status, 200, `${assetPath} should return 200`);
      assert.equal(brRes.headers["content-encoding"], "br", `${assetPath} should use br`);
      assert.match(String(brRes.headers["vary"] ?? ""), /accept-encoding/i);
      assert.equal(brotliDecompressSync(brRes.body).toString("utf8"), expected);

      const gzRes = await fetchRaw(assetPath, "gzip");
      assert.equal(gzRes.status, 200);
      assert.equal(gzRes.headers["content-encoding"], "gzip", `${assetPath} should use gzip`);
      assert.equal(gunzipSync(gzRes.body).toString("utf8"), expected);
    }

    const fontRes = await fetchRaw("/fonts/font-lh.woff2", "br, gzip");
    assert.equal(fontRes.status, 200);
    assert.equal(fontRes.headers["content-encoding"], undefined);
    assert.equal(fontRes.body.byteLength, 1028);

    const check = await rawBodyAndEncoding(await fetch(`${server.url}/llms.txt`));
    assert.equal(check.text, llmsBody);
  } finally {
    await server.close();
    await rm(webDir, { recursive: true, force: true });
  }
});

test("LH-SESSION-01: GET /api/v1/session returns 200 without console 401 while GET /api/v1/me preserves 401", async () => {
  const origin = "http://localhost:4100";
  const server = await startCombinedServer({
    host: "127.0.0.1",
    port: 0,
    origin,
    secret: "lh-session-test-secret-minimum-32-chars-0123456789abc",
    dataDir: null,
    serveWeb: false,
    internalCorpusEnabled: false,
    sharedEmbeddedDb: true,
    dbPoolMax: 2,
  });

  try {
    const guestSession = await fetch(`${server.url}/api/v1/session`);
    assert.equal(guestSession.status, 200);
    assert.match(guestSession.headers.get("cache-control") ?? "", /private,\s*no-store/i);
    const guestPayload = (await guestSession.json()) as {
      data?: { authenticated?: boolean; user?: unknown };
    };
    assert.deepEqual(guestPayload.data, { authenticated: false, user: null });

    const guestMe = await fetch(`${server.url}/api/v1/me`);
    assert.equal(guestMe.status, 401);

    const staleSession = await fetch(`${server.url}/api/v1/session`, {
      headers: { cookie: "polyglot_session=invalid-stale-token" },
    });
    assert.equal(staleSession.status, 200);
    const stalePayload = (await staleSession.json()) as {
      data?: { authenticated?: boolean; user?: unknown };
    };
    assert.deepEqual(stalePayload.data, { authenticated: false, user: null });

    const staleMe = await fetch(`${server.url}/api/v1/me`, {
      headers: { cookie: "polyglot_session=invalid-stale-token" },
    });
    assert.equal(staleMe.status, 401);

    const email = `lh-session-${randomUUID()}@example.com`;
    const registerRes = await fetch(`${server.url}/api/v1/auth/register`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin,
      },
      body: JSON.stringify({
        name: "Session Probe User",
        email,
        password: "SessionProbe!2026#Safe",
        dateOfBirth: "2000-02-02",
        uiLocale: "en",
      }),
    });
    assert.equal(registerRes.status, 201);
    const setCookies =
      typeof registerRes.headers.getSetCookie === "function"
        ? registerRes.headers.getSetCookie()
        : [registerRes.headers.get("set-cookie") ?? ""];
    const cookie = extractCookiePair(setCookies, "polyglot_session");
    assert.ok(cookie.startsWith("polyglot_session="));

    const authedSession = await fetch(`${server.url}/api/v1/session`, {
      headers: { cookie },
    });
    assert.equal(authedSession.status, 200);
    const authedPayload = (await authedSession.json()) as {
      data?: { authenticated?: boolean; user?: { email?: string } | null };
    };
    assert.equal(authedPayload.data?.authenticated, true);
    assert.equal(authedPayload.data?.user?.email, email);

    const mainSrc = await readFile(join(process.cwd(), "apps", "web", "src", "main.tsx"), "utf8");
    assert.equal(mainSrc.includes('api<User>("/me", "GET"'), false);
    assert.match(mainSrc, /fetchSession\(/);
  } finally {
    await server.close();
  }
});

test("LH-WEBMCP-01: webmcp module safely registers read-only tools and cleans up across browsers with or without modelContext", async () => {
  const mod = (await import(
    new URL("../apps/web/src/webmcp.ts", import.meta.url).href
  )) as {
    registerPolyglotWebMcp: (
      nav?: unknown,
      options?: { navigate?: (hash: string) => void; fetcher?: typeof fetch },
    ) => () => void;
    buildPolyglotWebMcpTools: (options?: {
      navigate?: (hash: string) => void;
      fetcher?: typeof fetch;
    }) => Array<{
      name: string;
      description: string;
      inputSchema: Record<string, unknown>;
      annotations?: { readOnlyHint?: boolean };
      execute: (input: Record<string, unknown>) => Promise<unknown>;
    }>;
  };

  const noopCleanup = mod.registerPolyglotWebMcp({});
  assert.equal(typeof noopCleanup, "function");
  noopCleanup();

  const registered: Array<{ name: string; annotations?: { readOnlyHint?: boolean } }> = [];
  const unregistered: string[] = [];
  const navigated: string[] = [];
  const cleanup = mod.registerPolyglotWebMcp(
    {
      modelContext: {
        registerTool: (tool: { name: string; annotations?: { readOnlyHint?: boolean } }) => {
          registered.push(tool);
        },
        unregisterTool: (name: string) => {
          unregistered.push(name);
        },
      },
    },
    {
      navigate: (hash) => navigated.push(hash),
      fetcher: async () =>
        new Response(
          JSON.stringify({
            data: [{ id: "en-a1", title: "English A1", language: "en", level: "A1" }],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
    },
  );
  assert.equal(registered.length, 3);
  for (const tool of registered) {
    assert.equal(tool.annotations?.readOnlyHint, true);
  }

  const tools = mod.buildPolyglotWebMcpTools({
    navigate: (hash) => navigated.push(hash),
    fetcher: async () =>
      new Response(
        JSON.stringify({
          data: [{ id: "en-a1", title: "English A1", language: "en", level: "A1" }],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
  });
  const navTool = tools.find((t) => t.name === "navigate_public_route");
  assert.ok(navTool);
  await navTool.execute({ route: "courses" });
  assert.deepEqual(navigated, ["#courses"]);
  await assert.rejects(() => navTool.execute({ route: "javascript:alert(1)" }));

  const infoTool = tools.find((t) => t.name === "get_platform_info");
  assert.ok(infoTool);
  const info = (await infoTool.execute({})) as {
    locales: string[];
    llmsUrl: string;
  };
  assert.deepEqual(info.locales, ["vi", "en", "zh"]);
  assert.equal(info.llmsUrl, "/llms.txt");

  cleanup();
  assert.equal(unregistered.length, 3);

  let providedCount = 0;
  const fallbackCleanup = mod.registerPolyglotWebMcp({
    modelContext: {
      provideContext: (ctx: { tools: unknown[] }) => {
        providedCount = ctx.tools.length;
      },
    },
  });
  assert.equal(providedCount, 3);
  fallbackCleanup();
});
