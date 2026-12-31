import test from "node:test";
import assert from "node:assert/strict";
import { tokenizeForDictation, gradeDictationAttempt } from "../packages/contracts/dictation-engine.js";
import { tokenizeForMining, createMinedCard } from "../packages/contracts/sentence-mining.js";
import { selectCueCardDeck } from "../packages/contracts/community-cue-cards.js";
import { ROLEPLAY_SCENARIOS, evaluateRoleplayTurn } from "../packages/contracts/roleplay-scenarios.js";
import { buildMiniQuizForLessons } from "../packages/contracts/learner-progression.js";
import { VIETNAMESE_TONE_TEMPLATES } from "../packages/contracts/pitch-tracker.js";
import { computeAchievements } from "../packages/contracts/achievements.js";
import { dailyChallengeDateSeed, selectArenaDeck, starterArenaWords } from "../apps/web/src/game-engine.js";
import { formatSrsAsAnkiTsv, formatExportSummaryCsv } from "../apps/web/src/data-export.js";

test("Wave 3 Vietnamese end-to-end parity across contracts", () => {
  // Dictation tokenization preserves Vietnamese diacritics
  const toks = tokenizeForDictation("Cho tôi một ly cà phê sữa đá.", "vi");
  assert.deepEqual(toks, ["cho", "tôi", "một", "ly", "cà", "phê", "sữa", "đá"]);

  const grade = gradeDictationAttempt({
    expectedText: "Xin chào Việt Nam",
    learnerText: "Xin chào Việt Nam",
    language: "vi",
  });
  assert.equal(grade.accuracy, 1);

  // Sentence mining preserves Vietnamese words
  const minedTokens = tokenizeForMining("Tiếng Việt rất phong phú.", "vi").filter((t) => t.mineable);
  assert.ok(minedTokens.some((t) => t.surface === "Tiếng"));
  assert.ok(minedTokens.some((t) => t.surface === "Việt"));

  const card = createMinedCard({
    term: "cà phê",
    sentence: "Cho mình một ly cà phê sữa đá.",
    language: "vi",
    sourceTitle: "Vietnamese A0",
  });
  assert.equal(card.language, "vi");

  // Community cue cards support "vi" across all 3 tiers
  for (const tier of ["icebreaker", "daily", "debate"] as const) {
    const deck = selectCueCardDeck({ language: "vi", tier, roomId: "room-vi-1" });
    assert.ok(deck.length >= 2);
    assert.ok(deck.every((c) => c.language === "vi"));
  }

  // Roleplay scenario supports "vi"
  const viScenario = ROLEPLAY_SCENARIOS.find((s) => s.language === "vi");
  assert.ok(viScenario, "Expected a Vietnamese roleplay scenario");
  const evalTurn = evaluateRoleplayTurn(viScenario, [], "Cho mình một ly cà phê sữa đá ít đường và tính tiền nhé!");
  assert.ok(evalTurn.completedObjectiveIds.length >= 2);

  // A0 drills cover vi-a0-01..10
  for (let i = 1; i <= 10; i++) {
    const id = `vi-a0-${String(i).padStart(2, "0")}`;
    const q = buildMiniQuizForLessons(
      [{ id, courseId: "vi-a0-survival", position: i, level: 0, minutes: 5, skill: "speaking", title: { vi: "Bài", en: "Lesson", zh: "课" } }],
      "en",
      i,
    );
    assert.ok(q.some((item) => item.id.includes(id)), `Expected A0 drill for ${id}`);
  }

  // 6 Vietnamese pitch tone contours
  assert.deepEqual(Object.keys(VIETNAMESE_TONE_TEMPLATES).sort(), ["hoi", "huyen", "nang", "nga", "ngang", "sac"]);
});

test("Wave 4 Gamification, Daily Arena Seed & Export formatting", () => {
  const badges = computeAchievements({
    completedLessons: 10,
    studySessions: 5,
    streak: 7,
    miniQuizPasses: 3,
    petBondXp: 250,
  });
  assert.equal(badges.length, 6);
  assert.ok(badges.every((b) => b.unlocked));

  const seed = dailyChallengeDateSeed(new Date("2026-12-16T08:00:00Z"));
  const fixedNowMs = Date.UTC(2026, 11, 16, 8, 0, 0);
  const deckA = selectArenaDeck(starterArenaWords("vi", "en"), {}, 4, [], fixedNowMs, seed);
  const deckB = selectArenaDeck(starterArenaWords("vi", "en"), {}, 4, [], fixedNowMs, seed);
  assert.deepEqual(deckA.map((w) => w.term), deckB.map((w) => w.term));

  const tsv = formatSrsAsAnkiTsv([
    { term: "Xin chào", pinyin: "sin˧˧ caːw˨˩", meaning: { vi: "Hello\tWorld" }, language: "vi", courseId: "vi-a0-survival" },
  ]);
  assert.ok(tsv.includes("Xin chào\tsin˧˧ caːw˨˩ — Hello World\tvi\tvi-a0-survival"));

  const csv = formatExportSummaryCsv({
    notes: [{ targetKind: "lesson", targetId: "vi-a0-01", content: 'Note "A", line', updatedAt: "2026-12-16T00:00:00Z" }],
  });
  assert.ok(csv.includes('"Note ""A"", line"'));
});
