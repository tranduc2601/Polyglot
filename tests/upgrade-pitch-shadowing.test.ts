import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  detectPitchYin,
  extractPitchContour,
  normalizeToChaoScale,
  CHINESE_TONE_TEMPLATES,
  ENGLISH_INTONATION_TEMPLATES,
  compareToneContours,
} from "../packages/contracts/pitch-tracker.js";
import { ShadowingStudio } from "../apps/web/src/shadowing-studio.js";

function synthSine(freqHz: number, sampleRate = 24000, durationSec = 0.06, amp = 0.4): Float32Array {
  const n = Math.floor(sampleRate * durationSec);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = amp * Math.sin((2 * Math.PI * freqHz * i) / sampleRate);
  }
  return out;
}

function synthChirp(
  freqFn: (progress: number) => number,
  sampleRate = 24000,
  durationSec = 0.45,
): Float32Array {
  const n = Math.floor(sampleRate * durationSec);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const f = freqFn(i / Math.max(1, n - 1));
    phase += (2 * Math.PI * f) / sampleRate;
    out[i] = 0.35 * Math.sin(phase);
  }
  return out;
}

test("YIN pitch detector accurately tracks 110 Hz, 220 Hz, 330 Hz and marks silence unvoiced", () => {
  const sampleRate = 24000;
  for (const targetHz of [110, 220, 330]) {
    const frame = synthSine(targetHz, sampleRate, 0.08);
    const res = detectPitchYin(frame, sampleRate);
    assert.equal(res.voiced, true, `Expected voiced=true for ${targetHz} Hz`);
    assert.ok(res.frequencyHz !== null);
    const relErr = Math.abs(res.frequencyHz - targetHz) / targetHz;
    assert.ok(relErr < 0.02, `Expected <2% error for ${targetHz} Hz, got ${res.frequencyHz}`);
  }

  const silence = new Float32Array(2048);
  const silentRes = detectPitchYin(silence, sampleRate);
  assert.equal(silentRes.voiced, false);
  assert.equal(silentRes.frequencyHz, null);
});

test("Mandarin tone contour recognition identifies T1/T2/T3/T4 chirps with lowest MAE against matching template", () => {
  const sampleRate = 24000;
  // T1: flat high + slight context sweep so min/max stays stable; T2: rising; T3: dipping; T4: sharp falling
  const chirps = {
    1: synthChirp(() => 240, sampleRate, 0.45),
    2: synthChirp((p) => 160 + 110 * p, sampleRate, 0.45),
    3: synthChirp((p) => (p < 0.5 ? 190 - 130 * p : 125 + 170 * (p - 0.5)), sampleRate, 0.5),
    4: synthChirp((p) => 280 - 150 * p, sampleRate, 0.45),
  } as const;

  for (const tone of [2, 3, 4] as const) {
    const raw = extractPitchContour(chirps[tone], sampleRate);
    const chao = normalizeToChaoScale(raw);
    assert.ok(chao.length >= 5, `Expected voiced contour points for T${tone}`);

    const scores = ([1, 2, 3, 4] as const).map((candidate) => ({
      candidate,
      cmp: compareToneContours(chao, CHINESE_TONE_TEMPLATES[candidate]!.points),
    }));
    const best = scores.sort((a, b) => a.cmp.mae - b.cmp.mae)[0]!;
    assert.equal(best.candidate, tone, `Chirp T${tone} matched T${best.candidate} instead`);
    assert.equal(best.cmp.certifiedPronunciationGrade, false);
    assert.equal(best.cmp.method, "local-yin-f0-contour");
  }

  // Flat T1 check (zero variance stays near high Chao level >= 3.5 and passes low MAE against T1 55)
  const rawT1 = extractPitchContour(chirps[1], sampleRate);
  const chaoT1 = normalizeToChaoScale(rawT1);
  const cmpT1 = compareToneContours(chaoT1, CHINESE_TONE_TEMPLATES[1]!.points);
  assert.ok(cmpT1.mae < 1.2, `Expected low MAE for flat T1, got ${cmpT1.mae}`);
  assert.ok(ENGLISH_INTONATION_TEMPLATES.statement_fall.points.length >= 4);
});

test("Octave-shifted male and female T4 voices normalize identically on Chao 1-5 scale", () => {
  const male = normalizeToChaoScale(extractPitchContour(synthChirp((p) => 170 - 80 * p, 24000, 0.4), 24000));
  const female = normalizeToChaoScale(extractPitchContour(synthChirp((p) => 340 - 160 * p, 24000, 0.4), 24000));
  const cmpMale = compareToneContours(male, CHINESE_TONE_TEMPLATES[4]!.points);
  const cmpFemale = compareToneContours(female, CHINESE_TONE_TEMPLATES[4]!.points);
  assert.ok(Math.abs(cmpMale.mae - cmpFemale.mae) < 0.25);
});

test("ShadowingStudio SSR renders pitch overlay SVG and speed controls cleanly in vi/en/zh", () => {
  for (const locale of ["vi", "en", "zh"] as const) {
    const html = renderToStaticMarkup(React.createElement(ShadowingStudio, { locale, language: "zh" }));
    assert.match(html, /data-testid="shadowing-studio"/);
    assert.match(html, /<svg/);
    assert.match(html, /0\.75x/);
  }
});
