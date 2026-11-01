import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type {
  Lesson,
  Grade,
  SupplementalLessonPage,
} from "../../../../packages/contracts/index.js";
import { AppContext, type AppContextValue } from "../context.js";
import { GuidedWritingProgression } from "../guided-writing-progression.js";
import { PlacementSkillBreakdown } from "../assessment-result.js";
import { SupplementalLessonsSection } from "../course-curriculum.js";
import { SafeMarkdown } from "../safe-markdown.js";
import { toSafeSixDigitHex, hanziWriterColor } from "../handwriting-colors.js";
import { isExamContext, readSpeakingHistory } from "../speaking-history-policy.js";
import {
  SagittalVocalTractVisualizer,
  TonePitchContourVisualizer,
} from "../phonetic-visualizers.js";
import {
  toTraditionalChar,
  toSimplifiedChar,
  toTraditionalText,
  toSimplifiedText,
  formatWithScriptVariant,
  ChineseScriptVariantSwitch,
} from "../chinese-script-variants.js";
import { lookupHanziOrWord } from "../sino-vietnamese-dictionary.js";
import {
  getMnemonicAdvice,
  MistakeClinicDeck,
  type MistakeClinicItem,
} from "../work-feedback.js";
import { ENROLLMENT_FOCUS_CONFIG, type EnrollmentFocus } from "../enrollment-focus.js";

// Helper mock AppContext for testing components using useApp()
function createMockAppContext(overrides: Partial<AppContextValue> = {}): AppContextValue {
  return {
    locale: "vi",
    t: (key: string) => key,
    user: {
      id: "test-user-1",
      email: "learner@polyglot.local",
      displayName: "Test Learner",
      role: "learner",
      tier: "free",
    } as any,
    updateUser: () => {},
    go: () => {},
    refresh: () => {},
    revision: 1,
    ...overrides,
  };
}

// -----------------------------------------------------------------------------
// LUỒNG 1: Guided Writing 3 Bước & Contextual Polyphony (Chữ Đa Âm)
// -----------------------------------------------------------------------------
test("Luồng 1 (Guided Writing): loads targetCharacters with contextual polyphony and transitions across 3 steps", () => {
  const mockLesson: Lesson = {
    id: "lesson-zh-bank-01",
    courseId: "course-zh-business",
    audioLocale: "zh-CN",
    title: { vi: "Giao dịch tại Ngân hàng", en: "Banking Transactions" },
    text: "我去银行换钱。",
    vocabulary: [
      {
        term: "银行",
        pinyin: "yínháng",
        meaning: { vi: "ngân hàng", en: "bank" },
      },
      {
        term: "换钱",
        pinyin: "huànqián",
        meaning: { vi: "đổi tiền", en: "exchange money" },
      },
    ],
    targetCharacters: [
      {
        character: "行",
        pinyin: "háng",
        meaning: { vi: "hàng, tiệm, ngành nghề", en: "trade, profession, bank row" },
        wordContext: "银行",
        wordMeaning: { vi: "ngân hàng (tổ chức tài chính)", en: "commercial bank" },
        strokeCount: 6,
        metadataStatus: "polyphonic-resolved",
        sourceRevision: "2026-v2",
      },
      {
        character: "换",
        pinyin: "huàn",
        meaning: { vi: "đổi, thay đổi", en: "to exchange" },
        wordContext: "换钱",
        wordMeaning: { vi: "đổi ngoại tệ / tiền tệ", en: "exchange currency" },
        strokeCount: 12,
        metadataStatus: "single-reading",
        sourceRevision: "2026-v2",
      },
    ],
    keyWordsForWriting: [
      {
        term: "银行",
        pinyin: "yínháng",
        meaning: { vi: "ngân hàng", en: "bank" },
      },
      {
        term: "换钱",
        pinyin: "huànqián",
        meaning: { vi: "đổi tiền", en: "exchange currency" },
      },
    ],
    unit: {
      tasks: [],
    },
  } as unknown as Lesson;

  const mockTask = {
    id: "task-writing-01",
    model: "我去银行换钱，服务人员很热情。",
    prompt: { vi: "Viết đoạn văn ngắn về việc đi ngân hàng", en: "Write about visiting a bank" },
    minLength: 10,
    maxLength: 100,
  };

  // Render Step 1
  const htmlStep1 = renderToStaticMarkup(
    React.createElement(GuidedWritingProgression, {
      lesson: mockLesson,
      task: mockTask,
      explanation: "vi",
      language: "zh",
      locale: "vi",
      userId: "user-1",
      activeStep: 1,
      onStepChange: () => {},
    }),
  );

  assert.ok(htmlStep1.includes('role="tab"'), "must render ARIA tab role");
  assert.ok(htmlStep1.includes("1. Luyện Chữ / Từ"), "must render Step 1 tab label");
  assert.ok(htmlStep1.includes("2. Ghép Câu Mẫu"), "must render Step 2 tab label");
  assert.ok(htmlStep1.includes("3. Viết Đoạn Văn"), "must render Step 3 tab label");
  assert.ok(htmlStep1.includes('aria-selected="true"'), "active tab must have aria-selected=true");
  assert.ok(htmlStep1.includes("行"), "must display character 行");
  assert.ok(htmlStep1.includes("háng"), "must display contextual pinyin háng");
  assert.ok(htmlStep1.includes("银行"), "must display contextual word compound 银行");

  // Render Step 2
  const htmlStep2 = renderToStaticMarkup(
    React.createElement(GuidedWritingProgression, {
      lesson: mockLesson,
      task: mockTask,
      explanation: "vi",
      language: "zh",
      locale: "vi",
      userId: "user-1",
      activeStep: 2,
      onStepChange: () => {},
    }),
  );
  assert.ok(htmlStep2.includes("我去银行换钱"), "must display sentence model in Step 2");

  // Render Step 3
  const htmlStep3 = renderToStaticMarkup(
    React.createElement(GuidedWritingProgression, {
      lesson: mockLesson,
      task: mockTask,
      explanation: "vi",
      language: "zh",
      locale: "vi",
      userId: "user-1",
      activeStep: 3,
      onStepChange: () => {},
    }),
  );
  assert.ok(htmlStep3.includes("Bước 3"), "must display Step 3 progression");
});

// -----------------------------------------------------------------------------
// LUỒNG 2: Smart Topic Vault (~19.621 tài liệu) & Safe Markdown Sanitization
// -----------------------------------------------------------------------------
test("Luồng 2 (Smart Topic Vault): verifies SafeMarkdown defenses, table rendering and provenance banner", () => {
  const vaultDocument = `
[PROVENANCE: AI-SYNTHESIZED]

# Tổng quan Hệ thống Bán dẫn & Vi mạch AI

| Khái niệm | Định nghĩa kỹ thuật | Ứng dụng |
| :--- | :--- | :--- |
| NPU | Neural Processing Unit | Xử lý suy luận AI |

### Khuyến cáo:
- [Tài liệu chính thức](https://polyglot.local/research/semiconductor)
- <script>alert("Attack")</script>
- [Liên kết độc hại](javascript:alert(document.cookie))
`;

  const html = renderToStaticMarkup(
    React.createElement(SafeMarkdown, { content: vaultDocument }),
  );

  assert.ok(html.includes("safe-provenance-banner"), "must render safe provenance banner");
  assert.ok(html.includes("AI-SYNTHESIZED"), "must display AI synthesized badge");
  assert.ok(html.includes("<table"), "must render Markdown table");
  assert.ok(!html.includes("<script>"), "must completely escape script tag");
  assert.ok(!html.includes('href="javascript:'), "must neutralize javascript: URL");
  assert.ok(
    html.includes('href="https://polyglot.local/research/semiconductor"'),
    "must preserve safe https link",
  );
});

// -----------------------------------------------------------------------------
// LUỒNG 3: Placement 4 Kỹ Năng & Honest Skill Breakdown
// -----------------------------------------------------------------------------
test("Luồng 3 (Placement 4 Kỹ Năng): honest breakdown for skipped speaking and acoustic calibration notice", () => {
  const mockGrade: Grade = {
    score: 85,
    passed: true,
    skillBreakdown: {
      listening: { score: 88, status: "completed", assessedItems: 8 },
      reading: { score: 94, status: "completed", assessedItems: 12 },
      writing: {
        score: 76,
        status: "completed",
        assessedItems: 4,
        basis: "typed-structure",
        typing: { score: 80, status: "completed" },
        handwriting: { score: 72, status: "completed" },
      },
      speaking: {
        score: null,
        status: "skipped",
        assessedItems: 0,
        requiresHumanCalibration: true,
      },
    },
    recommendations: ["writing", "speaking"],
  } as unknown as Grade;

  const html = renderToStaticMarkup(
    React.createElement(PlacementSkillBreakdown, {
      result: mockGrade,
      locale: "vi",
    }),
  );

  assert.ok(html.includes("88%"), "listening score must display 88%");
  assert.ok(html.includes("94%"), "reading score must display 94%");
  assert.ok(html.includes("typed-structure"), "must display typed-structure basis");
  assert.ok(html.includes("Đã tạm bỏ qua"), "must display honest 'Đã tạm bỏ qua' for skipped speaking");
  assert.ok(!html.includes('class="skill-score-pill speaking">0%'), "speaking must NOT display 0%");
  assert.ok(html.includes("Điểm âm học nhận diện thử nghiệm"), "must display acoustic notice");
});

// -----------------------------------------------------------------------------
// LUỒNG 4: Course Supplements & Optional Separation
// -----------------------------------------------------------------------------
test("Luồng 4 (Course Supplements): renders supplemental section with count badge and marks units as optional", () => {
  const mockInitialPage: SupplementalLessonPage = {
    courseId: "course-en-01",
    items: [
      {
        id: "supp-unit-01",
        courseId: "course-en-01",
        title: { vi: "Phỏng vấn xin việc bằng Tiếng Anh", en: "Job Interview in English" },
        skill: "reading",
        level: 1,
        version: 1,
        sourceResourceId: "vault-res-01",
        position: 1,
        minutes: 15,
        optional: true,
        completed: true,
      },
    ],
    total: 14,
    page: 1,
    pageSize: 8,
    hasNextPage: true,
  };

  const mockContext = createMockAppContext();
  const html = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: mockContext },
      React.createElement(SupplementalLessonsSection, {
        courseId: "course-en-01",
        supplementalLessonCount: 14,
        initialData: mockInitialPage,
        accessAllowed: true,
        defaultOpen: true,
      }),
    ),
  );

  assert.ok(html.includes("Học liệu &amp; Bài học mở rộng"), "must render supplemental section header");
  assert.ok(html.includes("14"), "must display supplemental lesson count");
  assert.ok(html.includes("Tùy chọn"), "must display optional tag");
  assert.ok(html.includes("Đã hoàn thành"), "must display completed tag");
});

// -----------------------------------------------------------------------------
// LUỒNG 5: Mã màu #RRGGBB 6 Ký Tự An Toàn Cho HanziWriter (Chống 8-hex & rgba)
// -----------------------------------------------------------------------------
test("Luồng 5 (HanziWriter Color Safety): toSafeSixDigitHex strictly converts 8-hex, 4-hex, rgba to 6-digit #RRGGBB", () => {
  // 1. Strips alpha channel from 8-digit hex (#RRGGBBAA -> #RRGGBB)
  assert.equal(toSafeSixDigitHex("#38BDF8AA"), "#38BDF8");
  assert.equal(toSafeSixDigitHex("#F59E0B80"), "#F59E0B");
  assert.equal(toSafeSixDigitHex("#10b981ff"), "#10B981");
  assert.equal(toSafeSixDigitHex("#0f172a00"), "#0F172A");

  // 2. Expands 4-digit hex (#RGBA -> #RRGGBB)
  assert.equal(toSafeSixDigitHex("#3BF8"), "#33BBFF");
  assert.equal(toSafeSixDigitHex("#F00A"), "#FF0000");

  // 3. Normalizes 6-digit hex (#RRGGBB uppercase)
  assert.equal(toSafeSixDigitHex("#38bdf8"), "#38BDF8");
  assert.equal(toSafeSixDigitHex("#F59E0B"), "#F59E0B");

  // 4. Expands 3-digit hex (#RGB -> #RRGGBB)
  assert.equal(toSafeSixDigitHex("#38b"), "#3388BB");
  assert.equal(toSafeSixDigitHex("#fff"), "#FFFFFF");

  // 5. Converts rgb() and rgba() to 6-digit hex
  assert.equal(toSafeSixDigitHex("rgb(56, 189, 248)"), "#38BDF8");
  assert.equal(toSafeSixDigitHex("rgba(245, 158, 11, 0.8)"), "#F59E0B");
  assert.equal(toSafeSixDigitHex("rgba(16, 185, 129, 0.25)"), "#10B981");

  // 6. Handles out-of-range RGB clamping (clamped to 0..255)
  assert.equal(toSafeSixDigitHex("rgba(300, -10, 50, 0.5)"), "#FF0032");

  // 7. Fallback for null, empty, or invalid input
  assert.equal(toSafeSixDigitHex(null), "#0F172A");
  assert.equal(toSafeSixDigitHex(""), "#0F172A");
  assert.equal(toSafeSixDigitHex("invalid-color", "#FFFFFF"), "#FFFFFF");

  // 8. Strict invariant check: Must match 6-digit hex regex strictly
  const testCases = [
    "#38BDF8AA",
    "#F59E0B80",
    "#3BF8",
    "#abc",
    "rgb(10, 20, 30)",
    "rgba(100, 200, 250, 0.3)",
    "not-a-color",
  ];
  for (const c of testCases) {
    const safeHex = toSafeSixDigitHex(c);
    assert.match(
      safeHex,
      /^#[0-9A-F]{6}$/,
      `toSafeSixDigitHex('${c}') returned '${safeHex}', must strictly match /^#[0-9A-F]{6}$/`,
    );
  }

  // 9. hanziWriterColor utility behavior
  assert.equal(hanziWriterColor("#38BDF8AA"), "rgba(56, 189, 248, 0.66667)");
  assert.equal(hanziWriterColor("#38BDF8"), "#38BDF8");
});

// -----------------------------------------------------------------------------
// LUỒNG 6: Sơ đồ Khẩu hình, Thanh điệu & Chặn Speaking History Trong Chế Độ Thi
// -----------------------------------------------------------------------------
test("Luồng 6 (Speaking & Exam Guard): detects exam context, blocks history leak, and renders SVG vocal tract & tone grid", async () => {
  // 1. isExamContext detection
  const originalWindow = (globalThis as any).window;

  // In Node environment without window
  delete (globalThis as any).window;
  assert.equal(isExamContext(), false, "without window must return false");

  // Mock window in exam mode
  (globalThis as any).window = { location: { hash: "#exam-mode", pathname: "/" } };
  assert.equal(isExamContext(), true, "hash #exam-mode must be detected as exam context");

  (globalThis as any).window = { location: { hash: "#ranked", pathname: "/" } };
  assert.equal(isExamContext(), true, "hash #ranked must be detected as exam context");

  (globalThis as any).window = { location: { hash: "#mock-attempt-01", pathname: "/" } };
  assert.equal(isExamContext(), true, "hash #mock-attempt-01 must be detected as exam context");

  (globalThis as any).window = { location: { hash: "", pathname: "/courses/en-01/placement" } };
  assert.equal(isExamContext(), true, "pathname /placement must be detected as exam context");

  (globalThis as any).window = { location: { hash: "#study-regular", pathname: "/lessons/zh-01" } };
  assert.equal(isExamContext(), false, "normal study must return false");

  // Restore window state for policy test
  delete (globalThis as any).window;

  // 2. readSpeakingHistory behavior
  const apiCalls: string[] = [];
  const mockApi = async <T>(endpoint: string): Promise<T> => {
    apiCalls.push(endpoint);
    if (endpoint.endsWith("/learning-policy") || endpoint.endsWith("/matchmaking/policy")) {
      return { examActive: true } as T;
    }
    return [{ id: "fb-1", transcript: "Hello" }] as T;
  };

  // When policy says examActive = true -> MUST block history request
  const blockedRes = await readSpeakingHistory(mockApi, "/tutor/speaking/history?lessonId=test");
  assert.equal(blockedRes.blocked, true, "must block history during active exam policy");
  assert.deepEqual(blockedRes.items, [], "must return empty items on block");
  assert.ok(
    !apiCalls.includes("/tutor/speaking/history?lessonId=test"),
    "must NOT call history API when exam is active",
  );

  // When examActive = false -> loads history
  apiCalls.length = 0;
  const mockApiInactive = async <T>(endpoint: string): Promise<T> => {
    apiCalls.push(endpoint);
    if (endpoint.endsWith("/learning-policy") || endpoint.endsWith("/matchmaking/policy")) {
      return { examActive: false } as T;
    }
    return [{ id: "fb-1", transcript: "Hello world" }] as T;
  };
  const allowedRes = await readSpeakingHistory(mockApiInactive, "/tutor/speaking/history?lessonId=test");
  assert.equal(allowedRes.blocked, false, "must allow history when exam is inactive");
  assert.equal(allowedRes.items.length, 1);
  assert.ok(apiCalls.includes("/tutor/speaking/history?lessonId=test"));

  // Clean up global
  (globalThis as any).window = originalWindow;

  // 3. Render Sagittal Vocal Tract Visualizer
  const vocalSvg = renderToStaticMarkup(
    React.createElement(SagittalVocalTractVisualizer, {
      language: "zh",
      locale: "vi",
      initialPhonemeId: "zh_ch_sh_r",
    }),
  );
  assert.ok(vocalSvg.includes("<svg"), "must render SVG element");
  assert.ok(vocalSvg.includes("vocal-tract-svg"), "must render vocal-tract-svg class");
  assert.ok(vocalSvg.includes("sagittal-vocal-tract-card"), "must have component class");
  assert.ok(vocalSvg.includes("url(#cyanArrow)"), "must render airflow arrowhead marker");
  assert.ok(vocalSvg.includes("phoneme-selector-pills"), "must render phoneme selector tabs");

  // 4. Render Tone Pitch Contour Visualizer
  const toneSvg = renderToStaticMarkup(
    React.createElement(TonePitchContourVisualizer, {
      language: "zh",
      locale: "vi",
    }),
  );
  assert.ok(toneSvg.includes("tone-pitch-contour-card"), "must render tone card container");
  assert.ok(toneSvg.includes("tone-pitch-svg"), "must render tone-pitch-svg class");
  assert.ok(toneSvg.includes("5-level pitch grid"), "must render 5-level pitch grid");
  assert.ok(toneSvg.includes("五度标记法"), "must render 5-level pitch notation badge");
  assert.ok(toneSvg.includes("Thanh 1 (Âm Bình)"), "must render tone 1 label");
  assert.ok(toneSvg.includes("55"), "must render pitch 55");
});

// -----------------------------------------------------------------------------
// LUỒNG 7: Bộ Chuyển Đổi Giản Thể ↔ Phồn Thể & Chiết Tự Hán-Việt
// -----------------------------------------------------------------------------
test("Luồng 7 (Chinese Script & Morpheme Analysis): converts Simplified <-> Traditional and performs Sino-Vietnamese lookup", () => {
  // 1. Single character conversions
  assert.equal(toTraditionalChar("学"), "學");
  assert.equal(toTraditionalChar("习"), "習");
  assert.equal(toTraditionalChar("国"), "國");
  assert.equal(toTraditionalChar("电"), "電");
  assert.equal(toTraditionalChar("脑"), "腦");
  assert.equal(toTraditionalChar("机"), "機");
  assert.equal(toTraditionalChar("人"), "人", "unmodified if identical");

  assert.equal(toSimplifiedChar("學"), "学");
  assert.equal(toSimplifiedChar("習"), "习");
  assert.equal(toSimplifiedChar("國"), "国");
  assert.equal(toSimplifiedChar("電"), "电");
  assert.equal(toSimplifiedChar("腦"), "脑");

  // 2. Full text conversions
  const simText = "学习汉语与脑机接口";
  const tradText = "學習漢語與腦機接口";
  assert.equal(toTraditionalText(simText), tradText);
  assert.equal(toSimplifiedText(tradText), simText);

  // 3. formatWithScriptVariant
  assert.equal(formatWithScriptVariant("汉语", "simplified"), "汉语");
  assert.equal(formatWithScriptVariant("汉语", "traditional"), "漢語");
  assert.equal(formatWithScriptVariant("汉语", "both"), "汉语 (漢語)");

  // 4. Script Variant Switch component rendering
  const switchHtml = renderToStaticMarkup(
    React.createElement(ChineseScriptVariantSwitch, {
      locale: "zh",
    }),
  );
  assert.ok(switchHtml.includes("chinese-script-variant-switch"), "must render script variant container");
  assert.ok(switchHtml.includes("script-switch-pill-deck"), "must render script variant pill deck");
  assert.ok(switchHtml.includes("简体"), "must display 简体 option");
  assert.ok(switchHtml.includes("繁體"), "must display 繁體 option");

  // 5. Sino-Vietnamese dictionary single-char lookup
  const charRes = lookupHanziOrWord("学");
  assert.ok(charRes !== null, "lookup for '学' must return a result");
  assert.equal(charRes.chars[0]?.sinoVietnamese, "HỌC");
  assert.equal(charRes.chars[0]?.radical, "子");
  assert.equal(charRes.chars[0]?.totalStrokes, 8);
  assert.ok(charRes.chars[0]?.morphemeNote.vi.length > 0);

  // 6. Compound word lookup
  const wordRes = lookupHanziOrWord("学习");
  assert.ok(wordRes !== null, "lookup for '学习' must return a result");
  assert.equal(wordRes.sinoVietnamese, "HỌC TẬP");
  assert.equal(wordRes.chars.length, 2);
  assert.equal(wordRes.chars[0]?.char, "学");
  assert.equal(wordRes.chars[1]?.char, "习");

  // 7. Compound word '电脑' & character '脑'
  const techRes = lookupHanziOrWord("电脑");
  assert.ok(techRes !== null, "lookup for '电脑' must return a result");
  assert.ok(techRes.sinoVietnamese.includes("ĐIỆN NÃO"), "must include Sino-Vietnamese reading ĐIỆN NÃO");
  assert.equal(techRes.chars.length, 2);
  assert.equal(techRes.chars[0]?.char, "电");
  assert.equal(techRes.chars[1]?.char, "脑");

  const charRes2 = lookupHanziOrWord("脑");
  assert.ok(charRes2 !== null, "lookup for '脑' must return a result");
  assert.equal(charRes2.chars[0]?.sinoVietnamese, "NÃO");
  assert.equal(charRes2.chars[0]?.radical, "月");

  // 8. Safe null for non-Chinese queries
  assert.equal(lookupHanziOrWord("english-word"), null);
  assert.equal(lookupHanziOrWord("12345"), null);
});

// -----------------------------------------------------------------------------
// LUỒNG 8: Trạm Khắc Phục Điểm Yếu (Error Clinic) & Bộ Chọn Mục Tiêu Khóa Học
// -----------------------------------------------------------------------------
test("Luồng 8 (Error Clinic & Focus Selector): provides 4-step error progression, mnemonics, and enrollment focus config", () => {
  // 1. getMnemonicAdvice for different mistake types
  const mistakeZh: MistakeClinicItem = {
    code: "zh-negative-error",
    evidence: "他没是学生",
    replacement: "他不是学生",
    message: { vi: "Dùng sai trợ từ phủ định '没' thay vì '不' trước '是'." },
    practice: { vi: "Luyện đọc: 他不是学生。" },
    language: "zh",
    lessonTitle: "Giới thiệu bản thân",
  };
  const adviceZh = getMnemonicAdvice(mistakeZh, "vi");
  assert.ok(adviceZh.tip.length > 0, "must provide a mnemonic tip");
  assert.ok(adviceZh.sinoReading?.includes("BẤT THỊ"));

  const mistakeEn: MistakeClinicItem = {
    code: "be-verb",
    evidence: "He am a student",
    replacement: "He is a student",
    message: { vi: "Sai động từ to be với chủ ngữ số ít 'He'." },
    practice: { vi: "Luyện đọc: He is a student." },
    language: "en",
    lessonTitle: "Basic Introductions",
  };
  const adviceEn = getMnemonicAdvice(mistakeEn, "vi");
  assert.ok(adviceEn.tip.length > 0);
  assert.ok(adviceEn.tip.includes("He/She/It is"));

  // 2. Render MistakeClinicDeck wrapped in mock AppContext
  const mockContext = createMockAppContext();
  const clinicHtml = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: mockContext },
      React.createElement(MistakeClinicDeck, {
        issues: [mistakeZh],
        explanation: "vi",
      }),
    ),
  );
  assert.ok(clinicHtml.includes("mistake-clinic-list"), "must render clinic list container");
  assert.ok(clinicHtml.includes("clinic-error-card"), "must render error card");
  assert.ok(clinicHtml.includes("他没是学生"), "must display mistake evidence");
  assert.ok(clinicHtml.includes("他不是学生"), "must display standard correct target");
  assert.ok(clinicHtml.includes("clinic-retry-btn"), "must render retry action button");
  assert.ok(clinicHtml.includes("Luyện lại ngay câu này"), "must render retry button text in vi");

  // 3. Verify ENROLLMENT_FOCUS_CONFIG completeness
  const locales: Array<"vi" | "en" | "zh"> = ["vi", "en", "zh"];
  const expectedFocusIds: EnrollmentFocus[] = [
    "smart_auto",
    "communication",
    "academic",
    "exam",
    "workplace",
  ];

  for (const loc of locales) {
    const config = ENROLLMENT_FOCUS_CONFIG[loc];
    assert.ok(config, `config for locale ${loc} must exist`);
    assert.ok(config.title.length > 0, `title for locale ${loc} must not be empty`);
    assert.equal(
      config.options.length,
      5,
      `locale ${loc} must provide exactly 5 focus options`,
    );

    const optionIds = config.options.map((o) => o.id);
    assert.deepEqual(optionIds, expectedFocusIds, `option IDs mismatch for ${loc}`);

    for (const opt of config.options) {
      assert.ok(opt.icon.length > 0, `option ${opt.id} must have an icon`);
      assert.ok(opt.label.length > 0, `option ${opt.id} must have a label`);
      assert.ok(opt.sub.length > 0, `option ${opt.id} must have a sub-heading`);
      assert.ok(opt.desc.length > 0, `option ${opt.id} must have a description`);
    }
  }
});
