import { test } from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../packages/runtime/database.js";
import { createIdentityApp } from "../apps/identity/app.js";

test("gateway: both local browser addresses can register, other origins remain blocked", async () => {
  const { createGatewayApp } = await import("../apps/gateway/app.js");
  const db = await openDatabase({ name: "gateway-loopback" });
  const identity = await createIdentityApp({
    db,
    secret: "loopback-test-secret",
  });
  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const app = createGatewayApp({
    services: { identity: identityUrl },
    secret: "loopback-test-secret",
    origin: "http://localhost:5173",
  });
  try {
    for (const [i, origin] of [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
    ].entries()) {
      const response = await app.inject({
        method: "POST",
        url: "/api/v1/auth/register",
        headers: { origin },
        payload: {
          name: "Local browser",
          email: `loopback-${i}@example.invalid`,
          password: "loopback-test-password",
          dateOfBirth: "2000-02-29",
        },
      });
      assert.equal(response.statusCode, 201, origin);
      assert.match(String(response.headers["set-cookie"]), /HttpOnly/);
    }
    for (const origin of [
      "http://localhost:5174",
      "https://localhost:5173",
      "http://localhost.attacker.invalid:5173",
      "http://attacker.invalid",
      "null",
      undefined,
    ]) {
      const response = await app.inject({
        method: "POST",
        url: "/api/v1/auth/register",
        headers: origin ? { origin } : {},
        payload: {},
      });
      assert.equal(response.statusCode, 403, String(origin));
    }
  } finally {
    await app.close();
    await identity.close();
    await db.close();
  }
});

test("gateway: production does not add a local origin alias", async () => {
  const { createGatewayApp } = await import("../apps/gateway/app.js");
  const app = createGatewayApp({
    services: { identity: "http://127.0.0.1:1" },
    secret: "production-test-secret",
    origin: "http://localhost:5173",
    secureCookies: true,
  });
  try {
    const response = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      headers: { origin: "http://127.0.0.1:5173" },
      payload: {},
    });
    assert.equal(response.statusCode, 403);
  } finally {
    await app.close();
  }
});

test("gateway: error responses follow requested locale across the domain boundary", async () => {
  const { createGatewayApp } = await import("../apps/gateway/app.js");
  const db = await openDatabase({ name: "gateway-localized" });
  const identity = await createIdentityApp({
    db,
    secret: "localized-test-secret",
  });
  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const app = createGatewayApp({
    services: { identity: identityUrl },
    secret: "localized-test-secret",
    origin: "http://localhost:5173",
  });
  try {
    for (const [locale, expected] of [
      ["en-US,en;q=0.9", "Email or password is incorrect."],
      ["vi", "Email hoặc mật khẩu chưa đúng."],
      ["zh-CN", "邮箱或密码不正确。"],
    ]) {
      const response = await app.inject({
        method: "POST",
        url: "/api/v1/auth/login",
        headers: {
          origin: "http://localhost:5173",
          "accept-language": locale!,
        },
        payload: {
          email: "missing@example.invalid",
          password: "wrong-password-long",
        },
      });
      assert.equal(response.statusCode, 401);
      assert.equal(response.json().error.code, "INVALID_CREDENTIALS");
      assert.equal(response.json().error.message, expected);
    }
    const response = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      headers: { origin: "http://attacker.invalid", "accept-language": "en" },
      payload: {},
    });
    assert.equal(
      response.json().error.message,
      "This request origin is not allowed.",
    );
  } finally {
    await app.close();
    await identity.close();
    await db.close();
  }
});

test("gateway: browser never receives the internal session token and logout revokes access", async () => {
  const { createGatewayApp } = await import("../apps/gateway/app.js");
  const db = await openDatabase({ name: "gateway-auth" });
  const identity = await createIdentityApp({
    db,
    secret: "gateway-test-secret",
  });
  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const app = createGatewayApp({
    services: { identity: identityUrl },
    secret: "gateway-test-secret",
    origin: "http://localhost:5173",
  });
  try {
    const signup = await app.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      headers: { origin: "http://localhost:5173" },
      payload: {
        dateOfBirth: "2000-01-01",
        name: "Hà",
        email: "ha@example.com",
        password: "a-long-password",
      },
    });
    assert.equal(signup.statusCode, 201);
    assert.equal(signup.json().data.sessionToken, undefined);
    const cookie = String(signup.headers["set-cookie"]);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/);
    const header = cookie.split(";")[0]!;
    const me = await app.inject({
      url: "/api/v1/me",
      headers: { cookie: header },
    });
    assert.equal(me.statusCode, 200);
    assert.equal(me.json().data.name, "Hà");
    await app.inject({
      method: "POST",
      url: "/api/v1/auth/logout",
      headers: { cookie: header, origin: "http://localhost:5173" },
    });
    assert.equal(
      (await app.inject({ url: "/api/v1/me", headers: { cookie: header } }))
        .statusCode,
      401,
    );
  } finally {
    await app.close();
    await identity.close();
    await db.close();
  }
});

test("gateway: cross-origin mutation and forged user headers cannot authorize requests", async () => {
  const { createGatewayApp } = await import("../apps/gateway/app.js");
  const app = createGatewayApp({
    services: { identity: "http://127.0.0.1:1" },
    secret: "gateway-test-secret",
    origin: "http://localhost:5173",
  });
  try {
    const attack = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      headers: { origin: "https://attacker.example" },
      payload: { email: "ha@example.com", password: "a-long-password" },
    });
    assert.equal(attack.statusCode, 403);
    const forged = await app.inject({
      url: "/api/v1/me",
      headers: { "x-user-id": "admin", authorization: "Bearer forged" },
    });
    assert.equal(forged.statusCode, 401);
  } finally {
    await app.close();
  }
});
