import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftIcon as ArrowLeft } from "@phosphor-icons/react/dist/icons/ArrowLeft";
import { ArrowRightIcon as ArrowRight } from "@phosphor-icons/react/dist/icons/ArrowRight";
import { CheckIcon as Check } from "@phosphor-icons/react/dist/icons/Check";
import { ListBulletsIcon as ListBullets } from "@phosphor-icons/react/dist/icons/ListBullets";
import type { Locale } from "../../../packages/contracts/index.js";
import type {
  VaultResource,
  VaultResourceDetail,
} from "../../../packages/contracts/vault.js";
import {
  buildVaultMicroDrill,
  parseVaultDocumentBriefing,
  type VaultKeyTerm,
} from "../../../packages/contracts/vault-reader.js";
import type { MinedCard } from "../../../packages/contracts/sentence-mining.js";
import { saveMinedCardToSrs } from "./api.js";
import {
  ClickToMineText,
  MinedCardTray,
  removeMinedCard,
  saveMinedCards,
} from "./click-to-mine.js";
import { MemoSafeMarkdown } from "./safe-markdown.js";
import { stripLeadingDecorativeSymbols } from "./vault-display.js";

export type ReaderStudyStep = "read" | "recall" | "complete";

const NON_WORD_TOKEN_RE =
  /(?:[\\/]|\.(?:md|json|ts|tsx|js|mjs|cjs|css|html|txt|pdf|csv|yaml|yml)\b|\b(?:https?:|www\.|0\d_|\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2})?|TaiLieu|bookshelf|raw_mirror|00-index)\b|^hồ sơ học liệu$|^[0-9.,:%+\-–—=_*#<>|[\](){}\s]+$)/i;

export function isCleanStudyTerm(term: string): boolean {
  const trimmed = term.trim();
  if (trimmed.length < 2 || trimmed.length > 48) return false;
  if (NON_WORD_TOKEN_RE.test(trimmed)) return false;
  if (/^[a-z0-9]+_[a-z0-9_]+$/i.test(trimmed)) return false;
  if (!/[\p{L}]/u.test(trimmed)) return false;
  return true;
}

export function filterCleanStudyTerms(terms: readonly VaultKeyTerm[]): VaultKeyTerm[] {
  const seen = new Set<string>();
  const clean: VaultKeyTerm[] = [];
  for (const item of terms) {
    const normalized = item.term.trim();
    if (!isCleanStudyTerm(normalized)) continue;
    const key = normalized.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push({ ...item, term: normalized });
  }
  return clean;
}

const COPY: Record<
  Locale,
  {
    briefing: string;
    tldr: string;
    takeaways: string;
    toc: string;
    chunked: string;
    fullDoc: string;
    prev: string;
    next: string;
    markDone: string;
    doneBadge: string;
    mineHeader: string;
    savedSrs: string;
    guestSrsHint: string;
    microDrill: string;
    explainSection: string;
    stepRead: string;
    stepRecall: string;
    stepComplete: string;
    clickToMine: string;
    exitMine: string;
    toggleRail: string;
    notesLabel: string;
    notesPlaceholder: string;
    drillScore: (correct: number, total: number) => string;
    completeSummary: string;
    nextReadingLabel: string;
    openNextReading: string;
    railHeading: string;
    progressLabel: string;
    minedLabel: string;
    drillLabel: string;
    sectionCounter: (current: number, total: number) => string;
  }
> = {
  vi: {
    briefing: "Tóm tắt nhanh trước khi đọc",
    tldr: "Ý chính",
    takeaways: "Điểm cốt lõi",
    toc: "Mục lục nhanh",
    chunked: "Đọc từng đoạn",
    fullDoc: "Toàn văn",
    prev: "Trước",
    next: "Đoạn tiếp",
    markDone: "Hoàn thành",
    doneBadge: "Đã hoàn thành",
    mineHeader: "Lưu nhanh từ/cụm then chốt vào FSRS-5",
    savedSrs: "Đã lưu SRS",
    guestSrsHint: "Đăng nhập để lưu thẻ vào bộ ôn FSRS-5.",
    microDrill: "Luyện nhanh 3 phút",
    explainSection: "Hỏi gia sư đoạn này",
    stepRead: "1. Đọc & Khai thác",
    stepRecall: "2. Tự kiểm 3 phút",
    stepComplete: "3. Hoàn thành & Tiếp",
    clickToMine: "Chạm để khai thác câu",
    exitMine: "Quay lại chế độ đọc",
    toggleRail: "Ẩn/hiện thanh mục lục & công cụ",
    notesLabel: "Ghi chú tự học (lưu cục bộ)",
    notesPlaceholder: "Tóm tắt ý chính bằng lời của bạn hoặc ghi cấu trúc cần nhớ...",
    drillScore: (correct, total) => `Kết quả tự kiểm: ${correct}/${total} câu đúng`,
    completeSummary: "Tổng kết phiên đọc",
    nextReadingLabel: "Bài đọc đề xuất tiếp theo",
    openNextReading: "Mở bài đọc tiếp theo",
    railHeading: "Mục lục & Công cụ học",
    progressLabel: "Tiến độ đọc",
    minedLabel: "Từ đã lưu",
    drillLabel: "Tự kiểm",
    sectionCounter: (current, total) => `Phần ${current} / ${total}`,
  },
  en: {
    briefing: "Document Briefing",
    tldr: "TL;DR",
    takeaways: "Key takeaways",
    toc: "Outline",
    chunked: "Chunked",
    fullDoc: "Full doc",
    prev: "Prev",
    next: "Next",
    markDone: "Complete",
    doneBadge: "Completed",
    mineHeader: "Save key terms straight to FSRS-5 deck",
    savedSrs: "Saved to SRS",
    guestSrsHint: "Sign in to save terms to your FSRS-5 deck.",
    microDrill: "3-Min Micro-Drill",
    explainSection: "Ask Tutor this section",
    stepRead: "1. Read & Mine",
    stepRecall: "2. Active Recall",
    stepComplete: "3. Complete & Next",
    clickToMine: "Click-to-mine passage",
    exitMine: "Back to reader view",
    toggleRail: "Toggle outline & study rail",
    notesLabel: "Self-study recall notes (saved locally)",
    notesPlaceholder: "Summarize the passage in your own words or note structures to review...",
    drillScore: (correct, total) => `Recall check: ${correct}/${total} correct`,
    completeSummary: "Session summary",
    nextReadingLabel: "Next recommended reading",
    openNextReading: "Open next reading",
    railHeading: "Outline & Study Tools",
    progressLabel: "Progress",
    minedLabel: "Saved terms",
    drillLabel: "Recall",
    sectionCounter: (current, total) => `Part ${current} / ${total}`,
  },
  zh: {
    briefing: "阅读前速览摘要",
    tldr: "核心大意",
    takeaways: "重点收获",
    toc: "章节目录",
    chunked: "分段精读",
    fullDoc: "全文浏览",
    prev: "上一段",
    next: "下一段",
    markDone: "完成",
    doneBadge: "已完成",
    mineHeader: "一键将核心词句存入 FSRS-5 词卡",
    savedSrs: "已存词卡",
    guestSrsHint: "登录后可将词句保存至 FSRS-5 复习队列。",
    microDrill: "3分钟微测",
    explainSection: "针对此段问导师",
    stepRead: "1. 精读与采句",
    stepRecall: "2. 主动回忆微测",
    stepComplete: "3. 完成与下一篇",
    clickToMine: "点击采句模式",
    exitMine: "返回精读视图",
    toggleRail: "切换目录与工具侧栏",
    notesLabel: "自学回忆笔记（本地保存）",
    notesPlaceholder: "用自己的话复述重点或记下需要巩固的句型...",
    drillScore: (correct, total) => `自测结果：答对 ${correct}/${total} 题`,
    completeSummary: "本次精读小结",
    nextReadingLabel: "下一篇推荐精读",
    openNextReading: "打开下一篇",
    railHeading: "目录与学习工具",
    progressLabel: "阅读进度",
    minedLabel: "已存词条",
    drillLabel: "微测",
    sectionCounter: (current, total) => `第 ${current} / ${total} 段`,
  },
};

function readLocalNote(userId: string, resourceId: string): string {
  if (typeof localStorage === "undefined") return "";
  try {
    return localStorage.getItem(`polyglot.vault.note.${userId}.${resourceId}`) ?? "";
  } catch {
    return "";
  }
}

function writeLocalNote(userId: string, resourceId: string, value: string) {
  if (typeof localStorage === "undefined") return;
  try {
    if (!value.trim()) {
      localStorage.removeItem(`polyglot.vault.note.${userId}.${resourceId}`);
    } else {
      localStorage.setItem(`polyglot.vault.note.${userId}.${resourceId}`, value);
    }
  } catch {}
}

export function VaultActiveReader({
  detail,
  cleanMarkdown,
  locale,
  userId = "guest",
  initialSectionIndex = 0,
  minedCards = [],
  nextResource = null,
  nextResourceTitle,
  onOpenResource,
  onMinedCardsChange,
  onProgressChange,
  onProgressSnapshot,
  scrollContainerRef,
  onAskTutorSection,
  onCardSavedToSrs,
}: {
  detail: VaultResourceDetail;
  cleanMarkdown: string;
  locale: Locale;
  userId?: string;
  initialSectionIndex?: number;
  minedCards?: MinedCard[];
  nextResource?: VaultResource | null;
  nextResourceTitle?: string;
  onOpenResource?: (resource: VaultResource) => void;
  onMinedCardsChange?: (cards: MinedCard[]) => void;
  onProgressChange: (
    sectionIndex: number,
    totalSections: number,
    percent: number,
    completed: boolean,
  ) => void;
  onProgressSnapshot?: (
    percent: number,
    sectionIndex: number,
    totalSections: number,
  ) => void;
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
  onAskTutorSection: (sectionHeading: string, sectionPreview: string) => void;
  onCardSavedToSrs?: (term: string) => void;
}) {
  const c = COPY[locale];
  const readerRef = useRef<HTMLDivElement | null>(null);
  const readingScrollRef = useRef<HTMLDivElement | null>(null);
  const briefing = useMemo(
    () => parseVaultDocumentBriefing(cleanMarkdown, detail),
    [cleanMarkdown, detail],
  );
  const cleanKeyTerms = useMemo(
    () => filterCleanStudyTerms(briefing.keyTerms),
    [briefing.keyTerms],
  );
  const drill = useMemo(
    () => buildVaultMicroDrill({ ...briefing, keyTerms: cleanKeyTerms }, detail),
    [briefing, cleanKeyTerms, detail],
  );

  const totalSections = Math.max(1, briefing.sections.length);
  const [sectionIndex, setSectionIndex] = useState(() =>
    Math.min(totalSections - 1, Math.max(0, initialSectionIndex)),
  );
  const [activeStep, setActiveStep] = useState<ReaderStudyStep>("read");
  const [viewAll, setViewAll] = useState(() => totalSections <= 2);
  const [minePassageMode, setMinePassageMode] = useState(false);
  const [railOpen, setRailOpen] = useState(false);
  const [drillAnswers, setDrillAnswers] = useState<Record<number, number>>({});
  const [savingTerm, setSavingTerm] = useState<string | null>(null);
  const [savedTerms, setSavedTerms] = useState<Record<string, boolean>>({});
  const [srsNotice, setSrsNotice] = useState("");
  const [completedDoc, setCompletedDoc] = useState(false);
  const [reviewNote, setReviewNote] = useState(() => readLocalNote(userId, detail.id));

  useEffect(() => {
    setSectionIndex(Math.min(totalSections - 1, Math.max(0, initialSectionIndex)));
    setActiveStep("read");
    setViewAll(totalSections <= 2);
    setMinePassageMode(false);
    setRailOpen(false);
    setDrillAnswers({});
    setSavedTerms({});
    setSrsNotice("");
    setCompletedDoc(false);
    setReviewNote(readLocalNote(userId, detail.id));
  }, [detail.id, initialSectionIndex, totalSections, userId]);

  const activeSection = briefing.sections[sectionIndex] ?? briefing.sections[0]!;
  const progressPct = completedDoc
    ? 100
    : Math.min(100, Math.round(((sectionIndex + 1) / totalSections) * 100));
  const correctDrillCount = useMemo(
    () =>
      drill.reduce(
        (sum, item, idx) => sum + (drillAnswers[idx] === item.correctIndex ? 1 : 0),
        0,
      ),
    [drill, drillAnswers],
  );
  const savedTermCount = Object.keys(savedTerms).length + minedCards.length;

  useEffect(() => {
    onProgressSnapshot?.(progressPct, sectionIndex, totalSections);
  }, [onProgressSnapshot, progressPct, sectionIndex, totalSections]);

  const goToSection = useCallback(
    (nextIndex: number, forceComplete = false) => {
      const clamped = Math.min(totalSections - 1, Math.max(0, nextIndex));
      setSectionIndex(clamped);
      const done = forceComplete || clamped >= totalSections - 1;
      if (done) setCompletedDoc(true);
      const pct = done ? 100 : Math.min(99, Math.round(((clamped + 1) / totalSections) * 100));
      onProgressChange(clamped, totalSections, pct, done);
      const scrollEl =
        readingScrollRef.current ??
        scrollContainerRef?.current ??
        readerRef.current?.closest<HTMLElement>(".vault-reader-viewport") ??
        readerRef.current?.closest<HTMLElement>(".vault-reader-scroll-body");
      scrollEl?.scrollTo({ top: 0, behavior: "smooth" });
    },
    [onProgressChange, scrollContainerRef, totalSections],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeStep !== "read" || viewAll || totalSections <= 1) return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }
      if (e.key === "ArrowLeft" && sectionIndex > 0) {
        e.preventDefault();
        goToSection(sectionIndex - 1);
      } else if (e.key === "ArrowRight" && sectionIndex < totalSections - 1) {
        e.preventDefault();
        goToSection(sectionIndex + 1);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeStep, goToSection, sectionIndex, totalSections, viewAll]);

  const handleMineTerm = useCallback(
    async (term: string, contextSentence: string) => {
      if (savingTerm) return;
      setSavingTerm(term);
      setSrsNotice("");
      const lang: "en" | "zh" | "vi" =
        detail.language === "zh" ? "zh" : detail.language === "vi" ? "vi" : "en";
      try {
        await saveMinedCardToSrs({
          term,
          meaning: contextSentence || term,
          language: lang,
          contextSentence,
          sourceId: detail.id,
        });
        setSavedTerms((prev) => ({ ...prev, [term]: true }));
        onCardSavedToSrs?.(term);
      } catch {
        setSrsNotice(c.guestSrsHint);
      } finally {
        setSavingTerm(null);
      }
    },
    [c.guestSrsHint, detail.id, detail.language, onCardSavedToSrs, savingTerm],
  );

  const passageMarkdown = viewAll ? cleanMarkdown : activeSection.markdown;
  const readerLang: "en" | "zh" | "vi" =
    detail.language === "zh" ? "zh" : detail.language === "vi" ? "vi" : "en";

  const cleanTldr = useMemo(
    () => stripLeadingDecorativeSymbols(briefing.tldr),
    [briefing.tldr],
  );

  return (
    <div
      ref={readerRef}
      className={`vault-active-reader vault-reader-panel ${railOpen ? "has-rail" : "rail-collapsed"}`}
      data-testid="vault-active-reader"
    >
      <div className="vault-study-steps-bar">
        <div
          className="vault-study-steps"
          role="tablist"
          aria-label={c.briefing}
          data-testid="vault-study-steps"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeStep === "read"}
            className={`vault-step-tab ${activeStep === "read" ? "is-active" : ""}`}
            onClick={() => setActiveStep("read")}
            data-testid="vault-step-read"
          >
            <span>{c.stepRead}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeStep === "recall"}
            className={`vault-step-tab ${activeStep === "recall" ? "is-active" : ""}`}
            onClick={() => setActiveStep("recall")}
            data-testid="vault-micro-drill-toggle"
          >
            <span>{c.stepRecall}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeStep === "complete"}
            className={`vault-step-tab ${activeStep === "complete" ? "is-active" : ""}`}
            onClick={() => setActiveStep("complete")}
            data-testid="vault-step-complete"
          >
            <span>{c.stepComplete}</span>
          </button>
        </div>

        <div className="vault-study-view-controls">
          <button
            type="button"
            className={`vault-reader-pill-btn ${viewAll ? "is-active" : ""}`}
            aria-pressed={viewAll}
            onClick={() => {
              setActiveStep("read");
              setViewAll((v) => !v);
            }}
            data-testid="vault-toggle-full-doc"
          >
            <span>{viewAll ? c.chunked : c.fullDoc}</span>
          </button>
          <button
            type="button"
            className={`vault-reader-pill-btn ${minePassageMode ? "is-active" : ""}`}
            aria-pressed={minePassageMode}
            onClick={() => {
              setActiveStep("read");
              setMinePassageMode((v) => !v);
            }}
            data-testid="vault-toggle-mine-mode"
          >
            <span>{minePassageMode ? c.exitMine : c.clickToMine}</span>
          </button>
          <button
            type="button"
            className={`vault-reader-icon-btn vault-rail-toggle-btn ${railOpen ? "is-active" : ""}`}
            aria-pressed={railOpen}
            aria-expanded={railOpen}
            aria-controls={`vault-rail-${detail.id}`}
            aria-label={c.toggleRail}
            title={c.toggleRail}
            onClick={() => setRailOpen((v) => !v)}
            data-testid="vault-rail-toggle"
          >
            <ListBullets size={18} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={readingScrollRef}
        className="vault-reader-viewport"
        data-testid="vault-reader-viewport"
        data-lenis-prevent
      >
      <div className="vault-reader-grid">
        <div className="vault-reader-main">
          {activeStep === "read" && (
            <>
              {cleanTldr && (
                <details
                  className="vault-briefing-details"
                  data-testid="vault-briefing-header"
                >
                  <summary>{c.briefing}</summary>
                  <p className="vault-briefing-tldr">
                    <strong>{c.tldr}: </strong>
                    {cleanTldr}
                  </p>
                </details>
              )}

              {minePassageMode ? (
                <div className="markdown-reading-viewport vault-active-chunk vault-mine-workspace">
                  <ClickToMineText
                    text={passageMarkdown}
                    language={readerLang}
                    locale={locale}
                    userId={userId}
                    sourceTitle={detail.title}
                    onCardMined={(_card, nextQueue) => onMinedCardsChange?.(nextQueue)}
                  />
                  <MinedCardTray
                    cards={minedCards}
                    locale={locale}
                    onRemove={(id) => {
                      const next = removeMinedCard(minedCards, id);
                      saveMinedCards(userId, next);
                      onMinedCardsChange?.(next);
                    }}
                  />
                </div>
              ) : (
                <article className="markdown-reading-viewport vault-active-chunk">
                  <MemoSafeMarkdown content={passageMarkdown} locale={locale} />
                </article>
              )}
            </>
          )}

          {activeStep === "recall" && (
            <section
              className="card vault-recall-panel"
              data-testid="vault-micro-drill"
              aria-label={c.microDrill}
            >
              <div className="vault-recall-head">
                <div>
                  <h3>{c.microDrill}</h3>
                  <p className="muted">{c.drillScore(correctDrillCount, drill.length)}</p>
                </div>
                <button
                  type="button"
                  className="drawer-toolbar-btn"
                  onClick={() => onAskTutorSection(activeSection.heading, activeSection.preview)}
                  data-testid="vault-ask-tutor-section"
                >
                  <span>{c.explainSection}</span>
                </button>
              </div>

              <div className="vault-micro-drill-card">
                {drill.map((item, qIdx) => (
                  <div key={item.id} className="vault-drill-question">
                    <strong>
                      {qIdx + 1}. {item.prompt}
                    </strong>
                    <div className="vault-bridge-chips">
                      {item.options.map((opt, oIdx) => {
                        const picked = drillAnswers[qIdx];
                        const active = picked === oIdx;
                        const isCorrect = active && oIdx === item.correctIndex;
                        return (
                          <button
                            key={opt}
                            type="button"
                            className={`mini-pill ${active ? "active" : ""}`}
                            onClick={() => setDrillAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                          >
                            <span>{opt}</span>
                            {isCorrect ? <Check size={12} weight="bold" aria-hidden="true" /> : null}
                          </button>
                        );
                      })}
                    </div>
                    {drillAnswers[qIdx] !== undefined && (
                      <span className="muted vault-drill-explanation">{item.explanation}</span>
                    )}
                  </div>
                ))}
              </div>

              <div className="vault-recall-notes">
                <label htmlFor={`vault-note-${detail.id}`} className="vault-bridge-label">
                  <span>{c.notesLabel}</span>
                </label>
                <textarea
                  id={`vault-note-${detail.id}`}
                  rows={4}
                  value={reviewNote}
                  placeholder={c.notesPlaceholder}
                  onChange={(e) => {
                    const val = e.target.value;
                    setReviewNote(val);
                    writeLocalNote(userId, detail.id, val);
                  }}
                />
              </div>

              <div className="vault-chunk-stepper">
                <button
                  type="button"
                  className="drawer-toolbar-btn"
                  onClick={() => setActiveStep("read")}
                >
                  <ArrowLeft size={15} weight="bold" aria-hidden="true" />
                  <span>{c.stepRead}</span>
                </button>
                <button
                  type="button"
                  className="drawer-toolbar-btn primary"
                  onClick={() => setActiveStep("complete")}
                >
                  <span>{c.stepComplete}</span>
                  <ArrowRight size={15} weight="bold" aria-hidden="true" />
                </button>
              </div>
            </section>
          )}

          {activeStep === "complete" && (
            <section
              className="card vault-complete-panel"
              data-testid="vault-complete-panel"
              aria-label={c.completeSummary}
            >
              <h3>{c.completeSummary}</h3>
              <div className="vault-complete-metrics">
                <div className="vault-metric-box">
                  <span className="muted">{c.progressLabel}</span>
                  <strong>{progressPct}%</strong>
                </div>
                <div className="vault-metric-box">
                  <span className="muted">{c.minedLabel}</span>
                  <strong>{savedTermCount}</strong>
                </div>
                <div className="vault-metric-box">
                  <span className="muted">{c.drillLabel}</span>
                  <strong>
                    {correctDrillCount}/{drill.length}
                  </strong>
                </div>
              </div>

              <div className="vault-complete-cta-wrap">
                <button
                  type="button"
                  className="drawer-toolbar-btn primary vault-complete-primary-cta"
                  onClick={() => goToSection(totalSections - 1, true)}
                  data-testid="vault-mark-complete"
                >
                  {completedDoc ? <Check size={16} weight="bold" aria-hidden="true" /> : null}
                  <span>{completedDoc ? c.doneBadge : c.markDone}</span>
                </button>
              </div>

              {nextResource && onOpenResource && (
                <div className="vault-next-reading-card" data-testid="vault-next-reading">
                  <div className="vault-next-reading-meta">
                    <span className="muted">{c.nextReadingLabel}</span>
                    <strong>
                      {stripLeadingDecorativeSymbols(nextResourceTitle || nextResource.title)}
                    </strong>
                    <span className="badge">
                      {nextResource.level} · {nextResource.language.toUpperCase()}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="study-topic-btn"
                    onClick={() => onOpenResource(nextResource)}
                  >
                    <span>{c.openNextReading}</span>
                    <ArrowRight size={16} weight="bold" aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>
          )}
        </div>

        <aside
          id={`vault-rail-${detail.id}`}
          className={`vault-reader-rail ${railOpen ? "is-open" : "is-collapsed"}`}
          aria-label={c.railHeading}
          aria-hidden={!railOpen}
          hidden={!railOpen}
          data-testid="vault-study-bridges"
          data-rail-state={railOpen ? "open" : "collapsed"}
        >
          <div className="card vault-rail-card">
            <div className="vault-rail-card-head">
              <strong>
                {c.toc} ({sectionIndex + 1}/{totalSections})
              </strong>
            </div>
            <div className="vault-toc-list">
              {briefing.sections.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  className={`vault-toc-item ${sec.index === sectionIndex ? "is-active" : ""}`}
                  onClick={() => {
                    setActiveStep("read");
                    setViewAll(false);
                    goToSection(sec.index);
                    setRailOpen(false);
                  }}
                >
                    <span className="vault-toc-title">
                      {sec.index + 1}. {stripLeadingDecorativeSymbols(sec.heading)}
                    </span>
                    <span className="vault-toc-min">{sec.estimatedMinutes}m</span>
                  </button>
                ))}
              </div>
            </div>

            {briefing.keyTakeaways.length > 0 && (
              <div className="card vault-rail-card">
                <details className="vault-toc-details">
                  <summary>
                    <span>
                      {c.takeaways} ({briefing.keyTakeaways.length})
                    </span>
                  </summary>
                  <ul className="vault-takeaway-list">
                    {briefing.keyTakeaways.map((tk) => (
                      <li key={tk}>{stripLeadingDecorativeSymbols(tk)}</li>
                    ))}
                  </ul>
                </details>
              </div>
            )}

            <div className="card vault-rail-card vault-bridge-bar">
              {cleanKeyTerms.length > 0 && (
                <div className="vault-bridge-mine-row">
                  <span className="vault-bridge-label">
                    <span>{c.mineHeader}</span>
                  </span>
                  <div className="vault-bridge-chips">
                    {cleanKeyTerms.slice(0, 6).map((item) => {
                      const isSaved = Boolean(savedTerms[item.term]);
                      return (
                        <button
                          key={item.term}
                          type="button"
                          className={`mini-pill ${isSaved ? "active" : ""}`}
                          disabled={savingTerm === item.term}
                          onClick={() => void handleMineTerm(item.term, item.contextSentence)}
                          data-testid={`vault-mine-term-${item.term.slice(0, 20)}`}
                        >
                          {isSaved ? <Check size={12} weight="bold" aria-hidden="true" /> : null}
                          <span>{isSaved ? `${item.term} (${c.savedSrs})` : item.term}</span>
                        </button>
                      );
                    })}
                  </div>
                  {srsNotice && <span className="muted vault-srs-notice">{srsNotice}</span>}
                </div>
              )}

              <div className="vault-bridge-cta-row">
                <button
                  type="button"
                  className="drawer-toolbar-btn"
                  onClick={() => onAskTutorSection(activeSection.heading, activeSection.preview)}
                  data-testid="vault-ask-tutor-section"
                >
                  <span>{c.explainSection}</span>
                </button>
            </div>
          </div>
        </aside>
      </div>
      </div>

      {activeStep === "read" && (
        <nav
          className="vault-chunk-stepper vault-reader-sticky-nav vault-reader-docked-footer"
          aria-label={c.toc}
          data-testid="vault-reader-sticky-nav"
        >
          <button
            type="button"
            className="drawer-toolbar-btn"
            disabled={sectionIndex <= 0 || viewAll}
            onClick={() => goToSection(sectionIndex - 1)}
            aria-label={c.prev}
            title={c.prev}
            data-testid="vault-chunk-prev"
          >
            <ArrowLeft size={15} weight="bold" aria-hidden="true" />
            <span>{c.prev}</span>
          </button>

          <span className="vault-chunk-counter" data-testid="vault-chunk-counter">
            {c.sectionCounter(sectionIndex + 1, totalSections)}
          </span>

          <div className="vault-stepper-right">
            {sectionIndex < totalSections - 1 && !viewAll ? (
              <button
                type="button"
                className="drawer-toolbar-btn primary"
                onClick={() => goToSection(sectionIndex + 1)}
                aria-label={c.next}
                title={c.next}
                data-testid="vault-chunk-next"
              >
                <span>{c.next}</span>
                <ArrowRight size={15} weight="bold" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                className="drawer-toolbar-btn primary"
                onClick={() => {
                  goToSection(totalSections - 1, true);
                  setActiveStep("recall");
                }}
                data-testid="vault-mark-complete"
              >
                {completedDoc ? <Check size={15} weight="bold" aria-hidden="true" /> : null}
                <span>{completedDoc ? c.doneBadge : c.markDone}</span>
              </button>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
