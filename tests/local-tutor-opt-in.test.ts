import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { resolve, join, dirname } from "node:path";
import {
  startLocalTutor,
  localTutorModel,
  localTutorDigest,
  localTutorUrl,
} from "../scripts/local-tutor.mjs";

test("cached local models never probe or start without explicit local Tutor selection", async (t) => {
  const prior = process.cwd(),
    base = resolve(".data");
  await mkdir(base, { recursive: true });
  const folder = await mkdtemp(join(base, "tutor-mode-test-"));
  assert.equal(dirname(folder), base);
  try {
    await mkdir(
      join(
        folder,
        ".data/tutor-models/manifests/registry.ollama.ai/library/qwen3",
      ),
      { recursive: true },
    );
    await writeFile(
      join(
        folder,
        ".data/tutor-models/manifests/registry.ollama.ai/library/qwen3/4b-instruct",
      ),
      "fixture",
    );
    process.chdir(folder);
    let probes = 0;
    t.mock.method(globalThis, "fetch", async () => {
      probes++;
      return new Response(
        JSON.stringify({
          models: [{ name: localTutorModel, digest: localTutorDigest }],
        }),
      );
    });
    for (const mode of [undefined, "none", "off", "openai"]) {
      const env: Record<string, string> = {};
      if (mode) env.TUTOR_PROVIDER = mode;
      await startLocalTutor(env, () =>
        assert.fail("No local process may be created"),
      );
      assert.equal(env.TUTOR_PROVIDER, mode);
      assert.equal(probes, 0);
    }
  } finally {
    process.chdir(prior);
    assert.equal(dirname(folder), base);
    await rm(folder, { recursive: true, force: true });
  }
});

test("explicit local selection can reuse the pinned existing service despite unrelated remote configuration", async (t) => {
  const prior = process.cwd(),
    base = resolve(".data");
  await mkdir(base, { recursive: true });
  const folder = await mkdtemp(join(base, "tutor-mode-test-"));
  assert.equal(dirname(folder), base);
  try {
    await mkdir(
      join(
        folder,
        ".data/tutor-models/manifests/registry.ollama.ai/library/qwen3",
      ),
      { recursive: true },
    );
    await writeFile(
      join(
        folder,
        ".data/tutor-models/manifests/registry.ollama.ai/library/qwen3/4b-instruct",
      ),
      "fixture",
    );
    process.chdir(folder);
    let probes = 0;
    t.mock.method(globalThis, "fetch", async () => {
      probes++;
      return new Response(
        JSON.stringify({
          models: [{ name: localTutorModel, digest: localTutorDigest }],
        }),
      );
    });
    const env = {
      TUTOR_PROVIDER: "ollama",
      OPENAI_MODEL: "unrelated-model",
    } as Record<string, string>;
    await startLocalTutor(env, () =>
      assert.fail("An existing compatible service must not be restarted"),
    );
    assert.ok(probes > 0);
    assert.equal(env.TUTOR_OLLAMA_URL, localTutorUrl);
    assert.equal(env.TUTOR_OLLAMA_MODEL, localTutorModel);
  } finally {
    process.chdir(prior);
    assert.equal(dirname(folder), base);
    await rm(folder, { recursive: true, force: true });
  }
});
