import React, { useEffect, useState } from "react";
import {
  evaluateGrammarDrill,
  type GrammarExample,
  type GrammarLanguage,
  type GrammarMicroDrill,
  type GrammarPoint,
} from "../../../packages/contracts/grammar.js";
import type { Locale } from "../../../packages/contracts/index.js";
import { getGrammarPoints, getLessonGrammar } from "./api.js";
import { AppIcon } from "./app-icons.js";
import { playDialogueSpeech } from "./dialogue-speech.js";
import { Badge } from "./ui.js";

function splitFormulaSlots(formula: string): string[] {
  return formula
    .split(/[+|]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function renderHighlightedExample(example: GrammarExample): React.ReactNode {
  const span = example.highlightSpan;
  if (!span || span[0] < 0 || span[1] <= span[0] || span[1] > example.target.length) {
    return example.target;
  }
  const before = example.target.slice(0, span[0]);
  const hit = example.target.slice(span[0], span[1]);
  const after = example.target.slice(span[1]);
  return (
    <>
      {before}
      <mark className="grammar-highlight-span">{hit}</mark>
      {after}
    </>
  );
}

export function GrammarQuickCheck({
  drills,
  locale,
}: {
  drills: readonly GrammarMicroDrill[];
  locale: Locale;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [results, setResults] = useState<
    Record<string, { passed: boolean; expected: string }>
  >({});

  const checkLabel =
    locale === "vi" ? "Kiểm tra" : locale === "zh" ? "检查" : "Check";
  const resetLabel =
    locale === "vi" ? "Làm lại" : locale === "zh" ? "重试" : "Retry";
  const passLabel =
    locale === "vi" ? "Chính xác!" : locale === "zh" ? "回答正确！" : "Correct!";
  const failLabel =
    locale === "vi" ? "Chưa đúng" : locale === "zh" ? "再试一次" : "Not quite";
  const inputPlaceholder =
    locale === "vi"
      ? "Nhập đáp án của bạn..."
      : locale === "zh"
        ? "输入你的答案..."
        : "Type your answer...";

  const handleSubmit = (drill: GrammarMicroDrill, value: string) => {
    const evalResult = evaluateGrammarDrill(drill, { text: value });
    setAnswers((prev) => ({ ...prev, [drill.id]: value }));
    setResults((prev) => ({
      ...prev,
      [drill.id]: {
        passed: evalResult.passed,
        expected: drill.answer,
      },
    }));
  };

  return (
    <div className="grammar-quick-check" data-testid="grammar-quick-check">
      <div className="grammar-section-label">
        <AppIcon name="zap" size={15} tone="cyan" />
        <strong>
          {locale === "vi"
            ? "Kiểm tra nhanh"
            : locale === "zh"
              ? "即时微练习"
              : "Quick Check"}
        </strong>
      </div>
      <div className="grammar-drills-list">
        {drills.map((drill, idx) => {
          const current = answers[drill.id] ?? "";
          const outcome = results[drill.id];
          const hasOptions = Array.isArray(drill.options) && drill.options.length >= 2;
          return (
            <div
              key={drill.id}
              className={`grammar-drill-item ${outcome ? (outcome.passed ? "is-pass" : "is-fail") : ""}`}
              data-testid={`grammar-drill-${drill.id}`}
            >
              <div className="grammar-drill-prompt">
                <span className="grammar-drill-index">{idx + 1}.</span>
                <span>{drill.prompt[locale]}</span>
              </div>
              <p className="grammar-drill-stem">{drill.stem}</p>
              {hasOptions ? (
                <div className="grammar-drill-options" role="group" aria-label={drill.prompt[locale]}>
                  {drill.options!.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      className={`grammar-option-btn ${current === opt ? "is-selected" : ""}`}
                      aria-pressed={current === opt}
                      onClick={() => handleSubmit(drill, opt)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : (
                <form
                  className="grammar-drill-input-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSubmit(drill, current);
                  }}
                >
                  <input
                    id={`grammar-drill-input-${drill.id}`}
                    name={`grammarDrill_${drill.id}`}
                    type="text"
                    value={current}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [drill.id]: e.target.value }))
                    }
                    placeholder={inputPlaceholder}
                    aria-label={drill.prompt[locale]}
                  />
                  <button type="submit" className="primary">
                    {checkLabel}
                  </button>
                </form>
              )}
              {outcome && (
                <div
                  className={`grammar-drill-feedback ${outcome.passed ? "is-pass" : "is-fail"}`}
                  role="status"
                >
                  <div className="grammar-drill-feedback-head">
                    <AppIcon
                      name={outcome.passed ? "check-circle" : "x-circle"}
                      size={15}
                      tone={outcome.passed ? "emerald" : "rose"}
                    />
                    <strong>{outcome.passed ? passLabel : `${failLabel}: ${outcome.expected}`}</strong>
                    {!outcome.passed && (
                      <button
                        type="button"
                        className="mini-pill"
                        onClick={() => {
                          setAnswers((prev) => ({ ...prev, [drill.id]: "" }));
                          setResults((prev) => {
                            const next = { ...prev };
                            delete next[drill.id];
                            return next;
                          });
                        }}
                      >
                        {resetLabel}
                      </button>
                    )}
                  </div>
                  <p>{drill.rationale[locale]}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function GrammarSpotlightCard({
  point,
  locale,
  isFallback = false,
  showBreakdown = false,
  onOpenHub,
  onOpenLesson,
}: {
  point: GrammarPoint;
  locale: Locale;
  isFallback?: boolean;
  showBreakdown?: boolean;
  onOpenHub?: (grammarId: string) => void;
  onOpenLesson?: (lessonId: string) => void;
}) {
  const slots = splitFormulaSlots(point.formula);
  const speakLang = point.language === "zh" ? "zh-CN" : point.language === "vi" ? "vi-VN" : "en-US";

  return (
    <article
      className="card grammar-spotlight-card"
      data-testid="grammar-spotlight-card"
      data-grammar-id={point.id}
    >
      <div className="grammar-spotlight-head">
        <div className="grammar-spotlight-badges">
          <Badge>{point.language.toUpperCase()}</Badge>
          <Badge>{point.level}</Badge>
          {isFallback && (
            <span className="grammar-foundation-tag">
              {locale === "vi"
                ? "Mẫu nền tảng"
                : locale === "zh"
                  ? "基础句型"
                  : "Foundation pattern"}
            </span>
          )}
        </div>
        {onOpenHub && (
          <button
            type="button"
            className="mini-pill"
            data-testid={`grammar-open-hub-${point.id}`}
            onClick={() => onOpenHub(point.id)}
          >
            <AppIcon name="external-link" size={13} />
            <span>
              {locale === "vi"
                ? "Mở kho Ngữ pháp"
                : locale === "zh"
                  ? "在语法中心查看"
                  : "Open in Grammar Hub"}
            </span>
          </button>
        )}
      </div>

      <h3 className="grammar-pattern-title">{point.pattern}</h3>

      <div className="grammar-formula-strip" data-testid="grammar-formula-strip">
        <span className="grammar-formula-label">
          {locale === "vi" ? "Công thức" : locale === "zh" ? "句型公式" : "Formula"}
        </span>
        <code className="grammar-formula-code">{point.formula}</code>
      </div>

      {showBreakdown && slots.length > 0 && (
        <div
          className="grammar-structure-breakdown"
          data-testid="grammar-structure-breakdown"
        >
          <span className="grammar-section-label">
            <AppIcon name="layers" size={14} tone="indigo" />
            <strong>
              {locale === "vi"
                ? "Cấu trúc thành phần"
                : locale === "zh"
                  ? "结构拆解"
                  : "Structure Breakdown"}
            </strong>
          </span>
          <div className="grammar-slot-chips">
            {slots.map((slot, idx) => (
              <React.Fragment key={`${slot}-${idx}`}>
                <span className="grammar-slot-chip">{slot}</span>
                {idx < slots.length - 1 && (
                  <span className="grammar-slot-joiner" aria-hidden="true">
                    +
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      <p className="grammar-explanation-text">{point.explanation[locale]}</p>

      {point.contrastiveNote && (
        <div className="grammar-contrastive-note">
          <AppIcon name="lightbulb" size={15} tone="cyan" />
          <span>{point.contrastiveNote[locale]}</span>
        </div>
      )}

      <div className="grammar-examples-block">
        <div className="grammar-section-label">
          <AppIcon name="book-open" size={14} tone="emerald" />
          <strong>
            {locale === "vi" ? "Ví dụ chuẩn" : locale === "zh" ? "标准例句" : "Examples"}
          </strong>
        </div>
        <div className="grammar-examples-list">
          {point.examples.map((ex, idx) => (
            <div key={idx} className="grammar-example-row">
              <div className="grammar-example-main">
                <p className="grammar-example-target">{renderHighlightedExample(ex)}</p>
                {(ex.pinyin || ex.ipa) && (
                  <small className="phonetic-annotation">{ex.pinyin ?? ex.ipa}</small>
                )}
                <span className="grammar-example-gloss">{ex.gloss[locale]}</span>
              </div>
              <button
                type="button"
                className="vocab-speak-btn"
                aria-label={`${locale === "vi" ? "Nghe ví dụ" : locale === "zh" ? "朗读例句" : "Listen"}: ${ex.target}`}
                onClick={() => playDialogueSpeech(ex.target, speakLang)}
              >
                <AppIcon name="volume" size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="grammar-mistakes-block" data-testid="grammar-mistakes-block">
        <div className="grammar-section-label">
          <AppIcon name="warning" size={14} tone="rose" />
          <strong>
            {locale === "vi"
              ? "Lỗi hay gặp (Sai vs Đúng)"
              : locale === "zh"
                ? "常见误区（错 vs 对）"
                : "Common Mistakes (Wrong vs Right)"}
          </strong>
        </div>
        <div className="grammar-mistakes-list">
          {point.commonMistakes.map((mistake, idx) => (
            <div key={idx} className="grammar-mistake-pair">
              <div className="grammar-mistake-row is-wrong">
                <span className="grammar-contrast-tag is-wrong" aria-hidden="true">
                  ✕
                </span>
                <span className="grammar-wrong-text">{mistake.wrong}</span>
              </div>
              <div className="grammar-mistake-row is-right">
                <span className="grammar-contrast-tag is-right" aria-hidden="true">
                  ✓
                </span>
                <span className="grammar-right-text">{mistake.right}</span>
              </div>
              <p className="grammar-mistake-why">{mistake.why[locale]}</p>
            </div>
          ))}
        </div>
      </div>

      <GrammarQuickCheck drills={point.microDrills} locale={locale} />

      {onOpenLesson && point.lessonIds.length > 0 && (
        <div className="grammar-linked-lessons">
          <span className="grammar-section-label">
            <AppIcon name="compass" size={14} tone="cyan" />
            <strong>
              {locale === "vi"
                ? "Bài học liên kết"
                : locale === "zh"
                  ? "关联课程"
                  : "Linked Lessons"}
            </strong>
          </span>
          <div className="grammar-lesson-links-row">
            {point.lessonIds.map((lid) => (
              <button
                key={lid}
                type="button"
                className="secondary-btn"
                data-testid={`grammar-open-lesson-${lid}`}
                onClick={() => onOpenLesson(lid)}
              >
                <AppIcon name="play" size={14} />
                <span>
                  {locale === "vi"
                    ? `Mở bài học (${lid})`
                    : locale === "zh"
                      ? `打开课程 (${lid})`
                      : `Open linked lesson (${lid})`}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

export function GrammarSpotlight({
  lessonId,
  language,
  locale,
  onOpenHub,
}: {
  lessonId: string;
  language: GrammarLanguage;
  locale: Locale;
  onOpenHub?: (grammarId?: string) => void;
}) {
  const [points, setPoints] = useState<GrammarPoint[]>([]);
  const [isFallback, setIsFallback] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setIsFallback(false);
    getLessonGrammar(lessonId, controller.signal)
      .then(async (res) => {
        if (controller.signal.aborted) return;
        if (Array.isArray(res.items) && res.items.length > 0) {
          setPoints(res.items);
          setIsFallback(false);
          return;
        }
        const fallbackRes = await getGrammarPoints(
          { language: language === "zh" ? "zh" : "en" },
          controller.signal,
        );
        if (controller.signal.aborted) return;
        setPoints(fallbackRes.items.slice(0, 1));
        setIsFallback(true);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Failed to load grammar");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [lessonId, language]);

  return (
    <section
      id="lesson-grammar-spotlight"
      data-lesson-section
      data-testid="lesson-grammar-spotlight"
      tabIndex={-1}
      className="grammar-spotlight-section"
    >
      <div className="grammar-spotlight-section-head">
        <h2>
          {locale === "vi"
            ? "Trọng tâm Ngữ pháp"
            : locale === "zh"
              ? "语法聚焦"
              : "Grammar Spotlight"}
        </h2>
        {onOpenHub && (
          <button
            type="button"
            className="mini-pill"
            onClick={() => onOpenHub()}
          >
            {locale === "vi"
              ? "Xem tất cả 36 mẫu"
              : locale === "zh"
                ? "查看全部语法"
                : "Browse Grammar Hub"}
          </button>
        )}
      </div>
      {loading && (
        <p className="muted" role="status">
          {locale === "vi" ? "Đang tải ngữ pháp..." : locale === "zh" ? "正在加载语法..." : "Loading grammar..."}
        </p>
      )}
      {!loading && error && (
        <p className="muted" role="alert">
          {error}
        </p>
      )}
      {!loading &&
        !error &&
        points.map((point) => (
          <GrammarSpotlightCard
            key={point.id}
            point={point}
            locale={locale}
            isFallback={isFallback}
            showBreakdown
            onOpenHub={onOpenHub ? (gid) => onOpenHub(gid) : undefined}
          />
        ))}
    </section>
  );
}
