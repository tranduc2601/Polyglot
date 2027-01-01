import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Locale } from "../packages/contracts/index.js";
import { openDatabase } from "../packages/runtime/database.js";
import { createFeatureFlags } from "../packages/runtime/feature-flags.js";
import { createObservationStore } from "../packages/runtime/observation-store.js";
import { createObservationReviewStore } from "../packages/runtime/observation-review.js";
import * as securityMod from "../packages/runtime/security.js";
import { SSR_HUB_PAGES } from "../scripts/ssr-content-hub.js";
import { latLngToXYZ as canonicalLatLngToXYZ } from "../apps/web/src/geo-coords.js";
import { latLngToXYZ as earthLatLngToXYZ } from "../apps/web/src/cinematic-earth.js";

const ROOT = process.cwd();
const WEB_SRC = join(ROOT, "apps", "web", "src");
(globalThis as { React?: typeof React }).React = React;
const FORBIDDEN_WARM_HEX_RE = new RegExp(
  ["\\bamb", "er\\b|#f59e", "0b|#d977", "06|#fbbf", "24|#fcd3", "4d"].join(""),
  "i",
);

const lampMod = (await import(
  new URL("../apps/web/src/book-hanging-lamp.tsx", import.meta.url).href
)) as {
  HangingBookLamp: React.ComponentType<{
    themeMode: "light" | "dark" | "system";
    locale: Locale;
    onToggleTheme?: (next: "light" | "dark") => void;
  }>;
  computeLampSpotlightTransform: (theta: number) => {
    swayX: number;
    tiltDeg: number;
    coneDeg?: number;
  };
};

test("LAMP-CONE-01: HangingBookLamp renders bulb-anchored feathered SVG cone in Dark mode, hides in Light mode, tracks swing angle, and keeps moonlight palette", () => {
  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const darkHtml = renderToStaticMarkup(
      React.createElement(lampMod.HangingBookLamp, {
        themeMode: "dark",
        locale,
        onToggleTheme: () => {},
      }),
    );
    assert.ok(darkHtml.includes('data-testid="book-hanging-lamp-cone"'), "Dark mode must render conical beam SVG");
    assert.ok(darkHtml.includes('class="auth-lamp-cone-svg"'), "Cone SVG must have auth-lamp-cone-svg class");
    assert.ok(darkHtml.includes("feGaussianBlur"), "Cone SVG must feather edges via feGaussianBlur");
    assert.ok(darkHtml.includes('stop-opacity="0"') || darkHtml.includes('stopOpacity="0"'), "Cone gradient must fade to zero alpha");
    assert.ok(darkHtml.includes('data-cone-angle="0.00"'), "Cone group must expose lockstep data-cone-angle");
    assert.equal(FORBIDDEN_WARM_HEX_RE.test(darkHtml), false);

    const lightHtml = renderToStaticMarkup(
      React.createElement(lampMod.HangingBookLamp, {
        themeMode: "light",
        locale,
        onToggleTheme: () => {},
      }),
    );
    assert.ok(lightHtml.includes("is-retracted"), "Light mode lamp layer must be retracted");
    assert.ok(lightHtml.includes('data-lamp-active="false"'));
    assert.equal(FORBIDDEN_WARM_HEX_RE.test(lightHtml), false);
  }

  const pos20 = lampMod.computeLampSpotlightTransform((20 * Math.PI) / 180);
  const neg20 = lampMod.computeLampSpotlightTransform((-20 * Math.PI) / 180);
  assert.equal(pos20.coneDeg, 20);
  assert.equal(neg20.coneDeg, -20);
  assert.equal(Math.sign(pos20.swayX), -Math.sign(neg20.swayX));

  for (const cssName of ["auth-2d-book.css", "auth-experience.css"]) {
    const css = readFileSync(join(WEB_SRC, cssName), "utf8");
    assert.equal(FORBIDDEN_WARM_HEX_RE.test(css), false);
    assert.ok(css.includes(".auth-lamp-cone-svg"), `${cssName} must style .auth-lamp-cone-svg`);
    assert.match(
      css,
      /\.auth-lamp-cone-svg\s*\{[^}]*pointer-events\s*:\s*none\s*;/s,
      `${cssName} .auth-lamp-cone-svg must be pointer-events: none`,
    );
    assert.match(
      css,
      /\.auth-hanging-lamp-layer\.is-retracted\s+\.auth-lamp-cone-svg\s*\{[^}]*opacity\s*:\s*0/s,
      `${cssName} must force cone opacity 0 in retracted Light mode`,
    );
  }
});

test("AUDIT26-01: observation-review.ts uses explicit column lists with zero wildcard projection and preserves PGlite DTO parity", async () => {
  const src = readFileSync(join(ROOT, "packages", "runtime", "observation-review.ts"), "utf8");
  const selectWildcardRe = new RegExp("SELECT\\s+\\*", "i");
  assert.equal(selectWildcardRe.test(src), false, "observation-review.ts must contain zero wildcard SELECT queries");
  assert.match(
    src,
    /SELECT\s+resource_id,user_id,source_hash,state,revision,summary,created_at,updated_at\s+FROM\s+exam_observation_reviews\s+WHERE\s+resource_id=\$1\s+AND\s+user_id=\$2\s+FOR\s+UPDATE/,
  );
  assert.match(
    src,
    /SELECT\s+resource_id,user_id,source_hash,state,revision,summary,created_at,updated_at\s+FROM\s+exam_observation_reviews\s+WHERE\s+resource_id=\$1\s+AND\s+user_id=\$2\s+FOR\s+SHARE/,
  );

  const db = await openDatabase({ name: `obs-review-cols-${randomUUID()}` });
  try {
    const times = (
      await db.query<{ issued_at: Date; expires_at: Date }>(
        "SELECT now() - interval '10 minutes' AS issued_at, now() + interval '10 minutes' AS expires_at",
      )
    ).rows[0]!;
    let closed = false;
    const observations = await createObservationStore(db, {
      migrationVersion: "obs-cols-test-001",
      loadSubject: async () => ({
        scope: "lesson-exam",
        questionIds: ["q1"],
        answeredIds: ["q1"],
        issuedAt: times.issued_at,
        expiresAt: times.expires_at,
        closed,
      }),
    });
    const reviews = await createObservationReviewStore(db, {
      migrationVersion: "obs-review-cols-test-001",
      observations,
    });
    const admin = { userId: randomUUID(), sessionId: randomUUID(), role: "admin" as const };
    const learner = { userId: randomUUID(), sessionId: randomUUID(), role: "learner" as const };
    const resourceId = randomUUID();

    await observations.claim(learner, resourceId, randomUUID());
    closed = true;
    await observations.inspect(learner, resourceId, learner.userId);
    const opened = await reviews.open(admin, resourceId, {
      requestId: randomUUID(),
      ownerId: learner.userId,
      note: "Initial review check",
    });
    assert.equal(opened.case.resourceId, resourceId);
    assert.equal(opened.case.ownerId, learner.userId);
    assert.equal(opened.case.state, "open");
    assert.equal(opened.case.revision, 1);

    const appealed = await reviews.act(
      learner,
      resourceId,
      {
        requestId: randomUUID(),
        expectedRevision: 1,
        action: "explain",
        note: "Network dropped briefly during exam.",
      },
      learner.userId,
    );
    assert.equal(appealed.case.state, "appealed");
    assert.equal(appealed.case.revision, 2);

    const fetched = await reviews.get(admin, resourceId, learner.userId);
    assert.ok(fetched);
    assert.equal(fetched.case.state, "appealed");
    assert.equal(fetched.case.revision, 2);
    assert.equal(fetched.actions.length, 2);
    assert.equal(typeof fetched.case.createdAt, "string");
    assert.equal(typeof fetched.case.updatedAt, "string");
  } finally {
    await db.close();
  }
});

test("AUDIT26-02: all SSR hub page titles including /about and /guides/methodology are <= 60 characters", () => {
  const byPath = new Map(SSR_HUB_PAGES.map((p) => [p.path, p]));
  assert.ok(byPath.has("/about"));
  assert.ok(byPath.has("/guides/methodology"));
  for (const page of SSR_HUB_PAGES) {
    assert.ok(
      page.title.length >= 20 && page.title.length <= 60,
      `${page.path} title must be 20..60 chars, got ${page.title.length}: ${page.title}`,
    );
  }
});

test("AUDIT26-03: hashJson, latLngToXYZ, feature-flags, double-rAF mobile cold shell, and 68 deslop entries hold", async () => {
  assert.equal(typeof securityMod.hashJson, "function");
  assert.equal("sha256Json" in securityMod, false, "sha256Json duplicate alias must be removed from security.ts");
  const idempSrc = readFileSync(join(ROOT, "packages", "runtime", "idempotency.ts"), "utf8");
  assert.equal(idempSrc.includes("sha256Json"), false, "idempotency.ts must use hashJson");
  assert.ok(idempSrc.includes("hashJson"));

  const flagsSrc = readFileSync(join(ROOT, "packages", "runtime", "feature-flags.ts"), "utf8");
  assert.equal(flagsSrc.includes("PUBLIC_CLIENT_FLAGS"), false, "PUBLIC_CLIENT_FLAGS dead export must be removed");
  const flags = createFeatureFlags({ env: {} });
  const publicMap = await flags.evaluateAll("user-1", false);
  assert.deepEqual(Object.keys(publicMap).sort(), [
    "cinematic_3d",
    "community_matchmaking",
    "local_ai_tutor",
    "local_speech",
  ]);
  const internalMap = await flags.evaluateAll("user-1", true);
  assert.equal("chaos_fault_injection" in internalMap, true);

  const earthSrc = readFileSync(join(WEB_SRC, "cinematic-earth.ts"), "utf8");
  assert.match(earthSrc, /import\s*\{[^}]*latLngToXYZ[^}]*\}\s*from\s*["']\.\/geo-coords\.js["']/);
  assert.equal(earthSrc.includes("(90 - lat)"), false, "cinematic-earth.ts must not duplicate spherical trig math");
  for (const [lat, lng, r] of [
    [0, 0, 7.2],
    [0, 90, 7.2],
    [90, 0, 7.2],
    [16, 108, 7.245],
    [35, 104, 7.245],
    [54, -2, 7.245],
  ] as const) {
    const [cx, cy, cz] = canonicalLatLngToXYZ(lat, lng, r);
    const v = earthLatLngToXYZ(lat, lng, r);
    assert.ok(Math.abs(v.x - cx) < 1e-9);
    assert.ok(Math.abs(v.y - cy) < 1e-9);
    assert.ok(Math.abs(v.z - cz) < 1e-9);
  }

  const mainSrc = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  assert.match(
    mainSrc,
    /getElementById\("auth-mobile-cold-shell"\)[\s\S]{0,520}first-contentful-paint[\s\S]{0,220}requestAnimationFrame\(\(\)\s*=>\s*\{[\s\S]{0,80}requestAnimationFrame\(\(\)\s*=>\s*shell\.remove\(\)\)/,
    "main.tsx must gate #auth-mobile-cold-shell removal on FCP + double-rAF",
  );

  const allowLines = readFileSync(join(ROOT, ".deslop-please.allow"), "utf8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith("#"));
  assert.equal(allowLines.length, 68, `Expected 68 active .deslop-please.allow entries, got ${allowLines.length}`);
});
