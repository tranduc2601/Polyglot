import test from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../packages/runtime/database.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { signAssertion } from "../packages/runtime/security.js";
import {
  resolveTheme,
  readThemeMode,
  readActiveTheme,
  rememberTheme,
  rememberThemePreset,
  readActiveThemePreset,
  readThemePreset,
} from "../apps/web/src/theme.js";

test("explicit theme ignores OS changes while system resolves the current OS choice", () => {
  for (const [mode, osDark, expected] of [
    ["light", true, "light"],
    ["light", false, "light"],
    ["dark", true, "dark"],
    ["dark", false, "dark"],
    ["system", true, "dark"],
    ["system", false, "light"],
  ] as const)
    assert.equal(resolveTheme(mode, osDark), expected);
});

test("theme caches keep guest/account choices separate and corrupt or blocked storage is recoverable", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
  rememberTheme("a", "dark", storage);
  rememberTheme("b", "light", storage);
  rememberTheme(null, "system", storage);
  assert.equal(readThemeMode("a", storage), "dark");
  assert.equal(readThemeMode("b", storage), "light");
  assert.equal(readThemeMode(null, storage), "system");
  rememberTheme("a", "dark", storage);
  assert.equal(readActiveTheme(storage), "dark");
  assert.equal(readThemeMode("unknown", storage), "system");
  assert.equal(readThemeMode("a", { getItem: () => "sepia" }), "system");
  assert.equal(
    readThemeMode("a", {
      getItem: () => {
        throw new Error("Blocked");
      },
    }),
    "system",
  );
  assert.doesNotThrow(() =>
    rememberTheme("a", "dark", {
      setItem: () => {
        throw new Error("Blocked");
      },
    }),
  );
});

test("theme preference survives independent concurrent profile edits and stays owned", async () => {
  const db = await openDatabase({ name: "theme-preferences" }),
    secret = "theme-test-secret";
  const app = await createIdentityApp({ db, secret });
  async function register(email: string) {
    const signup = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Theme learner",
        email,
        password: "theme-test-password",
        dateOfBirth: "2000-01-01",
        uiLocale: "en",
      },
    });
    assert.equal(signup.statusCode, 201);
    const session = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": secret, "x-service-name": "gateway" },
      payload: { token: signup.json().data.sessionToken },
    });
    return {
      authorization: `Bearer ${signAssertion(session.json().data.principal, secret)}`,
    };
  }
  try {
    const a = await register("theme-a@example.invalid"),
      b = await register("theme-b@example.invalid");
    const current = async (headers: typeof a) =>
      (await app.inject({ url: "/v1/me", headers })).json().data;
    assert.equal(
      (await current(a)).themeMode,
      "system",
      "Existing/unconfigured accounts follow the OS by default",
    );
    const update = (payload: Record<string, unknown>) =>
      app.inject({
        method: "PATCH",
        url: "/v1/me/preferences",
        headers: a,
        payload,
      });
    const responses = await Promise.all(
      [
        { themeMode: "dark" },
        { uiLocale: "zh" },
        { presentationMode: "cinematic" },
      ].map(update),
    );
    responses.forEach((response) =>
      assert.equal(response.statusCode, 200, response.body),
    );
    const dobLocked = await update({ dateOfBirth: "2001-04-03" });
    assert.equal(dobLocked.statusCode, 403, dobLocked.body);
    assert.equal(dobLocked.json().error.code, "BIRTH_DATE_LOCKED");
    const saved = await current(a);
    assert.equal(saved.themeMode, "dark");
    assert.equal(saved.uiLocale, "zh");
    assert.equal(saved.presentationMode, "cinematic");
    assert.equal(saved.dateOfBirth, "2000-01-01");
    assert.equal(saved.ageAssurance, "unverified");
    assert.equal((await current(b)).themeMode, "system");
    for (const themeMode of ["light", "system", "dark"]) {
      assert.equal((await update({ themeMode })).statusCode, 200);
      assert.equal((await current(a)).themeMode, themeMode);
    }
    assert.equal((await update({ themeMode: "sepia" })).statusCode, 400);
    assert.equal(
      (await update({ themeMode: "light", userId: (await current(b)).id }))
        .statusCode,
      400,
    );
    assert.equal((await current(a)).themeMode, "dark");
    assert.equal((await current(b)).themeMode, "system");
    assert.equal(
      (
        await app.inject({
          method: "PATCH",
          url: "/v1/me/preferences",
          payload: { themeMode: "dark" },
        })
      ).statusCode,
      401,
    );
  } finally {
    await app.close();
    await db.close();
  }
});

test("theme storage 1A writes only anonymous active keys and never persists userId account mirrors", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
  rememberTheme("0a928098-user-id", "dark", storage);
  rememberThemePreset("0a928098-user-id", "emerald-jade", storage);
  assert.equal(readActiveTheme(storage), "dark");
  assert.equal(readActiveThemePreset(storage), "emerald-jade");
  assert.equal(readThemePreset("0a928098-user-id", storage), "emerald-jade");
  assert.deepEqual(
    Array.from(values.keys()).sort(),
    ["polyglot.theme.active", "polyglot.themePreset.active"],
  );
  for (const k of values.keys()) {
    assert.equal(k.includes("0a928098"), false);
    assert.equal(k.includes("account"), false);
  }
});
