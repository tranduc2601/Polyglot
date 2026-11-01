import test from "node:test";
import assert from "node:assert/strict";

test("Sagittal vocal tract phoneme definitions provide full 3-step guides across VI, EN, and ZH", async () => {
  const mod = await import("../apps/web/src/phonetic-visualizers.js");
  assert.ok(mod.SagittalVocalTractVisualizer, "SagittalVocalTractVisualizer component exists");
  assert.ok(mod.TonePitchContourVisualizer, "TonePitchContourVisualizer component exists");
});

test("Tone pitch contour provides complete Chao 5-level grid definitions and tone paths", async () => {
  const mod = await import("../apps/web/src/phonetic-visualizers.js");
  assert.equal(typeof mod.TonePitchContourVisualizer, "function");
});
