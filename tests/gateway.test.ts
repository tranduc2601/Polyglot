import { test } from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../packages/runtime/database.js";
import { createIdentityApp } from "../apps/identity/app.js";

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
