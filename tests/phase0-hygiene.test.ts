import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { APP_VERSION, getReleaseMetadata, isValidSemVer } from "../packages/contracts/release.js";
import { createService } from "../packages/runtime/http.js";

test("Phase 0 SemVer & Release Metadata: package.json matches APP_VERSION and HTTP probes expose release identity", async () => {
  const pkg = JSON.parse(await readFile(resolve("package.json"), "utf8")) as {
    version: string;
    dependencies: Record<string, string>;
  };
  assert.equal(isValidSemVer(pkg.version), true);
  assert.equal(pkg.version, APP_VERSION);
  for (const [dep, spec] of Object.entries(pkg.dependencies)) {
    assert.ok(!spec.startsWith("^") && !spec.startsWith("~"), `Prod dependency ${dep} must be pinned (${spec})`);
  }

  const meta = getReleaseMetadata();
  assert.equal(meta.version, APP_VERSION);
  assert.equal(typeof meta.commit, "string");

  const svc = createService("phase0-release-probe");
  try {
    const live = await svc.inject("/health/live");
    assert.equal(live.statusCode, 200);
    assert.equal(live.json().data.release.version, APP_VERSION);

    const ready = await svc.inject("/health/ready");
    assert.equal(ready.statusCode, 200);
    assert.equal(ready.json().data.release.version, APP_VERSION);

    const metrics = await svc.inject("/metrics");
    assert.equal(metrics.statusCode, 200);
    assert.equal(metrics.json().data.release.version, APP_VERSION);
  } finally {
    await svc.close();
  }
});

test("Phase 0 Build Caching: TS incremental configs and Docker BuildKit cache mounts are configured", async () => {
  for (const file of ["tsconfig.json", "tsconfig.server.json", "apps/web/tsconfig.json"]) {
    const parsed = JSON.parse(await readFile(resolve(file), "utf8")) as {
      compilerOptions?: { incremental?: boolean; tsBuildInfoFile?: string };
    };
    if (file === "tsconfig.json") {
      assert.equal(parsed.compilerOptions?.incremental, true);
    }
    assert.ok(parsed.compilerOptions?.tsBuildInfoFile?.includes(".tsbuildinfo"), `${file} needs dedicated tsBuildInfoFile`);
  }

  for (const dockerfile of ["infra/Dockerfile.service", "infra/Dockerfile.web"]) {
    const text = await readFile(resolve(dockerfile), "utf8");
    assert.ok(text.startsWith("# syntax=docker/dockerfile:1.7"), `${dockerfile} missing BuildKit syntax header`);
    assert.ok(text.includes("--mount=type=cache,target=/root/.npm"), `${dockerfile} missing npm cache mount`);
  }
});
