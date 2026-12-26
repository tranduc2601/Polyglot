import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createCommunityApp } from "../apps/community/app.js";
import {
  chineseHigherTierRankedQuestions,
  chineseRankedQuestions,
  englishHigherTierRankedQuestions,
  selectRankedQuestions,
} from "../apps/community/questions.js";
import { lessons } from "../apps/learning/content.js";
import {
  INITIAL_RATING,
  INITIAL_RD,
  antiFarmDecay,
  computeEloUpdate,
  kFactorFor,
  performanceMultiplier,
  sbmmTolerance,
  tierForRating,
  updateStreakAndForm,
} from "../packages/contracts/ranking-engine.js";
import { buildRouteSeo } from "../apps/web/src/seo.js";
import {
  STARTER_ARENA_WORDS,
  buildDistractorOptions,
  comboMultiplier,
  computeArenaGrade,
  mergeArenaWords,
  readArenaProgress,
  scoreArenaAction,
  selectArenaDeck,
  updateWordMastery,
  writeArenaProgress,
  type WordMasteryRecord,
} from "../apps/web/src/game-engine.js";

const WEB_DIR = join(process.cwd(), "apps", "web");
const WEB_SRC = join(WEB_DIR, "src");
const PUBLIC_DIR = join(WEB_DIR, "public");

test("W6-SEO-01: SEO, AEO & GEO static assets, index.html structured data, and Vite CSP exemption", () => {
  for (const file of [
    "robots.txt",
    "sitemap.xml",
    "llms.txt",
    "llms-full.txt",
    "site.webmanifest",
    "og-cover.svg",
    "favicon.svg",
    "theme-init.js",
  ]) {
    assert.ok(existsSync(join(PUBLIC_DIR, file)), `Missing public/${file}`);
  }

  const robots = readFileSync(join(PUBLIC_DIR, "robots.txt"), "utf8");
  assert.ok(robots.includes("GPTBot"));
  assert.ok(robots.includes("PerplexityBot"));
  assert.ok(robots.includes("ClaudeBot"));
  assert.ok(robots.includes("Sitemap:"));

  const sitemap = readFileSync(join(PUBLIC_DIR, "sitemap.xml"), "utf8");
  assert.ok(sitemap.includes('hreflang="vi"'));
  assert.ok(sitemap.includes('hreflang="en"'));
  assert.ok(sitemap.includes('hreflang="zh"'));
  assert.ok(sitemap.includes('hreflang="x-default"'));

  const indexHtml = readFileSync(join(WEB_DIR, "index.html"), "utf8");
  assert.ok(indexHtml.includes('name="description"'));
  assert.ok(indexHtml.includes('name="robots"'));
  assert.ok(indexHtml.includes('rel="canonical"'));
  assert.ok(indexHtml.includes('hreflang="vi"'));
  assert.ok(indexHtml.includes('hreflang="en"'));
  assert.ok(indexHtml.includes('hreflang="zh"'));
  assert.ok(indexHtml.includes('hreflang="x-default"'));
  assert.ok(indexHtml.includes('property="og:title"'));
  assert.ok(indexHtml.includes('name="twitter:card"'));
  assert.ok(indexHtml.includes('type="application/ld+json"'));
  assert.ok(indexHtml.includes('"@type": "Organization"'));
  assert.ok(indexHtml.includes('"@type": "WebSite"'));
  assert.ok(indexHtml.includes('"@type": "WebApplication"'));
  assert.ok(indexHtml.includes('"@type": "ItemList"'));
  assert.ok(indexHtml.includes('"@type": "Course"'));
  assert.ok(indexHtml.includes('"@type": "FAQPage"'));
  assert.ok(indexHtml.includes("<noscript>"));

  const viteConfig = readFileSync(join(WEB_DIR, "vite.config.ts"), "utf8");
  assert.ok(viteConfig.includes("application\\/ld\\+json"));
  const ldMatches = [
    ...indexHtml.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g),
  ].filter((m) => {
    const attrs = m[1] ?? "";
    if (/\bsrc\s*=/i.test(attrs)) return false;
    if (/\btype\s*=\s*["']application\/ld\+json["']/i.test(attrs)) return false;
    return m[2]!.trim().length > 0;
  });
  assert.equal(ldMatches.length, 0, "JSON-LD and src scripts must not produce inline CSP hashes");
});

test("W6-SEO-02: buildRouteSeo builds localized route titles, canonicals, and BreadcrumbList JSON-LD", () => {
  const homeVi = buildRouteSeo("home", undefined, "vi");
  assert.equal(homeVi.canonicalUrl, "https://polyglot.study/");
  assert.equal(homeVi.breadcrumbJsonLd.itemListElement.length, 1);

  const courseEn = buildRouteSeo("courses", "en-everyday", "en");
  assert.equal(courseEn.canonicalUrl, "https://polyglot.study/#courses/en-everyday");
  assert.equal(courseEn.ogLocale, "en_US");
  assert.equal(courseEn.breadcrumbJsonLd["@type"], "BreadcrumbList");
  assert.equal(courseEn.breadcrumbJsonLd.itemListElement.length, 3);

  const rankZh = buildRouteSeo("rankings", undefined, "zh");
  assert.equal(rankZh.ogLocale, "zh_CN");
  assert.ok(rankZh.title.includes("Elo"));
});

test("W6-RANK-01: ranking-engine Elo math, anti-farm decay, forfeit floor, tiers, and SBMM window", () => {
  assert.equal(INITIAL_RATING, 1200);
  assert.equal(INITIAL_RD, 200);
  assert.equal(kFactorFor(1200, 200, 0), 40);
  assert.equal(kFactorFor(1300, 100, 15), 28);
  assert.equal(kFactorFor(1500, 100, 35), 20);
  assert.equal(kFactorFor(1900, 90, 50), 16);

  assert.equal(performanceMultiplier(50, 50), 1.0);
  assert.equal(performanceMultiplier(100, 0), 1.2);
  assert.equal(antiFarmDecay(0), 1.0);
  assert.equal(antiFarmDecay(1), 0.6);
  assert.equal(antiFarmDecay(3), 0.25);

  const firstWin = computeEloUpdate({
    ratingA: 1200,
    rdA: 200,
    matchesA: 0,
    ratingB: 1200,
    rdB: 200,
    matchesB: 0,
    scoreA: 100,
    scoreB: 0,
    repeatMatches24h: 0,
  });
  assert.ok(firstWin.deltaA > 20);
  assert.equal(firstWin.resultA, "W");
  assert.equal(firstWin.resultB, "L");

  const farmedWin = computeEloUpdate({
    ratingA: 1200,
    rdA: 200,
    matchesA: 0,
    ratingB: 1200,
    rdB: 200,
    matchesB: 0,
    scoreA: 100,
    scoreB: 0,
    repeatMatches24h: 2,
  });
  assert.ok(farmedWin.deltaA < firstWin.deltaA);

  const forfeitOutcome = computeEloUpdate({
    ratingA: 1600,
    rdA: 180,
    matchesA: 5,
    ratingB: 1100,
    rdB: 180,
    matchesB: 5,
    scoreA: 0,
    scoreB: 0,
    forfeiter: "A",
  });
  assert.ok(forfeitOutcome.deltaA >= -12 && forfeitOutcome.deltaA <= 0);

  assert.equal(tierForRating(800).tier, "Iron");
  assert.equal(tierForRating(1050).tier, "Bronze");
  assert.equal(tierForRating(1200).label, "Silver III");
  assert.equal(tierForRating(1480).tier, "Gold");
  assert.equal(tierForRating(1700).tier, "Platinum");
  assert.equal(tierForRating(2200).label, "Grandmaster I");

  assert.equal(sbmmTolerance(0), 120);
  assert.equal(sbmmTolerance(20), 240);
  assert.equal(sbmmTolerance(60), 1200);

  const sf1 = updateStreakAndForm(2, 4, ["L", "W", "W"], "W");
  assert.equal(sf1.winStreak, 3);
  assert.equal(sf1.bestStreak, 4);
  assert.deepEqual(sf1.recentForm, ["L", "W", "W", "W"]);
  const sf2 = updateStreakAndForm(3, 4, ["W", "W", "W", "W", "W"], "L");
  assert.equal(sf2.winStreak, 0);
  assert.equal(sf2.recentForm.length, 5);
  assert.equal(sf2.recentForm[4], "L");
});

test("W6-RANK-02: community API preserves /v1/rankings contract, unlocks high-tier pools, SBMM orders peers, and /v1/rankings/insights enforces privacy", async () => {
  const db = await openDatabase({ name: "wave6-community-elo-sbmm" });
  const secret = "wave6-community-secret-key-1234";
  const app = await createCommunityApp({
    db,
    secret,
    authorize: async (p) => p,
  });

  const makeActor = (label: string) => {
    const userId = randomUUID();
    return {
      userId,
      label,
      headers: {
        authorization: `Bearer ${signAssertion({ userId, sessionId: randomUUID(), role: "learner" }, secret)}`,
      },
    };
  };

  try {
    const alice = makeActor("Alice Secret Name");
    const bob = makeActor("Bob Public Name");

    // Entry-level matchmaking uses foundation pools
    await app.inject({
      method: "POST",
      url: "/v1/matchmaking",
      headers: alice.headers,
      payload: { mode: "ranked", language: "zh" },
    });
    const matched = await app.inject({
      method: "POST",
      url: "/v1/matchmaking",
      headers: bob.headers,
      payload: { mode: "ranked", language: "zh" },
    });
    const matchId = matched.json().data.match.id as string;
    const entryPrompts = matched.json().data.match.questions.map((q: { id: string }) => q.id);
    assert.deepEqual(
      entryPrompts,
      chineseRankedQuestions.map((q) => q.id),
    );

    await app.inject({ method: "POST", url: `/v1/matches/${matchId}/ready`, headers: alice.headers });
    await app.inject({ method: "POST", url: `/v1/matches/${matchId}/ready`, headers: bob.headers });
    await app.inject({
      method: "POST",
      url: `/v1/matches/${matchId}/submit`,
      headers: alice.headers,
      payload: {
        answers: Object.fromEntries(chineseRankedQuestions.map((q) => [q.id, q.answer])),
      },
    });
    await app.inject({
      method: "POST",
      url: `/v1/matches/${matchId}/submit`,
      headers: bob.headers,
      payload: { answers: {} },
    });

    // Alice opts in anonymously, Bob opts in named
    const alicePref = await app.inject({
      method: "PUT",
      url: "/v1/rankings/preferences",
      headers: alice.headers,
      payload: { optIn: true, displayMode: "anonymous", displayName: alice.label },
    });
    assert.equal(alicePref.statusCode, 200);
    const aliceAlias = alicePref.json().data.anonymousLabel as string;

    const bobPref = await app.inject({
      method: "PUT",
      url: "/v1/rankings/preferences",
      headers: bob.headers,
      payload: { optIn: true, displayMode: "named", displayName: bob.label },
    });
    assert.equal(bobPref.statusCode, 200);

    // /v1/rankings exact contract preserved
    const boardRes = await app.inject({
      url: "/v1/rankings?language=zh",
      headers: bob.headers,
    });
    assert.equal(boardRes.statusCode, 200);
    assert.match(String(boardRes.headers["cache-control"]), /no-store/);
    const board = boardRes.json().data as Array<Record<string, unknown>>;
    assert.equal(board.length, 2);
    for (const row of board) {
      assert.deepEqual(Object.keys(row).sort(), ["matches", "name", "points"]);
    }
    assert.equal(boardRes.body.includes(alice.label), false);
    assert.equal(boardRes.body.includes(alice.userId), false);

    // /v1/rankings/insights rich data + strict privacy
    const insightsRes = await app.inject({
      url: "/v1/rankings/insights?language=zh",
      headers: bob.headers,
    });
    assert.equal(insightsRes.statusCode, 200);
    assert.match(String(insightsRes.headers["cache-control"]), /no-store/);
    assert.equal(insightsRes.body.includes(alice.label), false);
    assert.equal(insightsRes.body.includes(alice.userId), false);
    const insights = insightsRes.json().data;
    assert.equal(insights.standings.length, 2);
    const aliceStanding = insights.standings.find((s: { name: string }) => s.name === aliceAlias);
    assert.ok(aliceStanding);
    assert.ok(aliceStanding.rating > 1200);
    assert.equal(aliceStanding.winStreak, 1);
    assert.deepEqual(aliceStanding.recentForm, ["W"]);
    assert.ok(insights.personal.rating < 1200);
    assert.equal(insights.personal.losses, 1);

    // Higher-tier question pool selection check
    const baseEn = lessons.find((l) => l.id === "en-introductions")!.questions;
    assert.deepEqual(
      selectRankedQuestions("zh", 1360, baseEn).map((q) => q.id),
      chineseHigherTierRankedQuestions.map((q) => q.id),
    );
    assert.deepEqual(
      selectRankedQuestions("en", 1360, baseEn).map((q) => q.id),
      englishHigherTierRankedQuestions.map((q) => q.id),
    );

    // SBMM ordering: far-rating queued earlier vs close-rating queued next -> caller matches close peer first
    const farPeer = makeActor("Far Peer");
    const closePeer = makeActor("Close Peer");
    const caller = makeActor("Caller Peer");
    await db.query(
      "INSERT INTO ranking_ratings(language,ruleset,user_id,rating) VALUES('en','foundation-v1',$1,1750),('en','foundation-v1',$2,1215),('en','foundation-v1',$3,1200)",
      [farPeer.userId, closePeer.userId, caller.userId],
    );
    await db.query(
      "INSERT INTO queue_tickets(id,user_id,mode,language,state,created_at) VALUES($1,$2,'ranked','en','queued',now() - interval '2 seconds'),($3,$4,'ranked','en','queued',now() - interval '1 second')",
      [randomUUID(), farPeer.userId, randomUUID(), closePeer.userId],
    );
    const callerRes = await app.inject({
      method: "POST",
      url: "/v1/matchmaking",
      headers: caller.headers,
      payload: { mode: "ranked", language: "en" },
    });
    assert.equal(callerRes.json().data.match.partnerId, closePeer.userId);
  } finally {
    await app.close();
    await db.close();
  }
});

test("W6-GAME-01: game-engine adaptive spaced deck, 1x..4x combo, grading, and safe storage", () => {
  assert.ok(STARTER_ARENA_WORDS.length >= 16);
  const merged = mergeArenaWords(
    [{ term: "你好", meaning: "hello", pinyin: "nǐ hǎo" }],
    "zh",
    "en",
    6,
  );
  assert.equal(merged.length, 6);

  let mastery: Record<string, WordMasteryRecord> = {};
  mastery = updateWordMastery(mastery, "你好", true, 1000);
  mastery = updateWordMastery(mastery, "你好", true, 2000);
  mastery = updateWordMastery(mastery, "谢谢", false, 3000);

  const deck = selectArenaDeck(merged, mastery, 4, ["朋友"], 4000);
  assert.equal(deck[0]!.term, "朋友", "Explicit missed focus word must rank first");
  assert.equal(deck[1]!.term, "谢谢", "Recently missed word must outrank mastered word");

  assert.equal(comboMultiplier(0), 1);
  assert.equal(comboMultiplier(2), 2);
  assert.equal(comboMultiplier(4), 3);
  assert.equal(comboMultiplier(6), 4);

  const hit = scoreArenaAction({
    correct: true,
    combo: 5,
    responseMs: 1200,
    difficulty: "master",
  });
  assert.equal(hit.nextCombo, 6);
  assert.equal(hit.multiplier, 4);
  assert.ok(hit.delta > 500);

  const miss = scoreArenaAction({
    correct: false,
    combo: 5,
    responseMs: 1200,
    difficulty: "master",
  });
  assert.equal(miss.delta, 0);
  assert.equal(miss.nextCombo, 0);

  assert.equal(computeArenaGrade(6, 6, 6, 1500), "S");
  assert.equal(computeArenaGrade(5, 6, 2, 3000), "A");
  assert.equal(computeArenaGrade(4, 6, 2, 3000), "B");
  assert.equal(computeArenaGrade(2, 6, 1, 5000), "C");

  // Storage resilience
  const brokenStorage = {
    getItem: () => {
      throw new Error("Blocked");
    },
    setItem: () => {
      throw new Error("Blocked");
    },
  };
  assert.deepEqual(readArenaProgress("u1", brokenStorage), {
    bestScores: {},
    mastery: {},
  });
  assert.equal(
    writeArenaProgress("u1", { bestScores: { "zh:match-blitz:standard": 300 }, mastery: {} }, brokenStorage),
    false,
  );
});

test("W6-UI-01: design tokens, no muddy 28px fog on Basic cards, eyebrow removal, skip link, and collapsible workshop studio", () => {
  const styleCss = readFileSync(join(WEB_SRC, "style.css"), "utf8");
  assert.ok(styleCss.includes("#050811"));
  assert.ok(styleCss.includes("#E11D48"));
  assert.ok(styleCss.includes("#60A5FA"));
  assert.ok(styleCss.includes("#F5F2EB"));
  assert.ok(styleCss.includes("#3F444E"));
  assert.ok(styleCss.includes("accent-color:"));
  assert.ok(styleCss.includes("::selection"));
  assert.ok(styleCss.includes("caret-color:"));
  assert.ok(styleCss.includes("@supports (scrollbar-color: auto)"));
  assert.ok(styleCss.includes(".skip-link"));

  const layoutRepairs = readFileSync(join(WEB_SRC, "layout-repairs.css"), "utf8");
  assert.equal(
    layoutRepairs.includes("backdrop-filter: blur(28px) saturate(190%)"),
    false,
    "Basic cards must not use muddy 28px blur fog",
  );

  const cinematicCss = readFileSync(join(WEB_SRC, "cinematic.css"), "utf8");
  assert.ok(cinematicCss.includes('data-liquid-glass="refract"'));
  assert.ok(cinematicCss.includes("var(--lg-filter"));

  const uiTsx = readFileSync(join(WEB_SRC, "ui.tsx"), "utf8");
  const mainTsx = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");
  const studyTsx = readFileSync(join(WEB_SRC, "study.tsx"), "utf8");
  const authTsx = readFileSync(join(WEB_SRC, "auth-form.tsx"), "utf8");
  const workshopTsx = readFileSync(join(WEB_SRC, "workshop.tsx"), "utf8");

  for (const forbidden of [
    "POLYGLOT / STUDY SPACE",
    "01 / LEARNING PATH",
    "02 / RECALL",
    "03 / SHOWING UP",
    "START WHERE YOU ARE",
    "YOUR DAILY LANGUAGE SPACE",
    "STUDY SPACE",
  ]) {
    assert.equal(uiTsx.includes(forbidden), false);
    assert.equal(mainTsx.includes(forbidden), false);
    assert.equal(studyTsx.includes(forbidden), false);
    assert.equal(authTsx.includes(forbidden), false);
  }

  assert.ok(mainTsx.includes('href="#main-content"'));
  assert.ok(mainTsx.includes('id="main-content"'));
  assert.ok(mainTsx.includes("applyRouteSeo("));

  assert.ok(workshopTsx.includes('className="workshop-trilingual-details"'));
  assert.equal(workshopTsx.includes('className="workshop-trilingual-details" open'), false);
  assert.ok(workshopTsx.includes('data-testid="language-game-arena"'));
});

test("W6-REV-01: distractor randomization, -webkit-backdrop-filter order, native button tabs, zero raw checkmarks, and light-mode CSS guards", () => {
  const largePool = Array.from({ length: 16 }, (_, idx) => ({
    term: `term-${idx}`,
    meaning: `meaning-${idx}`,
    language: "en" as const,
  }));
  const signatures = new Set<string>();
  for (let i = 0; i < 12; i++) {
    const opts = buildDistractorOptions(largePool[0]!, largePool, 4);
    assert.equal(opts.length, 4);
    assert.ok(opts.some((o) => o.term === "term-0"));
    signatures.add(
      opts
        .map((o) => o.term)
        .filter((t) => t !== "term-0")
        .sort()
        .join(","),
    );
  }
  assert.ok(
    signatures.size > 1,
    "buildDistractorOptions should sample varied distractors from pool",
  );

  const cssFiles = [
    "cinematic.css",
    "exam-focus.css",
    "layout-repairs.css",
    "learning-tools.css",
    "media-controls.css",
    "room-captions.css",
    "style.css",
  ];
  const badOrderRe = /^\s*backdrop-filter:[^\r\n]+\r?\n\s*-webkit-backdrop-filter:/m;
  for (const file of cssFiles) {
    const css = readFileSync(join(WEB_SRC, file), "utf8");
    assert.equal(
      badOrderRe.test(css),
      false,
      `${file} must always put -webkit-backdrop-filter before backdrop-filter`,
    );
  }

  const layoutRepairs = readFileSync(join(WEB_SRC, "layout-repairs.css"), "utf8");
  assert.ok(layoutRepairs.includes("backdrop-filter: none !important;"));
  assert.ok(layoutRepairs.includes(':root[data-theme="light"] .timezone-rules-card'));

  const mediaCss = readFileSync(join(WEB_SRC, "media-controls.css"), "utf8");
  assert.ok(mediaCss.includes(':root[data-theme="light"] .ranking-table-wrap'));
  assert.ok(mediaCss.includes(':root[data-theme="light"] .practice-fairplay-notice.alert-cooldown'));

  const learningCss = readFileSync(join(WEB_SRC, "learning-tools.css"), "utf8");
  assert.ok(learningCss.includes(':root[data-theme="light"] .vault-hero-title'));
  assert.ok(learningCss.includes("article.card.mock-exam-card h2"));

  const authTsx = readFileSync(join(WEB_SRC, "auth-form.tsx"), "utf8");
  const adminTsx = readFileSync(join(WEB_SRC, "admin.tsx"), "utf8");
  assert.equal(authTsx.includes('role="tab"'), false);
  assert.equal(adminTsx.includes('role="tab"'), false);
  assert.ok(authTsx.includes("aria-pressed="));
  assert.ok(adminTsx.includes("aria-pressed="));

  const studyTsx = readFileSync(join(WEB_SRC, "study.tsx"), "utf8");
  const feedbackTsx = readFileSync(join(WEB_SRC, "work-feedback.tsx"), "utf8");
  assert.equal(studyTsx.includes("✓"), false);
  assert.equal(feedbackTsx.includes("✓"), false);

  const spatialTsx = readFileSync(join(WEB_SRC, "spatial-world.tsx"), "utf8");
  assert.equal(spatialTsx.includes("CỔNG THÀNH VIÊN POLYGLOT</h3>"), false);
  assert.ok(spatialTsx.includes("POLYGLOT MEMBER PORTAL"));

  const repoTs = readFileSync(join(process.cwd(), "apps", "community", "repository.ts"), "utf8");
  assert.ok(repoTs.includes("GREATEST(0, EXTRACT(EPOCH FROM (now() - q.created_at)))"));
});

test("W6-AGENTIC-01: index.html local woff2 font preloads, Agentic Browsing discovery metadata, and llms.txt/robots.txt route parity", () => {
  const indexHtml = readFileSync(join(WEB_DIR, "index.html"), "utf8");
  const llmsTxt = readFileSync(join(PUBLIC_DIR, "llms.txt"), "utf8");
  const robotsTxt = readFileSync(join(PUBLIC_DIR, "robots.txt"), "utf8");

  const preloadLinks = [...indexHtml.matchAll(/<link\b[^>]*\brel=["']preload["'][^>]*>/gi)].map(
    (m) => m[0]!,
  );
  const fontPreloads = preloadLinks.filter((tag) => /\bas=["']font["']/i.test(tag));
  assert.ok(fontPreloads.length >= 2, "index.html must preload primary local woff2 fonts");
  assert.ok(fontPreloads.length <= 4, "index.html should keep font preloads lean (<= 4)");

  for (const tag of fontPreloads) {
    const hrefMatch = tag.match(/\bhref=["']([^"']+)["']/i);
    assert.ok(hrefMatch, `Font preload tag missing href: ${tag}`);
    const href = hrefMatch[1]!;
    assert.ok(href.startsWith("/fonts/") && href.endsWith(".woff2"), `Font preload must be local /fonts/ .woff2: ${href}`);
    assert.equal(/^https?:\/\//i.test(href), false, `Font preload must not use external URL: ${href}`);
    assert.ok(/\btype=["']font\/woff2["']/i.test(tag), `Font preload missing type="font/woff2": ${tag}`);
    assert.ok(/\bcrossorigin\b/i.test(tag), `Font preload missing crossorigin attribute: ${tag}`);
    const diskPath = join(PUBLIC_DIR, href.replace(/^\//, ""));
    assert.ok(existsSync(diskPath), `Preloaded font file does not exist on disk: ${diskPath}`);
  }

  assert.ok(
    /<link\b[^>]*\brel=["']alternate["'][^>]*\btype=["']text\/plain["'][^>]*\bhref=["']\/llms\.txt["'][^>]*>/i.test(indexHtml),
    "index.html must advertise /llms.txt via <link rel=\"alternate\" type=\"text/plain\" href=\"/llms.txt\">",
  );
  assert.ok(
    /<link\b[^>]*\brel=["']alternate["'][^>]*\btype=["']text\/plain["'][^>]*\bhref=["']\/llms-full\.txt["'][^>]*>/i.test(indexHtml),
    "index.html must advertise /llms-full.txt via <link rel=\"alternate\" type=\"text/plain\" href=\"/llms-full.txt\">",
  );

  const ldMatch = indexHtml.match(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/i);
  assert.ok(ldMatch, "index.html must include JSON-LD script");
  const ldJson = JSON.parse(ldMatch[1]!) as { "@context": string; "@graph": Array<{ "@type": string }> };
  assert.equal(ldJson["@context"], "https://schema.org");
  assert.ok(Array.isArray(ldJson["@graph"]) && ldJson["@graph"].length >= 5);

  assert.ok(llmsTxt.startsWith("# Polyglot"), "llms.txt must start with # Polyglot H1");
  for (const requiredRoute of [
    "#courses",
    "#workshop",
    "#library",
    "#mock-exams",
    "#rankings",
    "#legal/privacy",
    "#legal/terms",
    "#legal/cookies",
    "#legal/credits",
    "/api/v1/courses",
    "/llms-full.txt",
    "/sitemap.xml",
  ]) {
    assert.ok(llmsTxt.includes(requiredRoute), `llms.txt missing required route or boundary: ${requiredRoute}`);
  }

  assert.ok(robotsTxt.includes("Allow: /llms.txt"), "robots.txt must explicitly allow /llms.txt");
  assert.ok(robotsTxt.includes("Allow: /llms-full.txt"), "robots.txt must explicitly allow /llms-full.txt");
  assert.ok(robotsTxt.includes("Disallow: /api/"), "robots.txt must disallow /api/");
  assert.ok(robotsTxt.includes("Disallow: /admin"), "robots.txt must disallow /admin");
});
