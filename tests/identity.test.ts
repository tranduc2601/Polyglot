import { test } from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";

test("identity: changing birth date and UI locale independently preserves both", async () => {
  const { createIdentityApp } = await import("../apps/identity/app.js");
  const db = await openDatabase({ name: "identity-partial-preferences" });
  const secret = "identity-test-secret";
  const app = await createIdentityApp({ db, secret });
  try {
    const signup = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Preferences",
        email: "preferences@example.invalid",
        password: "a-long-test-password",
        dateOfBirth: "2000-01-01",
      },
    });
    const inspected = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": secret, "x-service-name": "gateway" },
      payload: { token: signup.json().data.sessionToken },
    });
    const headers = {
      authorization: `Bearer ${signAssertion(inspected.json().data.principal, secret)}`,
    };
    const updated = await Promise.all(
      [{ themeMode: "dark" }, { uiLocale: "zh" }].map((payload) =>
        app.inject({
          method: "PATCH",
          url: "/v1/me/preferences",
          headers,
          payload,
        }),
      ),
    );
    updated.forEach((r) => assert.equal(r.statusCode, 200));
    const birthLocked = await app.inject({
      method: "PATCH",
      url: "/v1/me/preferences",
      headers,
      payload: { dateOfBirth: "2001-04-03" },
    });
    assert.equal(birthLocked.statusCode, 403);
    assert.equal(birthLocked.json().error.code, "BIRTH_DATE_LOCKED");
    const current = (await app.inject({ url: "/v1/me", headers })).json().data;
    assert.equal(current.dateOfBirth, "2000-01-01");
    assert.equal(current.uiLocale, "zh");
    assert.equal(current.themeMode, "dark");
    assert.equal(current.ageAssurance, "unverified");
    assert.equal(
      (
        await app.inject({
          method: "PATCH",
          url: "/v1/me/preferences",
          headers,
          payload: {},
        })
      ).statusCode,
      400,
    );
    assert.equal(
      (
        await app.inject({
          method: "PATCH",
          url: "/v1/me/preferences",
          headers,
          payload: { dateOfBirth: "2999-01-01" },
        })
      ).statusCode,
      400,
    );
  } finally {
    await app.close();
    await db.close();
  }
});

test("identity: self-declared birth date is validated, persisted and never becomes verified", async () => {
  const { createIdentityApp } = await import("../apps/identity/app.js");
  const db = await openDatabase({ name: "identity-birth-date" });
  const app = await createIdentityApp({ db, secret: "identity-test-secret" });
  const base = {
    name: "Self-declared",
    email: "birth@example.invalid",
    password: "a-long-test-password",
  };
  try {
    for (const dateOfBirth of [
      undefined,
      "",
      "2001-02-29",
      "2025-02-30",
      "2999-01-01",
      "1800-01-01",
      "not-a-date",
    ]) {
      const response = await app.inject({
        method: "POST",
        url: "/v1/auth/register",
        payload: { ...base, dateOfBirth },
      });
      assert.equal(response.statusCode, 400, String(dateOfBirth));
      assert.equal(
        Number(
          (await db.query<{ count: string }>("SELECT count(*) FROM users"))
            .rows[0]!.count,
        ),
        0,
      );
    }
    const response = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: { ...base, dateOfBirth: "2000-02-29" },
    });
    assert.equal(response.statusCode, 201);
    assert.equal(response.json().data.user.dateOfBirth, "2000-02-29");
    assert.equal(response.json().data.user.ageAssurance, "unverified");
    const current = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": "identity-test-secret", "x-service-name": "gateway" },
      payload: { token: response.json().data.sessionToken },
    });
    assert.equal(current.json().data.user.dateOfBirth, "2000-02-29");
    const forged = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        ...base,
        email: "forged@example.invalid",
        dateOfBirth: "2000-01-01",
        ageAssurance: "verified",
      },
    });
    assert.equal(forged.statusCode, 400);
    const younger = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        ...base,
        email: "self-declared-younger@example.invalid",
        dateOfBirth: "2012-01-01",
      },
    });
    assert.equal(younger.statusCode, 201);
    assert.equal(younger.json().data.user.ageAssurance, "unverified");
  } finally {
    await app.close();
    await db.close();
  }
});

test("identity: normalized email is unique and signup cannot choose administrator role", async () => {
  const { createIdentityApp } = await import("../apps/identity/app.js");
  const db = await openDatabase({ name: "identity-unique" });
  const app = await createIdentityApp({ db, secret: "identity-test-secret" });
  try {
    const signup = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        dateOfBirth: "2000-01-01",
        name: "Minh",
        email: "Minh@Example.com",
        password: "a-long-password",
      },
    });
    assert.equal(signup.statusCode, 201);
    assert.equal(signup.json().data.user.role, "learner");
    const duplicate = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        dateOfBirth: "2000-01-01",
        name: "Minh 2",
        email: "minh@example.com",
        password: "a-long-password",
      },
    });
    assert.equal(duplicate.statusCode, 409);
    const elevated = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        dateOfBirth: "2000-01-01",
        name: "Fake admin",
        email: "other@example.com",
        password: "a-long-password",
        role: "admin",
      },
    });
    assert.equal(elevated.statusCode, 400);
  } finally {
    await app.close();
    await db.close();
  }
});

test("identity: logout revokes the session and wrong password never returns an assertion", async () => {
  const { createIdentityApp } = await import("../apps/identity/app.js");
  const db = await openDatabase({ name: "identity-session" });
  const app = await createIdentityApp({ db, secret: "identity-test-secret" });
  try {
    const signup = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        dateOfBirth: "2000-01-01",
        name: "Lan",
        email: "lan@example.com",
        password: "a-long-password",
      },
    });
    const token = signup.json().data.sessionToken as string;
    const bad = await app.inject({
      method: "POST",
      url: "/v1/auth/login",
      payload: { email: "lan@example.com", password: "wrong-password" },
    });
    assert.equal(bad.statusCode, 401);
    assert.equal(bad.json().data, undefined);
    const current = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": "identity-test-secret", "x-service-name": "gateway" },
      payload: { token },
    });
    assert.equal(current.statusCode, 200);
    const userId = current.json().data.principal.userId;
    const sessionId = current.json().data.principal.sessionId;
    const before = await app.inject({
      url: "/v1/me",
      headers: {
        authorization: `Bearer ${signAssertion({ userId, sessionId, role: "learner" }, "identity-test-secret")}`,
      },
    });
    assert.equal(before.statusCode, 200);
    await app.inject({
      method: "POST",
      url: "/v1/auth/logout",
      payload: { token },
    });
    const after = await app.inject({
      method: "POST",
      url: "/v1/auth/session",
      headers: { "x-internal-key": "identity-test-secret", "x-service-name": "gateway" },
      payload: { token },
    });
    assert.equal(after.statusCode, 401);
    const stale = await app.inject({
      url: "/v1/me",
      headers: {
        authorization: `Bearer ${signAssertion({ userId, sessionId, role: "learner" }, "identity-test-secret")}`,
      },
    });
    assert.equal(stale.statusCode, 401);
  } finally {
    await app.close();
    await db.close();
  }
});
