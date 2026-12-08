import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ROLEPLAY_SCENARIOS,
  evaluateRoleplayTurn,
} from "../packages/contracts/roleplay-scenarios.js";
import {
  tokenizeForMining,
  extractContextSentence,
  sanitizeMinedText,
  createMinedCard,
  upsertMinedCard,
  exportMinedCardsAsSrsDrafts,
} from "../packages/contracts/sentence-mining.js";
import { RoleplayStudio } from "../apps/web/src/roleplay-studio.js";
import { ClickToMineText } from "../apps/web/src/click-to-mine.js";

test("ROLEPLAY_SCENARIOS covers 6 EN/ZH scenarios with 3 objectives and rescue chips each", () => {
  assert.ok(ROLEPLAY_SCENARIOS.length >= 6);
  const langs = new Set(ROLEPLAY_SCENARIOS.map((s) => s.language));
  assert.ok(langs.has("en") && langs.has("zh"));
  for (const s of ROLEPLAY_SCENARIOS) {
    assert.equal(s.objectives.length, 3, `Scenario ${s.id} must have 3 objectives`);
    assert.ok(s.rescueChips.length >= 3, `Scenario ${s.id} needs >= 3 rescue chips`);
    assert.ok(s.naturalnessUpgrades.length >= 2, `Scenario ${s.id} needs >= 2 naturalness upgrades`);
  }
});

test("evaluateRoleplayTurn completes objectives, flags naturalness rewrites, and marks guided-local mode", () => {
  const scenario = ROLEPLAY_SCENARIOS.find((s) => s.id === "en-airport-customs")!;
  assert.ok(scenario);

  const turn = evaluateRoleplayTurn(
    scenario,
    [],
    "I come here for work conference for five days, and I stay at Horizon Hotel.",
  );
  assert.equal(turn.mode, "guided-local");
  assert.ok(turn.newlyCompletedObjectiveIds.length >= 2);
  assert.ok(turn.completedObjectiveIds.length >= 2);
  assert.ok(turn.naturalnessSuggestions.length >= 1, "Should suggest natural 'business conference' phrasing");
  assert.ok(turn.partnerReply.en.length > 10);
});

test("tokenizeForMining preserves exact string slices for English and Chinese text", () => {
  const en = "We deployed an API-gateway before microservices launch.";
  const enTokens = tokenizeForMining(en, "en");
  const words = enTokens.filter((t) => t.mineable);
  assert.ok(words.some((w) => w.surface === "API-gateway"));
  assert.ok(words.some((w) => w.surface === "microservices"));
  for (const tok of enTokens) {
    assert.equal(en.slice(tok.startOffset, tok.endOffset), tok.surface);
  }

  const zh = "为了应对高并发流量，我们部署了网关。";
  const zhTokens = tokenizeForMining(zh, "zh");
  const hanWords = zhTokens.filter((t) => t.mineable);
  assert.ok(hanWords.length >= 5);
  for (const tok of zhTokens) {
    assert.equal(zh.slice(tok.startOffset, tok.endOffset), tok.surface);
  }
});

test("extractContextSentence & createMinedCard sanitize XSS and deduplicate idempotently", () => {
  const passage = "First intro sentence. We placed a temporary lock on the virtual card. Last note.";
  const idx = passage.indexOf("temporary");
  const sentence = extractContextSentence(passage, idx);
  assert.equal(sentence, "We placed a temporary lock on the virtual card.");

  assert.doesNotMatch(sanitizeMinedText("Hello <script>evil()</script> <b>world</b>!"), /script|<b>/i);

  const cardA = createMinedCard({
    term: "temporary lock",
    sentence,
    language: "en",
    sourceTitle: "Cycle 31 Finance",
    meaningVi: "tạm khóa",
  });
  const cardB = createMinedCard({
    term: "  temporary lock ",
    sentence,
    language: "en",
    sourceTitle: "Cycle 31 Finance",
    meaningVi: "tạm khóa",
  });
  assert.equal(cardA.id, cardB.id);

  const q1 = upsertMinedCard([], cardA);
  const q2 = upsertMinedCard(q1, cardB);
  assert.equal(q2.length, 1);

  const drafts = exportMinedCardsAsSrsDrafts(q2);
  assert.equal(drafts.length, 1);
  assert.match(drafts[0]!.clozePrompt, /_____/);
});

test("RoleplayStudio and ClickToMineText SSR render safely across vi/en/zh", () => {
  for (const locale of ["vi", "en", "zh"] as const) {
    const rpHtml = renderToStaticMarkup(React.createElement(RoleplayStudio, { locale }));
    assert.match(rpHtml, /data-testid="roleplay-studio"/);
    assert.match(rpHtml, /guided-local|Cứu nguy|Rescue|求助/i);

    const mineHtml = renderToStaticMarkup(
      React.createElement(ClickToMineText, {
        text: "我们在独立的微服务前端部署了网关。",
        language: "zh",
        locale,
        sourceTitle: "Cycle 30",
      }),
    );
    assert.match(mineHtml, /data-testid="click-to-mine-text"/);
    assert.match(mineHtml, /data-mine-token/);
  }
});
