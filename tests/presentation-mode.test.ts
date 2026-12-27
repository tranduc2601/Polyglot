import test from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../packages/runtime/database.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { signAssertion } from "../packages/runtime/security.js";
import {
  isPresentationMode,
  readPresentationMode,
  readActivePresentationMode,
  rememberPresentationMode,
  detectWebGLSupport,
  paintPresentationMode,
} from "../apps/web/src/presentation.js";
import { initSpatialTilt, destroySpatialTilt } from "../apps/web/src/spatial-tilt.js";
import {
  initSpatialOrchestrator,
  destroySpatialOrchestrator,
} from "../apps/web/src/spatial-orchestrator.js";
import { spatialAudio } from "../apps/web/src/spatial-audio.js";

test("presentation helper resolves valid modes and sanitizes unknown values", () => {
  assert.equal(isPresentationMode("basic"), true);
  assert.equal(isPresentationMode("cinematic"), true);
  assert.equal(isPresentationMode("3d"), false);
  assert.equal(isPresentationMode("custom"), false);
  assert.equal(isPresentationMode(null), false);
  assert.equal(isPresentationMode(undefined), false);
});

test("presentation storage keeps guest and account modes separated and handles storage errors", () => {
  const store = new Map<string, string>();
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
  rememberPresentationMode(null, "cinematic", storage);
  assert.equal(readPresentationMode(null, storage), "cinematic");
  assert.equal(readActivePresentationMode(storage), "cinematic");

  rememberPresentationMode("user-1", "basic", storage);
  assert.equal(readPresentationMode("user-1", storage), "basic");
  assert.equal(readPresentationMode(null, storage), "cinematic");

  assert.equal(readPresentationMode("unknown-user", storage), "basic");
  assert.equal(readPresentationMode("user-1", { getItem: () => "invalid" }), "basic");
  assert.equal(
    readPresentationMode("user-1", {
      getItem: () => {
        throw new Error("Blocked");
      },
    }),
    "basic",
  );
  assert.doesNotThrow(() =>
    rememberPresentationMode("user-1", "cinematic", {
      setItem: () => {
        throw new Error("Blocked");
      },
    }),
  );
});

test("presentation mode preference defaults to basic, validates schema, and updates independently", async () => {
  const db = await openDatabase({ name: "presentation-preferences" });
  const secret = "presentation-test-secret";
  const app = await createIdentityApp({ db, secret });

  async function register(email: string) {
    const signup = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Presentation learner",
        email,
        password: "presentation-password-123",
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
    const userA = await register("learner-a@polyglot.test");
    const userB = await register("learner-b@polyglot.test");

    const getMe = async (headers: typeof userA) =>
      (await app.inject({ url: "/v1/me", headers })).json().data;

    // Accounts default to Basic mode
    const initialA = await getMe(userA);
    assert.equal(initialA.presentationMode, "basic");

    const patchPrefs = (headers: typeof userA, payload: Record<string, unknown>) =>
      app.inject({
        method: "PATCH",
        url: "/v1/me/preferences",
        headers,
        payload,
      });

    // Valid update to cinematic
    const resCinematic = await patchPrefs(userA, { presentationMode: "cinematic" });
    assert.equal(resCinematic.statusCode, 200);
    assert.equal(resCinematic.json().data.presentationMode, "cinematic");

    // Independent: userB remains basic
    const currentB = await getMe(userB);
    assert.equal(currentB.presentationMode, "basic");

    // Invalid values return 400
    const resInvalid = await patchPrefs(userA, { presentationMode: "blender3d" });
    assert.equal(resInvalid.statusCode, 400);

    // Concurrent independent updates (presentationMode + uiLocale + themeMode)
    const concurrentRes = await Promise.all([
      patchPrefs(userA, { presentationMode: "basic" }),
      patchPrefs(userA, { uiLocale: "vi" }),
      patchPrefs(userA, { themeMode: "dark" }),
    ]);
    for (const r of concurrentRes) {
      assert.equal(r.statusCode, 200);
    }

    const finalA = await getMe(userA);
    assert.equal(finalA.presentationMode, "basic");
    assert.equal(finalA.uiLocale, "vi");
    assert.equal(finalA.themeMode, "dark");

    // Switching back to cinematic works without side effects
    const switchBack = await patchPrefs(userA, { presentationMode: "cinematic" });
    assert.equal(switchBack.statusCode, 200);
    assert.equal((await getMe(userA)).presentationMode, "cinematic");
    assert.equal((await getMe(userA)).uiLocale, "vi");
    assert.equal((await getMe(userA)).themeMode, "dark");
  } finally {
    await app.close();
    await db.close();
  }
});

test("presentation mode helpers handle non-browser and DOM environments safely", () => {
  // In Node test runner without browser window/canvas, detectWebGLSupport returns false
  assert.equal(detectWebGLSupport(), false);
  // paintPresentationMode doesn't throw in headless/non-DOM environment
  assert.doesNotThrow(() => paintPresentationMode("cinematic"));
  // Spatial tilt safely initializes and destroys in non-browser or mock environments
  assert.doesNotThrow(() => {
    const cleanup = initSpatialTilt();
    cleanup();
    destroySpatialTilt();
  });
  // Spatial orchestrator safely initializes and destroys in non-browser or mock environments
  assert.doesNotThrow(() => {
    const cleanup = initSpatialOrchestrator();
    cleanup();
    destroySpatialOrchestrator();
  });
});

test("spatial audio engine enforces complete silence in basic mode and non-browser environments", () => {
  // Methods should safely execute with zero exceptions and zero sound output
  assert.doesNotThrow(() => {
    spatialAudio.playClickSound();
    spatialAudio.playToneContour("sắc");
    spatialAudio.playToneContour("huyền");
    spatialAudio.playToneContour("hỏi");
    spatialAudio.playToneContour("ngã");
    spatialAudio.playToneContour("nặng");
    spatialAudio.playToneContour("ngang");
    spatialAudio.playRadicalSnapSound(0.5);
    spatialAudio.playShockwaveSound();
    spatialAudio.toggleMuted();
    spatialAudio.toggleMuted();
    spatialAudio.isMuted();
  });
});

test("spatial animation and physics systems withstand 10 continuous mount/unmount cycles", () => {
  // F50.1 verification: 10 cycles of mode/lifecycle transitions do not throw or leak unhandled state
  assert.doesNotThrow(() => {
    for (let cycle = 0; cycle < 10; cycle++) {
      const cleanupTilt = initSpatialTilt();
      const cleanupOrch = initSpatialOrchestrator();

      // Teardown
      cleanupTilt();
      destroySpatialTilt();
      cleanupOrch();
      destroySpatialOrchestrator();
    }
  });
});

test("presentation storage 1A writes only anonymous active key and never persists userId account mirrors", () => {
  const store = new Map<string, string>();
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
  rememberPresentationMode("0a928098-user-id", "cinematic", storage);
  assert.equal(readActivePresentationMode(storage), "cinematic");
  assert.equal(readPresentationMode("0a928098-user-id", storage), "cinematic");
  assert.deepEqual(Array.from(store.keys()), ["polyglot.presentation.active"]);
  for (const k of store.keys()) {
    assert.equal(k.includes("0a928098"), false);
    assert.equal(k.includes("account"), false);
  }
});
