import React, { useEffect, useId, useState } from "react";
import { useHanziDictionary } from "./use-hanzi-dictionary.js";
import {
  lookupHanziOrWord,
  type WordInspectionResult,
} from "./sino-vietnamese-dictionary.js";
import { formatWithScriptVariant, useChineseScriptVariant } from "./chinese-script-variants.js";
import { AppIcon } from "./app-icons.js";
import { AccessibleModal } from "./accessible-modal.js";
import { MorphemeKnowledgeGraph } from "./morpheme-knowledge-graph.js";

interface MorphemeInspectorModalProps {
  term: string;
  locale?: "vi" | "en" | "zh";
  secondaryLocale?: string;
  onClose: () => void;
  onPlayAudio?: (text: string) => void;
}

export function MorphemeInspectorModal({
  term,
  locale = "vi",
  secondaryLocale = "en",
  onClose,
  onPlayAudio,
}: MorphemeInspectorModalProps) {
  const [variant] = useChineseScriptVariant();
  const dictionary = useHanziDictionary(true);
  const [activeTerm, setActiveTerm] = useState(term);
  const [historyStack, setHistoryStack] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<"details" | "graph">("details");

  useEffect(() => {
    setActiveTerm(term);
    setHistoryStack([]);
    setViewMode("details");
  }, [term]);

  const handleDrillChar = (char: string) => {
    if (char && char !== activeTerm) {
      setHistoryStack((prev) => [...prev, activeTerm]);
      setActiveTerm(char);
    }
  };

  const handleBack = () => {
    setHistoryStack((prev) => {
      if (!prev.length) return prev;
      const nextStack = [...prev];
      const previousTerm = nextStack.pop();
      if (previousTerm) setActiveTerm(previousTerm);
      return nextStack;
    });
  };

  const titleId = useId();
  const data: WordInspectionResult | null = lookupHanziOrWord(activeTerm);

  if (!data || typeof document === "undefined") return null;

  const primaryExplanation = data.explanation[locale] || data.explanation.vi;
  const secondaryKey = (secondaryLocale === "zh" ? "zh" : secondaryLocale === "vi" ? "vi" : "en") as "vi" | "en" | "zh";
  const parallelExplanation = data.explanation[secondaryKey] || data.explanation.en;

  const displayTerm = formatWithScriptVariant(data.term, variant);

  return (
    <AccessibleModal
      open
      onClose={onClose}
      labelledBy={titleId}
      className="morpheme-inspector-backdrop"
      dialogClassName="morpheme-inspector-dialog"
      dataTestId="morpheme-inspector-modal"
    >
        {dictionary.status === "error" && (
          <div role="alert">
            {locale === "vi" ? "Chưa tải được từ điển mở rộng." : locale === "zh" ? "扩展词典加载失败。" : "The extended dictionary could not load."}
            <button type="button" onClick={dictionary.retry}>{locale === "vi" ? "Thử lại" : locale === "zh" ? "重试" : "Try again"}</button>
          </div>
        )}
        {/* Header Bar */}
        <div className="inspector-header">
          <div className="inspector-title-group">
            <h2 id={titleId} className="inspector-badge" style={{ margin: 0, fontSize: "inherit" }}>
              <span className="badge-icon">
                <AppIcon name="book-open" tone="cyan" size={15} />
              </span>
              <span>
                {locale === "vi"
                  ? "Phân tích Hán-Việt & Chiết tự"
                  : locale === "zh"
                    ? "汉字字源与汉越音解析"
                    : "Sino-Vietnamese & Morpheme Inspector"}
              </span>
            </h2>
            <span className="inspector-script-badge">
              {variant === "traditional" ? "繁體" : variant === "both" ? "简/繁" : "简体"}
            </span>
            <button
              type="button"
              onClick={() => setViewMode((m) => (m === "details" ? "graph" : "details"))}
              aria-pressed={viewMode === "graph"}
              style={{
                padding: "4px 10px",
                borderRadius: "999px",
                border: "1px solid var(--border)",
                background: viewMode === "graph" ? "rgba(96, 165, 250, 0.2)" : "transparent",
                color: "var(--ink)",
                fontSize: "0.78rem",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {locale === "zh" ? "图谱" : locale === "en" ? "Graph" : "Đồ thị"}
            </button>
          </div>
          <button
            type="button"
            className="inspector-close-btn"
            onClick={onClose}
            aria-label="Close"
          >
            <AppIcon name="close" size={16} />
          </button>
        </div>

        {/* Main Term Hero Display */}
        {viewMode === "graph" ? (
          <MorphemeKnowledgeGraph
            term={activeTerm}
            locale={locale}
            onPlayAudio={onPlayAudio}
          />
        ) : (
        <>
        {historyStack.length > 0 && (
          <div className="inspector-history-bar" style={{ marginBottom: "12px" }}>
            <button
              type="button"
              className="inspector-back-nav-btn"
              onClick={handleBack}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "4px 10px",
                borderRadius: "6px",
                fontSize: "0.85rem",
                fontWeight: 600,
                background: "rgba(56, 189, 248, 0.15)",
                color: "#38BDF8",
                border: "1px solid rgba(56, 189, 248, 0.35)",
                cursor: "pointer",
              }}
            >
              <span>←</span>
              <span>{locale === "vi" ? `Quay lại: ${historyStack[historyStack.length - 1]}` : locale === "zh" ? `返回: ${historyStack[historyStack.length - 1]}` : `Back to: ${historyStack[historyStack.length - 1]}`}</span>
            </button>
          </div>
        )}

        <div className="inspector-hero-card">
          <div className="hero-char-wrapper">
            <span className="hero-char-text target-text" lang="zh">
              {displayTerm}
            </span>
            {data.traditional !== data.term && variant !== "traditional" && (
              <span className="hero-trad-subscript">
                ({locale === "zh" ? "繁體" : (locale === "vi" ? "Phồn thể" : "Traditional")}: <strong>{data.traditional}</strong>)
              </span>
            )}
          </div>

          <div className="hero-meta-col">
            <div className="hero-pronunciation-row">
              <span className="hero-pinyin-tag">{data.pinyin}</span>
              {data.chars[0]?.ipa && (
                <span className="hero-ipa-tag">{data.chars[0].ipa}</span>
              )}
              {onPlayAudio && (
                <button
                  type="button"
                  className="hero-sound-btn"
                  title={locale === "zh" ? "试听标准发音" : (locale === "vi" ? "Nghe phát âm chuẩn" : "Listen to standard pronunciation")}
                  onClick={() => onPlayAudio(data.term)}
                  style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                >
                  <AppIcon name="volume" tone="cyan" size={15} />
                  <span>{locale === "zh" ? "发音" : (locale === "vi" ? "Phát âm" : "Audio")}</span>
                </button>
              )}
            </div>

            {/* Prominent Sino-Vietnamese reading */}
            <div className="hero-sino-badge-row">
              <span className="sino-label">
                {locale === "vi"
                  ? "ÂM HÁN-VIỆT:"
                  : locale === "zh"
                    ? "汉越读音 (Sino-Vietnamese):"
                    : "Sino-Vietnamese Reading:"}
              </span>
              <strong className="sino-value-pill">{data.sinoVietnamese}</strong>
            </div>

            <p className="hero-meaning-text">
              {data.meaning[locale] || data.meaning.vi}
            </p>
          </div>
        </div>

        {/* Morpheme & Radical Breakdown */}
        {data.chars.length > 0 && (
          <div className="inspector-radicals-section">
            <h4 className="inspector-section-heading">
              {locale === "vi"
                ? "Cấu trúc Bộ thủ & Chiết tự từng Hán tự"
                : locale === "zh"
                  ? "部首偏旁与字源拆解"
                  : "Radical & Morpheme Decomposition"}
            </h4>
            <div className="radicals-grid">
              {data.chars.map((charItem, index) => (
                <div key={index} className="radical-item-card">
                  <div className="radical-card-top">
                    <button
                      type="button"
                      className="radical-char-badge clickable"
                      onClick={() => handleDrillChar(charItem.char)}
                      title={locale === "vi" ? `Bấm để tra sâu chiết tự của chữ ${charItem.char}` : locale === "zh" ? `点击深入查阅 ${charItem.char} 的字源` : `Click to inspect character ${charItem.char}`}
                      style={{ cursor: "pointer" }}
                    >
                      {charItem.char}
                    </button>
                    <div className="radical-card-info">
                      <div className="radical-names-row">
                        <strong className="radical-sv-text">{charItem.sinoVietnamese}</strong>
                        <span className="radical-pinyin-text">· {charItem.pinyin}</span>
                      </div>
                      <div className="radical-meta-row">
                        <span className="radical-root-tag">
                          Bộ: <strong>{charItem.radical}</strong> ({charItem.radicalName})
                        </span>
                        {charItem.totalStrokes > 0 && (
                          <span className="radical-strokes-tag">
                            {charItem.totalStrokes} nét
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <p className="radical-etymology-desc">
                    {charItem.morphemeNote[locale] || charItem.morphemeNote.vi}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Dual Parallel Explanations (Q19: Song song hai bản giải thích) */}
        <div className="inspector-parallel-section">
          <h4 className="inspector-section-heading">
            {locale === "vi"
              ? "Bản giải thích song ngữ đồng bộ (Parallel Explanations)"
              : locale === "zh"
                ? "双语对照深度讲解 (Parallel Explanations)"
                : "Parallel Dual Explanations"}
          </h4>
          <div className="inspector-parallel-grid">
            <div className="parallel-column primary-col">
              <div className="col-header">
                <span className="col-tag primary-tag">
                  {locale === "vi" ? "Tiếng Việt" : locale === "zh" ? "中文" : "English"}
                </span>
                <span className="col-role">
                  {locale === "vi" ? "Bản giải thích chính" : locale === "zh" ? "主要讲解" : "Primary"}
                </span>
              </div>
              <p className="col-text">{primaryExplanation}</p>
            </div>

            <div className="parallel-column secondary-col">
              <div className="col-header">
                <span className="col-tag secondary-tag">
                  {secondaryLocale === "zh" ? "中文" : secondaryLocale === "vi" ? "Tiếng Việt" : "English"}
                </span>
                <span className="col-role">
                  {locale === "vi" ? "Bản đối chiếu song ngữ" : locale === "zh" ? "对照参考" : "Reference"}
                </span>
              </div>
              <p className="col-text">{parallelExplanation}</p>
            </div>
          </div>
        </div>

        {/* Example Sentence with Audio */}
        {data.example && (
          <div className="inspector-example-card">
            <div className="example-header">
              <span className="example-icon">
                <AppIcon name="lightbulb" tone="amber" size={15} />
              </span>
              <strong>
                {locale === "vi"
                  ? "Câu ví dụ thực tế"
                  : locale === "zh"
                    ? "经典应用例句"
                    : "Contextual Example"}
              </strong>
            </div>
            <p className="example-sentence target-text" lang="zh">
              {formatWithScriptVariant(data.example.sentence, variant)}
            </p>
            <p className="example-pinyin">{data.example.pinyin}</p>
            <p className="example-translation">
              {locale === "zh"
                ? (data.example.zh || data.example.en)
                : locale === "vi"
                  ? data.example.vi
                  : data.example.en}
            </p>
          </div>
        )}
        </>
        )}
    </AccessibleModal>
  );
}
