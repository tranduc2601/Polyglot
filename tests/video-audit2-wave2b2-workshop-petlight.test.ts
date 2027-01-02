import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { test } from "node:test";
import { resolveDockRouteLabel } from "../apps/web/src/shell/dock-config.js";
import { buildRouteSeo } from "../apps/web/src/seo.js";
import { buildGlobalCommands } from "../packages/contracts/global-lookup.js";
import { openDatabase } from "../packages/runtime/database.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";

const SECRET = "wave2b2-test-secret-0123456789abcdef0123456789abcdef";
const ORIGIN = "http://localhost:5173";

function readText(path: string): string {
  return readFileSync(path, "utf8");
}

test("VID36-01: Vietnamese UI renames Xưởng viết to Luyện viết across Dock, Workshop, SEO, and Global Lookup while preserving en/zh parity", () => {
  const dockVi = resolveDockRouteLabel("workshop", "games", "vi", (k) => k);
  const dockEn = resolveDockRouteLabel("workshop", "games", "en", (k) => k);
  const dockZh = resolveDockRouteLabel("workshop", "games", "zh", (k) => k);
  assert.equal(dockVi, "Luyện viết");
  assert.equal(dockEn, "Workshop");
  assert.equal(dockZh, "书写工坊");

  const seoVi = buildRouteSeo("workshop", undefined, "vi");
  assert.equal(seoVi.title.includes("Xưởng"), false);
  assert.ok(seoVi.title.includes("Luyện viết"));
  assert.ok(buildRouteSeo("workshop", undefined, "en").title.includes("Hanzi Writing Studio"));
  assert.ok(buildRouteSeo("workshop", undefined, "zh").title.includes("汉字书写工坊"));

  const workshopTsx = readText("apps/web/src/workshop.tsx");
  assert.equal(workshopTsx.includes("Xưởng viết"), false);
  assert.equal(workshopTsx.includes("Xưởng đối chiếu"), false);

  const dockConfig = readText("apps/web/src/shell/dock-config.ts");
  assert.equal(dockConfig.includes("Xưởng viết"), false);

  const lookupVi = buildGlobalCommands("vi").find((item) => item.id === "cmd-workshop");
  assert.ok(lookupVi);
  assert.ok(lookupVi.label.includes("Luyện viết"));
  assert.equal(lookupVi.label.includes("Xưởng viết"), false);
});

test("VID36-02: Workshop removes trilingual outer square border, centers canvas actions, aligns Tải chữ input/button, and starts stroke practice on Hanzi click", () => {
  const workshopCss = readText("apps/web/src/workshop-route.css");
  const workshopTsx = readText("apps/web/src/workshop.tsx");
  const handwritingTsx = readText("apps/web/src/handwriting.tsx");

  assert.ok(workshopTsx.includes('className="workshop-trilingual-details"'));
  assert.match(
    workshopCss,
    /\.workshop-top-strip\s+\.workshop-trilingual-details[\s\S]*?border-bottom:\s*0\s*!important/,
  );
  assert.match(
    workshopCss,
    /\.workshop-trilingual-summary[\s\S]*?min-height:\s*(3[6-9]|4\d)px/,
  );

  assert.match(
    workshopCss,
    /\.workshop-page\s+\.hanzi-controls[\s\S]*?justify-content:\s*center\s*!important/,
  );
  assert.match(
    workshopCss,
    /\.workshop-page\s+\.hanzi-picker[\s\S]*?align-items:\s*flex-end\s*!important/,
  );
  assert.match(
    workshopCss,
    /\.workshop-page\s+\.hanzi-picker\s+input[\s\S]*?min-height:\s*(4[0-9])px\s*!important/,
  );
  assert.match(
    workshopCss,
    /\.workshop-page\s+\.hanzi-picker\s+button\[type="submit"\][\s\S]*?min-height:\s*(4[0-9])px\s*!important/,
  );

  assert.ok(
    handwritingTsx.includes("pendingAutoPracticeRef") || handwritingTsx.includes("autoPracticeToken"),
  );
  assert.ok(handwritingTsx.includes("runQuiz("));
});

test("VID36-03: Chinese lessons expose localized save-to-Luyện viết button backed by persisted deduplicated saved-hanzi store surfaced in #workshop", async () => {
  assert.ok(existsSync("apps/web/src/saved-hanzi.ts"), "apps/web/src/saved-hanzi.ts must exist");
  const savedHanziMod = await import("../apps/web/src/saved-hanzi.js");

  const extracted = savedHanziMod.extractHanziChars("你好, hello 世界! 你");
  assert.deepEqual(extracted, ["你", "好", "世", "界"]);

  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  const afterFirst = savedHanziMod.saveHanziFromTerm("u-1", "学习", mockStorage);
  assert.deepEqual(afterFirst, ["学", "习"]);
  const afterDup = savedHanziMod.saveHanziFromTerm("u-1", "学习汉字", mockStorage);
  assert.deepEqual(afterDup, ["汉", "字", "学", "习"]);
  assert.deepEqual(savedHanziMod.readSavedHanzi("u-1", mockStorage), ["汉", "字", "学", "习"]);
  assert.equal(savedHanziMod.isTermSavedInHanzi(afterDup, "学习"), true);

  const afterRemove = savedHanziMod.removeSavedHanzi("u-1", "学", mockStorage);
  assert.deepEqual(afterRemove, ["汉", "字", "习"]);
  assert.deepEqual(savedHanziMod.readSavedHanzi("u-1", mockStorage), ["汉", "字", "习"]);

  const lessonTsx = readText("apps/web/src/lesson.tsx");
  assert.ok(lessonTsx.includes("Lưu vào Luyện viết"));
  assert.ok(lessonTsx.includes("Save to Writing"));
  assert.ok(lessonTsx.includes("收藏到练字"));
  assert.ok(lessonTsx.includes("saveHanziFromTerm"));

  const workshopTsx = readText("apps/web/src/workshop.tsx");
  assert.ok(workshopTsx.includes("workshop-saved-hanzi-strip"));
  assert.ok(workshopTsx.includes("readSavedHanzi"));
  assert.ok(workshopTsx.includes("removeSavedHanzi"));

  const storageDoc = readText("docs/architecture/data/client-storage.md");
  assert.ok(storageDoc.includes("polyglot.hanzi-saved."));
});

test("CARRYOVER-03: #pet Cinematic 3D Light Mode defines high-contrast Light surfaces for roster switcher, food cards, and streak-shield pills without amber", () => {
  const petCss = readText("apps/web/src/pet-route.css");

  assert.match(
    petCss,
    /html:root\[data-presentation-mode="cinematic"\]\[data-theme="light"\][\s\S]*?\.pet-roster-chip[\s\S]*?background:\s*rgba\(255,\s*255,\s*255,\s*0\.9\d\)\s*!important/,
  );
  assert.match(
    petCss,
    /html:root\[data-presentation-mode="cinematic"\]\[data-theme="light"\][\s\S]*?\.pet-food-btn[\s\S]*?background:\s*rgba\(255,\s*255,\s*255,\s*0\.9\d\)\s*!important/,
  );
  assert.match(
    petCss,
    /html:root\[data-presentation-mode="cinematic"\]\[data-theme="light"\][\s\S]*?\.pet-streak-shield-row[\s\S]*?color:\s*#0f172a\s*!important/i,
  );
  assert.ok(petCss.includes('[data-species="dark_emperor_dragon"]'));
  assert.equal(/#f59e0b|#fbbf24|#d97706|rgba\(\s*245\s*,\s*158\s*,\s*11/i.test(petCss), false);
});

test("CARRYOVER-04: My Docs push-srs safely handles legacy JSONB rows with missing or null contextSentence without throwing HTTP 500", async () => {
  const runId = randomUUID().slice(0, 8);
  const idDb = await openDatabase({ name: `w2b2-id-${runId}` });
  const learnDb = await openDatabase({ name: `w2b2-learn-${runId}` });
  const identity = await createIdentityApp({ db: idDb, secret: SECRET });
  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const learning = await createLearningApp({ db: learnDb, secret: SECRET, services: { identity: identityUrl } });
  const learningUrl = await learning.listen({ port: 0, host: "127.0.0.1" });
  const gateway = createGatewayApp({
    services: { identity: identityUrl, learning: learningUrl },
    secret: SECRET,
    origin: ORIGIN,
  });

  try {
    const reg = await gateway.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      headers: { origin: ORIGIN },
      payload: {
        name: "Legacy Doc Tester",
        email: `legacy-${runId}@example.com`,
        password: "strong-test-password-123",
        dateOfBirth: "2000-01-01",
      },
    });
    assert.equal(reg.statusCode, 201, reg.body);
    const cookie = String(reg.headers["set-cookie"]).split(";")[0]!;
    const regJson = JSON.parse(reg.body) as { user?: { id?: string }; data?: { user?: { id?: string } } };
    const userId = regJson.user?.id ?? regJson.data?.user?.id;
    assert.ok(userId, reg.body);

    const docId = randomUUID();
    await learnDb.query(
      `INSERT INTO user_study_documents(
        id, user_id, title, source_format, source_filename, language,
        char_count, cleaned_text, sections, vocabulary, quiz_questions, writing_pack
      ) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11::jsonb,$12::jsonb)`,
      [
        docId,
        userId,
        "Legacy Row Doc",
        "txt",
        "legacy.txt",
        "zh",
        20,
        "你好世界",
        JSON.stringify([{ heading: "Section", body: "你好世界" }]),
        JSON.stringify([
          { term: "你好", pinyin: "ni3 hao3" },
          { term: "世界", contextSentence: null },
        ]),
        JSON.stringify([]),
        JSON.stringify({ summaryPrompt: "Write", translationPrompt: "Translate", keyTerms: ["你好"] }),
      ],
    );

    const push = await gateway.inject({
      method: "POST",
      url: `/api/v1/user-docs/${docId}/push-srs`,
      headers: { cookie, origin: ORIGIN },
      payload: {},
    });
    assert.equal(push.statusCode, 200, push.body);
    const body = JSON.parse(push.body) as { pushed?: number; data?: { pushed?: number } };
    assert.equal(body.pushed ?? body.data?.pushed, 2, push.body);
  } finally {
    await gateway.close();
    await learning.close();
    await identity.close();
    await learnDb.close();
    await idDb.close();
  }
});
