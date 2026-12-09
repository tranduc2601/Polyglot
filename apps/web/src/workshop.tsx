import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { api, useData } from "./api.js";
import { useApp } from "./context.js";
import { PageHeader, Alert, Badge } from "./ui.js";
import type { Lesson, Locale } from "../../../packages/contracts/index.js";
import type { StudyPlan } from "../../../packages/contracts/study-plan.js";
import { text } from "./i18n.js";
import { ChineseInput } from "./chinese-input.js";
import { Handwriting } from "./handwriting.js";
import { AudioSample } from "./audio-sample.js";
import { strokeDataUrl } from "../../../packages/contracts/handwriting.js";
import { isWritingPractice } from "../../../packages/contracts/productive-work.js";
import { FreehandPad } from "./freehand-pad.js";
import { writingCopy } from "./writing-copy.js";
import { TrilingualStudio } from "./trilingual-studio.js";
import { ShadowingStudio } from "./shadowing-studio.js";
import { DictationStudio } from "./dictation-studio.js";
import { MorphemeKnowledgeGraph } from "./morpheme-knowledge-graph.js";
import { RoleplayStudio } from "./roleplay-studio.js";
import { VoiceProfilePicker } from "./voice-profile-picker.js";
import { AppIcon } from "./app-icons.js";
import {
  buildDistractorOptions,
  comboMultiplier,
  computeArenaGrade,
  difficultyConfig,
  mergeArenaWords,
  normalizeArenaInput,
  readArenaProgress,
  scoreArenaAction,
  selectArenaDeck,
  updateWordMastery,
  writeArenaProgress,
  type ArenaWord,
  type GameDifficulty,
  type GameMode,
} from "./game-engine.js";

type Preferences = {
  mode: "typing" | "drawing" | "both";
  language: "en" | "zh";
  latin: string;
};
const workshopKey = (user: string, kind: string, target = "") =>
  `polyglot.workshop.${JSON.stringify([user, kind, target])}`;
const HANZI_QUICK_CUE: Record<string, Record<Locale, string>> = {
  人: { vi: "rén · con người", en: "rén · person", zh: "rén · 人，人类" },
  口: { vi: "kǒu · cái miệng", en: "kǒu · mouth", zh: "kǒu · 口，嘴巴" },
  日: { vi: "rì · mặt trời / ngày", en: "rì · sun / day", zh: "rì · 太阳，日期" },
  一: { vi: "yī · số một", en: "yī · one", zh: "yī · 数字一" },
  中: { vi: "zhōng · ở giữa / Trung", en: "zhōng · center / middle", zh: "zhōng · 中间" },
  你: { vi: "nǐ · bạn", en: "nǐ · you", zh: "nǐ · 你" },
  好: { vi: "hǎo · tốt / khỏe", en: "hǎo · good / well", zh: "hǎo · 好，友好" },
  我: { vi: "wǒ · tôi", en: "wǒ · I / me", zh: "wǒ · 我" },
  学: { vi: "xué · học tập", en: "xué · to study / learn", zh: "xué · 学习" },
  语: { vi: "yǔ · ngôn ngữ", en: "yǔ · language / speech", zh: "yǔ · 语言" },
  谢: { vi: "xiè · cảm ơn", en: "xiè · to thank", zh: "xiè · 感谢" },
  国: { vi: "guó · quốc gia / đất nước", en: "guó · country / nation", zh: "guó · 国家" },
  想: { vi: "xiǎng · suy nghĩ / muốn", en: "xiǎng · to think / want", zh: "xiǎng · 思考，想要" },
  爱: { vi: "ài · yêu thương", en: "ài · to love", zh: "ài · 爱" },
  餐: { vi: "cān · bữa ăn", en: "cān · meal / dining", zh: "cān · 餐饮，餐食" },
  赢: { vi: "yíng · chiến thắng", en: "yíng · to win", zh: "yíng · 胜利，赢得" },
  龙: { vi: "lóng · con rồng", en: "lóng · dragon", zh: "lóng · 龙" },
  水: { vi: "shuǐ · nước", en: "shuǐ · water", zh: "shuǐ · 水" },
};

function workshopPreferences(user: string, activeCourseLanguage?: string): Preferences {
  try {
    const stored = JSON.parse(
      localStorage.getItem(workshopKey(user, "preferences")) ?? "null",
    );
    if (
      stored &&
      ["typing", "drawing", "both"].includes(stored.mode) &&
      ["en", "zh"].includes(stored.language) &&
      /^[A-Za-z]$/.test(stored.latin)
    )
      return {
        mode: stored.mode,
        language: stored.language,
        latin: stored.latin,
      };
  } catch {}
  return { mode: "both", language: activeCourseLanguage === "en" ? "en" : "zh", latin: "I" };
}
function workshopText(user: string, language: string, target: string) {
  try {
    const value = localStorage.getItem(
      workshopKey(user, `text-${language}`, target),
    );
    return value && value.length <= 2048 ? value : "";
  } catch {
    return "";
  }
}
function workshopDrawing(user: string, letter: string): [number, number][][] {
  try {
    const value: unknown = {
      mode: "drawing",
      drawing: {
        kind: "freehand",
        strokes: JSON.parse(
          localStorage.getItem(workshopKey(user, "latin-drawing", letter)) ??
            "[]",
        ),
      },
    };
    if (isWritingPractice(value) && value.drawing?.kind === "freehand")
      return value.drawing.strokes;
  } catch {}
  return [];
}

function lastCharacter(key: string) {
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      strokeDataUrl(saved);
      return saved;
    }
  } catch {}
  return "人";
}

export function Workshop() {
  const { user } = useApp();
  return <WorkshopSpace key={user.id} />;
}

function WorkshopSpace() {
  const { t, user, locale, activeCourseLanguage } = useApp();
  const characterKey = `polyglot.hanzi-active.${encodeURIComponent(user.id)}`;
  const [preferences, setPreferences] = useState(() =>
    workshopPreferences(user.id, activeCourseLanguage),
  );
  const { mode, language, latin } = preferences;
  const [cacheFailed, setCacheFailed] = useState(false);
  const [strokes, setStrokes] = useState(() => workshopDrawing(user.id, latin));
  const [character, setCharacter] = useState(() => lastCharacter(characterKey)),
    [typed, setTyped] = useState(() =>
      workshopText(
        user.id,
        language,
        language === "zh" ? lastCharacter(characterKey) : latin,
      ),
    ),
    [key, setKey] = useState(""),
    [composing, setComposing] = useState(false);
  function cache(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
      setCacheFailed(false);
    } catch {
      setCacheFailed(true);
    }
  }
  function changePreferences(patch: Partial<Preferences>) {
    const next = { ...preferences, ...patch };
    setPreferences(next);
    cache(workshopKey(user.id, "preferences"), JSON.stringify(next));
    if (next.language !== language || next.latin !== latin)
      setTyped(
        workshopText(
          user.id,
          next.language,
          next.language === "zh" ? character : next.latin,
        ),
      );
    if (next.latin !== latin) setStrokes(workshopDrawing(user.id, next.latin));
  }
  function chooseCharacter(next: string) {
    setCharacter(next);
    setTyped(workshopText(user.id, "zh", next));
    try {
      localStorage.setItem(characterKey, next);
    } catch {}
  }
  const [activeUpgradeTab, setActiveUpgradeTab] = useState<"shadowing" | "dictation" | "graph" | "roleplay" | "voice">("shadowing");
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const plan = useData<StudyPlan>(user ? "/study-plan" : "");
  const eligible = plan.data?.enrollments.find(
    (enrollment) =>
      enrollment.language === language &&
      !["placement-required", "course-access-required", "course-unavailable"].includes(
        enrollment.status,
      ) &&
      (enrollment.next?.id || enrollment.review[0]?.id),
  );
  const lessonId = eligible?.next?.id ?? eligible?.review[0]?.id;
  const lesson = useData<Lesson>(
    lessonId ? `/lessons/${encodeURIComponent(lessonId)}` : "",
  );
  const lessonWords = useMemo(
    () =>
      (lesson.data?.vocabulary ?? []).map((v) => ({
        term: v.term,
        meaning: text(v.meaning, locale),
        pinyin: v.pinyin,
      })),
    [lesson.data, locale],
  );
  return (
    <>
      <PageHeader title={t("games")} description={t("memory")} />
      <div className="workshop-top-strip">
      <details className="workshop-trilingual-details">
        <summary className="workshop-trilingual-summary clean-details-summary">
          <AppIcon name="chevron-right" size={14} className="details-chevron" />
          <AppIcon name="globe" tone="sapphire" size={18} />
          <span>
            {locale === "vi"
              ? "Xưởng đối chiếu tam ngữ (Anh · Trung · Việt)"
              : locale === "zh"
                ? "三语对照翻译练习"
                : "Trilingual Contrastive Studio"}
          </span>
        </summary>
        <div style={{ marginTop: "12px" }}>
          <TrilingualStudio locale={locale} />
        </div>
      </details>
      <div className="workshop-toolbar" role="region" aria-label={t("games")}>
        <label className="workshop-control-pill">
          <span className="workshop-control-label">
            {locale === "vi" ? "Chế độ" : locale === "zh" ? "练习模式" : "Mode"}
          </span>
          <select
            aria-label={t("typing")}
            value={mode}
            onChange={(e) =>
              changePreferences({ mode: e.target.value as Preferences["mode"] })
            }
          >
            <option value="typing">{t("typing")}</option>
            <option value="drawing">{t("handwriting")}</option>
            <option value="both">{t("both")}</option>
          </select>
        </label>

        <label className="workshop-control-pill">
          <span className="workshop-control-label">{t("language")}</span>
          <select
            aria-label={t("language")}
            value={language}
            onChange={(e) =>
              changePreferences({
                language: e.target.value as Preferences["language"],
              })
            }
          >
            <option value="zh">中文</option>
            <option value="en">English</option>
          </select>
        </label>

        {language === "en" && (
          <label className="workshop-control-pill is-latin-target">
            <span className="workshop-control-label">{writingCopy(locale).target}</span>
            <select
              value={latin}
              onChange={(event) =>
                changePreferences({ latin: event.target.value })
              }
            >
              {"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
                .split("")
                .map((letter) => (
                  <option key={letter}>{letter}</option>
                ))}
            </select>
          </label>
        )}
      </div>
      </div>
      <div className="workshop-grid" data-mode={mode}>
        <section className="card workshop-panel-card" hidden={mode === "drawing"}>
          <div className="workshop-card-header">
            <h2>
              <AppIcon name="keyboard" tone="sapphire" size={20} />
              <span>{t("typing")}</span>
            </h2>
            <span
              className={`badge workshop-status-pill ${
                typed.normalize("NFC") === (language === "zh" ? character : latin)
                  ? "is-match"
                  : ""
              }`}
              role="status"
              aria-live="polite"
            >
              {composing
                ? "IME…"
                : typed.normalize("NFC") ===
                    (language === "zh" ? character : latin)
                  ? t("correct")
                  : t("incorrect")}
            </span>
          </div>
          <p className="target-text">{language === "zh" ? character : latin}</p>
          {language === "zh" && HANZI_QUICK_CUE[character] && (
            <p className="workshop-target-cue muted">
              {HANZI_QUICK_CUE[character]![locale]}
            </p>
          )}
          <ChineseInput
            enabled={language === "zh"}
            locale={locale}
            aria-label={t("typing")}
            placeholder={
              language === "zh"
                ? locale === "vi"
                  ? "Gõ Pinyin (vd: ni hao) để chọn chữ Hán…"
                  : "Type Pinyin or Chinese characters…"
                : locale === "vi"
                  ? "Nhập câu tiếng Anh của bạn tại đây…"
                  : "Type your English response here…"
            }
            value={typed}
            maxLength={2048}
            onChange={(e) => {
              setTyped(e.target.value);
              cache(
                workshopKey(
                  user.id,
                  `text-${language}`,
                  language === "zh" ? character : latin,
                ),
                e.target.value,
              );
            }}
            onCompositionStart={() => setComposing(true)}
            onCompositionEnd={() => setComposing(false)}
            onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => setKey(e.code)}
            onKeyUp={() => setKey("")}
          />
          <div className="keyboard-overlay">
            {["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"].map((row) => (
              <div key={row}>
                {row.split("").map((k) => (
                  <kbd className={key === `Key${k}` ? "pressed" : ""} key={k}>
                    {k}
                  </kbd>
                ))}
              </div>
            ))}
          </div>
        </section>
        <section className="card workshop-panel-card" hidden={mode === "typing"}>
          <div className="workshop-card-header">
            <h2>
              <AppIcon name="pen" tone="rose" size={20} />
              <span>{t("handwriting")}</span>
            </h2>
            <span className="badge workshop-canvas-badge">
              {language === "zh"
                ? "Hanzi"
                : locale === "vi"
                  ? "Nét tự do"
                  : locale === "zh"
                    ? "手写板"
                    : "Freehand"}
            </span>
          </div>
          {language === "zh" ? (
            <Handwriting
              character={character}
              userId={user.id}
              locale={locale}
              onCharacterChange={chooseCharacter}
            />
          ) : (
            <>
              <p className="target-text">{latin}</p>
              <FreehandPad
                strokes={strokes}
                onChange={(value) => {
                  setStrokes(value);
                  cache(
                    workshopKey(user.id, "latin-drawing", latin),
                    JSON.stringify(value),
                  );
                }}
                disabled={false}
                locale={locale}
              />
            </>
          )}
        </section>
      </div>
      {cacheFailed && (
        <p role="alert">{writingCopy(locale).storageUnavailable}</p>
      )}
      {lesson.data && lesson.data.id === lessonId && (
        <AudioSample lesson={lesson.data} />
      )}
      <LanguageGameArena
        key={`${user.id}:${language}`}
        userId={user.id}
        language={language}
        locale={locale}
        lessonWords={lessonWords}
      />
      <details
        className="card"
        data-testid="workshop-upgrade-studios"
        data-no-tilt
        open={upgradeOpen}
        onToggle={(e) => setUpgradeOpen((e.currentTarget as HTMLDetailsElement).open)}
        style={{ display: "grid", gap: "12px", padding: "16px" }}
      >
        <summary className="clean-details-summary" style={{ fontWeight: 700 }}>
          <AppIcon name="chevron-right" size={14} className="details-chevron" />
          <AppIcon name="mic" tone="sapphire" size={16} />
          <span>
            {locale === "zh"
              ? "进阶实验室：音高跟读 · 字源图谱 · 情景对话 · 口音包"
              : locale === "en"
                ? "Studio Lab: Sentence Shadowing · Morpheme Graph · Roleplay · Voice Accents"
                : "Phòng Thực Hành: Đọc Nhại Câu · Chiết Tự · Nhập Vai · Giọng Vùng"}
          </span>
        </summary>
        {upgradeOpen && (
          <div style={{ display: "grid", gap: "12px", marginTop: "8px" }}>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }} role="tablist">
              {(
                [
                  ["shadowing", locale === "zh" ? "音高跟读" : locale === "en" ? "Shadowing" : "Đọc nhại câu"],
                  ["dictation", locale === "zh" ? "听写训练" : locale === "en" ? "Dictation" : "Chép chính tả"],
                  ["graph", locale === "zh" ? "汉字图谱" : locale === "en" ? "Hanzi Graph" : "Đồ thị Hán-Việt"],
                  ["roleplay", locale === "zh" ? "情景任务" : locale === "en" ? "Roleplay" : "Nhập vai"],
                  ["voice", locale === "zh" ? "口音偏好" : locale === "en" ? "Voice Accents" : "Giọng vùng"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  className={`studio-tab-btn ${activeUpgradeTab === id ? "is-active" : ""}`}
                  aria-selected={activeUpgradeTab === id}
                  onClick={() => setActiveUpgradeTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            {activeUpgradeTab === "shadowing" && (
              <ShadowingStudio
                locale={locale}
                language={language}
                lessonText={lesson.data?.text}
                audioLocale={lesson.data?.audioLocale}
              />
            )}
            {activeUpgradeTab === "dictation" && (
              <DictationStudio
                locale={locale}
                language={language}
                lesson={lesson.data}
              />
            )}
            {activeUpgradeTab === "graph" && (
              <MorphemeKnowledgeGraph term={character} locale={locale} />
            )}
            {activeUpgradeTab === "roleplay" && (
              <RoleplayStudio locale={locale} initialLanguage={language} />
            )}
            {activeUpgradeTab === "voice" && (
              <VoiceProfilePicker locale={locale} />
            )}
          </div>
        )}
      </details>
      <Alert>{lesson.error}</Alert>
    </>
  );
}

const ARENA_LABELS: Record<
  Locale,
  {
    title: string;
    modes: Record<GameMode, string>;
    diffs: Record<GameDifficulty, string>;
    score: string;
    best: string;
    combo: string;
    rematch: string;
    newRound: string;
    grade: string;
    accuracy: string;
    typePrompt: string;
    submit: string;
    shortcutHint: string;
  }
> = {
  vi: {
    title: "Đấu trường từ vựng",
    modes: {
      "match-blitz": "Ghép cặp nhanh",
      "reflex-sprint": "Phản xạ 4 chọn 1",
      "memory-flip": "Lật thẻ ghi nhớ",
      "typing-recall": "Gõ nhớ từ",
    },
    diffs: { chill: "Nhẹ nhàng", standard: "Tiêu chuẩn", master: "Cao thủ" },
    score: "Điểm",
    best: "Kỷ lục",
    combo: "Combo",
    rematch: "Đấu lại từ sai",
    newRound: "Vòng mới",
    grade: "Hạng",
    accuracy: "Chính xác",
    typePrompt: "Nhập từ khớp nghĩa rồi nhấn Enter",
    submit: "Kiểm tra",
    shortcutHint: "Phím tắt: 1–4 chọn nhanh · Enter xác nhận",
  },
  en: {
    title: "Language Game Arena",
    modes: {
      "match-blitz": "Match Blitz",
      "reflex-sprint": "Reflex Sprint",
      "memory-flip": "Memory Flip",
      "typing-recall": "Typing Recall",
    },
    diffs: { chill: "Chill", standard: "Standard", master: "Master" },
    score: "Score",
    best: "Best",
    combo: "Combo",
    rematch: "Rematch Missed Words",
    newRound: "New round",
    grade: "Grade",
    accuracy: "Accuracy",
    typePrompt: "Type the matching term and press Enter",
    submit: "Check",
    shortcutHint: "Shortcuts: 1–4 pick option · Enter submit",
  },
  zh: {
    title: "词汇竞技场",
    modes: {
      "match-blitz": "极速配对",
      "reflex-sprint": "四选一冲刺",
      "memory-flip": "翻牌记忆",
      "typing-recall": "拼写回忆",
    },
    diffs: { chill: "轻松", standard: "标准", master: "大师" },
    score: "得分",
    best: "最佳",
    combo: "连击",
    rematch: "重练错词",
    newRound: "新一轮",
    grade: "评级",
    accuracy: "准确率",
    typePrompt: "输入对应词条并按 Enter",
    submit: "确认",
    shortcutHint: "快捷键：1–4 快选 · Enter 提交",
  },
};

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

type MemoryTile = {
  id: string;
  term: string;
  kind: "term" | "meaning";
  text: string;
};

function LanguageGameArena({
  userId,
  language,
  locale,
  lessonWords,
}: {
  userId: string;
  language: "en" | "zh";
  locale: Locale;
  lessonWords: Array<{ term: string; meaning: string; pinyin?: string }>;
}) {
  const c = ARENA_LABELS[locale];
  const pool = useMemo(
    () => mergeArenaWords(lessonWords, language, locale, 6),
    [lessonWords, language, locale],
  );
  const [mode, setMode] = useState<GameMode>("match-blitz");
  const [difficulty, setDifficulty] = useState<GameDifficulty>("standard");
  const [progress, setProgress] = useState(() => readArenaProgress(userId));
  const [focusMissed, setFocusMissed] = useState<string[]>([]);
  const [roundKey, setRoundKey] = useState(0);
  const [deck, setDeck] = useState<ArenaWord[]>(() =>
    selectArenaDeck(pool, readArenaProgress(userId).mastery, 6, []),
  );

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [attemptsCount, setAttemptsCount] = useState(0);
  const [missedTerms, setMissedTerms] = useState<string[]>([]);
  const [responseTimes, setResponseTimes] = useState<number[]>([]);
  const [feedback, setFeedback] = useState("");
  const [finished, setFinished] = useState(false);

  const cfg = difficultyConfig(difficulty);
  const [timeLeft, setTimeLeft] = useState(cfg.timeLimitSec);
  const turnStartRef = useRef<number>(Date.now());
  const scoreRef = useRef<number>(0);
  const flipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const roundActivityPostedRef = useRef<number>(-1);

  // Mode-specific states
  const [leftTerm, setLeftTerm] = useState<string | null>(null);
  const [matchedTerms, setMatchedTerms] = useState<string[]>([]);
  const [rightChoices, setRightChoices] = useState<ArenaWord[]>(() =>
    shuffle(deck),
  );

  const [quizIndex, setQuizIndex] = useState(0);
  const [quizOptions, setQuizOptions] = useState<ArenaWord[]>([]);

  const [memoryTiles, setMemoryTiles] = useState<MemoryTile[]>([]);
  const [flippedTileIds, setFlippedTileIds] = useState<string[]>([]);

  const [typedRecall, setTypedRecall] = useState("");
  const [showTypingHint, setShowTypingHint] = useState(false);

  const bestKey = `${language}:${mode}:${difficulty}`;
  const bestScore = progress.bestScores[bestKey] ?? 0;

  function clearFlipTimer() {
    if (flipTimerRef.current !== null) {
      clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
  }

  function persistBestScore(finalScore: number) {
    setProgress((prev) => {
      if (finalScore <= (prev.bestScores[bestKey] ?? 0)) return prev;
      const nextProgress = {
        ...prev,
        bestScores: { ...prev.bestScores, [bestKey]: finalScore },
      };
      writeArenaProgress(userId, nextProgress);
      return nextProgress;
    });
  }

  function resetRound(
    nextMode = mode,
    nextDiff = difficulty,
    missedOverride: string[] = [],
  ) {
    clearFlipTimer();
    const nextCfg = difficultyConfig(nextDiff);
    const nextDeck = selectArenaDeck(pool, progress.mastery, 6, missedOverride);
    setDeck(nextDeck);
    setFocusMissed(missedOverride);
    scoreRef.current = 0;
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setCorrectCount(0);
    setAttemptsCount(0);
    setMissedTerms([]);
    setResponseTimes([]);
    setFeedback("");
    setFinished(false);
    setTimeLeft(nextCfg.timeLimitSec);
    setLeftTerm(null);
    setMatchedTerms([]);
    setRightChoices(shuffle(nextDeck));
    setQuizIndex(0);
    setQuizOptions(
      nextDeck[0] ? buildDistractorOptions(nextDeck[0], pool, 4) : [],
    );
    const tiles: MemoryTile[] = shuffle(
      nextDeck.slice(0, 4).flatMap((w) => [
        { id: `t:${w.term}`, term: w.term, kind: "term" as const, text: w.term },
        {
          id: `m:${w.term}`,
          term: w.term,
          kind: "meaning" as const,
          text: w.meaning,
        },
      ]),
    );
    setMemoryTiles(tiles);
    setFlippedTileIds([]);
    setTypedRecall("");
    setShowTypingHint(false);
    turnStartRef.current = Date.now();
    setRoundKey((k) => k + 1);
  }

  useEffect(() => {
    resetRound(mode, difficulty, []);
    return () => clearFlipTimer();
  }, [pool, mode, difficulty]);

  useEffect(() => {
    if (finished || cfg.timeLimitSec <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [finished, cfg.timeLimitSec, roundKey]);

  useEffect(() => {
    if (finished) {
      persistBestScore(scoreRef.current);
      if (attemptsCount >= 1 && roundActivityPostedRef.current !== roundKey) {
        roundActivityPostedRef.current = roundKey;
        void api("/pet/activity", "POST", {
          kind: "writing_sprint",
          roundsCompleted: 1,
          requestId: crypto.randomUUID(),
        }).catch(() => {});
      }
    }
  }, [finished, attemptsCount, roundKey]);

  function recordOutcome(term: string, isCorrect: boolean, isRoundDone: boolean) {
    const elapsed = Math.max(250, Date.now() - turnStartRef.current);
    turnStartRef.current = Date.now();
    const res = scoreArenaAction({
      correct: isCorrect,
      combo,
      responseMs: elapsed,
      difficulty,
    });
    const nextScore = scoreRef.current + res.delta;
    scoreRef.current = nextScore;
    setScore(nextScore);
    setCombo(res.nextCombo);
    setMaxCombo((m) => Math.max(m, res.nextCombo));
    setAttemptsCount((a) => a + 1);
    setResponseTimes((arr) => [...arr, elapsed]);
    if (isCorrect) {
      setCorrectCount((cnt) => cnt + 1);
      setFeedback(`+${res.delta} (${res.multiplier}x)`);
    } else {
      setMissedTerms((prev) => (prev.includes(term) ? prev : [...prev, term]));
      setFeedback(
        locale === "vi" ? "Chưa đúng" : locale === "zh" ? "再试一次" : "Missed",
      );
    }
    setProgress((prev) => {
      const nextMastery = updateWordMastery(prev.mastery, term, isCorrect);
      const nextBest =
        isRoundDone && nextScore > (prev.bestScores[bestKey] ?? 0)
          ? { ...prev.bestScores, [bestKey]: nextScore }
          : prev.bestScores;
      const nextProgress = {
        ...prev,
        mastery: nextMastery,
        bestScores: nextBest,
      };
      writeArenaProgress(userId, nextProgress);
      return nextProgress;
    });
    if (isRoundDone) setFinished(true);
  }

  const currentCard = deck[quizIndex];

  function handleReflexPick(option: ArenaWord) {
    if (finished || !currentCard) return;
    const isCorrect = option.term === currentCard.term;
    const nextIdx = quizIndex + 1;
    const done = nextIdx >= deck.length;
    recordOutcome(currentCard.term, isCorrect, done);
    if (!done) {
      setQuizIndex(nextIdx);
      setQuizOptions(buildDistractorOptions(deck[nextIdx]!, pool, 4));
    }
  }

  function handleTypingSubmit() {
    if (finished || !currentCard || !typedRecall.trim()) return;
    const isCorrect =
      normalizeArenaInput(typedRecall) === normalizeArenaInput(currentCard.term);
    const nextIdx = quizIndex + 1;
    const done = nextIdx >= deck.length;
    recordOutcome(currentCard.term, isCorrect, done);
    setTypedRecall("");
    setShowTypingHint(false);
    if (!done) setQuizIndex(nextIdx);
  }

  const reflexPickRef = useRef(handleReflexPick);
  reflexPickRef.current = handleReflexPick;

  useEffect(() => {
    if (finished || mode !== "reflex-sprint") return;
    const onKey = (ev: globalThis.KeyboardEvent) => {
      if (
        ev.target instanceof HTMLInputElement ||
        ev.target instanceof HTMLTextAreaElement
      )
        return;
      const idx = Number(ev.key) - 1;
      if (idx >= 0 && idx < quizOptions.length) {
        ev.preventDefault();
        reflexPickRef.current(quizOptions[idx]!);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finished, mode, quizOptions]);

  const avgMs = responseTimes.length
    ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
    : 3000;
  const accuracy = attemptsCount
    ? Math.round((correctCount / attemptsCount) * 100)
    : 0;
  const grade = computeArenaGrade(correctCount, Math.max(1, attemptsCount), maxCombo, avgMs);

  return (
    <section className="card game-card arena-shell" data-testid="language-game-arena">
      <div className="arena-toolbar">
        <h2 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <AppIcon name="gamepad" tone="crimson" size={22} />
          <span>{c.title}</span>
        </h2>
        <div className="arena-diff-pills" role="group" aria-label="Difficulty">
          {(["chill", "standard", "master"] as GameDifficulty[]).map((d) => (
            <button
              key={d}
              type="button"
              className={difficulty === d ? "selected" : ""}
              aria-pressed={difficulty === d}
              onClick={() => setDifficulty(d)}
            >
              {c.diffs[d]}
            </button>
          ))}
        </div>
      </div>

      <div className="arena-mode-pills" role="tablist" aria-label={c.title}>
        {(
          ["match-blitz", "reflex-sprint", "memory-flip", "typing-recall"] as GameMode[]
        ).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            className={mode === m ? "selected" : ""}
            onClick={() => setMode(m)}
          >
            {c.modes[m]}
          </button>
        ))}
      </div>

      <div className="arena-hud-bar">
        <span className="icon-chip">
          <AppIcon name="star" tone="rose" size={14} />
          <span>{c.score}: <strong>{score}</strong></span>
        </span>
        <span className="arena-combo-badge">
          <AppIcon name="zap" tone="crimson" size={14} />
          <span>{c.combo}: {comboMultiplier(combo)}x</span>
        </span>
        <span className="icon-chip">
          <AppIcon name="trophy" tone="sapphire" size={14} />
          <span>{c.best}: {bestScore}</span>
        </span>
        {cfg.timeLimitSec > 0 && (
          <span className="icon-chip">
            <AppIcon name="timer" tone={timeLeft <= 10 ? "crimson" : "sapphire"} size={14} />
            <span>{timeLeft}s</span>
          </span>
        )}
      </div>

      {!finished && mode === "match-blitz" && (
        <div className="game-columns">
          <div>
            {deck.map((w) => (
              <button
                key={w.term}
                type="button"
                className={
                  matchedTerms.includes(w.term)
                    ? "matched"
                    : leftTerm === w.term
                      ? "selected"
                      : ""
                }
                disabled={matchedTerms.includes(w.term)}
                onClick={() => setLeftTerm(w.term)}
              >
                {w.term}
                {cfg.showPinyinHint && w.pinyin ? ` (${w.pinyin})` : ""}
              </button>
            ))}
          </div>
          <div>
            {rightChoices.map((w) => (
              <button
                key={w.term}
                type="button"
                disabled={matchedTerms.includes(w.term)}
                onClick={() => {
                  if (!leftTerm) return;
                  const isCorrect = leftTerm === w.term;
                  if (isCorrect) {
                    const nextMatched = [...matchedTerms, w.term];
                    setMatchedTerms(nextMatched);
                    recordOutcome(w.term, true, nextMatched.length >= deck.length);
                  } else {
                    recordOutcome(leftTerm, false, false);
                  }
                  setLeftTerm(null);
                }}
              >
                {w.meaning}
              </button>
            ))}
          </div>
        </div>
      )}

      {!finished && mode === "reflex-sprint" && currentCard && (
        <div style={{ display: "grid", gap: "12px" }}>
          <div className="card" style={{ textAlign: "center", padding: "18px" }}>
            <strong style={{ fontSize: "1.6rem" }}>{currentCard.term}</strong>
            {cfg.showPinyinHint && currentCard.pinyin && (
              <div><small>{currentCard.pinyin}</small></div>
            )}
          </div>
          <div className="arena-quiz-grid">
            {quizOptions.map((opt, idx) => (
              <button
                key={opt.term}
                type="button"
                onClick={() => handleReflexPick(opt)}
              >
                <Badge>{idx + 1}</Badge>
                <span>{opt.meaning}</span>
              </button>
            ))}
          </div>
          <small>{c.shortcutHint}</small>
        </div>
      )}

      {!finished && mode === "memory-flip" && (
        <div className="arena-memory-grid">
          {memoryTiles.map((tile) => {
            const isMatched = matchedTerms.includes(tile.term);
            const isOpen = flippedTileIds.includes(tile.id) || isMatched;
            return (
              <button
                key={tile.id}
                type="button"
                className={`arena-memory-tile ${isMatched ? "matched" : isOpen ? "selected" : ""}`}
                disabled={isMatched}
                onClick={() => {
                  if (flippedTileIds.includes(tile.id) || flippedTileIds.length >= 2) return;
                  const nextOpen = [...flippedTileIds, tile.id];
                  setFlippedTileIds(nextOpen);
                  if (nextOpen.length === 2) {
                    const first = memoryTiles.find((t) => t.id === nextOpen[0])!;
                    const second = memoryTiles.find((t) => t.id === nextOpen[1])!;
                    if (first.term === second.term && first.kind !== second.kind) {
                      const nextMatched = [...matchedTerms, first.term];
                      setMatchedTerms(nextMatched);
                      setFlippedTileIds([]);
                      recordOutcome(
                        first.term,
                        true,
                        nextMatched.length >= Math.min(4, deck.length),
                      );
                    } else {
                      recordOutcome(first.term, false, false);
                      clearFlipTimer();
                      flipTimerRef.current = setTimeout(() => {
                        setFlippedTileIds([]);
                        flipTimerRef.current = null;
                      }, 550);
                    }
                  }
                }}
              >
                {isOpen ? tile.text : "?"}
              </button>
            );
          })}
        </div>
      )}

      {!finished && mode === "typing-recall" && currentCard && (
        <form
          className="arena-typing-box"
          onSubmit={(ev) => {
            ev.preventDefault();
            handleTypingSubmit();
          }}
        >
          <div className="card" style={{ padding: "16px" }}>
            <strong style={{ fontSize: "1.15rem" }}>{currentCard.meaning}</strong>
            {cfg.showPinyinHint && currentCard.pinyin && (
              <div style={{ marginTop: "6px" }}>
                {showTypingHint ? (
                  <small>{currentCard.pinyin}</small>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowTypingHint(true)}
                  >
                    {locale === "vi" ? "Xem gợi ý Pinyin" : locale === "zh" ? "显示拼音提示" : "Show Pinyin hint"}
                  </button>
                )}
              </div>
            )}
          </div>
          <input
            aria-label={c.typePrompt}
            placeholder={c.typePrompt}
            value={typedRecall}
            onChange={(ev) => setTypedRecall(ev.target.value)}
          />
          <button type="submit" className="primary">
            <AppIcon name="check" size={16} />
            <span>{c.submit}</span>
          </button>
        </form>
      )}

      {finished && (
        <div className="arena-summary-card" data-testid="arena-summary">
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <span className="arena-grade-badge" aria-label={`${c.grade} ${grade}`}>
              {grade}
            </span>
            <div>
              <strong>{c.score}: {score}</strong>
              <div>
                <small>
                  {c.accuracy}: {accuracy}% · Max {c.combo}: {comboMultiplier(maxCombo)}x
                </small>
              </div>
            </div>
          </div>
          <div className="action-row">
            {missedTerms.length > 0 && (
              <button
                type="button"
                className="primary"
                onClick={() => resetRound(mode, difficulty, missedTerms)}
              >
                <AppIcon name="rotate-ccw" size={15} />
                <span>{c.rematch} ({missedTerms.length})</span>
              </button>
            )}
            <button type="button" onClick={() => resetRound(mode, difficulty, [])}>
              <AppIcon name="refresh" size={15} />
              <span>{c.newRound}</span>
            </button>
          </div>
        </div>
      )}

      {feedback && !finished && <p role="status">{feedback}</p>}
      {!finished && (
        <button type="button" onClick={() => resetRound(mode, difficulty, [])}>
          <AppIcon name="refresh" size={15} />
          <span>{c.newRound}</span>
        </button>
      )}
    </section>
  );
}
