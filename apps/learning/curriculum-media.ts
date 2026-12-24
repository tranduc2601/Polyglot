import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  audioAlignment,
  findAudioSample,
} from "../../packages/contracts/audio.js";
import type { ContentLesson } from "./content-types.js";

const digest = (bytes: Buffer | string) =>
  createHash("sha256").update(bytes).digest("hex");
async function boundedFile(path: string, limit: number) {
  if ((await stat(path)).size > limit)
    throw Error("Audio publication file is too large");
  const bytes = await readFile(path);
  if (bytes.length > limit) throw Error("Audio publication file is too large");
  return bytes;
}

export async function verifyCurriculumAudio(
  lessons: ContentLesson[],
  publicRoot = fileURLToPath(new URL("../web/public/", import.meta.url)),
) {
  const ready: Record<string, boolean> = Object.fromEntries(
    lessons.map((l) => [l.id, false]),
  );
  let manifest: unknown,
    manifestSha256: string | null = null;
  try {
    const bytes = await boundedFile(
      resolve(publicRoot, "audio/manifest.json"),
      32 * 1024 * 1024,
    );
    manifest = JSON.parse(bytes.toString("utf8"));
    manifestSha256 = digest(bytes);
  } catch {
    return { ready, manifestSha256 };
  }
  const checked = new Map<string, boolean>();
  async function verify(text: string, locale: string) {
    const key = `${locale}:${text}`;
    if (checked.has(key)) return checked.get(key)!;
    let valid = false;
    try {
      const sample = findAudioSample(manifest, text, locale);
      if (!sample) throw Error("Missing published sample");
      const wav = await boundedFile(
        resolve(publicRoot, sample.src.slice(1)),
        20 * 1024 * 1024,
      );
      if (
        digest(wav) !== sample.sha256 ||
        wav.toString("ascii", 0, 4) !== "RIFF" ||
        wav.toString("ascii", 8, 12) !== "WAVE"
      )
        throw Error("Published audio bytes do not match");
      let resolved = sample;
      if (sample.alignmentSrc) {
        const bytes = await boundedFile(
          resolve(publicRoot, sample.alignmentSrc.slice(1)),
          1024 * 1024,
        );
        if (digest(bytes) !== sample.alignmentSha256)
          throw Error("Timing bytes do not match");
        const metadata = JSON.parse(bytes.toString("utf8"));
        for (const field of [
          "language",
          "text",
          "src",
          "contentHash",
          "sha256",
          "durationSeconds",
          "sampleRate",
          "channels",
          "source",
          "voice",
          "synthetic",
          "reviewStatus",
        ] as const)
          if (metadata[field] !== sample[field])
            throw Error("Timing metadata does not match");
        resolved = { ...sample, alignment: metadata.alignment };
      }
      valid = audioAlignment(resolved, digest(text)) !== null;
    } catch {
      valid = false;
    }
    checked.set(key, valid);
    return valid;
  }
  for (const lesson of lessons) {
    const samples = [
      lesson.text,
      ...lesson.vocabulary.map((v) => v.term),
      ...(lesson.unit?.pronunciation ?? []).map((p) => p.text),
      ...(lesson.unit?.teachingPoints ?? []).flatMap((p) =>
        p.examples.map((e) => e.text),
      ),
      ...(lesson.unit?.tasks ?? []).map((t) => t.model),
    ];
    let complete = true;
    for (const text of new Set(samples))
      if (!(await verify(text, lesson.audioLocale))) complete = false;
    ready[lesson.id] = complete;
  }
  return { ready, manifestSha256 };
}
