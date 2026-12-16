import test from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createFeatureFlags, deterministicBucket } from "../packages/runtime/feature-flags.js";
import { resolveServiceUrl, resolveServiceUrls } from "../packages/runtime/service-discovery.js";
import { createCommunityApp } from "../apps/community/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { switchBlueGreenTarget } from "../scripts/deploy/blue-green-switch.mjs";
import { evaluateCanaryStep } from "../scripts/deploy/canary-rollout.mjs";
import { runInfraBlueprintsAudit } from "../scripts/audit-infra-blueprints.mjs";

test("Phase 8 Feature Flags: defaults, DB override, deterministic rollout, kill-switch & Community matchmaking gate", async () => {
  const db = await openDatabase({ name: "phase8-flags-db" });
  try {
    const flags = createFeatureFlags({
      db,
      env: { FEATURE_LOCAL_AI_TUTOR: "50%" },
    });

    assert.equal(await flags.isEnabled("cinematic_3d"), true);
    assert.equal(await flags.isEnabled("chaos_fault_injection"), false);

    // Deterministic percentage rollout holds consistently across calls for same user
    const userA = "user-alpha-001";
    const expectedA = deterministicBucket("local_ai_tutor", userA) < 50;
    assert.equal(await flags.isEnabled("local_ai_tutor", userA), expectedA);
    assert.equal(await flags.isEnabled("local_ai_tutor", userA), expectedA);

    // DB override & emergency kill-switch precedence
    await flags.setOverride("local_ai_tutor", { enabled: true, rolloutPercent: 100 });
    assert.equal(await flags.isEnabled("local_ai_tutor", userA), true);

    await flags.setOverride("local_ai_tutor", { enabled: true, rolloutPercent: 100, killSwitch: true });
    assert.equal(await flags.isEnabled("local_ai_tutor", userA), false);

    // Env kill-switch overrides even enabled DB flag
    const killFlags = createFeatureFlags({
      db,
      env: { FEATURE_KILL_CINEMATIC_3D: "1", NODE_ENV: "production", FEATURE_CHAOS_FAULT_INJECTION: "1" },
    });
    assert.equal(await killFlags.isEnabled("cinematic_3d"), false);
    assert.equal(
      await killFlags.isEnabled("chaos_fault_injection"),
      false,
      "Production environment must always block chaos fault injection",
    );

    // Live Gateway /api/v1/flags & Community matchmaking kill-switch
    const gw = createGatewayApp({
      services: { identity: "http://127.0.0.1:4101" },
      secret: "phase8-gateway-secret-minimum-32-chars",
      origin: "http://localhost:5173",
    });
    const gwFlagsRes = await gw.inject({ method: "GET", url: "/api/v1/flags" });
    assert.equal(gwFlagsRes.statusCode, 200);
    const clientFlags = gwFlagsRes.json().data.flags as Record<string, boolean>;
    assert.equal(typeof clientFlags.cinematic_3d, "boolean");
    assert.equal(clientFlags.chaos_fault_injection, undefined);
    await gw.close();

    // Disable community_matchmaking in DB -> POST /v1/matchmaking returns 503 FEATURE_DISABLED
    await flags.setOverride("community_matchmaking", { enabled: false, rolloutPercent: 0, killSwitch: true });
    const commSecret = "phase8-community-secret-32-chars-min!!";
    const commApp = await createCommunityApp({
      db,
      secret: commSecret,
      authorize: async (p) => p,
    });
    const denied = await commApp.inject({
      method: "POST",
      url: "/v1/matchmaking",
      headers: {
        authorization: `Bearer ${signAssertion(
          { userId: "00000000-0000-4000-8000-000000000801", role: "learner", sessionId: "s8" },
          commSecret,
        )}`,
        "content-type": "application/json",
      },
      payload: { mode: "practice", language: "en" },
    });
    assert.equal(denied.statusCode, 503);
    assert.equal(denied.json().error.code, "FEATURE_DISABLED");
    await commApp.close();
  } finally {
    await db.close();
  }
});

test("Phase 8 Service Discovery: env loopback, Docker DNS, Kubernetes DNS & explicit overrides", () => {
  const local = resolveServiceUrls({ SERVICE_DISCOVERY_MODE: "env" });
  assert.equal(local.identity, "http://127.0.0.1:4101");

  const docker = resolveServiceUrls({ SERVICE_DISCOVERY_MODE: "docker" });
  assert.equal(docker.learning, "http://learning:4102");

  const k8s = resolveServiceUrls({
    SERVICE_DISCOVERY_MODE: "k8s",
    K8S_NAMESPACE: "prod-edu",
    INTERNAL_TLS_REQUIRED: "1",
    TUTOR_URL: "https://tutor-gpu.internal:4443/",
  });
  assert.equal(k8s.identity, "https://identity.prod-edu.svc.cluster.local:4101");
  assert.equal(k8s.tutor, "https://tutor-gpu.internal:4443");
  assert.equal(resolveServiceUrl("gateway", { SERVICE_DISCOVERY_MODE: "docker" }), "http://gateway:4100");
});

test("Phase 8 Safe Rollouts (Blue-Green Gate & Canary Auto-Rollback) & Infra Blueprint Audit", async () => {
  // Blue-Green switch passes when candidate is healthy, blocks when degraded
  const okSwitch = await switchBlueGreenTarget({
    target: "green",
    dryRun: true,
    probeFn: async () => ({ ok: true, status: 200, body: { data: { status: "ready" } } }),
  });
  assert.equal(okSwitch.ok, true);
  assert.equal(okSwitch.switched, true);
  assert.match(String(okSwitch.upstreamConfig), /least_conn/);
  assert.match(String(okSwitch.upstreamConfig), /gateway-green:4100/);

  const blockedSwitch = await switchBlueGreenTarget({
    target: "green",
    dryRun: true,
    probeFn: async () => ({ ok: false, status: 503, body: { data: { status: "degraded" } } }),
  });
  assert.equal(blockedSwitch.ok, false);
  assert.equal(blockedSwitch.switched, false);

  // Canary progression 5 -> 25 -> 100 and rollback on error/P99 breach
  const step1 = evaluateCanaryStep({ currentWeight: 5, errorRatio: 0.001, p99Ms: 120 });
  assert.equal(step1.action, "promote");
  assert.equal(step1.canaryWeight, 25);
  assert.equal(step1.stableWeight, 75);

  const step2 = evaluateCanaryStep({ currentWeight: 25, errorRatio: 0.002, p99Ms: 180 });
  assert.equal(step2.canaryWeight, 100);

  const rolledBack = evaluateCanaryStep({ currentWeight: 25, errorRatio: 0.05, p99Ms: 1400 });
  assert.equal(rolledBack.rollback, true);
  assert.equal(rolledBack.canaryWeight, 0);
  assert.equal(rolledBack.stableWeight, 100);

  // Full Helm/K8s/Terraform/Docker/Compose/Nginx/CI structural audit passes
  const audit = await runInfraBlueprintsAudit(".");
  assert.equal(audit.ok, true, `Infra audit errors: ${audit.errors.join("; ")}`);
  assert.equal(audit.errors.length, 0);
  assert.ok(audit.checkedFileCount >= 20);
});
