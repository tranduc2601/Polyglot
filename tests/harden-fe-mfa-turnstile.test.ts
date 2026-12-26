import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Locale, User } from "../packages/contracts/index.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import {
  SECURITY_HEADERS,
  TURNSTILE_CSP_ORIGIN,
  buildContentSecurityPolicy,
  buildSecurityHeaders,
  isTurnstileCspEnabled,
} from "../packages/runtime/security-headers.js";

const ROOT = process.cwd();
const AMBER_RE = /\bamber\b|#f59e0b|#d97706|#fbbf24|#b45309|#fde68a/i;
const XSS_RE = /dangerouslySetInnerHTML|<script\b|javascript:|onerror=|onload=/i;

const authMod = (await import(
  new URL("../apps/web/src/auth-form.tsx", import.meta.url).href
)) as {
  Auth: React.ComponentType<{
    locale: Locale;
    onUser: (u: User) => void;
    initialRegister?: boolean;
    initialMfaRequired?: boolean;
    turnstileSiteKey?: string;
  }>;
  TURNSTILE_SCRIPT_URL: string;
  ensureTurnstileScript: (doc: unknown, win: unknown) => Promise<unknown>;
  mountTurnstileWidget: (params: {
    siteKey: string;
    container: HTMLElement | null;
    onToken: (token: string) => void;
    win?: unknown;
    doc?: unknown;
  }) => () => void;
};

const studyMod = (await import(
  new URL("../apps/web/src/study.tsx", import.meta.url).href
)) as {
  AdminMfaSection: React.ComponentType<{ locale: Locale }>;
};

const apiMod = (await import(
  new URL("../apps/web/src/api.ts", import.meta.url).href
)) as {
  login: (input: { email: string; password: string; totpCode?: string }) => Promise<{ user: User }>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    uiLocale: Locale;
    dateOfBirth: string;
    turnstileToken?: string;
  }) => Promise<{ user: User }>;
  setupTotpMfa: () => Promise<{ secret: string; otpauthUri: string; enabled: boolean }>;
  enableTotpMfa: (totpCode: string) => Promise<{ enabled: boolean }>;
  disableTotpMfa: (currentPassword: string, totpCode: string) => Promise<{ enabled: boolean }>;
  setApiRetryConfigForTests: (overrides?: Record<string, unknown> | null) => void;
};

test("C3A-2-A: normal Auth login/signup SSR is unchanged when MFA and Turnstile are inactive", () => {
  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const loginHtml = renderToStaticMarkup(
      React.createElement(authMod.Auth, {
        locale,
        initialRegister: false,
        onUser: () => {},
      }),
    );
    assert.equal(loginHtml.includes('data-testid="auth-mfa-group"'), false);
    assert.equal(loginHtml.includes('data-testid="auth-mfa-code"'), false);
    assert.equal(loginHtml.includes('data-testid="auth-turnstile-group"'), false);
    assert.equal(AMBER_RE.test(loginHtml), false);
    assert.equal(XSS_RE.test(loginHtml), false);

    const signupHtml = renderToStaticMarkup(
      React.createElement(authMod.Auth, {
        locale,
        initialRegister: true,
        onUser: () => {},
      }),
    );
    assert.equal(signupHtml.includes('data-testid="auth-mfa-group"'), false);
    assert.equal(signupHtml.includes('data-testid="auth-turnstile-group"'), false);
    assert.equal(signupHtml.includes("cf-turnstile"), false);
    assert.equal(AMBER_RE.test(signupHtml), false);
    assert.equal(XSS_RE.test(signupHtml), false);
  }
});

test("C3A-2-B: Auth reveals 6-digit TOTP input when MFA is required and Turnstile box only when site key is configured", () => {
  const mfaLabels: Record<Locale, string> = {
    vi: "Mã xác thực 2FA (6 chữ số)",
    en: "Authenticator code (6 digits)",
    zh: "两步验证码（6位数字）",
  };
  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const mfaHtml = renderToStaticMarkup(
      React.createElement(authMod.Auth, {
        locale,
        initialRegister: false,
        initialMfaRequired: true,
        onUser: () => {},
      }),
    );
    assert.ok(mfaHtml.includes('data-testid="auth-mfa-group"'));
    assert.ok(mfaHtml.includes('data-testid="auth-mfa-code"'));
    assert.ok(mfaHtml.includes('inputMode="numeric"'));
    assert.ok(mfaHtml.includes('autoComplete="one-time-code"'));
    assert.ok(mfaHtml.includes('maxLength="6"'));
    assert.ok(mfaHtml.includes(mfaLabels[locale]));
    assert.equal(AMBER_RE.test(mfaHtml), false);
    assert.equal(XSS_RE.test(mfaHtml), false);

    const turnstileHtml = renderToStaticMarkup(
      React.createElement(authMod.Auth, {
        locale,
        initialRegister: true,
        turnstileSiteKey: "0x4AAAAAAA_TEST_SITE_KEY",
        onUser: () => {},
      }),
    );
    assert.ok(turnstileHtml.includes('data-testid="auth-turnstile-group"'));
    assert.ok(turnstileHtml.includes('data-sitekey="0x4AAAAAAA_TEST_SITE_KEY"'));
    assert.ok(turnstileHtml.includes('data-testid="auth-turnstile-token"'));
    assert.equal(XSS_RE.test(turnstileHtml), false);
    assert.equal(AMBER_RE.test(turnstileHtml), false);
  }
});

test("C3A-2-C: AdminMfaSection renders cleanly across vi/en/zh with zero amber, zero XSS, and admin-only gating", () => {
  const expectedByLocale: Record<Locale, string[]> = {
    vi: ["Admin 2FA", "Tạo khóa TOTP mới", "Kích hoạt 2FA", "Tắt 2FA"],
    en: ["Admin 2FA (TOTP)", "Generate TOTP secret", "Enable 2FA", "Disable 2FA"],
    zh: ["管理员两步验证", "生成新 TOTP 密钥", "启用 2FA", "停用 2FA"],
  };
  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const html = renderToStaticMarkup(
      React.createElement(studyMod.AdminMfaSection, { locale }),
    );
    assert.ok(html.includes('data-testid="settings-admin-mfa"'));
    assert.ok(html.includes('data-testid="settings-admin-mfa-disclosure"'));
    assert.ok(html.includes("<details"));
    assert.ok(html.includes("<summary"));
    assert.ok(html.includes('data-testid="admin-mfa-setup-btn"'));
    assert.ok(html.includes('data-testid="admin-mfa-enable-code"'));
    assert.ok(html.includes('data-testid="admin-mfa-disable-password"'));
    assert.ok(html.includes('data-testid="admin-mfa-disable-code"'));
    assert.equal(html.includes("api.qrserver.com"), false);
    assert.equal(html.includes("chart.googleapis.com"), false);
    assert.equal(AMBER_RE.test(html), false);
    assert.equal(XSS_RE.test(html), false);
    for (const phrase of expectedByLocale[locale]) {
      assert.ok(html.includes(phrase), `missing "${phrase}" for locale ${locale}`);
    }
  }

  const settingsSrc = fs.readFileSync(
    path.join(ROOT, "apps/web/src/study/settings-page.tsx"),
    "utf8",
  );
  assert.ok(settingsSrc.includes('user.role === "admin" && <AdminMfaSection locale={locale} />'));
});

test("C3A-2-D: api.ts omits totpCode/turnstileToken when unset and sends them when provided alongside MFA endpoints", async () => {
  const recorded: Array<{ url: string; method: string; body: Record<string, unknown> }> = [];
  const origFetch = globalThis.fetch;
  apiMod.setApiRetryConfigForTests({ maxRetries: 0 });
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    const body = typeof init?.body === "string" ? (JSON.parse(init.body) as Record<string, unknown>) : {};
    recorded.push({ url, method, body });
    const data = url.endsWith("/setup")
      ? { secret: "JBSWY3DPEHPK3PXP", otpauthUri: "otpauth://totp/Polyglot:admin@example.com?secret=JBSWY3DPEHPK3PXP", enabled: false }
      : url.endsWith("/enable")
        ? { enabled: true }
        : url.endsWith("/disable")
          ? { enabled: false }
          : { user: { id: "u1", name: "Admin", email: "admin@example.com", role: "admin" } };
    return new Response(JSON.stringify({ data }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  }) as typeof fetch;

  try {
    await apiMod.login({ email: "user@example.com", password: "secure-password-1" });
    await apiMod.login({ email: "user@example.com", password: "secure-password-1", totpCode: "   " });
    await apiMod.login({ email: "admin@example.com", password: "secure-password-1", totpCode: " 123456 " });

    await apiMod.register({
      name: "Alex",
      email: "alex@example.com",
      password: "secure-password-1",
      uiLocale: "en",
      dateOfBirth: "2000-01-01",
    });
    await apiMod.register({
      name: "Alex",
      email: "alex@example.com",
      password: "secure-password-1",
      uiLocale: "en",
      dateOfBirth: "2000-01-01",
      turnstileToken: "   ",
    });
    await apiMod.register({
      name: "Alex",
      email: "alex@example.com",
      password: "secure-password-1",
      uiLocale: "en",
      dateOfBirth: "2000-01-01",
      turnstileToken: " cf-token-xyz ",
    });

    const setupRes = await apiMod.setupTotpMfa();
    const enableRes = await apiMod.enableTotpMfa(" 654321 ");
    const disableRes = await apiMod.disableTotpMfa("secure-password-1", " 999888 ");

    assert.equal(recorded[0]!.url, "/api/v1/auth/login");
    assert.equal("totpCode" in recorded[0]!.body, false);
    assert.equal("totpCode" in recorded[1]!.body, false);
    assert.equal(recorded[2]!.body.totpCode, "123456");

    assert.equal(recorded[3]!.url, "/api/v1/auth/register");
    assert.equal("turnstileToken" in recorded[3]!.body, false);
    assert.equal("turnstileToken" in recorded[4]!.body, false);
    assert.equal(recorded[5]!.body.turnstileToken, "cf-token-xyz");

    assert.equal(recorded[6]!.url, "/api/v1/me/mfa/totp/setup");
    assert.equal(setupRes.secret, "JBSWY3DPEHPK3PXP");
    assert.equal(recorded[7]!.url, "/api/v1/me/mfa/totp/enable");
    assert.deepEqual(recorded[7]!.body, { totpCode: "654321" });
    assert.equal(enableRes.enabled, true);
    assert.equal(recorded[8]!.url, "/api/v1/me/mfa/totp/disable");
    assert.deepEqual(recorded[8]!.body, {
      currentPassword: "secure-password-1",
      totpCode: "999888",
    });
    assert.equal(disableRes.enabled, false);
  } finally {
    globalThis.fetch = origFetch;
    apiMod.setApiRetryConfigForTests(null);
  }
});

test("PREPR-1-A: CSP stays strictly self-only by default and adds Cloudflare Turnstile origins only when env-enabled", async () => {
  const defaultCsp = SECURITY_HEADERS["content-security-policy"];
  assert.ok(defaultCsp.includes("script-src 'self';"));
  assert.ok(defaultCsp.includes("connect-src 'self';"));
  assert.equal(defaultCsp.includes("frame-src"), false);
  assert.equal(defaultCsp.includes(TURNSTILE_CSP_ORIGIN), false);
  assert.equal(isTurnstileCspEnabled({}), false);
  assert.equal(buildContentSecurityPolicy({ turnstile: false }), defaultCsp);
  assert.equal(
    buildSecurityHeaders({ env: {} })["content-security-policy"],
    defaultCsp,
  );

  for (const enabledEnv of [
    { TURNSTILE_SECRET_KEY: "test-secret" },
    { TURNSTILE_SECRET_KEY_FILE: "/run/secrets/turnstile" },
    { TURNSTILE_ENABLED: "1" },
    { TURNSTILE_ENABLED: "true" },
  ]) {
    assert.equal(isTurnstileCspEnabled(enabledEnv), true);
    const enabledCsp = buildSecurityHeaders({ env: enabledEnv })["content-security-policy"]!;
    assert.ok(enabledCsp.includes(`script-src 'self' ${TURNSTILE_CSP_ORIGIN};`));
    assert.ok(enabledCsp.includes(`frame-src 'self' ${TURNSTILE_CSP_ORIGIN};`));
    assert.ok(enabledCsp.includes(`connect-src 'self' ${TURNSTILE_CSP_ORIGIN};`));
    assert.ok(enabledCsp.includes("base-uri 'none';"));
    assert.ok(enabledCsp.includes("object-src 'none';"));
    assert.ok(enabledCsp.includes("frame-ancestors 'none';"));
    assert.ok(enabledCsp.includes("font-src 'self' data:;"));
  }

  const prevSecret = process.env.TURNSTILE_SECRET_KEY;
  const prevFile = process.env.TURNSTILE_SECRET_KEY_FILE;
  const prevEnabled = process.env.TURNSTILE_ENABLED;
  try {
    delete process.env.TURNSTILE_SECRET_KEY;
    delete process.env.TURNSTILE_SECRET_KEY_FILE;
    delete process.env.TURNSTILE_ENABLED;

    const strictApp = createGatewayApp({
      services: { identity: "http://127.0.0.1:1" },
      secret: "prepr-csp-strict-secret",
      origin: "http://localhost:5173",
    });
    try {
      const res = await strictApp.inject({ method: "GET", url: "/api/v1/time" });
      assert.equal(res.statusCode, 200);
      const header = String(res.headers["content-security-policy"]);
      assert.ok(header.includes("script-src 'self';"));
      assert.equal(header.includes(TURNSTILE_CSP_ORIGIN), false);
    } finally {
      await strictApp.close();
    }

    process.env.TURNSTILE_ENABLED = "true";
    const turnstileApp = createGatewayApp({
      services: { identity: "http://127.0.0.1:1" },
      secret: "prepr-csp-turnstile-secret",
      origin: "http://localhost:5173",
    });
    try {
      const res = await turnstileApp.inject({ method: "GET", url: "/api/v1/time" });
      assert.equal(res.statusCode, 200);
      const header = String(res.headers["content-security-policy"]);
      assert.ok(header.includes(`script-src 'self' ${TURNSTILE_CSP_ORIGIN};`));
      assert.ok(header.includes(`frame-src 'self' ${TURNSTILE_CSP_ORIGIN};`));
      assert.ok(header.includes(`connect-src 'self' ${TURNSTILE_CSP_ORIGIN};`));
    } finally {
      await turnstileApp.close();
    }
  } finally {
    if (prevSecret === undefined) delete process.env.TURNSTILE_SECRET_KEY;
    else process.env.TURNSTILE_SECRET_KEY = prevSecret;
    if (prevFile === undefined) delete process.env.TURNSTILE_SECRET_KEY_FILE;
    else process.env.TURNSTILE_SECRET_KEY_FILE = prevFile;
    if (prevEnabled === undefined) delete process.env.TURNSTILE_ENABLED;
    else process.env.TURNSTILE_ENABLED = prevEnabled;
  }
});

test("PREPR-1-B: conditional Turnstile loader injects script once only when configured, wires callbacks, and cleans up on unmount", async () => {
  type FakeScript = {
    src: string;
    async: boolean;
    defer: boolean;
    listeners: Record<string, Array<() => void>>;
    addEventListener: (event: string, fn: () => void) => void;
    emit: (event: string) => void;
  };
  const makeFakeDom = () => {
    const appended: FakeScript[] = [];
    const createScript = (): FakeScript => {
      const s: FakeScript = {
        src: "",
        async: false,
        defer: false,
        listeners: {},
        addEventListener(event, fn) {
          (this.listeners[event] ??= []).push(fn);
        },
        emit(event) {
          for (const fn of this.listeners[event] ?? []) fn();
        },
      };
      return s;
    };
    const doc = {
      head: {
        appendChild(node: FakeScript) {
          appended.push(node);
          return node;
        },
      },
      querySelector(sel: string) {
        return appended.find((s) => sel.includes(s.src)) ?? null;
      },
      createElement() {
        return createScript();
      },
    };
    return { doc, appended };
  };

  const container = {} as HTMLElement;
  const idleDom = makeFakeDom();
  const idleWin: { turnstile?: unknown } = {};
  const noopCleanup = authMod.mountTurnstileWidget({
    siteKey: "   ",
    container,
    onToken: () => {},
    win: idleWin,
    doc: idleDom.doc,
  });
  noopCleanup();
  assert.equal(idleDom.appended.length, 0);

  const activeDom = makeFakeDom();
  const tokens: string[] = [];
  const removedIds: string[] = [];
  let renderCount = 0;
  type CapturedOpts = {
    sitekey: string;
    callback: (token: string) => void;
    "expired-callback"?: () => void;
    "error-callback"?: () => void;
  };
  let capturedOpts: CapturedOpts | null = null;
  const activeWin: {
    turnstile?: {
      render: (el: HTMLElement, opts: CapturedOpts) => string;
      remove: (id: string) => void;
    };
  } = {};

  const unmountFirst = authMod.mountTurnstileWidget({
    siteKey: "0x4AAAAAAA_LIVE_KEY",
    container,
    onToken: (t) => tokens.push(t),
    win: activeWin,
    doc: activeDom.doc,
  });
  assert.equal(activeDom.appended.length, 1);
  assert.equal(activeDom.appended[0]!.src, authMod.TURNSTILE_SCRIPT_URL);
  assert.equal(activeDom.appended[0]!.async, true);
  assert.equal(activeDom.appended[0]!.defer, true);

  activeWin.turnstile = {
    render(_el, opts) {
      renderCount += 1;
      capturedOpts = opts;
      return `widget-${renderCount}`;
    },
    remove(id) {
      removedIds.push(id);
    },
  };
  activeDom.appended[0]!.emit("load");
  await Promise.resolve();
  await Promise.resolve();

  assert.equal(renderCount, 1);
  const renderedOpts = capturedOpts as CapturedOpts | null;
  assert.ok(renderedOpts);
  assert.equal(renderedOpts.sitekey, "0x4AAAAAAA_LIVE_KEY");
  renderedOpts.callback("cf-valid-token");
  renderedOpts["expired-callback"]?.();
  renderedOpts["error-callback"]?.();
  assert.deepEqual(tokens, ["cf-valid-token", "", ""]);

  unmountFirst();
  assert.deepEqual(removedIds, ["widget-1"]);

  const unmountSecond = authMod.mountTurnstileWidget({
    siteKey: "0x4AAAAAAA_LIVE_KEY",
    container,
    onToken: (t) => tokens.push(t),
    win: activeWin,
    doc: activeDom.doc,
  });
  assert.equal(activeDom.appended.length, 1);
  assert.equal(renderCount, 2);
  unmountSecond();
  assert.deepEqual(removedIds, ["widget-1", "widget-2"]);

  const abortedDom = makeFakeDom();
  const abortedWin: {
    turnstile?: {
      render: () => string;
      remove: () => void;
    };
  } = {};
  let abortedRenderCount = 0;
  const unmountEarly = authMod.mountTurnstileWidget({
    siteKey: "0x4AAAAAAA_ABORT_KEY",
    container,
    onToken: () => {},
    win: abortedWin,
    doc: abortedDom.doc,
  });
  unmountEarly();
  abortedWin.turnstile = {
    render() {
      abortedRenderCount += 1;
      return "stale-widget";
    },
    remove() {},
  };
  abortedDom.appended[0]!.emit("load");
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(abortedRenderCount, 0);

  const errDom = makeFakeDom();
  const errWin: { turnstile?: unknown } = {};
  const failedLoad = authMod.ensureTurnstileScript(errDom.doc, errWin);
  errDom.appended[0]!.emit("error");
  assert.equal(await failedLoad, null);
});
