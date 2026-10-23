import test from "node:test";
import assert from "node:assert/strict";

test("media call status distinguishes waiting, reconnecting and a genuinely ended call", async () => {
  const module = await import("../apps/web/src/media-status.js").catch(() => null);
  assert.equal(typeof module?.mediaCallStatus, "function", "Preflight must not call an unused or waiting call ended");
  const status = module!.mediaCallStatus;
  assert.equal(status("idle", false), "idle");
  assert.equal(status("closed", false), "idle");
  assert.equal(status("closed", true), "ended");
  assert.equal(status("idle", false, "offered"), "waiting");
  assert.equal(status("closed", true, "offered"), "waiting");
  assert.equal(status("closed", true, undefined, true), "waiting");
  assert.equal(status("idle", false, undefined, true), "waiting");
  assert.equal(status("waiting", false, "active"), "waiting");
  assert.equal(status("connecting", false, "active"), "connecting");
  assert.equal(status("disconnected", true, "active"), "connecting");
  assert.equal(status("connected", true, "active"), "connected");
});
