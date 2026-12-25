import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Locale } from "../packages/contracts/index.js";

const WEB_SRC = join(process.cwd(), "apps", "web", "src");
const FORBIDDEN_WARM_HEX_RE = new RegExp(
  ["\\bamb", "er\\b|#f59e", "0b|#d977", "06|#fbbf", "24|#fcd3", "4d"].join(""),
  "i",
);

const guestMod = (await import(
  new URL("../apps/web/src/guest-mode.tsx", import.meta.url).href
)) as {
  GuestUnsavedBanner: React.ComponentType<{
    locale: Locale;
    onSignIn: () => void;
    onSignUp: () => void;
    initialMinimized?: boolean;
  }>;
  GuestAccountGate: React.ComponentType<{
    locale: Locale;
    route: string;
    onSignIn: () => void;
    onSignUp: () => void;
    onBrowseCatalog: () => void;
    onOpenWorkshop: () => void;
  }>;
  getGuestRouteAccess: (page: string) => "public" | "auth-screen" | "auth-required";
  isGuestRouteAllowed: (page: string) => boolean;
  createGuestContextUser: (locale: Locale) => { id: string; role: string; email: string };
};

const cookieMod = (await import(
  new URL("../apps/web/src/cookie-consent.tsx", import.meta.url).href
)) as {
  COOKIE_NOTICE_STORAGE_KEY: string;
  readCookieConsent: (storage?: Pick<Storage, "getItem" | "setItem"> | null) => {
    version: 1;
    essential: true;
    uiPreferences: boolean;
    acknowledgedAt: string;
  } | null;
  writeCookieConsent: (
    uiPreferences: boolean,
    storage?: Pick<Storage, "getItem" | "setItem"> | null,
  ) => {
    version: 1;
    essential: true;
    uiPreferences: boolean;
    acknowledgedAt: string;
  };
  CookieConsentBanner: React.ComponentType<{
    locale: Locale;
    storage?: Pick<Storage, "getItem" | "setItem"> | null;
    initialOpen?: boolean;
  }>;
};

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    getItem(k: string) {
      return map.get(k) ?? null;
    },
    setItem(k: string, v: string) {
      map.set(k, v);
    },
    removeItem(k: string) {
      map.delete(k);
    },
  };
}

test("UX-AUTH-2-A: GuestUnsavedBanner and GuestAccountGate SSR cleanly across vi/en/zh with CTA and clean palette", () => {
  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const html = renderToStaticMarkup(
      React.createElement(guestMod.GuestUnsavedBanner, {
        locale,
        onSignIn: () => {},
        onSignUp: () => {},
      }),
    );
    assert.ok(html.includes('role="status"'));
    assert.ok(html.includes('data-testid="guest-unsaved-banner"'));
    assert.ok(html.includes('data-testid="guest-banner-signup-btn"'));
    assert.ok(html.includes('data-testid="guest-banner-login-btn"'));
    assert.ok(html.includes('data-testid="guest-banner-toggle"'));
    assert.equal(FORBIDDEN_WARM_HEX_RE.test(html), false);

    const minimizedHtml = renderToStaticMarkup(
      React.createElement(guestMod.GuestUnsavedBanner, {
        locale,
        onSignIn: () => {},
        onSignUp: () => {},
        initialMinimized: true,
      }),
    );
    assert.ok(minimizedHtml.includes("is-minimized"));
    assert.ok(minimizedHtml.includes('aria-expanded="false"'));
    assert.ok(minimizedHtml.includes('data-testid="guest-banner-signup-btn"'));

    const gateHtml = renderToStaticMarkup(
      React.createElement(guestMod.GuestAccountGate, {
        locale,
        route: "rankings",
        onSignIn: () => {},
        onSignUp: () => {},
        onBrowseCatalog: () => {},
        onOpenWorkshop: () => {},
      }),
    );
    assert.ok(gateHtml.includes('data-testid="guest-account-gate"'));
    assert.ok(gateHtml.includes('data-gated-route="rankings"'));
    assert.ok(gateHtml.includes('data-testid="guest-gate-signup-btn"'));
    assert.ok(gateHtml.includes('data-testid="guest-gate-login-btn"'));
    assert.equal(FORBIDDEN_WARM_HEX_RE.test(gateHtml), false);
  }
});

test("UX-AUTH-2-B: CookieConsentBanner SSRs across vi/en/zh, persists preference, hides once acknowledged, and links to #legal/cookies", () => {
  const storage = createMemoryStorage();
  assert.equal(cookieMod.COOKIE_NOTICE_STORAGE_KEY, "polyglot.cookie-notice.v1");
  assert.equal(cookieMod.readCookieConsent(storage), null);

  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const html = renderToStaticMarkup(
      React.createElement(cookieMod.CookieConsentBanner, {
        locale,
        storage,
      }),
    );
    assert.ok(html.includes('data-testid="cookie-consent-banner"'));
    assert.ok(html.includes('role="region"'));
    assert.ok(html.includes('href="#legal/cookies"'));
    assert.ok(html.includes('data-testid="cookie-accept-essential"'));
    assert.ok(html.includes('data-testid="cookie-preferences-toggle"'));
    assert.equal(FORBIDDEN_WARM_HEX_RE.test(html), false);
  }

  const saved = cookieMod.writeCookieConsent(false, storage);
  assert.equal(saved.version, 1);
  assert.equal(saved.essential, true);
  assert.equal(saved.uiPreferences, false);
  assert.deepEqual(cookieMod.readCookieConsent(storage), saved);

  const hiddenHtml = renderToStaticMarkup(
    React.createElement(cookieMod.CookieConsentBanner, {
      locale: "en",
      storage,
    }),
  );
  assert.equal(hiddenHtml, "");
});

test("UX-AUTH-2-C: Guest route policy allows public catalog/tools, gates private routes, and preserves cookie notice on logout", () => {
  for (const publicRoute of ["courses", "workshop", "privacy", "terms", "cookies", "credits"]) {
    assert.equal(guestMod.getGuestRouteAccess(publicRoute), "public", publicRoute);
    assert.equal(guestMod.isGuestRouteAllowed(publicRoute), true, publicRoute);
  }
  for (const authScreen of ["login", "signup"]) {
    assert.equal(guestMod.getGuestRouteAccess(authScreen), "auth-screen", authScreen);
    assert.equal(guestMod.isGuestRouteAllowed(authScreen), false, authScreen);
  }
  for (const privateRoute of [
    "practice",
    "rankings",
    "pet",
    "srs",
    "mock-exams",
    "settings",
    "admin",
    "history",
  ]) {
    assert.equal(guestMod.getGuestRouteAccess(privateRoute), "auth-required", privateRoute);
    assert.equal(guestMod.isGuestRouteAllowed(privateRoute), false, privateRoute);
  }

  const guestUser = guestMod.createGuestContextUser("en");
  assert.equal(guestUser.id, "guest");
  assert.equal(guestUser.role, "learner");
  assert.equal(guestUser.email, "");

  const mainSrc = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  const cssSrc = readFileSync(join(WEB_SRC, "guest-cookie.css"), "utf8");
  assert.ok(mainSrc.includes("COOKIE_NOTICE_STORAGE_KEY"));
  assert.ok(mainSrc.includes('trimmed.startsWith("legal/")'));
  assert.equal(FORBIDDEN_WARM_HEX_RE.test(cssSrc), false);
  assert.equal(cssSrc.includes("/" + "*") || cssSrc.includes("*" + "/"), false);
  const lines = cssSrc.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*backdrop-filter\s*:/.test(lines[i]!)) {
      assert.ok(/^\s*-webkit-backdrop-filter\s*:/.test(lines[i - 1] ?? ""));
    }
  }
});
