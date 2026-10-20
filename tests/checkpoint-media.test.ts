import {
  checkpointMediaFixture,
  cleanupCheckpointMedia as cleanup,
} from "./fixtures/checkpoint-media.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { lessons } from "../apps/learning/content.js";
import { buildCheckpointForm } from "../apps/learning/checkpoint-form.js";
import type { CurriculumRelease } from "../packages/contracts/curriculum-release.js";

const bank = JSON.parse(
  readFileSync("apps/learning/checkpoint-banks/en-everyday.json", "utf8"),
);
const units = lessons.filter((l) => l.courseId === bank.courseId);
const release: CurriculumRelease = {
  id: "11111111-1111-4111-8111-111111111111",
  courseId: bank.courseId,
  revision: 1,
  requiredLessonIds: units.map((l) => l.id),
  optionalLessonIds: [],
  frameworkRef: {
    examFamily: "custom",
    version: "fixture",
    sourceUrl: "https://example.invalid",
    targetBand: "Fixture",
  },
  blueprintRef: "fixture",
  status: "published",
  validationPolicy: "curriculum-v1",
};
const form = buildCheckpointForm(bank, release, units, 0, "media-fixture");
const sha = (bytes: Buffer | string) =>
  createHash("sha256").update(bytes).digest("hex");

const fixture = (selectedUnits = units) =>
  checkpointMediaFixture(selectedUnits);

test("checkpoint media: measured PCM duration and exact bytes bind the snapshot and timing policy", async () => {
  const { prepareCheckpointMedia } =
    await import("../apps/learning/checkpoint-media.js");
  const f = await fixture();
  try {
    const prepared = await prepareCheckpointMedia(form, f.root);
    assert.equal(prepared.snapshot.timing.version, "checkpoint-timing-v1");
    assert.equal(prepared.snapshot.timing.listeningSeconds, 10);
    assert.equal(prepared.snapshot.timing.listeningPasses, 2);
    assert.equal(prepared.snapshot.timing.durationSeconds % 60, 0);
    assert.ok(prepared.snapshot.timing.durationSeconds >= 15 * 60);
    assert.equal(
      prepared.snapshot.mediaManifestSha256,
      sha(await readFile(join(f.root, "audio/manifest.json"))),
    );
    assert.equal(Object.keys(prepared.snapshot.audio).length, 10);
  } finally {
    await cleanup(f.root);
  }
});

test("checkpoint media: altered bytes and fabricated manifest duration fail instead of issuing a partial listening form", async () => {
  const { prepareCheckpointMedia } =
    await import("../apps/learning/checkpoint-media.js");
  const f = await fixture();
  try {
    f.assets.forEach((a) => {
      a.durationSeconds = 0.25;
    });
    await writeFile(
      join(f.root, "audio/manifest.json"),
      JSON.stringify({ schemaVersion: 1, assets: f.assets }),
    );
    await assert.rejects(prepareCheckpointMedia(form, f.root));
    f.assets.forEach((a) => {
      a.durationSeconds = 1;
    });
    await writeFile(
      join(f.root, "audio/manifest.json"),
      JSON.stringify({ schemaVersion: 1, assets: f.assets }),
    );
    const source = form.sources.find((s) => s.kind === "listening")!;
    const audio = f.assets.find((a) => a.text === source.text)!;
    const changed = Buffer.from(f.wav);
    changed[changed.length - 1] = 1;
    await writeFile(join(f.root, audio.src), changed);
    await assert.rejects(prepareCheckpointMedia(form, f.root));
  } finally {
    await cleanup(f.root);
  }
});

test("checkpoint media: advanced readings extend time without truncation, and unsupported extreme duration is refused", async () => {
  const { prepareCheckpointMedia } =
    await import("../apps/learning/checkpoint-media.js");
  const f = await fixture();
  try {
    const long = structuredClone(form);
    for (const source of long.sources.filter((s) => s.kind === "reading"))
      source.text = Array(400).fill("meaningful").join(" ");
    const prepared = await prepareCheckpointMedia(long, f.root);
    assert.equal(prepared.snapshot.timing.readingUnits, 4000);
    assert.ok(prepared.snapshot.timing.durationSeconds > 20 * 60);
    assert.deepEqual(prepared.snapshot.form.sources, long.sources);
    for (const source of long.sources.filter((s) => s.kind === "reading"))
      source.text = Array(5000).fill("word").join(" ");
    await assert.rejects(prepareCheckpointMedia(long, f.root));
  } finally {
    await cleanup(f.root);
  }
});

test("checkpoint media: even a matching file hash cannot make a malformed PCM container valid", async () => {
  const { prepareCheckpointMedia } =
    await import("../apps/learning/checkpoint-media.js");
  const f = await fixture();
  try {
    const malformed = Buffer.from(f.wav);
    malformed.writeUInt16LE(2, 22);
    f.assets.forEach((asset) => {
      asset.sha256 = sha(malformed);
    });
    for (const asset of f.assets)
      await writeFile(join(f.root, asset.src), malformed);
    await writeFile(
      join(f.root, "audio/manifest.json"),
      JSON.stringify({ schemaVersion: 1, assets: f.assets }),
    );
    await assert.rejects(prepareCheckpointMedia(form, f.root));
  } finally {
    await cleanup(f.root);
  }
});

test("checkpoint media: Chinese timing counts Han characters plus Latin/numeric units and refuses language drift", async () => {
  const { prepareCheckpointMedia } =
    await import("../apps/learning/checkpoint-media.js");
  const chineseBank = JSON.parse(
    readFileSync("apps/learning/checkpoint-banks/zh-foundations.json", "utf8"),
  );
  const chineseUnits = lessons.filter((l) => l.courseId === "zh-foundations");
  const chinese = buildCheckpointForm(
    chineseBank,
    {
      ...release,
      courseId: "zh-foundations",
      requiredLessonIds: chineseUnits.map((l) => l.id),
    },
    chineseUnits,
    0,
    "chinese-timing",
  );
  const f = await fixture(chineseUnits);
  try {
    for (const source of chinese.sources.filter((s) => s.kind === "reading"))
      source.text = "你好 ABC 2026";
    const prepared = await prepareCheckpointMedia(chinese, f.root);
    assert.equal(prepared.snapshot.timing.readingUnits, 40);
    assert.equal(prepared.snapshot.timing.listeningSeconds, 10);
    chinese.sources[0]!.audioLocale = "en-US";
    await assert.rejects(prepareCheckpointMedia(chinese, f.root));
  } finally {
    await cleanup(f.root);
  }
});
