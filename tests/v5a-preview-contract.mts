import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { preview } from "vite";

const server = await preview({ configFile: "apps/web/vite.config.ts", preview: { host: "127.0.0.1", port: 0, strictPort: false } });
try {
  const address = server.httpServer.address();
  assert.ok(address && typeof address !== "string");
  const origin = `http://127.0.0.1:${address.port}`;
  const response = await fetch(origin);
  assert.equal(response.status, 200);
  const csp = response.headers.get("content-security-policy")!;
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /worker-src 'self' blob:/);
  assert.match(csp, /media-src 'self' blob:/);
  assert.match(csp, /https:\/\/fonts.googleapis.com/);
  assert.match(csp, /font-src 'self' https:\/\/fonts.gstatic.com/);
  assert.doesNotMatch(csp, /unsafe-eval/);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  assert.equal(response.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
  assert.match(response.headers.get("permissions-policy")!, /camera=\(self\), microphone=\(self\)/);
  const html = await response.text();
  const inline = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(match => match[1]!).filter(script => script.trim());
  assert.ok(inline.length > 0, "Verify the real theme bootstrap rather than an empty CSP fixture");
  for (const script of inline) assert.ok(csp.includes(`'sha256-${createHash("sha256").update(script).digest("base64")}'`), "Every built inline bootstrap must be allowed by its exact CSP hash");
  const entry = html.match(/<script[^>]+src="([^"]+)"/);
  assert.ok(entry);
  assert.equal((await fetch(new URL(entry[1]!, origin))).status, 200);
  assert.equal((await fetch(`${origin}/favicon.svg`)).status, 200);
  console.log(JSON.stringify({ previewHeaders: "verified-live-loopback", bootstrapHashes: inline.length, entryAndFavicon: 200, webGLAndWebAudioPolicy: "same-origin shaders/blob media/workers allowed; no actual GPU/audio-device claim" }));
} finally { await new Promise<void>((resolve, reject) => server.httpServer.close(error => error ? reject(error) : resolve())); }
