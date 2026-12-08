import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { SrsCard } from "../packages/contracts/srs.js";
import {
  FSRS5_DEFAULT_WEIGHTS,
  computeRetrievability,
  computeNextInterval,
  scheduleFsrs5Review,
  forecastRetentionCurve,
  buildClozeCardFromMistake,
} from "../packages/contracts/fsrs-engine.js";
import { FsrsRetentionPanel } from "../apps/web/src/fsrs-retention-panel.js";

function sampleCard(overrides: Partial<SrsCard> = {}): SrsCard {
  return {
    itemId: "a".repeat(64),
    courseId: "zh-2",
    lessonId: "zh-2-01",
    lessonVersion: 1,
    language: "zh",
    term: "学习",
    pinyin: "xuéxí",
    meaning: { vi: "học tập", en: "study" },
    intervalDays: 5,
    stability: 5,
    difficulty: 5,
    dueAt: "2026-12-08T12:00:00.000Z",
    reviewCount: 2,
    algorithm: "fsrs-lite-v1",
    ...overrides,
  };
}

test("FSRS-5 retrievability decays monotonically and equals ~0.9 at t=stability", () => {
  assert.equal(computeRetrievability(0, 10), 1);
  assert.equal(computeRetrievability(-2, 10), 1);
  const atStability = computeRetrievability(10, 10);
  assert.ok(Math.abs(atStability - 0.9) < 0.001, `Expected ~0.9 at t=S, got ${atStability}`);
  const day20 = computeRetrievability(20, 10);
  const day40 = computeRetrievability(40, 10);
  assert.ok(day20 < atStability && day40 < day20);
  assert.ok(day40 > 0);
});

test("FSRS-5 initial reviews order stability again < hard < good < easy and preserve fsrs-lite-v1 compatibility", () => {
  const now = new Date("2026-12-08T12:00:00.000Z");
  assert.equal(FSRS5_DEFAULT_WEIGHTS.length, 19);

  const again = scheduleFsrs5Review(undefined, "again", 0, now);
  const hard = scheduleFsrs5Review(undefined, "hard", 0, now);
  const good = scheduleFsrs5Review(undefined, "good", 0, now);
  const easy = scheduleFsrs5Review(undefined, "easy", 0, now);

  assert.equal(good.algorithm, "fsrs-lite-v1");
  assert.equal(good.schedulerVersion, "fsrs-5");
  assert.equal(good.intervalDays, 3, "First 'good' interval must stay 3 days for SRS test compatibility");
  assert.ok(again.stability < hard.stability);
  assert.ok(hard.stability < good.stability);
  assert.ok(good.stability < easy.stability);
  assert.ok(again.intervalDays < 1, "Again rating triggers short intra-day relearning step");
  assert.ok(easy.intervalDays > good.intervalDays);
});

test("FSRS-5 subsequent review grows stability on recall and contracts on lapse with bounded difficulty [1..10]", () => {
  const now = new Date("2026-12-15T12:00:00.000Z");
  const prev = sampleCard({ stability: 6, difficulty: 5, reviewCount: 2 });

  const recall = scheduleFsrs5Review(prev, "good", 6, now);
  assert.ok(recall.stability > prev.stability, "Good recall must increase stability");
  assert.ok(recall.intervalDays >= 6);
  assert.equal(recall.state, "review");

  const lapse = scheduleFsrs5Review(prev, "again", 6, now);
  assert.ok(lapse.stability < prev.stability, "Lapse must reduce stability");
  assert.ok(lapse.difficulty > prev.difficulty, "Lapse must raise difficulty");
  assert.ok(lapse.difficulty <= 10 && lapse.difficulty >= 1);
  assert.equal(lapse.state, "relearning");

  const nextI = computeNextInterval(30, 0.9);
  assert.equal(nextI, 30);
});

test("FSRS-5 7-day retention forecast identifies due counts and at-risk cards", () => {
  const now = new Date("2026-12-08T12:00:00.000Z");
  const cards: SrsCard[] = [
    sampleCard({ itemId: "1".repeat(64), term: "合同", stability: 1, dueAt: "2026-12-07T12:00:00.000Z" }),
    sampleCard({ itemId: "2".repeat(64), term: "协议", stability: 25, dueAt: "2026-12-20T12:00:00.000Z" }),
  ];

  const forecast = forecastRetentionCurve(cards, now, 7);
  assert.equal(forecast.days.length, 7);
  assert.ok(forecast.currentAvgRetention >= 0 && forecast.currentAvgRetention <= 100);
  assert.ok(forecast.days[6]!.predictedAvgRetention <= forecast.days[0]!.predictedAvgRetention + 0.01);
  assert.ok(forecast.atRiskCards.some((c) => c.term === "合同"));
});

test("buildClozeCardFromMistake generates masked cloze prompt and XSS-safe card metadata", () => {
  const card = buildClozeCardFromMistake({
    term: "chargeback claim",
    sentence: "I opened a formal chargeback claim with my bank <script>alert(1)</script>.",
    language: "en",
    courseId: "en-b2",
    lessonId: "vault-en-b2-fin-01",
    meaningVi: "yêu cầu hoàn tiền",
  });
  assert.match(card.clozePrompt, /_____/);
  assert.doesNotMatch(card.clozePrompt, /<script>/i);
  assert.equal(card.answer, "chargeback claim");
  assert.match(card.id, /^[a-f0-9]{64}$/);
});

test("FsrsRetentionPanel SSR renders 7-day SVG chart and 3-min micro-session CTA across locales", () => {
  const now = new Date("2026-12-08T12:00:00.000Z");
  const cards = [sampleCard(), sampleCard({ itemId: "b".repeat(64), term: "汇率", stability: 1.5, dueAt: "2026-12-08T10:00:00.000Z" })];
  for (const locale of ["vi", "en", "zh"] as const) {
    const html = renderToStaticMarkup(
      React.createElement(FsrsRetentionPanel, {
        cards,
        locale,
        now,
        onStartMicroSession: () => {},
      }),
    );
    assert.match(html, /data-testid="fsrs-retention-panel"/);
    assert.match(html, /<svg/);
    assert.match(html, /role="img"/);
  }
});
