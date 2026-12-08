import assert from "node:assert/strict";
import test from "node:test";
import {
  computeRoleSwapState,
  selectCueCardDeck,
} from "../packages/contracts/community-cue-cards.js";

test("selectCueCardDeck returns 3 deterministic bilingual cards per language and tier", () => {
  const zhDeckA = selectCueCardDeck({
    language: "zh",
    tier: "icebreaker",
    roomId: "room-abc-123",
  });
  const zhDeckB = selectCueCardDeck({
    language: "zh",
    tier: "icebreaker",
    roomId: "room-abc-123",
  });
  assert.equal(zhDeckA.length, 3);
  assert.deepEqual(zhDeckA, zhDeckB);
  for (const card of zhDeckA) {
    assert.equal(card.language, "zh");
    assert.equal(card.tier, "icebreaker");
    assert.ok(card.targetPrompt.length > 0);
    assert.ok(card.phoneticHint.length > 0);
    assert.ok(card.translation.vi && card.translation.en && card.translation.zh);
    assert.ok(card.replyStarter.length > 0);
  }

  const enDebate = selectCueCardDeck({
    language: "en",
    tier: "debate",
    roomId: "room-xyz-789",
  });
  assert.equal(enDebate.length, 3);
  assert.ok(enDebate.every((c) => c.language === "en" && c.tier === "debate"));
});

test("computeRoleSwapState flips Speaker A / Speaker B cleanly on 180s interval boundaries", () => {
  const s0 = computeRoleSwapState(0, 180);
  assert.equal(s0.phaseIndex, 0);
  assert.equal(s0.activeSpeaker, "A");
  assert.equal(s0.secondsRemaining, 180);
  assert.equal(s0.shouldPromptSwap, false);

  const s179 = computeRoleSwapState(179, 180);
  assert.equal(s179.phaseIndex, 0);
  assert.equal(s179.activeSpeaker, "A");
  assert.equal(s179.secondsRemaining, 1);

  const s180 = computeRoleSwapState(180, 180);
  assert.equal(s180.phaseIndex, 1);
  assert.equal(s180.activeSpeaker, "B");
  assert.equal(s180.secondsRemaining, 180);
  assert.equal(s180.shouldPromptSwap, true);

  const s360 = computeRoleSwapState(360, 180);
  assert.equal(s360.phaseIndex, 2);
  assert.equal(s360.activeSpeaker, "A");
  assert.equal(s360.secondsRemaining, 180);
  assert.equal(s360.shouldPromptSwap, true);
});
