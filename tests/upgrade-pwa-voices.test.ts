import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { SrsDeck } from "../packages/contracts/srs.js";
import {
  VOICE_PROFILES,
  matchBestSpeechVoice,
  resolvePreferredSpeechLocale,
  type SpeechVoiceLike,
} from "../packages/contracts/voice-profiles.js";
import {
  cacheSrsDeck,
  readCachedSrsDeck,
  enqueueOfflineSrsReview,
  readOfflineSrsQueue,
  flushOfflineSrsQueue,
  selectMicroSessionCards,
} from "../apps/web/src/offline-srs-queue.js";
import { VoiceProfilePicker } from "../apps/web/src/voice-profile-picker.js";

test("voice-profiles selects exact regional voices and falls back cleanly", () => {
  assert.ok(VOICE_PROFILES.some((v) => v.id === "en-GB"));
  assert.ok(VOICE_PROFILES.some((v) => v.id === "zh-TW"));

  const voices: SpeechVoiceLike[] = [
    { name: "Microsoft David - English (United States)", lang: "en-US" },
    { name: "Google UK English Female", lang: "en-GB" },
    { name: "Microsoft Xiaoxiao Online (Mainland)", lang: "zh-CN" },
    { name: "Google 國語（臺灣）", lang: "zh-TW" },
  ];

  assert.equal(matchBestSpeechVoice(voices, "en-GB")?.lang, "en-GB");
  assert.equal(matchBestSpeechVoice(voices, "zh-TW")?.lang, "zh-TW");
  assert.equal(matchBestSpeechVoice(voices, "en-AU")?.lang.startsWith("en"), true);

  assert.equal(resolvePreferredSpeechLocale("en", { en: "en-GB", zh: "zh-TW" }), "en-GB");
  assert.equal(resolvePreferredSpeechLocale("zh", { en: "en-GB", zh: "zh-TW" }), "zh-TW");
});

test("offline-srs-queue caches decks, deduplicates UUID reviews, reconciles 409/network errors, and picks 3-min micro sessions", async () => {
  const userId = "user-offline-test";
  const deck: SrsDeck = {
    serverTime: "2026-12-08T12:00:00Z",
    dueCount: 2,
    newCount: 2,
    totalCount: 4,
    items: [
      {
        itemId: "1".repeat(64),
        courseId: "zh-2",
        lessonId: "zh-2-01",
        lessonVersion: 1,
        language: "zh",
        term: "明天",
        meaning: { vi: "ngày mai" },
        intervalDays: 1,
        stability: 1.2,
        difficulty: 6,
        dueAt: "2026-12-07T10:00:00Z",
        reviewCount: 2,
        algorithm: "fsrs-lite-v1",
      },
      {
        itemId: "2".repeat(64),
        courseId: "zh-2",
        lessonId: "zh-2-01",
        lessonVersion: 1,
        language: "zh",
        term: "说明",
        meaning: { vi: "thuyết minh" },
        intervalDays: 4,
        stability: 4,
        difficulty: 5,
        dueAt: "2026-12-08T08:00:00Z",
        reviewCount: 2,
        algorithm: "fsrs-lite-v1",
      },
      {
        itemId: "3".repeat(64),
        courseId: "zh-2",
        lessonId: "zh-2-01",
        lessonVersion: 1,
        language: "zh",
        term: "合同",
        meaning: { vi: "hợp đồng" },
        intervalDays: 0,
        stability: 0,
        difficulty: 5,
        dueAt: "2026-12-08T12:00:00Z",
        reviewCount: 0,
        algorithm: "fsrs-lite-v1",
      },
    ],
  };

  await cacheSrsDeck(userId, deck);
  const cached = await readCachedSrsDeck(userId);
  assert.equal(cached?.items.length, 3);

  const micro = selectMicroSessionCards(deck, 3);
  assert.ok(micro.length >= 2 && micro.length <= 10);
  assert.equal(micro[0]!.term, "明天", "Earliest overdue card must come first");

  await assert.rejects(
    () =>
      enqueueOfflineSrsReview(userId, {
        itemId: "1".repeat(64),
        courseId: "zh-2",
        lessonId: "zh-2-01",
        rating: "good",
        requestId: "not-a-uuid",
      }),
    /INVALID_REQUEST_ID/,
  );

  const r1 = "11111111-1111-4111-8111-111111111111";
  const r2 = "22222222-2222-4222-8222-222222222222";
  const r3 = "33333333-3333-4333-8333-333333333333";

  await enqueueOfflineSrsReview(userId, { itemId: "1".repeat(64), courseId: "zh-2", lessonId: "zh-2-01", rating: "good", requestId: r1 });
  await enqueueOfflineSrsReview(userId, { itemId: "1".repeat(64), courseId: "zh-2", lessonId: "zh-2-01", rating: "good", requestId: r1 });
  await enqueueOfflineSrsReview(userId, { itemId: "2".repeat(64), courseId: "zh-2", lessonId: "zh-2-01", rating: "hard", requestId: r2 });
  await enqueueOfflineSrsReview(userId, { itemId: "3".repeat(64), courseId: "zh-2", lessonId: "zh-2-01", rating: "good", requestId: r3 });

  const queued = await readOfflineSrsQueue(userId);
  assert.equal(queued.length, 3, "Duplicate requestId must be deduplicated");

  const summary = await flushOfflineSrsQueue(userId, async (rev) => {
    if (rev.requestId === r1) return { status: 200 };
    if (rev.requestId === r2) return { status: 409, code: "SRS_NOT_DUE" };
    throw new Error("Offline transient error");
  });

  assert.equal(summary.synced, 1);
  assert.equal(summary.conflicts, 1);
  assert.equal(summary.remaining, 1);
  const afterFlush = await readOfflineSrsQueue(userId);
  assert.equal(afterFlush[0]?.requestId, r3);
});

test("Service Worker sw.js enforces strict network-only bypass for /api, /data, non-GET, and Authorization", () => {
  const swPath = resolve("apps/web/public/sw.js");
  const swText = readFileSync(swPath, "utf8");
  assert.match(swText, /\/api\//);
  assert.match(swText, /\/data\//);
  assert.match(swText, /request\.method\s*!==\s*["']GET["']/);
  assert.match(swText, /authorization/i);
  assert.match(swText, /origin\s*!==\s*self\.location\.origin/);
});

test("VoiceProfilePicker SSR renders regional accent choices in vi/en/zh", () => {
  for (const locale of ["vi", "en", "zh"] as const) {
    const html = renderToStaticMarkup(React.createElement(VoiceProfilePicker, { locale }));
    assert.match(html, /data-testid="voice-profile-picker"/);
    assert.match(html, /en-GB/);
    assert.match(html, /zh-TW/);
  }
});
