import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import test from "node:test";
import { createPinyinEngine } from "../packages/contracts/pinyin.js";
import { normalizeValidatedPetName } from "../apps/learning/pet.js";
import * as httpMod from "../packages/runtime/http.js";
import * as securityMod from "../packages/runtime/security.js";

const REPO_ROOT = process.cwd();
const BACKEND_ROOTS = [
  "apps/gateway",
  "apps/identity",
  "apps/learning",
  "apps/community",
  "apps/tutor",
  "packages/runtime",
  "packages/contracts",
  "scripts",
];

function collectTsFiles(relDir: string): string[] {
  const full = join(REPO_ROOT, relDir);
  const out: string[] = [];
  for (const entry of readdirSync(full, { withFileTypes: true })) {
    const childRel = `${relDir}/${entry.name}`;
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === "dist") continue;
      out.push(...collectTsFiles(childRel));
    } else if (entry.isFile() && /\.(ts|mts)$/.test(entry.name)) {
      out.push(childRel);
    }
  }
  return out;
}

const EXPLICIT_ANY_RE = /:\s*any\b|\bas\s+any\b|<any>|Record<[^>]*\bany\b/;

test("WAVE-A-01: backend TypeScript sources contain zero explicit any annotations", () => {
  const hits: string[] = [];
  for (const root of BACKEND_ROOTS) {
    for (const rel of collectTsFiles(root)) {
      const lines = readFileSync(join(REPO_ROOT, rel), "utf8").split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i] ?? "";
        if (EXPLICIT_ANY_RE.test(line)) {
          hits.push(`${rel}:${i + 1}: ${line.trim()}`);
        }
      }
    }
  }
  assert.deepEqual(hits, []);
});

test("WAVE-A-02: targeted Wave A backend files contain zero strictly empty catch blocks", () => {
  const targets = [
    "apps/gateway/app.ts",
    "apps/learning/vault.ts",
    "apps/learning/repo/migrations.ts",
    "apps/learning/placement-four-skills.ts",
    "apps/learning/recommender.ts",
    "apps/learning/vault-progress.ts",
    "packages/runtime/runtime-safety.ts",
    "scripts/dev-preflight.ts",
  ];
  const emptyCatchRe = /\bcatch\s*(?:\([^)]*\))?\s*\{\s*(?:\/\*[\s\S]*?\*\/\s*|\/\/[^\r\n]*\s*)*\}/g;
  const hits: string[] = [];
  for (const rel of targets) {
    const abs = join(REPO_ROOT, rel);
    const content = readFileSync(abs, "utf8");
    const norm = relative(REPO_ROOT, abs).split(sep).join("/");
    let m: RegExpExecArray | null;
    while ((m = emptyCatchRe.exec(content)) !== null) {
      const lineNo = content.slice(0, m.index).split(/\r?\n/).length;
      hits.push(`${norm}:${lineNo}`);
    }
  }
  assert.deepEqual(hits, []);
});

test("WAVE-A-03: consolidated runtime DRY helpers enforce contracts and negative cases", async () => {
  const runtimeSecurity = securityMod as Record<string, unknown>;
  const runtimeHttp = httpMod as Record<string, unknown>;

  assert.equal(typeof runtimeSecurity.failAppError, "function");
  assert.equal(typeof runtimeSecurity.matchesVerifiedSessionProof, "function");
  assert.equal(typeof runtimeHttp.UUID_SCHEMA, "object");
  assert.equal(runtimeHttp.UUID_RE instanceof RegExp, true);
  assert.equal(typeof runtimeHttp.assertUpstreamServicesReady, "function");

  const failAppError = runtimeSecurity.failAppError as (
    status: number,
    code: string,
    message: string,
  ) => never;
  assert.throws(
    () => failAppError(409, "MEDIA_CONFLICT", "Conflict."),
    (err: unknown) =>
      err instanceof securityMod.AppError &&
      err.status === 409 &&
      err.code === "MEDIA_CONFLICT" &&
      err.message === "Conflict.",
  );

  const uuidRe = runtimeHttp.UUID_RE as RegExp;
  assert.equal(uuidRe.test("123e4567-e89b-12d3-a456-426614174000"), true);
  assert.equal(uuidRe.test("not-a-uuid"), false);

  const fixedNowMs = 1_700_000_000_000;
  const fixedNowSec = Math.floor(fixedNowMs / 1000);
  const secret = "wave-a-test-secret-key-0123456789";
  const principal: securityMod.Principal = {
    userId: "user-1",
    role: "learner",
    sessionId: "sess-1",
    ianaTimezone: "UTC",
    timezoneRevision: 1,
    communityEligible: true,
  };
  const proof = securityMod.signSessionProof(principal, secret, fixedNowMs, 3000);
  const token = securityMod.signAssertion(principal, secret, fixedNowSec - 1, {
    sessionProof: proof,
  });
  const matches = runtimeSecurity.matchesVerifiedSessionProof as (
    authHeader: string | undefined,
    expected: securityMod.Principal,
    secretOrSecrets: string | readonly string[],
    nowMs: number,
  ) => { principal: securityMod.Principal; proof: securityMod.SessionProof } | null;

  const ok = matches(`Bearer ${token}`, principal, secret, fixedNowMs);
  assert.ok(ok);
  assert.equal(ok.proof.jti, proof.jti);
  assert.equal(matches(undefined, principal, secret, fixedNowMs), null);
  assert.equal(matches(`Bearer ${token}x`, principal, secret, fixedNowMs), null);
  assert.equal(
    matches(`Bearer ${token}`, { ...principal, userId: "user-2" }, secret, fixedNowMs),
    null,
  );
  assert.equal(
    matches(`Bearer ${token}`, { ...principal, role: "admin" }, secret, fixedNowMs),
    null,
  );
  assert.equal(
    matches(`Bearer ${token}`, { ...principal, communityEligible: false }, secret, fixedNowMs),
    null,
  );

  const assertReady = runtimeHttp.assertUpstreamServicesReady as (
    services: Record<string, string | undefined>,
    timeoutMs: number,
    fetchImpl?: typeof fetch,
  ) => Promise<void>;

  await assertReady(
    { identity: "http://127.0.0.1:4101", learning: "http://127.0.0.1:4102" },
    1000,
    async () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
  );
  await assert.rejects(
    () =>
      assertReady(
        { identity: "http://127.0.0.1:4101", learning: undefined },
        1000,
        async (input) => {
          const url = String(input);
          if (url.includes("4101")) {
            return new Response("secret-token-body", { status: 503 });
          }
          return new Response("ok", { status: 200 });
        },
      ),
    (err: unknown) =>
      err instanceof Error &&
      err.message.includes("identity") &&
      err.message.includes("learning") &&
      !err.message.includes("secret-token-body"),
  );
});

test("WAVE-A-04: backend DRY deduplication removes redundant local fail and uuid definitions", () => {
  const communityMedia = readFileSync(join(REPO_ROOT, "apps/community/media.ts"), "utf8");
  const roomMedia = readFileSync(join(REPO_ROOT, "apps/community/room-media.ts"), "utf8");
  const roomCaptions = readFileSync(join(REPO_ROOT, "apps/tutor/room-captions.ts"), "utf8");
  const feedback = readFileSync(join(REPO_ROOT, "apps/identity/product-feedback.ts"), "utf8");
  const communityApp = readFileSync(join(REPO_ROOT, "apps/community/app.ts"), "utf8");
  const gatewayApp = readFileSync(join(REPO_ROOT, "apps/gateway/app.ts"), "utf8");
  const serveCombined = readFileSync(join(REPO_ROOT, "scripts/serve-combined.ts"), "utf8");

  assert.equal(/const\s+fail\s*=/.test(communityMedia), false);
  assert.equal(/const\s+fail\s*=/.test(roomMedia), false);
  assert.equal(/const\s+fail\s*=/.test(roomCaptions), false);
  assert.equal(feedback.includes("const uuid = { type: \"string\", format: \"uuid\" };"), false);
  assert.equal(communityApp.includes("const uuid = { type: \"string\", format: \"uuid\" };"), false);
  assert.equal(communityMedia.includes("const uuidSchema = { type: \"string\", format: \"uuid\" };"), false);
  assert.equal(roomCaptions.includes("const uuid = { type: \"string\", format: \"uuid\" };"), false);
  assert.equal(gatewayApp.includes("assertUpstreamServicesReady"), true);
  assert.equal(serveCombined.includes("assertUpstreamServicesReady"), true);
});

test("WAVE-A-05: caption provider narrows untrusted output cleanly and pinyin engine stays consistent", () => {
  const captionSrc = readFileSync(join(REPO_ROOT, "apps/tutor/caption-providers.ts"), "utf8");
  assert.equal(EXPLICIT_ANY_RE.test(captionSrc), false);

  assert.equal(normalizeValidatedPetName("  Mochi   Star  "), "Mochi Star");
  assert.throws(
    () => normalizeValidatedPetName("   "),
    (err: unknown) => err instanceof securityMod.AppError && err.status === 400,
  );
  assert.throws(
    () => normalizeValidatedPetName("bad\u0000name"),
    (err: unknown) => err instanceof securityMod.AppError && err.status === 400,
  );

  const engine = createPinyinEngine("ni3 hao3\t你好\t1000\nni3\t你\t500\n");
  const plain = engine.candidates("nihao", 5);
  assert.ok(plain.some((c) => c.text === "你好"));
  const toned = engine.candidates("ni3hao3", 5);
  assert.ok(toned.some((c) => c.text === "你好"));
  const mismatch = engine.candidates("ni1hao1", 5);
  assert.equal(mismatch.some((c) => c.text === "你好"), false);
});
