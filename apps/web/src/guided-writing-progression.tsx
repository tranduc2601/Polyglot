import React, { useState, useId } from "react";
import type { Lesson, Locale } from "../../../packages/contracts/index.js";
import { text } from "./i18n.js";
import { Handwriting } from "./handwriting.js";
import { toSafeSixDigitHex } from "./handwriting-colors.js";
export { toSafeSixDigitHex };
import {
  toTraditionalChar,
  ChineseScriptVariantSwitch,
  useChineseScriptVariant,
} from "./chinese-script-variants.js";
import { lookupHanziOrWord } from "./sino-vietnamese-dictionary.js";
import { useHanziDictionary } from "./use-hanzi-dictionary.js";
import { MorphemeInspectorModal } from "./morpheme-inspector-modal.js";
import { playDialogueSpeech } from "./dialogue-speech.js";
import { AppIcon } from "./app-icons.js";

interface IconProps {
  size?: number;
  color?: string;
  weight?: string;
  className?: string;
}

function SpeakerHigh({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M152,40V216a8,8,0,0,1-13.66,5.66L74.34,168H32a16,16,0,0,1-16-16V104A16,16,0,0,1,32,88H74.34l64-53.66A8,8,0,0,1,152,40Zm40.59,48.59a8,8,0,0,0-11.32,11.32,39.78,39.78,0,0,1,0,56.18,8,8,0,0,0,11.32,11.32,55.78,55.78,0,0,0,0-78.82Zm22.62-22.63a8,8,0,0,0-11.31,11.32,71.77,71.77,0,0,1,0,101.44,8,8,0,0,0,11.31,11.32,87.78,87.78,0,0,0,0-124.08Z" />
    </svg>
  );
}

function CaretLeft({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M165.66,202.34a8,8,0,0,1-11.32,0l-80-80a8,8,0,0,1,0-11.32l80-80a8,8,0,0,1,11.32,11.32L91.31,120l74.35,74.34A8,8,0,0,1,165.66,202.34Z" />
    </svg>
  );
}

function CaretRight({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M181.66,133.66l-80,80a8,8,0,0,1-11.32-11.32L164.69,128,90.34,53.66a8,8,0,0,1,11.32-11.32l80,80A8,8,0,0,1,181.66,133.66Z" />
    </svg>
  );
}

function ArrowRight({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z" />
    </svg>
  );
}

function CheckCircle({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm45.66,85.66-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z" />
    </svg>
  );
}

function PlusCircle({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm40,112H136v32a8,8,0,0,1-16,0V136H88a8,8,0,0,1,0-16h32V88a8,8,0,0,1,16,0v32h32a8,8,0,0,1,0,16Z" />
    </svg>
  );
}

function PencilLine({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H216a8,8,0,0,0,0-16H115.31l112-112A16,16,0,0,0,227.31,73.37ZM92.68,184l-44.68,0,0-44.68L144,43.31,188.69,88ZM171.31,39.99l22.63,22.63L184,72.63,161.37,50Z" />
    </svg>
  );
}

function Sparkle({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M213.85,125.46l-46.72-17.52L149.61,61.22a16,16,0,0,0-30.08,0L102,107.94,55.33,125.46a16,16,0,0,0,0,30.08l46.72,17.52,17.52,46.72a16,16,0,0,0,30.08,0l17.52-46.72,46.72-17.52a16,16,0,0,0,0-30.08Z" />
    </svg>
  );
}

export interface GuidedWritingProgressionProps {
  lesson: Lesson;
  task: {
    id: string;
    model: string;
    prompt: Record<string, string>;
    minLength: number;
    maxLength: number;
  };
  explanation: string;
  language: string;
  locale: Locale;
  userId: string;
  activeStep: 1 | 2 | 3;
  onStepChange: (step: 1 | 2 | 3) => void;
  onAdoptSentence?: (sentence: string) => void;
}

const copy = {
  vi: {
    stepperTitle: "Lộ trình 3 Bước Luyện Viết Tự Nhiên",
    step1Tab: "1. Luyện Chữ / Từ",
    step2Tab: "2. Ghép Câu Mẫu",
    step3Tab: "3. Viết Đoạn Văn",
    step1Title: "Bước 1: Luyện viết từng chữ / từ cốt lõi trong bài",
    step1Desc:
      "Luyện viết và ghi nhớ từng chữ Hán / từ vựng trọng tâm theo ô Mễ tự cách trước khi ghép câu.",
    step2Title: "Bước 2: Ghép cụm từ & câu mẫu ngắn",
    step2Desc:
      "Thực hành viết 1–2 câu ứng dụng sử dụng các chữ vừa luyện để làm quen với ngữ cảnh.",
    step3Title: "Bước 3: Viết đoạn văn ứng dụng & Nộp bài",
    step3Desc:
      "Tự tin diễn đạt ý tưởng hoàn chỉnh dựa trên các chữ và câu đã thành thạo.",
    charProgress: "Chữ",
    wordProgress: "Từ",
    prevChar: "Chữ trước",
    nextChar: "Chữ tiếp theo",
    prevWord: "Từ trước",
    nextWord: "Từ tiếp theo",
    listenPronunciation: "Nghe phát âm",
    adoptSentence: "Chèn câu này vào bài viết (Bước 3)",
    sentenceAdopted: "✓ Đã chèn vào bài viết!",
    practiceTypingSentence: "Luyện gõ câu mẫu này:",
    practiceTypingWord: "Gõ thử từ này:",
    typingCheckPlaceholder: "Gõ lại câu mẫu...",
    wordPlaceholder: "Gõ lại từ...",
    accuracy: "Độ chính xác",
    continueToStep2: "Hoàn thành luyện chữ · Sang Bước 2: Ghép câu",
    continueToStep3: "Tiến sang Bước 3: Viết bài hoàn chỉnh",
    backToStep1: "Quay lại Bước 1: Luyện chữ",
    backToStep2: "Quay lại Bước 2: Ghép câu",
    allChars: "Danh sách chữ trong bài:",
    wordContext: "Trong từ:",
    wordContextLabel: "Trong từ ghép:",
    singleCharMeaning: "Nghĩa đơn tự",
    strokes: "nét",
    polyphonyBadge: "Chữ đa âm",
    jumpToStep3: "Bỏ qua luyện chữ, viết luôn đoạn văn ➔",
    expandDrill: "Mở lại Bước 1: Luyện chữ / từ",
    expandSentence: "Mở lại Bước 2: Ghép câu mẫu",
    completed: "Đã luyện",
  },
  en: {
    stepperTitle: "3-Step Natural Writing Progression",
    step1Tab: "1. Micro-Drill",
    step2Tab: "2. Sentence Drill",
    step3Tab: "3. Full Writing",
    step1Title: "Step 1: Character / Word Micro-Drill",
    step1Desc:
      "Master individual Hanzi characters with Mi-grid or core vocabulary words one-by-one before writing full sentences.",
    step2Title: "Step 2: Guided Sentence Practice",
    step2Desc:
      "Practice forming 1–2 model sentences using the characters and words you just drilled.",
    step3Title: "Step 3: Full Paragraph Production & Review",
    step3Desc:
      "Apply what you have mastered into a complete written response.",
    charProgress: "Character",
    wordProgress: "Word",
    prevChar: "Previous character",
    nextChar: "Next character",
    prevWord: "Previous word",
    nextWord: "Next word",
    listenPronunciation: "Listen to pronunciation",
    adoptSentence: "Insert sentence into Step 3 draft",
    sentenceAdopted: "✓ Inserted into draft!",
    practiceTypingSentence: "Practice typing this sentence:",
    practiceTypingWord: "Practice typing this word:",
    typingCheckPlaceholder: "Type the model sentence here...",
    wordPlaceholder: "Type the word here...",
    accuracy: "Accuracy",
    continueToStep2: "Finish drill · Proceed to Step 2: Sentences",
    continueToStep3: "Proceed to Step 3: Full Writing",
    backToStep1: "Back to Step 1: Characters",
    backToStep2: "Back to Step 2: Sentences",
    allChars: "Characters in this lesson:",
    wordContext: "In word:",
    wordContextLabel: "In compound word:",
    singleCharMeaning: "Character gloss",
    strokes: "strokes",
    polyphonyBadge: "Polyphonic",
    jumpToStep3: "Skip to Step 3 full writing ➔",
    expandDrill: "Re-open Step 1: Character Drill",
    expandSentence: "Re-open Step 2: Sentence Drill",
    completed: "Drilled",
  },
  zh: {
    stepperTitle: "自然递进三步写作法",
    step1Tab: "1. 核心字词精练",
    step2Tab: "2. 短句仿写",
    step3Tab: "3. 完整成篇",
    step1Title: "第 1 步：本课核心字词精练",
    step1Desc:
      "在组织句子前，逐一掌握本课核心汉字米字格笔顺与重点词汇。",
    step2Title: "第 2 步：短句与例句仿写",
    step2Desc:
      "运用刚刚练习的核心字词，仿写 1–2 个核心句型。",
    step3Title: "第 3 步：段落应用与自主评估",
    step3Desc:
      "融会贯通所学字词句，完成完整写作并提交评估。",
    charProgress: "字",
    wordProgress: "词",
    prevChar: "上一个字",
    nextChar: "下一个字",
    prevWord: "上一个词",
    nextWord: "下一个词",
    listenPronunciation: "收听发音",
    adoptSentence: "插入此句到第 3 步草稿",
    sentenceAdopted: "✓ 已插入草稿！",
    practiceTypingSentence: "练习输入此句：",
    practiceTypingWord: "练习输入此词：",
    typingCheckPlaceholder: "在此输入例句...",
    wordPlaceholder: "在此输入词汇...",
    accuracy: "匹配度",
    continueToStep2: "完成字词练习 · 进入第 2 步：短句仿写",
    continueToStep3: "进入第 3 步：完整成篇",
    backToStep1: "返回第 1 步：字词精练",
    backToStep2: "返回第 2 步：短句仿写",
    allChars: "本课汉字：",
    wordContext: "所在词汇：",
    wordContextLabel: "所在词汇：",
    singleCharMeaning: "单字释义",
    strokes: "画",
    polyphonyBadge: "多音字",
    jumpToStep3: "跳过直接成篇 ➔",
    expandDrill: "重新打开第 1 步：字词精练",
    expandSentence: "重新打开第 2 步：短句仿写",
    completed: "已练",
  },
};

function playAudio(phrase: string, audioLocale: string) {
  playDialogueSpeech(phrase, audioLocale);
}

export function GuidedWritingProgression({
  lesson,
  task,
  explanation,
  language,
  locale,
  userId,
  activeStep,
  onStepChange,
  onAdoptSentence,
}: GuidedWritingProgressionProps) {
  const c = copy[locale] || copy.vi;
  const isZh = language === "zh" || lesson.audioLocale.startsWith("zh");
  useHanziDictionary(isZh);
  const [inspectingTerm, setInspectingTerm] = useState<string | null>(null);
  const [scriptVariant] = useChineseScriptVariant();

  // --- Step 1: Character / Word Extraction ---
  const [currentCharIdx, setCurrentCharIdx] = useState(0);
  const [completedDrills, setCompletedDrills] = useState<Set<string>>(new Set());

  // Chinese Hanzi extraction
  const hanziList: {
    drillKey: string;
    char: string;
    pinyin?: string;
    meaning: string;
    strokeCount?: number | null;
    wordContext?: string;
    wordMeaning?: string;
    term?: string;
  }[] = [];
  const seenHanzi = new Set<string>();

  // 1. Prioritize official backend targetCharacters if provided
  if (lesson.targetCharacters && lesson.targetCharacters.length > 0) {
    for (const tc of lesson.targetCharacters) {
      const pinyinVal = tc.pinyin ?? undefined;
      const drillKey = `${tc.character}:${pinyinVal ?? ""}`;
      if (!seenHanzi.has(drillKey)) {
        seenHanzi.add(drillKey);
        const charMeaning = text(tc.meaning, explanation) || tc.character;
        const wMeaning = text(tc.wordMeaning, explanation) || undefined;
        hanziList.push({
          drillKey,
          char: tc.character,
          pinyin: pinyinVal,
          meaning: charMeaning,
          strokeCount: tc.strokeCount,
          wordContext: tc.wordContext || undefined,
          wordMeaning: wMeaning,
          term: tc.wordContext || undefined,
        });
      }
    }
  }

  // 2. Vocabulary fallback/supplement
  if (lesson.vocabulary && Array.isArray(lesson.vocabulary)) {
    for (const v of lesson.vocabulary) {
      const chars = v.term.match(/\p{Script=Han}/gu) ?? [];
      const m = text(v.meaning, explanation) || v.term;
      for (const ch of chars) {
        const drillKey = `${ch}:${v.pinyin ?? ""}`;
        if (!seenHanzi.has(drillKey)) {
          seenHanzi.add(drillKey);
          hanziList.push({
            drillKey,
            char: ch,
            pinyin: v.pinyin,
            meaning: m,
            strokeCount: null,
            wordContext: v.term !== ch ? v.term : undefined,
            wordMeaning: v.term !== ch ? m : undefined,
            term: v.term,
          });
        }
      }
    }
  }

  // Augment from lesson text or task model if list is small
  const textMatches = (lesson.text + " " + (task.model || "")).match(/\p{Script=Han}/gu) ?? [];
  for (const ch of textMatches) {
    const drillKey = `${ch}:`;
    if (!seenHanzi.has(drillKey) && hanziList.length < 8) {
      seenHanzi.add(drillKey);
      hanziList.push({
        drillKey,
        char: ch,
        meaning: "",
        strokeCount: null,
      });
    }
  }

  // English / Latin words extraction
  const wordList: { word: string; meaning: string; phonetic?: string }[] = [];
  const seenWords = new Set<string>();

  // 1. Prioritize official backend keyWordsForWriting if provided
  if (lesson.keyWordsForWriting && lesson.keyWordsForWriting.length > 0) {
    for (const kw of lesson.keyWordsForWriting) {
      const w = kw.term.trim();
      if (w && !seenWords.has(w.toLowerCase())) {
        seenWords.add(w.toLowerCase());
        wordList.push({
          word: w,
          meaning: text(kw.meaning, explanation),
          phonetic: kw.pinyin,
        });
      }
    }
  }

  // 2. Vocabulary fallback/supplement
  if (lesson.vocabulary && Array.isArray(lesson.vocabulary)) {
    for (const v of lesson.vocabulary) {
      const w = v.term.trim();
      if (w && !seenWords.has(w.toLowerCase())) {
        seenWords.add(w.toLowerCase());
        wordList.push({
          word: w,
          meaning: text(v.meaning, explanation),
          phonetic: v.pinyin,
        });
      }
    }
  }

  if (wordList.length === 0) {
    const tokens = (task.model || lesson.text)
      .split(/\s+/)
      .map((w) => w.replace(/[^A-Za-z]/g, ""))
      .filter((w) => w.length >= 3);
    for (const t of tokens) {
      if (!seenWords.has(t.toLowerCase()) && wordList.length < 6) {
        seenWords.add(t.toLowerCase());
        wordList.push({ word: t, meaning: "" });
      }
    }
  }

  const drillTotal = isZh ? hanziList.length : wordList.length;
  const safeIdx = Math.min(currentCharIdx, Math.max(0, drillTotal - 1));
  const currentHanzi = hanziList[safeIdx];
  const currentWord = wordList[safeIdx];

  // --- Step 2: Sentence Extraction ---
  const [currentSentenceIdx, setCurrentSentenceIdx] = useState(0);
  const [sentenceInputs, setSentenceInputs] = useState<Record<number, string>>({});
  const [adoptedNotices, setAdoptedNotices] = useState<Record<number, boolean>>({});

  const sentenceList: { text: string; translation: string; pinyin?: string }[] = [];
  if (lesson.unit?.teachingPoints && Array.isArray(lesson.unit.teachingPoints)) {
    for (const tp of lesson.unit.teachingPoints) {
      if (tp.examples && Array.isArray(tp.examples)) {
        for (const eg of tp.examples) {
          if (eg.text && sentenceList.length < 3) {
            sentenceList.push({
              text: eg.text,
              translation: text(eg.translation, explanation),
              pinyin: eg.pinyin,
            });
          }
        }
      }
    }
  }

  if (sentenceList.length === 0) {
    const rawSentences = (task.model || lesson.text)
      .split(/[。！？.!?\n]/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 3);
    for (const s of rawSentences.slice(0, 2)) {
      sentenceList.push({ text: s, translation: "" });
    }
  }

  const safeSentenceIdx = Math.min(currentSentenceIdx, Math.max(0, sentenceList.length - 1));
  const activeSentence = sentenceList[safeSentenceIdx];

  // Interactive English Word Drill Input
  const [wordDrillInput, setWordDrillInput] = useState("");

  const inputId = useId();

  return (
    <div className="guided-writing-progression-wrapper">
      {/* 1. iOS Liquid Glass Stepper Bar */}
      <nav className="liquid-glass-stepper" aria-label={c.stepperTitle} role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeStep === 1}
          tabIndex={activeStep === 1 ? 0 : -1}
          className={`stepper-step-pill ${activeStep === 1 ? "active" : ""}`}
          style={{flexShrink:0,width:'max-content',maxWidth:'none'}}
          onClick={() => onStepChange(1)}
        >
          <span className="step-num">1</span>
          <span className="step-label">{c.step1Tab}</span>
          <span className="step-badge">{drillTotal}</span>
        </button>

        <div className="stepper-arrow" aria-hidden="true">
          <ArrowRight size={14} weight="bold" />
        </div>

        <button
          type="button"
          role="tab"
          aria-selected={activeStep === 2}
          tabIndex={activeStep === 2 ? 0 : -1}
          className={`stepper-step-pill ${activeStep === 2 ? "active" : ""}`}
          style={{flexShrink:0,width:'max-content',maxWidth:'none'}}
          onClick={() => onStepChange(2)}
        >
          <span className="step-num">2</span>
          <span className="step-label">{c.step2Tab}</span>
          <span className="step-badge">{sentenceList.length}</span>
        </button>

        <div className="stepper-arrow" aria-hidden="true">
          <ArrowRight size={14} weight="bold" />
        </div>

        <button
          type="button"
          role="tab"
          aria-selected={activeStep === 3}
          tabIndex={activeStep === 3 ? 0 : -1}
          className={`stepper-step-pill ${activeStep === 3 ? "active" : ""}`}
          style={{flexShrink:0,width:'max-content',maxWidth:'none'}}
          onClick={() => onStepChange(3)}
        >
          <span className="step-num">3</span>
          <span className="step-label">{c.step3Tab}</span>
          <span className="step-dot" />
        </button>
      </nav>

      {/* 2. Step 1: Character / Word Micro-Drill Container */}
      {activeStep === 1 && (
        <section
          role="tabpanel"
          className="step-progression-card active-step-panel"
          aria-label={c.step1Title}
        >
          <div className="step-panel-header">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
              <div className="step-badge-tag">
                <Sparkle size={13} weight="fill" color="#F59E0B" />
                <span>{c.step1Tab}</span>
              </div>
              {isZh && <ChineseScriptVariantSwitch locale={locale} />}
            </div>
            <h3 className="step-panel-title">{c.step1Title}</h3>
            <p className="step-panel-desc">{c.step1Desc}</p>
          </div>

          {drillTotal > 0 ? (
            <div className="micro-drill-container">
              {/* Carousel Chips Navigator */}
              <div className="drill-carousel-nav">
                <span className="drill-nav-label">
                  {isZh ? c.charProgress : c.wordProgress} {safeIdx + 1} / {drillTotal}:
                </span>
                <div className="drill-chips-track" role="tablist" aria-label={isZh ? c.charProgress : c.wordProgress}>
                  {isZh
                    ? hanziList.map((item, idx) => (
                        <button
                          type="button"
                          role="tab"
                          aria-selected={idx === safeIdx}
                          tabIndex={idx === safeIdx ? 0 : -1}
                          key={item.drillKey}
                          className={`drill-chip ${idx === safeIdx ? "active" : ""} ${
                            completedDrills.has(item.drillKey) ? "completed" : ""
                          }`}
                          onClick={() => setCurrentCharIdx(idx)}
                        >
                          <span className="chip-char">{item.char}</span>
                          {item.pinyin && (
                            <span className="chip-pinyin">{item.pinyin}</span>
                          )}
                          {completedDrills.has(item.drillKey) && (
                            <CheckCircle size={11} weight="fill" color="#10B981" />
                          )}
                        </button>
                      ))
                    : wordList.map((item, idx) => (
                        <button
                          type="button"
                          role="tab"
                          aria-selected={idx === safeIdx}
                          tabIndex={idx === safeIdx ? 0 : -1}
                          key={idx}
                          className={`drill-chip ${idx === safeIdx ? "active" : ""} ${
                            completedDrills.has(item.word) ? "completed" : ""
                          }`}
                          onClick={() => {
                            setCurrentCharIdx(idx);
                            setWordDrillInput("");
                          }}
                        >
                          <span>{item.word}</span>
                          {completedDrills.has(item.word) && (
                            <CheckCircle size={11} weight="fill" color="#10B981" />
                          )}
                        </button>
                      ))}
                </div>
              </div>

              {/* Chinese Micro-Drill View with Mễ tự cách (米字格) */}
              {isZh && currentHanzi && (
                <div className="hanzi-drill-deck">
                  <div className="hanzi-meta-banner" style={{flexWrap:'wrap'}}>
                    <div className="meta-left">
                      <span className="big-char-display">{currentHanzi.char}</span>
                      <div className="char-info">
                        <div className="char-badge-row">
                          {currentHanzi.pinyin && (
                            <span className="pinyin-tag">{currentHanzi.pinyin}</span>
                          )}
                          {toTraditionalChar(currentHanzi.char) !== currentHanzi.char && (
                            <span
                              className="traditional-char-tag"
                              title={locale === "zh" ? "繁体字形显示" : (locale === "vi" ? "Chữ Hán Phồn thể" : "Traditional Chinese character")}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                padding: "2px 8px",
                                borderRadius: "6px",
                                fontSize: "0.8rem",
                                fontWeight: 600,
                                background: "rgba(56, 189, 248, 0.12)",
                                color: "#38BDF8",
                                border: "1px solid rgba(56, 189, 248, 0.3)",
                              }}
                            >
                              繁: {toTraditionalChar(currentHanzi.char)}
                            </span>
                          )}
                          {lookupHanziOrWord(currentHanzi.char)?.sinoVietnamese && (
                            <button
                              type="button"
                              className="sino-vietnamese-tag clickable"
                              onClick={() => setInspectingTerm(currentHanzi.char)}
                              title={locale === "zh" ? "点击查看字源与汉越音解析" : (locale === "vi" ? "Bấm để tra cứu chiết tự & âm Hán-Việt" : "Click to inspect morpheme & Sino-Vietnamese reading")}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                padding: "2px 8px",
                                borderRadius: "6px",
                                fontSize: "0.8rem",
                                fontWeight: 600,
                                background: "rgba(245, 158, 11, 0.15)",
                                color: "#F59E0B",
                                border: "1px solid rgba(245, 158, 11, 0.35)",
                                cursor: "pointer",
                              }}
                            >
                              <span>{locale === "zh" ? "汉越音: " : (locale === "vi" ? "Hán-Việt: " : "Sino-Vietnamese: ")}{lookupHanziOrWord(currentHanzi.char)!.sinoVietnamese}</span>
                              <span aria-hidden="true" style={{ display: "inline-flex", alignItems: "center" }}>
                                <AppIcon name="search" size={12} tone="cyan" />
                              </span>
                            </button>
                          )}
                          {typeof currentHanzi.strokeCount === "number" &&
                            currentHanzi.strokeCount > 0 && (
                              <span className="stroke-count-tag">
                                {currentHanzi.strokeCount} {c.strokes}
                              </span>
                            )}
                          {hanziList.filter((h) => h.char === currentHanzi.char).length > 1 && (
                            <span className="polyphony-tag">
                              {c.polyphonyBadge}
                            </span>
                          )}
                        </div>

                        {currentHanzi.meaning && (
                          <div className="meaning-line single-meaning">
                            <span className="meaning-label">{c.singleCharMeaning}:</span>
                            <span className="meaning-content">{currentHanzi.meaning}</span>
                          </div>
                        )}

                        {currentHanzi.wordContext &&
                          currentHanzi.wordContext !== currentHanzi.char && (
                            <div className="meaning-line compound-meaning">
                              <span className="meaning-label">{c.wordContextLabel}</span>
                              <strong
                                className="compound-highlight clickable"
                                onClick={() => setInspectingTerm(currentHanzi.wordContext || null)}
                                style={{ cursor: "pointer", textDecoration: "underline dotted #38BDF8" }}
                                title={locale === "zh" ? "查词汇/字形解析" : (locale === "vi" ? "Tra cứu từ vựng / chiết tự" : "Lookup word / morpheme etymology")}
                              >
                                {currentHanzi.wordContext}
                              </strong>
                              {currentHanzi.wordMeaning && (
                                <span className="compound-gloss">
                                  ({currentHanzi.wordMeaning})
                                </span>
                              )}
                            </div>
                          )}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="sound-listen-btn"
                      style={{flexShrink:0,width:'max-content',maxWidth:'none'}}
                      title={c.listenPronunciation}
                      onClick={() =>
                        playAudio(
                          currentHanzi.wordContext || currentHanzi.char,
                          lesson.audioLocale,
                        )
                      }
                    >
                      <SpeakerHigh size={18} weight="bold" color="#38BDF8" />
                      <span>{c.listenPronunciation}</span>
                    </button>
                  </div>

                  {/* The actual Hanzi Mễ tự cách Canvas */}
                  <div className="hanzi-canvas-wrapper">
                    <Handwriting
                      key={`${lesson.id}:${task.id}:step1:${currentHanzi.drillKey}`}
                      character={currentHanzi.char}
                      userId={userId}
                      practiceScope={`${lesson.id}:${task.id}:step1:${safeIdx}:${currentHanzi.drillKey}`}
                      locale={locale}
                      onComplete={() => {
                        setCompletedDrills((prev) =>
                          new Set(prev).add(currentHanzi.drillKey),
                        );
                      }}
                    />
                  </div>
                </div>
              )}

              {/* English Word Micro-Drill View */}
              {!isZh && currentWord && (
                <div className="english-drill-deck">
                  <div className="word-card-highlight">
                    <div className="word-card-top" style={{flexWrap:'wrap'}}>
                      <h4 className="target-word-title">{currentWord.word}</h4>
                      <button
                        type="button"
                        className="sound-listen-btn"
                        style={{flexShrink:0,width:'max-content',maxWidth:'none'}}
                        title={c.listenPronunciation}
                        onClick={() =>
                          playAudio(currentWord.word, lesson.audioLocale)
                        }
                      >
                        <SpeakerHigh size={18} weight="bold" color="#38BDF8" />
                        <span>{c.listenPronunciation}</span>
                      </button>
                    </div>
                    {currentWord.meaning && (
                      <p className="target-word-meaning">{currentWord.meaning}</p>
                    )}

                    <div className="word-drill-input-row">
                      <label htmlFor={`word-drill-${inputId}`} className="sub-label">
                        {c.practiceTypingWord}
                      </label>
                      <div className="typing-validation-box">
                        <input
                          id={`word-drill-${inputId}`}
                          type="text"
                          value={wordDrillInput}
                          placeholder={c.wordPlaceholder}
                          onChange={(e) => {
                            setWordDrillInput(e.target.value);
                            if (
                              e.target.value.trim().toLowerCase() ===
                              currentWord.word.toLowerCase()
                            ) {
                              setCompletedDrills((prev) =>
                                new Set(prev).add(currentWord.word),
                              );
                            }
                          }}
                          className={
                            wordDrillInput.trim().toLowerCase() ===
                            currentWord.word.toLowerCase()
                              ? "input-match-success"
                              : ""
                          }
                        />
                        {wordDrillInput.trim().toLowerCase() ===
                          currentWord.word.toLowerCase() && (
                          <span className="success-badge">
                            <CheckCircle size={16} weight="fill" color="#10B981" />
                            <span>100%</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 1 Pagination & Progression Controls */}
              <div className="step-action-bar">
                <div className="stepper-nav-group">
                  <button
                    type="button"
                    className="step-nav-btn"
                    disabled={safeIdx <= 0}
                    onClick={() => {
                      setCurrentCharIdx((prev) => Math.max(0, prev - 1));
                      setWordDrillInput("");
                    }}
                  >
                    <CaretLeft size={16} weight="bold" />
                    <span>{isZh ? c.prevChar : c.prevWord}</span>
                  </button>

                  <button
                    type="button"
                    className="step-nav-btn"
                    disabled={safeIdx >= drillTotal - 1}
                    onClick={() => {
                      setCurrentCharIdx((prev) => Math.min(drillTotal - 1, prev + 1));
                      setWordDrillInput("");
                    }}
                  >
                    <span>{isZh ? c.nextChar : c.nextWord}</span>
                    <CaretRight size={16} weight="bold" />
                  </button>
                </div>

                <div className="stepper-next-group">
                  <button
                    type="button"
                    className="primary-flow-btn"
                    onClick={() => onStepChange(2)}
                  >
                    <span>{c.continueToStep2}</span>
                    <ArrowRight size={16} weight="bold" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <p className="empty-drill-notice">
              {c.jumpToStep3}
              <button
                type="button"
                className="pill-link-btn"
                onClick={() => onStepChange(3)}
              >
                {c.step3Tab}
              </button>
            </p>
          )}
        </section>
      )}

      {/* 3. Step 2: Guided Sentence Practice Container */}
      {activeStep === 2 && (
        <section
          role="tabpanel"
          className="step-progression-card active-step-panel"
          aria-label={c.step2Title}
        >
          <div className="step-panel-header">
            <div className="step-badge-tag sentence-tag">
              <PencilLine size={13} weight="fill" color="#38BDF8" />
              <span>{c.step2Tab}</span>
            </div>
            <h3 className="step-panel-title">{c.step2Title}</h3>
            <p className="step-panel-desc">{c.step2Desc}</p>
          </div>

          {sentenceList.length > 0 && activeSentence ? (
            <div className="sentence-drill-deck">
              {/* Sentence Carousel Selector */}
              {sentenceList.length > 1 && (
                <div className="sentence-tab-row" role="tablist" aria-label="Sentence list">
                  {sentenceList.map((_, idx) => (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={idx === safeSentenceIdx}
                      tabIndex={idx === safeSentenceIdx ? 0 : -1}
                      key={idx}
                      className={`sentence-tab-pill ${
                        idx === safeSentenceIdx ? "active" : ""
                      }`}
                      onClick={() => setCurrentSentenceIdx(idx)}
                    >
                      <span>{locale === "zh" ? `句子 ${idx + 1}` : (locale === "vi" ? `Câu ${idx + 1}` : `Sentence ${idx + 1}`)}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Model Sentence Display Card */}
              <div className="sentence-model-card">
                <div className="sentence-model-header" style={{flexWrap:'wrap'}}>
                  <div className="sentence-text-area">
                    <p className="model-sentence-text" lang={lesson.audioLocale}>
                      {activeSentence.text}
                    </p>
                    {activeSentence.pinyin && (
                      <span className="sentence-pinyin">{activeSentence.pinyin}</span>
                    )}
                    {activeSentence.translation && (
                      <p className="sentence-translation">
                        {activeSentence.translation}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    className="sound-listen-btn"
                    style={{flexShrink:0,width:'max-content',maxWidth:'none'}}
                    title={c.listenPronunciation}
                    onClick={() =>
                      playAudio(activeSentence.text, lesson.audioLocale)
                    }
                  >
                    <SpeakerHigh size={18} weight="bold" color="#38BDF8" />
                    <span>{c.listenPronunciation}</span>
                  </button>
                </div>

                {/* Sentence Interactive Typing Drill */}
                <div className="sentence-typing-drill">
                  <label
                    htmlFor={`sentence-typing-${inputId}`}
                    className="sub-label"
                  >
                    {c.practiceTypingSentence}
                  </label>
                  <textarea
                    id={`sentence-typing-${inputId}`}
                    rows={2}
                    value={sentenceInputs[safeSentenceIdx] || ""}
                    placeholder={c.typingCheckPlaceholder}
                    onChange={(e) =>
                      setSentenceInputs({
                        ...sentenceInputs,
                        [safeSentenceIdx]: e.target.value,
                      })
                    }
                    className="sentence-practice-textarea"
                  />
                </div>

                {/* Adopt Sentence to Step 3 Action */}
                <div className="sentence-adopt-action-row">
                  <button
                    type="button"
                    className="adopt-sentence-btn"
                    onClick={() => {
                      if (onAdoptSentence) {
                        onAdoptSentence(activeSentence.text);
                        setAdoptedNotices({
                          ...adoptedNotices,
                          [safeSentenceIdx]: true,
                        });
                        setTimeout(() => {
                          setAdoptedNotices((prev) => ({
                            ...prev,
                            [safeSentenceIdx]: false,
                          }));
                        }, 3000);
                      }
                    }}
                  >
                    <PlusCircle size={16} weight="bold" />
                    <span>
                      {adoptedNotices[safeSentenceIdx]
                        ? c.sentenceAdopted
                        : c.adoptSentence}
                    </span>
                  </button>
                </div>
              </div>

              {/* Step 2 Stepper Nav Controls */}
              <div className="step-action-bar">
                <button
                  type="button"
                  className="step-back-btn"
                  onClick={() => onStepChange(1)}
                >
                  <CaretLeft size={16} weight="bold" />
                  <span>{c.backToStep1}</span>
                </button>

                <button
                  type="button"
                  className="primary-flow-btn"
                  onClick={() => onStepChange(3)}
                >
                  <span>{c.continueToStep3}</span>
                  <ArrowRight size={16} weight="bold" />
                </button>
              </div>
            </div>
          ) : (
            <div className="step-action-bar">
              <button
                type="button"
                className="step-back-btn"
                onClick={() => onStepChange(1)}
              >
                <span>{c.backToStep1}</span>
              </button>
              <button
                type="button"
                className="primary-flow-btn"
                onClick={() => onStepChange(3)}
              >
                <span>{c.continueToStep3}</span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* 4. When Step 3 is Active: Compact Resume Chips for Step 1 & 2 */}
      {activeStep === 3 && (
        <div className="step3-preface-banner">
          <div className="step3-preface-content">
            <span className="step3-indicator-badge">
              <Sparkle size={13} weight="fill" color="#10B981" />
              <span>{c.step3Title}</span>
            </span>
            <p className="step3-hint">{c.step3Desc}</p>
          </div>
          <div className="step3-resume-actions">
            <button
              type="button"
              className="step-resume-pill"
              onClick={() => onStepChange(1)}
              title={c.expandDrill}
            >
              <span>{c.expandDrill}</span>
            </button>
            <button
              type="button"
              className="step-resume-pill"
              onClick={() => onStepChange(2)}
              title={c.expandSentence}
            >
              <span>{c.expandSentence}</span>
            </button>
          </div>
        </div>
      )}

      {inspectingTerm && (
        <MorphemeInspectorModal
          term={inspectingTerm}
          locale={locale}
          secondaryLocale={explanation || "en"}
          onClose={() => setInspectingTerm(null)}
        />
      )}
    </div>
  );
}
