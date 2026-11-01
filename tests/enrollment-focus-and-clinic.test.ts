import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  getMnemonicAdvice,
  MistakeClinicDeck,
  FeedbackDetails,
  type MistakeClinicItem,
} from "../apps/web/src/work-feedback.js";
import {
  ENROLLMENT_FOCUS_CONFIG,
  type EnrollmentFocus,
} from "../apps/web/src/enrollment-focus.js";
import { AppContext, type AppContextValue } from "../apps/web/src/context.js";
import type { WorkFeedback } from "../packages/contracts/productive-work.js";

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
    activeCourseLanguage: "zh",
    ...overrides,
  };
}

test("ENROLLMENT_FOCUS_CONFIG provides 5 distinct focus options across VI, EN, and ZH", () => {
  const expectedFocusIds: EnrollmentFocus[] = [
    "smart_auto",
    "communication",
    "academic",
    "exam",
    "workplace",
  ];

  for (const loc of ["vi", "en", "zh"] as const) {
    const cfg = ENROLLMENT_FOCUS_CONFIG[loc];
    assert.ok(cfg, `Config for ${loc} exists`);
    assert.ok(cfg.title.length > 0, `Title exists for ${loc}`);
    assert.equal(cfg.options.length, 5, `Must have exactly 5 options for ${loc}`);

    const optionIds = cfg.options.map((o) => o.id);
    assert.deepEqual(optionIds, expectedFocusIds, `Option IDs match for ${loc}`);

    for (const opt of cfg.options) {
      assert.ok(opt.icon.length > 0, `Icon exists for ${opt.id}`);
      assert.ok(opt.label.length > 0, `Label exists for ${opt.id}`);
      assert.ok(opt.sub.length > 0, `Sub-label exists for ${opt.id}`);
      assert.ok(opt.desc.length > 0, `Description exists for ${opt.id}`);
    }
  }
});

test("getMnemonicAdvice generates pedagogical mnemonics for Chinese negative 是 vs 有", () => {
  const itemShi: MistakeClinicItem = {
    code: "grammar-negation",
    message: { vi: "Dùng sai trợ từ phủ định" },
    evidence: "我没是老师。",
    replacement: "不是",
    practice: { vi: "Luyện câu phủ định với 不是" },
  };

  const adviceShi = getMnemonicAdvice(itemShi, "vi");
  assert.ok(adviceShi.tip.includes("不是"), "Tip must mention 不是");
  assert.ok(adviceShi.tip.includes("没是"), "Tip must warn against 没是");

  const itemYou: MistakeClinicItem = {
    code: "grammar-negation",
    message: { vi: "Dùng sai phủ định của 有" },
    evidence: "我不有时间。",
    replacement: "没有",
    practice: { vi: "Luyện câu phủ định với 没有" },
  };

  const adviceYou = getMnemonicAdvice(itemYou, "vi");
  assert.ok(adviceYou.tip.includes("没有"), "Tip must mention 没有");
  assert.ok(adviceYou.tip.includes("不有"), "Tip must warn against 不有");
});

test("getMnemonicAdvice generates character etymology and Sino-Vietnamese reading for Hanzi", () => {
  const itemHanzi: MistakeClinicItem = {
    code: "character-choice",
    message: { vi: "Sai chữ Hán" },
    evidence: "我们斈习汉语。",
    replacement: "学习",
    practice: { vi: "Viết lại chữ 学" },
  };

  const advice = getMnemonicAdvice(itemHanzi, "vi");
  assert.ok(advice.tip.length > 0, "Mnemonic tip must exist");
  assert.ok(advice.sinoReading?.includes("HỌC") || advice.tip.includes("Bộ"), "Should contain Sino-Vietnamese or Radical note");
});

test("getMnemonicAdvice generates subject-verb agreement rules for English be-verbs", () => {
  const itemBe: MistakeClinicItem = {
    code: "be-verb",
    message: { vi: "Sai dạng to-be" },
    evidence: "He am a student.",
    replacement: "He is",
    practice: { vi: "Dùng 'is' với chủ ngữ số ít He" },
  };

  const advice = getMnemonicAdvice(itemBe, "vi");
  assert.ok(advice.tip.includes("I am"), "Must mention I am");
  assert.ok(advice.tip.includes("is"), "Must mention is");
  assert.ok(advice.tip.includes("are"), "Must mention are");
});

test("MistakeClinicDeck renders 4-step workflow: Mistake -> Standard -> Mnemonic -> 1-Tap Retry", () => {
  const mockIssues: MistakeClinicItem[] = [
    {
      code: "be-verb",
      message: { vi: "Sai chia động từ to-be", en: "Incorrect be-verb" },
      evidence: "You is very kind.",
      replacement: "You are",
      practice: { vi: "Gõ lại: You are very kind." },
      lessonId: "lesson-en-01",
      lessonTitle: "Bài 1: Giới thiệu",
    },
  ];

  const html = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: createMockAppContext() },
      React.createElement(MistakeClinicDeck, {
        issues: mockIssues,
        explanation: "vi",
      }),
    ),
  );

  // Checks 4 steps
  assert.ok(html.includes("clinic-error-card"), "Must render clinic error card");
  assert.ok(html.includes("You is very kind."), "Must display original mistake");
  assert.ok(html.includes("You are"), "Must display standard correction");
  assert.ok(html.includes("Mẹo nhớ nhanh"), "Must display mnemonic section");
  assert.ok(html.includes("1-Tap Retry"), "Must render 1-Tap retry button");
  assert.ok(html.includes("data-testid=\"clinic-issue-card-0\""), "Must have testid for issue card");
  assert.ok(html.includes("data-testid=\"clinic-retry-btn-0\""), "Must have testid for retry btn");
});

test("FeedbackDetails renders mistake-clinic-deck when issues exist", () => {
  const mockFeedback: WorkFeedback = {
    engine: "checks-v1",
    inputRevision: 1,
    textHash: "mock-hash",
    rubric: [],
    model: "I am happy.",
    observed: [{ code: "ok", message: { vi: "Đã diễn đạt được ý chính" } }],
    issues: [
      {
        code: "be-verb",
        message: { vi: "Động từ to-be chưa đúng", en: "Be verb issue" },
        evidence: "I is happy.",
        replacement: "I am",
        practice: { vi: "Gõ lại: I am happy." },
      },
    ],
    focus: [],
    createdAt: "2026-10-27T10:00:00Z",
  };

  const html = renderToStaticMarkup(
    React.createElement(
      AppContext.Provider,
      { value: createMockAppContext() },
      React.createElement(FeedbackDetails, {
        feedback: mockFeedback,
        explanation: "vi",
      }),
    ),
  );

  assert.ok(html.includes("data-testid=\"mistake-clinic-deck\""), "Must have mistake-clinic-deck testid");
  assert.ok(html.includes("Trạm Khắc Phục Lỗi Sai &amp; Mẹo Ghi Nhớ"), "Must display clinic title");
  assert.ok(html.includes("I is happy."), "Must display evidence");
  assert.ok(html.includes("I am"), "Must display replacement");
});
