import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  audioAlignment,
  findAudioSample,
  type AudioAsset,
} from "../packages/contracts/audio.js";
import { allLessons, vietnameseLessons } from "../apps/learning/content.js";
import {
  buildMultiVoiceDialogueAlignment,
  parseMultiSpeakerDialogue,
  tokenizeSourceUnits,
} from "../scripts/audio/dialogue-turns.js";
import {
  assignDialogueVoices,
  discoverWave5Targets,
  inspectWavFile,
  mapBoundariesToSourceUnits,
  parseCliArgs,
  runWave5Pipeline,
  selectTargetsForRun,
  type TurnSynthesizer,
  type WorkerBoundary,
} from "../scripts/prepare-audio-v2.js";

function sha256Hex(value: string | Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

function createSineWavBuffer(sampleRate: number, durationSeconds: number, freqHz = 220): Buffer {
  const frames = Math.max(960, Math.round(sampleRate * durationSeconds));
  const dataSize = frames * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write("RIFF", 0, 4, "ascii");
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8, 4, "ascii");
  buf.write("fmt ", 12, 4, "ascii");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36, 4, "ascii");
  buf.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < frames; i++) {
    const val = Math.round(Math.sin((2 * Math.PI * freqHz * i) / sampleRate) * 12000);
    buf.writeInt16LE(val, 44 + i * 2);
  }
  return buf;
}

async function concatMockWavs(
  turnWavPaths: readonly string[],
  outWavPath: string,
  sampleRate: number,
  pauseSeconds = 0.32,
): Promise<void> {
  const pcmChunks: Buffer[] = [];
  const pauseFrames = Math.round(sampleRate * pauseSeconds);
  const pauseBuf = Buffer.alloc(pauseFrames * 2);
  for (let i = 0; i < turnWavPaths.length; i++) {
    const raw = await readFile(turnWavPaths[i]!);
    pcmChunks.push(raw.subarray(44));
    if (i < turnWavPaths.length - 1 && pauseFrames > 0) {
      pcmChunks.push(pauseBuf);
    }
  }
  const mergedPcm = Buffer.concat(pcmChunks);
  const header = Buffer.alloc(44);
  header.write("RIFF", 0, 4, "ascii");
  header.writeUInt32LE(36 + mergedPcm.byteLength, 4);
  header.write("WAVE", 8, 4, "ascii");
  header.write("fmt ", 12, 4, "ascii");
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36, 4, "ascii");
  header.writeUInt32LE(mergedPcm.byteLength, 40);
  await mkdir(dirname(outWavPath), { recursive: true });
  await writeFile(outWavPath, Buffer.concat([header, mergedPcm]));
}

test("dry-run target discovery yields exactly 47 dialogues (17 EN + 30 ZH) + 141 VI = 188 targets and excludes all 11 narrative false-positives", async () => {
  const discovery = discoverWave5Targets();
  assert.equal(discovery.counts.enDialogues, 17);
  assert.equal(discovery.counts.zhDialogues, 30);
  assert.equal(discovery.counts.dialogues, 47);
  assert.equal(discovery.counts.vi, 141);
  assert.equal(discovery.counts.total, 188);

  const dialogueIds = new Set(discovery.dialogues.map((d) => d.id));
  const narrativeFalsePositives = [
    "zh-7-06-speaking-model",
    "zh-9-04",
    "en-b1-14-writing-extended-model",
    "zh-foundations-04",
    "zh-foundations-11",
    "zh-foundations-16",
    "zh-foundations-19",
    "zh-1-12",
    "zh-3-20",
    "zh-8-12",
    "zh-9-12",
  ];
  for (const excludedId of narrativeFalsePositives) {
    assert.equal(dialogueIds.has(excludedId), false, `should exclude ${excludedId}`);
  }

  const dryOutcome = await runWave5Pipeline({
    options: parseCliArgs(["--dry-run"]),
  });
  assert.equal(dryOutcome.selectedCount, 188);
  assert.equal(dryOutcome.generated.length, 0);
  assert.equal(dryOutcome.manifestPath, null);

  const twoDialogues = selectTargetsForRun(discovery, {
    onlyDialogues: true,
    onlyVi: false,
    limit: 2,
  });
  assert.equal(twoDialogues.length, 2);
  assert.equal(twoDialogues[0]!.language, "en");
  assert.equal(twoDialogues[1]!.language, "zh");
});

test("distinct voice assignment separates Speaker 1 and Speaker 2 deterministically and never sends speaker labels to TTS", () => {
  const enLesson = allLessons.find((l) => l.id === "en-a1-01");
  const zhLesson = allLessons.find((l) => l.id === "zh-1-01");
  assert.ok(enLesson);
  assert.ok(zhLesson);

  const enParsed = parseMultiSpeakerDialogue(enLesson.text, "en");
  const zhParsed = parseMultiSpeakerDialogue(zhLesson.text, "zh");
  assert.equal(enParsed.isMultiSpeaker, true);
  assert.equal(zhParsed.isMultiSpeaker, true);

  const enVoicesA = assignDialogueVoices(enParsed.distinctSpeakers, "en", enLesson.id);
  const enVoicesB = assignDialogueVoices(enParsed.distinctSpeakers, "en", enLesson.id);
  assert.deepEqual([...enVoicesA.entries()], [...enVoicesB.entries()]);
  assert.notEqual(
    enVoicesA.get(enParsed.distinctSpeakers[0]!),
    enVoicesA.get(enParsed.distinctSpeakers[1]!),
  );

  const zhVoices = assignDialogueVoices(zhParsed.distinctSpeakers, "zh", zhLesson.id);
  assert.notEqual(
    zhVoices.get(zhParsed.distinctSpeakers[0]!),
    zhVoices.get(zhParsed.distinctSpeakers[1]!),
  );

  for (const turn of enParsed.turns) {
    if (turn.speaker) {
      assert.equal(turn.spokenText.startsWith(`${turn.speaker}:`), false);
    }
  }
  for (const turn of zhParsed.turns) {
    if (turn.speaker) {
      assert.equal(turn.spokenText.startsWith(`${turn.speaker}：`), false);
      assert.equal(turn.spokenText.startsWith(`${turn.speaker}:`), false);
    }
  }
});

test("alignment builder handles dense WordBoundary, multi-char ZH boundaries, and sparse/empty fallback while passing audioAlignment contract", () => {
  const enText = "Good morning! Are you ready to practice today?";
  const enBoundaries: WorkerBoundary[] = [
    { text: "Good", startSeconds: 0.1, endSeconds: 0.3 },
    { text: "morning", startSeconds: 0.3125, endSeconds: 0.775 },
    { text: "Are", startSeconds: 1.1375, endSeconds: 1.325 },
    { text: "you", startSeconds: 1.3375, endSeconds: 1.425 },
    { text: "ready", startSeconds: 1.4375, endSeconds: 1.625 },
    { text: "to", startSeconds: 1.6375, endSeconds: 1.725 },
    { text: "practice", startSeconds: 1.7375, endSeconds: 2.1375 },
    { text: "today", startSeconds: 2.15, endSeconds: 2.5 },
  ];
  const enTokens = mapBoundariesToSourceUnits(enText, enBoundaries, 2.7, 0);
  assert.equal(enTokens.length, 8);
  assert.equal(enTokens[0]!.startSeconds, 0.1);
  assert.equal(enTokens[7]!.endSeconds, 2.5);

  const zhText = "早上好！你准备好练习今天的对话了吗？";
  const zhBoundaries: WorkerBoundary[] = [
    { text: "早上", startSeconds: 0.1, endSeconds: 0.475 },
    { text: "好", startSeconds: 0.475, endSeconds: 0.8 },
    { text: "你", startSeconds: 1.3625, endSeconds: 1.475 },
    { text: "准备", startSeconds: 1.4875, endSeconds: 1.7625 },
  ];
  const zhTokens = mapBoundariesToSourceUnits(zhText, zhBoundaries, 4.0, 0);
  assert.equal(zhTokens.length, tokenizeSourceUnits(zhText).length);
  const zhTextSha = sha256Hex(zhText);
  const zhWavSha = sha256Hex("mock-zh-wav");
  const zhAsset: AudioAsset = {
    id: "zh-probe",
    language: "zh",
    text: zhText,
    src: `/audio/zh/${zhTextSha}.wav`,
    contentHash: zhTextSha,
    sha256: zhWavSha,
    durationSeconds: 4.0,
    sampleRate: 24000,
    channels: 1,
    source: "local-tts",
    voice: "zh-CN-XiaoxiaoNeural",
    synthetic: true,
    reviewStatus: "pending",
    alignment: {
      schemaVersion: 1,
      method: "measured-composite-v1",
      textSha256: zhTextSha,
      wavSha256: zhWavSha,
      tokens: zhTokens,
    },
  };
  assert.ok(audioAlignment(zhAsset, zhTextSha));

  const viText = vietnameseLessons[0]!.text.normalize("NFC");
  const viFallbackTokens = mapBoundariesToSourceUnits(viText, [], 5.2, 0);
  assert.equal(viFallbackTokens.length, tokenizeSourceUnits(viText).length);
  const viTextSha = sha256Hex(viText);
  const viWavSha = sha256Hex("mock-vi-wav");
  const viAsset: AudioAsset = {
    id: vietnameseLessons[0]!.id,
    language: "vi",
    text: viText,
    src: `/audio/vi/${viTextSha}.wav`,
    contentHash: viTextSha,
    sha256: viWavSha,
    durationSeconds: 5.2,
    sampleRate: 24000,
    channels: 1,
    source: "local-tts",
    voice: "vi-VN-HoaiMyNeural",
    synthetic: true,
    reviewStatus: "pending",
    alignment: {
      schemaVersion: 1,
      method: "measured-composite-v1",
      textSha256: viTextSha,
      wavSha256: viWavSha,
      tokens: viFallbackTokens,
    },
  };
  assert.ok(audioAlignment(viAsset, viTextSha));

  const zhDialogue = allLessons.find((l) => l.id === "zh-1-01")!;
  const parsedZh = parseMultiSpeakerDialogue(zhDialogue.text, "zh");
  let cursor = 0;
  const turnTimings = parsedZh.turns.map((turn, idx) => {
    const dur = 1.6;
    const tokens = mapBoundariesToSourceUnits(turn.spokenText, [], dur, cursor);
    cursor += dur + 0.32;
    return {
      turnIndex: idx,
      speaker: turn.speaker,
      labelStartOffset: turn.labelStartOffset,
      labelEndOffset: turn.labelEndOffset,
      turnStartOffset: turn.startOffset,
      tokens,
    };
  });
  const totalDur = Number(cursor.toFixed(4));
  const dlgTextSha = sha256Hex(zhDialogue.text);
  const dlgWavSha = sha256Hex("mock-dlg-wav");
  const dlgAlignment = buildMultiVoiceDialogueAlignment(
    zhDialogue.text,
    turnTimings,
    totalDur,
    { textSha256: dlgTextSha, wavSha256: dlgWavSha },
  );
  const dlgAsset: AudioAsset = {
    id: zhDialogue.id,
    language: "zh",
    text: zhDialogue.text,
    src: `/audio/zh/${dlgTextSha}.wav`,
    contentHash: dlgTextSha,
    sha256: dlgWavSha,
    durationSeconds: totalDur,
    sampleRate: 24000,
    channels: 1,
    source: "local-tts",
    voice: "edge-tts:zh-CN-XiaoxiaoNeural+zh-CN-YunxiNeural",
    synthetic: true,
    reviewStatus: "pending",
    alignment: dlgAlignment,
  };
  assert.ok(audioAlignment(dlgAsset, dlgTextSha));
});

test("offline pipeline synthesizes EN+ZH dialogues and VI items via mocked worker, validates manifest, and supports resume skip-existing", async () => {
  const tempOut = await mkdtemp(join(tmpdir(), "polyglot_v2_test_"));
  const synthCalls: { text: string; voice: string }[] = [];

  const mockWorker: TurnSynthesizer = async (req) => {
    synthCalls.push({ text: req.text, voice: req.voice });
    const units = tokenizeSourceUnits(req.text);
    const dur = Math.max(0.8, Number((units.length * 0.22).toFixed(4)));
    const wavBuf = createSineWavBuffer(req.sampleRate, dur, 240);
    await mkdir(dirname(req.outWav), { recursive: true });
    await writeFile(req.outWav, wavBuf);
    const info = await inspectWavFile(req.outWav);
    const boundaries: WorkerBoundary[] = units.map((u, idx) => ({
      text: u.text,
      startSeconds: Number((idx * 0.2).toFixed(6)),
      endSeconds: Number((idx * 0.2 + 0.16).toFixed(6)),
    }));
    return {
      wavPath: req.outWav,
      durationSeconds: info.durationSeconds,
      sampleRate: info.sampleRate,
      channels: info.channels,
      bytes: info.bytes,
      sha256: info.sha256,
      peak: info.peak,
      rms: info.rms,
      boundaries,
      boundaryMode: "WordBoundary",
      attempts: 1,
    };
  };

  try {
    const dlgRes = await runWave5Pipeline({
      options: parseCliArgs([
        "--only-dialogues",
        "--limit=2",
        `--out-dir=${tempOut}`,
        "--delay-ms=0",
        "--concurrency=1",
      ]),
      synthesizer: mockWorker,
      stitcher: concatMockWavs,
    });
    assert.equal(dlgRes.generated.length, 2);
    assert.equal(dlgRes.generated[0]!.language, "en");
    assert.equal(dlgRes.generated[1]!.language, "zh");
    assert.ok(dlgRes.generated[0]!.voices.length >= 2);
    assert.ok(dlgRes.generated[1]!.voices.length >= 2);
    for (const call of synthCalls) {
      assert.equal(/^(?:[A-Z][a-z]+|[\u4e00-\u9fa5]{1,4})\s*[:：]/.test(call.text), false);
    }

    const viRes = await runWave5Pipeline({
      options: parseCliArgs([
        "--only-vi",
        "--limit=3",
        `--out-dir=${tempOut}`,
        "--delay-ms=0",
        "--concurrency=1",
      ]),
      synthesizer: mockWorker,
      stitcher: concatMockWavs,
    });
    assert.equal(viRes.generated.length, 3);
    assert.ok(viRes.manifestPath);

    const manifest = JSON.parse(await readFile(viRes.manifestPath!, "utf8")) as {
      schemaVersion: number;
      assets: AudioAsset[];
    };
    assert.equal(manifest.schemaVersion, 1);
    assert.equal(manifest.assets.length, 5);
    for (const rec of [...dlgRes.generated, ...viRes.generated]) {
      const found = findAudioSample(manifest, rec.asset.text, rec.asset.language);
      assert.ok(found, `manifest lookup failed for ${rec.id}`);
      const sidecar = JSON.parse(await readFile(rec.sidecarPath, "utf8")) as AudioAsset;
      assert.ok(audioAlignment(sidecar, sha256Hex(rec.asset.text)));
    }

    const callsBeforeResume = synthCalls.length;
    const resumed = await runWave5Pipeline({
      options: parseCliArgs([
        "--only-vi",
        "--limit=3",
        `--out-dir=${tempOut}`,
        "--delay-ms=0",
        "--concurrency=1",
      ]),
      synthesizer: mockWorker,
      stitcher: concatMockWavs,
    });
    assert.equal(synthCalls.length, callsBeforeResume);
    assert.ok(resumed.generated.every((g) => g.reused));
  } finally {
    await rm(tempOut, { recursive: true, force: true });
  }
});

test("incremental checkpointing writes valid manifest.json after each item and resumes by skipping already-generated items", async () => {
  const tempOut = await mkdtemp(join(tmpdir(), "polyglot_v2_ckpt_"));
  const manifestPath = join(tempOut, "manifest.json");
  const observedCountsBeforeItem: number[] = [];
  const observedRetries: number[] = [];
  const progressLines: string[] = [];
  let synthCalls = 0;

  const mockWorker: TurnSynthesizer = async (req) => {
    observedRetries.push(req.retries);
    if (synthCalls > 0) {
      const currentManifest = JSON.parse(await readFile(manifestPath, "utf8")) as {
        schemaVersion: number;
        assets: AudioAsset[];
      };
      assert.equal(currentManifest.schemaVersion, 1);
      observedCountsBeforeItem.push(currentManifest.assets.length);
    }
    synthCalls += 1;
    const units = tokenizeSourceUnits(req.text);
    const dur = Math.max(0.8, Number((units.length * 0.2).toFixed(4)));
    const wavBuf = createSineWavBuffer(req.sampleRate, dur, 260);
    await mkdir(dirname(req.outWav), { recursive: true });
    await writeFile(req.outWav, wavBuf);
    const info = await inspectWavFile(req.outWav);
    const boundaries: WorkerBoundary[] = units.map((u, idx) => ({
      text: u.text,
      startSeconds: Number((idx * 0.18).toFixed(6)),
      endSeconds: Number((idx * 0.18 + 0.14).toFixed(6)),
    }));
    return {
      wavPath: req.outWav,
      durationSeconds: info.durationSeconds,
      sampleRate: info.sampleRate,
      channels: info.channels,
      bytes: info.bytes,
      sha256: info.sha256,
      peak: info.peak,
      rms: info.rms,
      boundaries,
      boundaryMode: "WordBoundary",
      attempts: 1,
    };
  };

  try {
    const firstRun = await runWave5Pipeline({
      options: parseCliArgs([
        "--only-vi",
        "--limit=4",
        `--out-dir=${tempOut}`,
        "--delay-ms=0",
        "--concurrency=1",
      ]),
      synthesizer: mockWorker,
      stitcher: concatMockWavs,
      failureCooldownMs: 0,
      progressWriter: (line) => {
        progressLines.push(line);
      },
    });
    assert.equal(firstRun.selectedCount, 4);
    assert.equal(firstRun.generated.length, 4);
    assert.equal(firstRun.failedCount, 0);
    assert.deepEqual(firstRun.failedItems, []);
    assert.deepEqual(observedCountsBeforeItem, [1, 2, 3]);
    assert.ok(observedRetries.every((r) => r === 6));
    assert.ok(progressLines[0]?.startsWith("[audio-v2] Starting 4 items (0 dialogues + 4 vi)"));
    assert.equal(progressLines.filter((l) => l.includes("] OK ")).length, 4);

    const finalManifest = JSON.parse(await readFile(manifestPath, "utf8")) as {
      schemaVersion: number;
      assets: AudioAsset[];
    };
    assert.equal(finalManifest.schemaVersion, 1);
    assert.equal(finalManifest.assets.length, 4);

    const resumeLines: string[] = [];
    const callsBeforeResume = synthCalls;
    const secondRun = await runWave5Pipeline({
      options: parseCliArgs([
        "--only-vi",
        "--limit=4",
        `--out-dir=${tempOut}`,
        "--delay-ms=0",
        "--concurrency=1",
      ]),
      synthesizer: mockWorker,
      stitcher: concatMockWavs,
      failureCooldownMs: 0,
      progressWriter: (line) => {
        resumeLines.push(line);
      },
    });
    assert.equal(synthCalls, callsBeforeResume);
    assert.equal(secondRun.generated.length, 4);
    assert.equal(secondRun.failedCount, 0);
    assert.ok(secondRun.generated.every((g) => g.reused));
    assert.equal(resumeLines.filter((l) => l.includes("] REUSED ")).length, 4);
  } finally {
    await rm(tempOut, { recursive: true, force: true });
  }
});

test("non-aborting failure handling records failedItems, continues remaining items, and allows clean resume", async () => {
  const tempOut = await mkdtemp(join(tmpdir(), "polyglot_v2_fail_"));
  const discovery = discoverWave5Targets();
  const fourVi = selectTargetsForRun(discovery, {
    onlyDialogues: false,
    onlyVi: true,
    limit: 4,
  });
  const failingTarget = fourVi[1]!;
  const progressLines: string[] = [];
  let failSecondCall = true;
  let synthAttempts = 0;

  const mockWorker: TurnSynthesizer = async (req) => {
    synthAttempts += 1;
    if (failSecondCall && req.text === failingTarget.text) {
      throw new Error("ConnectionClosedBeforeAudio: code=1006");
    }
    const units = tokenizeSourceUnits(req.text);
    const dur = Math.max(0.8, Number((units.length * 0.2).toFixed(4)));
    const wavBuf = createSineWavBuffer(req.sampleRate, dur, 280);
    await mkdir(dirname(req.outWav), { recursive: true });
    await writeFile(req.outWav, wavBuf);
    const info = await inspectWavFile(req.outWav);
    const boundaries: WorkerBoundary[] = units.map((u, idx) => ({
      text: u.text,
      startSeconds: Number((idx * 0.18).toFixed(6)),
      endSeconds: Number((idx * 0.18 + 0.14).toFixed(6)),
    }));
    return {
      wavPath: req.outWav,
      durationSeconds: info.durationSeconds,
      sampleRate: info.sampleRate,
      channels: info.channels,
      bytes: info.bytes,
      sha256: info.sha256,
      peak: info.peak,
      rms: info.rms,
      boundaries,
      boundaryMode: "WordBoundary",
      attempts: 1,
    };
  };

  try {
    const partial = await runWave5Pipeline({
      options: parseCliArgs([
        "--only-vi",
        "--limit=4",
        `--out-dir=${tempOut}`,
        "--delay-ms=0",
        "--concurrency=1",
      ]),
      synthesizer: mockWorker,
      stitcher: concatMockWavs,
      failureCooldownMs: 0,
      progressWriter: (line) => {
        progressLines.push(line);
      },
    });
    assert.equal(partial.selectedCount, 4);
    assert.equal(partial.generated.length, 3);
    assert.equal(partial.failedCount, 1);
    assert.equal(partial.failedItems.length, 1);
    assert.equal(partial.failedItems[0]!.id, failingTarget.id);
    assert.equal(partial.failedItems[0]!.language, "vi");
    assert.match(partial.failedItems[0]!.error, /ConnectionClosedBeforeAudio: code=1006/);
    assert.equal(progressLines.filter((l) => l.includes("] OK ")).length, 3);
    assert.equal(progressLines.filter((l) => l.includes(`] FAIL ${failingTarget.id}:`)).length, 1);

    const partialManifest = JSON.parse(await readFile(partial.manifestPath!, "utf8")) as {
      schemaVersion: number;
      assets: AudioAsset[];
    };
    assert.equal(partialManifest.assets.length, 3);

    failSecondCall = false;
    const attemptsBeforeRecovery = synthAttempts;
    const recovered = await runWave5Pipeline({
      options: parseCliArgs([
        "--only-vi",
        "--limit=4",
        `--out-dir=${tempOut}`,
        "--delay-ms=0",
        "--concurrency=1",
      ]),
      synthesizer: mockWorker,
      stitcher: concatMockWavs,
      failureCooldownMs: 0,
      progressWriter: () => {},
    });
    assert.equal(synthAttempts - attemptsBeforeRecovery, 1);
    assert.equal(recovered.generated.length, 4);
    assert.equal(recovered.failedCount, 0);
    assert.equal(recovered.generated.filter((g) => g.reused).length, 3);
    assert.equal(recovered.generated.filter((g) => !g.reused).length, 1);

    const recoveredManifest = JSON.parse(await readFile(recovered.manifestPath!, "utf8")) as {
      schemaVersion: number;
      assets: AudioAsset[];
    };
    assert.equal(recoveredManifest.assets.length, 4);
  } finally {
    await rm(tempOut, { recursive: true, force: true });
  }
});
