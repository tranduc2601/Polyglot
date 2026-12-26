import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Locale } from "../packages/contracts/index.js";
import { translator } from "../apps/web/src/i18n.js";
import {
  Auth,
  CONFIRM_MISMATCH_DEBOUNCE_MS,
  getAuthFieldInvalidState,
  getAuthSubmitValidationError,
  isAuthFieldErrorCode,
  shouldShowPasswordMismatch,
} from "../apps/web/src/auth-form.js";

const WEB_SRC = join(process.cwd(), "apps", "web", "src");

const EXPECTED_COPY: Record<
  Locale,
  {
    password: string;
    confirmPassword: string;
    confirmPasswordPlaceholder: string;
    passwordMismatch: string;
    showPassword: string;
    hidePassword: string;
  }
> = {
  vi: {
    password: "Mật khẩu",
    confirmPassword: "Nhập lại mật khẩu",
    confirmPasswordPlaceholder: "Nhập lại mật khẩu để xác nhận",
    passwordMismatch: "Mật khẩu xác nhận không khớp.",
    showPassword: "Hiện mật khẩu",
    hidePassword: "Ẩn mật khẩu",
  },
  en: {
    password: "Password",
    confirmPassword: "Confirm password",
    confirmPasswordPlaceholder: "Re-enter password",
    passwordMismatch: "Passwords do not match.",
    showPassword: "Show password",
    hidePassword: "Hide password",
  },
  zh: {
    password: "密码",
    confirmPassword: "确认密码",
    confirmPasswordPlaceholder: "请再次输入密码",
    passwordMismatch: "两次输入的密码不一致。",
    showPassword: "显示密码",
    hidePassword: "隐藏密码",
  },
};

test("i18n provides exact confirm password, mismatch, and visibility toggle strings across vi/en/zh", () => {
  for (const locale of ["vi", "en", "zh"] as const) {
    const t = translator(locale);
    const expected = EXPECTED_COPY[locale];
    assert.equal(t("confirmPassword"), expected.confirmPassword);
    assert.equal(t("confirmPasswordPlaceholder"), expected.confirmPasswordPlaceholder);
    assert.equal(t("passwordMismatch"), expected.passwordMismatch);
    assert.equal(t("showPassword"), expected.showPassword);
    assert.equal(t("hidePassword"), expected.hidePassword);
  }
});

test("Auth SSR renders login mode without confirm password and with localized eye toggle", () => {
  for (const locale of ["vi", "en", "zh"] as const) {
    const expected = EXPECTED_COPY[locale];
    const html = renderToStaticMarkup(
      React.createElement(Auth, {
        locale,
        initialRegister: false,
        onUser: () => {},
      }),
    );

    assert.equal(html.includes(expected.confirmPassword), false);
    assert.equal(html.includes(expected.confirmPasswordPlaceholder), false);
    assert.ok(html.includes('autoComplete="current-password"'));
    assert.equal(html.includes('autoComplete="new-password"'), false);

    const passwordInputs = html.match(/<input[^>]*type="password"[^>]*>/g) ?? [];
    assert.equal(passwordInputs.length, 1);

    const toggles = html.match(/<button[^>]*class="auth-password-toggle"[^>]*>[\s\S]*?<\/button>/g) ?? [];
    assert.equal(toggles.length, 1);
    const toggle = toggles[0]!;
    assert.ok(toggle.includes('type="button"'));
    assert.ok(toggle.includes(`aria-label="${expected.showPassword}"`));
    assert.ok(toggle.includes(`title="${expected.showPassword}"`));
    assert.ok(toggle.includes('aria-pressed="false"'));
    assert.ok(toggle.includes('aria-hidden="true"'));
  }
});

test("Auth SSR renders signup mode with confirm password right below password and localized eye toggles", () => {
  for (const locale of ["vi", "en", "zh"] as const) {
    const expected = EXPECTED_COPY[locale];
    const html = renderToStaticMarkup(
      React.createElement(Auth, {
        locale,
        initialRegister: true,
        onUser: () => {},
      }),
    );

    assert.ok(html.includes(expected.confirmPassword));
    assert.ok(html.includes(`placeholder="${expected.confirmPasswordPlaceholder}"`));
    assert.equal(html.includes('autoComplete="current-password"'), false);

    const passwordInputs = html.match(/<input[^>]*type="password"[^>]*>/g) ?? [];
    assert.equal(passwordInputs.length, 2);
    for (const input of passwordInputs) {
      assert.ok(input.includes('autoComplete="new-password"'));
      assert.ok(input.includes("required"));
    }

    const passwordLabelIdx = html.indexOf(`>${expected.password}</label>`);
    const confirmLabelIdx = html.indexOf(`>${expected.confirmPassword}</label>`);
    const dateInputIdx = html.indexOf('type="date"');
    assert.ok(passwordLabelIdx > 0);
    assert.ok(confirmLabelIdx > passwordLabelIdx);
    assert.ok(dateInputIdx > confirmLabelIdx);

    const toggles = html.match(/<button[^>]*class="auth-password-toggle"[^>]*>[\s\S]*?<\/button>/g) ?? [];
    assert.equal(toggles.length, 2);
    for (const toggle of toggles) {
      assert.ok(toggle.includes('type="button"'));
      assert.ok(toggle.includes(`aria-label="${expected.showPassword}"`));
      assert.ok(toggle.includes(`title="${expected.showPassword}"`));
      assert.ok(toggle.includes('aria-pressed="false"'));
      assert.ok(toggle.includes('aria-hidden="true"'));
    }
  }
});

test("mismatch and submit validation helpers enforce confirm password rules without affecting login", () => {
  assert.equal(
    shouldShowPasswordMismatch({
      register: false,
      password: "secure-password-1",
      confirmPassword: "different-password",
      confirmTouched: true,
      submitted: true,
    }),
    false,
  );
  assert.equal(
    shouldShowPasswordMismatch({
      register: true,
      password: "secure-password-1",
      confirmPassword: "",
      confirmTouched: false,
      submitted: false,
    }),
    false,
  );
  assert.equal(
    shouldShowPasswordMismatch({
      register: true,
      password: "secure-password-1",
      confirmPassword: "secure-password-2",
      confirmTouched: true,
      submitted: false,
    }),
    true,
  );
  assert.equal(
    shouldShowPasswordMismatch({
      register: true,
      password: "secure-password-1",
      confirmPassword: "",
      confirmTouched: false,
      submitted: true,
    }),
    true,
  );
  assert.equal(
    shouldShowPasswordMismatch({
      register: true,
      password: "secure-password-1",
      confirmPassword: "secure-password-1",
      confirmTouched: true,
      submitted: true,
    }),
    false,
  );

  assert.equal(
    getAuthSubmitValidationError({
      register: false,
      name: "",
      email: "user@example.com",
      password: "secure-password-1",
      confirmPassword: "",
      dateOfBirth: "",
    }),
    null,
  );
  assert.equal(
    getAuthSubmitValidationError({
      register: true,
      name: "Alex",
      email: "user@example.com",
      password: "short",
      confirmPassword: "short",
      dateOfBirth: "2000-01-01",
    }),
    "INVALID_PASSWORD",
  );
  assert.equal(
    getAuthSubmitValidationError({
      register: true,
      name: "Alex",
      email: "user@example.com",
      password: "secure-password-1",
      confirmPassword: "secure-password-typo",
      dateOfBirth: "2000-01-01",
    }),
    "PASSWORD_MISMATCH",
  );
  assert.equal(
    getAuthSubmitValidationError({
      register: true,
      name: "Alex",
      email: "user@example.com",
      password: "secure-password-1",
      confirmPassword: "secure-password-1",
      dateOfBirth: "2000-01-01",
    }),
    null,
  );
});

test("auth-form keeps backend payload contract clean, resets toggles on tab switch, and styles 36x36 toggle safely", () => {
  const authSource = readFileSync(join(WEB_SRC, "auth-form.tsx"), "utf8");
  const layoutCss = readFileSync(join(WEB_SRC, "layout-repairs.css"), "utf8");

  const draftMatch = authSource.match(/let authDraft\s*=\s*\{[\s\S]*?\};/);
  assert.ok(draftMatch);
  assert.equal(/\b(password|confirmPassword)\s*:/.test(draftMatch[0]), false);

  const registerPayloadMatch = authSource.match(/register\s*\?\s*\{[\s\S]*?\}\s*:\s*\{[\s\S]*?\}/);
  assert.ok(registerPayloadMatch);
  assert.equal(registerPayloadMatch[0].includes("confirmPassword"), false);

  assert.ok(authSource.includes("setConfirmPassword(\"\")"));
  assert.ok(authSource.includes("setShowPassword(false)"));
  assert.ok(authSource.includes("setShowConfirmPassword(false)"));
  assert.equal(authSource.includes('role="tab"'), false);

  assert.ok(layoutCss.includes(".auth-password-field input"));
  assert.ok(layoutCss.includes("padding: 12px 48px 12px 16px !important;"));
  assert.ok(layoutCss.includes(".auth-password-toggle"));
  assert.ok(layoutCss.includes("min-width: 36px !important;"));
  assert.ok(layoutCss.includes("min-height: 36px !important;"));
  assert.ok(layoutCss.includes(':root[data-theme="light"] .auth-password-toggle'));
});

test("field-level aria-invalid scopes INVALID_BIRTH_DATE exclusively to DOB and uses sleek inline captions", () => {
  const dobInvalid = getAuthFieldInvalidState("INVALID_BIRTH_DATE", false);
  assert.deepEqual(dobInvalid, {
    name: false,
    email: false,
    password: false,
    confirmPassword: false,
    dateOfBirth: true,
  });

  assert.deepEqual(getAuthFieldInvalidState("INVALID_NAME", false), {
    name: true,
    email: false,
    password: false,
    confirmPassword: false,
    dateOfBirth: false,
  });
  assert.deepEqual(getAuthFieldInvalidState("INVALID_EMAIL", false), {
    name: false,
    email: true,
    password: false,
    confirmPassword: false,
    dateOfBirth: false,
  });
  assert.deepEqual(getAuthFieldInvalidState("INVALID_PASSWORD", false), {
    name: false,
    email: false,
    password: true,
    confirmPassword: false,
    dateOfBirth: false,
  });
  assert.deepEqual(getAuthFieldInvalidState(null, true), {
    name: false,
    email: false,
    password: false,
    confirmPassword: true,
    dateOfBirth: false,
  });

  assert.equal(isAuthFieldErrorCode("INVALID_BIRTH_DATE"), true);
  assert.equal(isAuthFieldErrorCode("INVALID_EMAIL"), true);
  assert.equal(isAuthFieldErrorCode("INVALID_PASSWORD"), true);
  assert.equal(isAuthFieldErrorCode("INVALID_NAME"), true);
  assert.equal(isAuthFieldErrorCode("INVALID_CREDENTIALS"), false);
  assert.equal(isAuthFieldErrorCode("INTERNAL_ERROR"), false);
  assert.equal(CONFIRM_MISMATCH_DEBOUNCE_MS, 350);

  const authSource = readFileSync(join(WEB_SRC, "auth-form.tsx"), "utf8");
  const layoutCss = readFileSync(join(WEB_SRC, "layout-repairs.css"), "utf8");

  assert.equal(authSource.includes("aria-invalid={Boolean(error)"), false);
  assert.equal(authSource.includes('className="alert auth-inline-error"'), false);
  assert.ok(authSource.includes("aria-invalid={fieldInvalid.name || undefined}"));
  assert.ok(authSource.includes("aria-invalid={fieldInvalid.email || undefined}"));
  assert.ok(authSource.includes("aria-invalid={fieldInvalid.password || undefined}"));
  assert.ok(authSource.includes("aria-invalid={fieldInvalid.confirmPassword || undefined}"));
  assert.ok(authSource.includes("aria-invalid={fieldInvalid.dateOfBirth || undefined}"));
  assert.ok(authSource.includes('className="auth-inline-error"'));
  assert.ok(layoutCss.includes(".auth-field-label input[aria-invalid=\"true\"]"));
  assert.ok(layoutCss.includes("font-size: 12.5px !important;"));
  assert.ok(layoutCss.includes(':root[data-theme="light"] .auth-inline-error'));
});

test("signup enforces 13-120 year birth date range in validation and date input bounds", () => {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth() + 1;
  const d = now.getUTCDate();
  const formatIso = (year: number, month: number, day: number) => {
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const clampedDay = Math.min(day, lastDay);
    return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
  };
  const todayIso = formatIso(y, m, d);
  const tomorrow = new Date(Date.UTC(y, m - 1, d + 1));
  const tomorrowIso = tomorrow.toISOString().slice(0, 10);
  const twelveYearsAgoIso = formatIso(y - 12, m, d);
  const thirteenYearsAgoIso = formatIso(y - 13, m, d);
  const twentyFiveYearsAgoIso = formatIso(y - 25, m, d);
  const oneTwentyYearsAgoIso = formatIso(y - 120, m, d);
  const oneTwentyOneYearsAgoIso = formatIso(y - 121, m, d);

  const basePayload = {
    register: true,
    name: "Alex",
    email: "user@example.com",
    password: "secure-password-1",
    confirmPassword: "secure-password-1",
  };

  for (const rejectedDob of [todayIso, tomorrowIso, twelveYearsAgoIso, oneTwentyOneYearsAgoIso]) {
    assert.equal(
      getAuthSubmitValidationError({ ...basePayload, dateOfBirth: rejectedDob }),
      "INVALID_BIRTH_DATE",
      rejectedDob,
    );
  }

  for (const acceptedDob of [thirteenYearsAgoIso, "2012-01-01", twentyFiveYearsAgoIso, oneTwentyYearsAgoIso]) {
    assert.equal(
      getAuthSubmitValidationError({ ...basePayload, dateOfBirth: acceptedDob }),
      null,
      acceptedDob,
    );
  }

  const html = renderToStaticMarkup(
    React.createElement(Auth, {
      locale: "en",
      initialRegister: true,
      onUser: () => {},
    }),
  );
  const dateInputMatch = html.match(/<input[^>]*type="date"[^>]*>/);
  assert.ok(dateInputMatch);
  assert.ok(dateInputMatch[0].includes(`min="${oneTwentyYearsAgoIso}"`));
  assert.ok(dateInputMatch[0].includes(`max="${thirteenYearsAgoIso}"`));
});
