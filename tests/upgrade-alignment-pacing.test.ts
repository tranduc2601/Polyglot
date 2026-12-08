import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import type { AudioAlignment, AudioAsset } from "../packages/contracts/audio.js";
import {
  analyzeWordLevelPacingAndPitch,
  extractAlignedWords,
  segmentLearnerSpeechActivity,
} from "../packages/contracts/alignment-pacing.js";

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

interface RawAlignmentFixture {
  language: "en" | "zh";
  text: string;
  src: string;
  contentHash: string;
  sha256: string;
  durationSeconds: number;
  sampleRate: number;
  channels: number;
  source: "local-tts";
  voice: string;
  synthetic: true;
  reviewStatus: "pending" | "reviewed";
  alignment: AudioAlignment;
}

function loadAudioFixture(relativePath: string): RawAlignmentFixture {
  const fullPath = path.join(REPO_ROOT, relativePath);
  return JSON.parse(fs.readFileSync(fullPath, "utf8")) as RawAlignmentFixture;
}

function synthToneSweep(
  sampleRate: number,
  segments: ReadonlyArray<{
    durationSeconds: number;
    freqStartHz?: number;
    freqEndHz?: number;
    amplitude?: number;
  }>,
): Float32Array {
  const totalSamples = segments.reduce(
    (sum, seg) => sum + Math.round(seg.durationSeconds * sampleRate),
    0,
  );
  const out = new Float32Array(totalSamples);
  let cursor = 0;
  let phase = 0;
  for (const seg of segments) {
    const count = Math.round(seg.durationSeconds * sampleRate);
    const amp = seg.amplitude ?? 0;
    const f0 = seg.freqStartHz ?? 0;
    const f1 = seg.freqEndHz ?? f0;
    for (let i = 0; i < count; i += 1) {
      if (amp > 0 && f0 > 0) {
        const t = count > 1 ? i / (count - 1) : 0;
        const freq = f0 + (f1 - f0) * t;
        phase += (2 * Math.PI * freq) / sampleRate;
        out[cursor + i] = amp * Math.sin(phase);
      }
    }
    cursor += count;
  }
  return out;
}

test("extractAlignedWords extracts exact English and Mandarin tokens from real alignment fixtures", () => {
  const en = loadAudioFixture(
    "tests/fixtures/audio/en/00381f907db6a9e9d38cff666bdf97f6524be8db8b2f189edfdbc79e972efeff.json",
  );
  const zh = loadAudioFixture(
    "tests/fixtures/audio/zh/b5ab714dee7fb8b226c243f5d15e9294a5887290311e11009c1e18a9460c4af0.json",
  );

  const enWords = extractAlignedWords(en.text, en.alignment);
  assert.deepEqual(
    enWords.map((w) => w.text),
    ["a", "little"],
  );
  assert.ok(Math.abs(enWords[0]!.nativeDurationSeconds - 0.04644) < 1e-4);
  assert.ok(Math.abs(enWords[1]!.nativeDurationSeconds - 0.383129) < 1e-4);

  const zhWords = extractAlignedWords(zh.text, zh.alignment);
  assert.deepEqual(
    zhWords.map((w) => w.text),
    ["你", "好", "我", "叫", "小", "明", "很", "高", "兴", "认", "识", "你"],
  );
  const shareSum = zhWords.reduce((s, w) => s + w.nativeShare, 0);
  assert.ok(Math.abs(shareSum - 1) < 1e-3);
});

test("segmentLearnerSpeechActivity detects separate bursts and rejects near-silence", () => {
  const sampleRate = 22050;
  const twoBursts = synthToneSweep(sampleRate, [
    { durationSeconds: 0.1, amplitude: 0 },
    { durationSeconds: 0.25, freqStartHz: 210, amplitude: 0.5 },
    { durationSeconds: 0.25, amplitude: 0 },
    { durationSeconds: 0.3, freqStartHz: 185, amplitude: 0.5 },
    { durationSeconds: 0.1, amplitude: 0 },
  ]);

  const segs = segmentLearnerSpeechActivity(twoBursts, sampleRate);
  assert.equal(segs.length, 2);
  assert.ok(segs[0]!.startSeconds >= 0.07 && segs[0]!.endSeconds <= 0.4);
  assert.ok(segs[1]!.startSeconds >= 0.55 && segs[1]!.endSeconds <= 0.95);

  const quiet = new Float32Array(sampleRate * 0.5);
  quiet.fill(0.0005);
  assert.deepEqual(segmentLearnerSpeechActivity(quiet, sampleRate), []);
});

test("analyzeWordLevelPacingAndPitch scores steady, rushed, slow, and quiet recordings honestly", () => {
  const en = loadAudioFixture(
    "tests/fixtures/audio/en/00381f907db6a9e9d38cff666bdf97f6524be8db8b2f189edfdbc79e972efeff.json",
  );
  const zh = loadAudioFixture(
    "tests/fixtures/audio/zh/b5ab714dee7fb8b226c243f5d15e9294a5887290311e11009c1e18a9460c4af0.json",
  );
  const sampleRate = 22050;

  // Steady match on EN "a little" (native active span 0.05805 -> 0.580499 = 0.52245s)
  const enSteadyPcm = synthToneSweep(sampleRate, [
    { durationSeconds: 0.05, amplitude: 0 },
    { durationSeconds: 0.08, freqStartHz: 200, freqEndHz: 205, amplitude: 0.5 },
    { durationSeconds: 0.04, amplitude: 0 },
    { durationSeconds: 0.40, freqStartHz: 260, freqEndHz: 150, amplitude: 0.5 },
    { durationSeconds: 0.05, amplitude: 0 },
  ]);
  const enResult = analyzeWordLevelPacingAndPitch({
    pcm: enSteadyPcm,
    sampleRate,
    text: en.text,
    alignment: en.alignment,
    targetContourPoints: [3.4, 3.7, 3.5, 3.0, 2.1, 1.4],
  });
  assert.equal(enResult.certifiedPronunciationGrade, false);
  assert.equal(enResult.method, "local-mfa-alignment-yin-v1");
  assert.equal(enResult.alignmentMethod, "native-duration-v1");
  assert.equal(enResult.overallPaceLabel, "steady");
  assert.equal(enResult.words.length, 2);
  assert.ok(enResult.words[1]!.meanFrequencyHz !== null);
  assert.ok(
    enResult.words[1]!.meanFrequencyHz! > 140 &&
      enResult.words[1]!.meanFrequencyHz! < 270,
  );
  assert.ok(enResult.toneComparison !== null);

  // Rushed Mandarin sentence (0.55s spoken vs 2.76s native active span)
  const zhRushedPcm = synthToneSweep(sampleRate, [
    { durationSeconds: 0.05, amplitude: 0 },
    { durationSeconds: 0.55, freqStartHz: 240, freqEndHz: 240, amplitude: 0.5 },
    { durationSeconds: 0.05, amplitude: 0 },
  ]);
  const rushedResult = analyzeWordLevelPacingAndPitch({
    pcm: zhRushedPcm,
    sampleRate,
    text: zh.text,
    alignment: zh.alignment,
  });
  assert.equal(rushedResult.certifiedPronunciationGrade, false);
  assert.equal(rushedResult.overallPaceLabel, "too_fast");
  assert.ok(rushedResult.overallTempoRatio < 0.72);
  assert.ok(
    rushedResult.words.filter((w) => w.pacingStatus === "rushed").length >= 8,
  );

  // Too slow Mandarin sentence (4.5s spoken vs 2.76s native)
  const zhSlowPcm = synthToneSweep(sampleRate, [
    { durationSeconds: 0.05, amplitude: 0 },
    { durationSeconds: 4.5, freqStartHz: 220, freqEndHz: 180, amplitude: 0.45 },
    { durationSeconds: 0.05, amplitude: 0 },
  ]);
  const slowResult = analyzeWordLevelPacingAndPitch({
    pcm: zhSlowPcm,
    sampleRate,
    text: zh.text,
    alignment: zh.alignment,
  });
  assert.equal(slowResult.overallPaceLabel, "too_slow");
  assert.ok(slowResult.overallTempoRatio > 1.38);

  // Quiet recording
  const quietPcm = new Float32Array(sampleRate * 0.4);
  const quietResult = analyzeWordLevelPacingAndPitch({
    pcm: quietPcm,
    sampleRate,
    text: zh.text,
    alignment: zh.alignment,
  });
  assert.equal(quietResult.certifiedPronunciationGrade, false);
  assert.equal(quietResult.overallPaceLabel, "insufficient_audio");
  assert.ok(quietResult.words.every((w) => w.pacingStatus === "quiet"));
});
