import assert from "node:assert/strict";
import { writeFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import { createHash } from "node:crypto";
import type { ContentLesson } from "../../apps/learning/content.js";
const sha = (bytes: Buffer | string) =>
  createHash("sha256").update(bytes).digest("hex");

// A measured one-second PCM container fixture, not spoken-content or voice-quality evidence.
function waveFixture() {
  const wav = Buffer.alloc(44 + 32000);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(16000, 24);
  wav.writeUInt32LE(32000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(32000, 40);
  return wav;
}
export async function checkpointMediaFixture(selectedUnits: ContentLesson[]) {
  const root = await mkdtemp(join(tmpdir(), "polyglot-checkpoint-media-"));
  const language = selectedUnits[0]!.audioLocale.split("-")[0]!;
  await mkdir(join(root, "audio", language), { recursive: true });
  const wav = waveFixture();
  const assets = selectedUnits.map((l) => ({
    id: l.id,
    language,
    text: l.text,
    src: `/audio/${language}/${sha(l.text)}.wav`,
    contentHash: sha(l.text),
    sha256: sha(wav),
    durationSeconds: 1,
    sampleRate: 16000,
    channels: 1,
    source: "local-tts",
    voice: "fixture",
    synthetic: true,
    reviewStatus: "pending",
  }));
  for (const asset of assets) await writeFile(join(root, asset.src), wav);
  await writeFile(
    join(root, "audio/manifest.json"),
    JSON.stringify({ schemaVersion: 1, assets }),
  );
  return { root, assets, wav };
}
export async function cleanupCheckpointMedia(root: string) {
  assert.ok(
    resolve(root).startsWith(
      resolve(tmpdir()) + sep + "polyglot-checkpoint-media-",
    ),
  );
  await rm(root, { recursive: true, force: true });
}
