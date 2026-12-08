import { fileURLToPath } from "node:url";
import { findAudioSample } from "../../packages/contracts/audio.js";
import type { CheckpointTiming } from "../../packages/contracts/course-checkpoint.js";
import {
  loadCachedAudioManifest,
  verifyCachedPcmWav,
} from "./audio-manifest-cache.js";
import {
  createCheckpointSnapshot,
  type CheckpointSnapshot,
} from "./checkpoint-attempt.js";
import type { CheckpointForm } from "./checkpoint-form.js";

export type PreparedCheckpointSnapshot = CheckpointSnapshot & {
  timing: CheckpointTiming;
  mediaManifestSha256: string;
};

export function pcmDuration(wav: Buffer) {
  if (
    wav.length < 44 ||
    wav.toString("ascii", 0, 4) !== "RIFF" ||
    wav.toString("ascii", 8, 12) !== "WAVE" ||
    wav.readUInt32LE(4) + 8 !== wav.length
  )
    throw new Error("Invalid checkpoint WAV container");
  let position = 12,
    sampleRate = 0,
    dataBytes = 0;
  while (position + 8 <= wav.length) {
    const kind = wav.toString("ascii", position, position + 4),
      size = wav.readUInt32LE(position + 4);
    const start = position + 8;
    if (start + size > wav.length)
      throw new Error("Truncated checkpoint WAV chunk");
    if (kind === "fmt ") {
      if (
        sampleRate ||
        size < 16 ||
        wav.readUInt16LE(start) !== 1 ||
        wav.readUInt16LE(start + 2) !== 1 ||
        wav.readUInt16LE(start + 12) !== 2 ||
        wav.readUInt16LE(start + 14) !== 16
      )
        throw new Error("Checkpoint WAV must be mono PCM16");
      sampleRate = wav.readUInt32LE(start + 4);
      if (
        sampleRate < 8000 ||
        sampleRate > 96000 ||
        wav.readUInt32LE(start + 8) !== sampleRate * 2
      )
        throw new Error("Invalid checkpoint WAV sample rate");
    }
    if (kind === "data") {
      if (dataBytes || !size || size % 2)
        throw new Error("Invalid checkpoint PCM frames");
      dataBytes = size;
    }
    position = start + size + (size % 2);
  }
  if (position !== wav.length || !sampleRate || !dataBytes)
    throw new Error("Incomplete checkpoint WAV");
  return { sampleRate, seconds: dataBytes / (sampleRate * 2) };
}

export async function prepareCheckpointMedia(
  form: CheckpointForm,
  publicRoot = fileURLToPath(new URL("../web/public/", import.meta.url)),
): Promise<{ snapshot: PreparedCheckpointSnapshot }> {
  const { manifest, sha256: mediaManifestSha256 } =
    await loadCachedAudioManifest(publicRoot);
  const snapshot = createCheckpointSnapshot(form, manifest);
  let readingUnits = 0,
    listeningSeconds = 0;
  for (const source of snapshot.form.sources) {
    const language = source.audioLocale.toLowerCase().split("-")[0];
    if (language !== snapshot.progression.language)
      throw new Error("Checkpoint audio language mismatch");
    if (source.kind === "reading") {
      const text = source.text.normalize("NFKC");
      readingUnits +=
        language === "zh"
          ? (text.match(/\p{Script=Han}/gu)?.length ?? 0) +
            (text.match(/[\p{Script=Latin}\p{N}]+/gu)?.length ?? 0)
          : (text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0);
      continue;
    }
    const asset = findAudioSample(manifest, source.text, source.audioLocale)!;
    const measured = await verifyCachedPcmWav(
      publicRoot,
      asset,
      pcmDuration,
      1 / asset.sampleRate + 0.001,
    );
    snapshot.audio[source.questionId]!.durationSeconds = measured.seconds;
    listeningSeconds += measured.seconds;
  }
  const pace = snapshot.progression.language === "zh" ? 180 : 120;
  const durationSeconds = Math.max(
    900,
    Math.ceil(
      ((readingUnits * 60) / pace +
        listeningSeconds * 2 +
        snapshot.form.questions.length * 45 +
        120) /
        60,
    ) * 60,
  );
  if (!Number.isFinite(durationSeconds) || durationSeconds > 4 * 60 * 60)
    throw new Error("Checkpoint duration exceeds the supported timing policy");
  return {
    snapshot: {
      ...snapshot,
      mediaManifestSha256,
      timing: {
        version: "checkpoint-timing-v1",
        durationSeconds,
        readingUnits,
        listeningSeconds,
        listeningPasses: 2,
      },
    },
  };
}
