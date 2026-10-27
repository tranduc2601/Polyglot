import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createService, authorizeRequests } from "../packages/runtime/http.js";
import { signAssertion, type Principal } from "../packages/runtime/security.js";
import { registerCommunityMediaRoutes } from "../apps/community/media.js";

test("disabled optional media advertises availability through an authenticated no-store endpoint", async () => {
  const secret = "local-media-capability-fixture-secret-32",
    app = createService("media-capability");
  const principal: Principal = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner",
  };
  authorizeRequests(app, secret, async (p) => p);
  registerCommunityMediaRoutes(app, secret, async () => null);
  try {
    const response = await app.inject({
      url: "/v1/media/capabilities",
      headers: { authorization: `Bearer ${signAssertion(principal, secret)}` },
    });
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json(), { data: { enabled: false } });
    assert.equal(response.headers["cache-control"], "private, no-store");
    const anonymous = await app.inject({ url: "/v1/media/capabilities" });
    assert.equal(anonymous.statusCode, 401);
  } finally {
    await app.close();
  }
});
