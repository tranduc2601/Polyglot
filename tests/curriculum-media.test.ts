import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtemp,
  readFile,
  writeFile,
  mkdir,
  copyFile,
  rm,
} from "node:fs/promises";
import { join, dirname, resolve, basename } from "node:path";
import { tmpdir } from "node:os";
import * as releases from "../apps/learning/curriculum-releases.js";
import { findAudioSample } from "../packages/contracts/audio.js";
import { lessons } from "../apps/learning/content.js";

test("curriculum audio: publication verifies actual WAV and timing bytes; missing samples and corrupt files fail closed", async () => {
  const verify = (releases as any).verifyCurriculumAudio;
  assert.equal(
    typeof verify,
    "function",
    "publication must verify files, not trust an admin readiness checkbox",
  );
  const source = lessons.find((l) => l.id === "en-a1-01")!;
  const lesson = { ...source, unit: undefined, vocabulary: [] };
  const publicRoot = join(process.cwd(), "apps/web/public");
  const manifest = JSON.parse(
    await readFile(join(publicRoot, "audio/manifest.json"), "utf8"),
  );
  const asset = findAudioSample(manifest, lesson.text, lesson.audioLocale)!;
  assert.ok(asset?.alignmentSrc);
  const root = await mkdtemp(join(tmpdir(), "polyglot-curriculum-media-"));
  assert.equal(dirname(resolve(root)), resolve(tmpdir()));
  assert.match(basename(root), /^polyglot-curriculum-media-/);
  try {
    for (const src of [asset.src, asset.alignmentSrc!]) {
      await mkdir(dirname(join(root, src)), { recursive: true });
      await copyFile(join(publicRoot, src), join(root, src));
    }
    await writeFile(
      join(root, "audio/manifest.json"),
      JSON.stringify({ schemaVersion: 1, assets: [asset] }),
    );
    assert.equal((await verify([lesson], root)).ready[lesson.id], true);
    const missing = {
      ...lesson,
      id: "no-audio",
      text: "An entirely new passage without a published recording.",
    };
    assert.equal((await verify([missing], root)).ready[missing.id], false);
    const wav = await readFile(join(root, asset.src));
    await writeFile(
      join(root, asset.src),
      Buffer.concat([wav, Buffer.from("corrupt")]),
    );
    assert.equal((await verify([lesson], root)).ready[lesson.id], false);
    await writeFile(join(root, asset.src), wav);
    await writeFile(join(root, asset.alignmentSrc!), '{"alignment":{}}');
    assert.equal((await verify([lesson], root)).ready[lesson.id], false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
