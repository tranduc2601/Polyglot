import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { PlayIcon as Play } from "@phosphor-icons/react/dist/icons/Play";
import { StopIcon as Stop } from "@phosphor-icons/react/dist/icons/Stop";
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
  dailyChallengeDateSeed,
  difficultyConfig,
  mergeArenaWords,
  normalizeArenaInput,
  readArenaProgress,
  scoreArenaAction,
  selectArenaDeck,
  updateWordMastery,
  writeArenaProgress,
  type ArenaLanguage,
  type ArenaWord,
  type GameDifficulty,
  type GameMode,
} from "./game-engine.js";
import { playDialogueSpeech } from "./dialogue-speech.js";
import { createMinedCard, upsertMinedCard } from "../../../packages/contracts/sentence-mining.js";
import { readMinedCards, saveMinedCards } from "./click-to-mine.js";
import { readSavedHanzi, removeSavedHanzi } from "./saved-hanzi.js";

type Preferences = {
  mode: "typing" | "drawing" | "both";
  language: ArenaLanguage;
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
      ["en", "zh", "vi"].includes(stored.language) &&
      /^[A-Za-z]$/.test(stored.latin)
    )
      return {
        mode: stored.mode,
        language: stored.language,
        latin: stored.latin,
      };
  } catch {}
  return {
    mode: "both",
    language:
      activeCourseLanguage === "en" || activeCourseLanguage === "vi"
        ? activeCourseLanguage
        : "zh",
    latin: "I",
  };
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

type GuidedTarget = {
  term: string;
  phonetic?: string;
  meaning: Record<Locale, string>;
  example: string;
};

const GUIDED_PRACTICE_TARGETS: Record<ArenaLanguage, ReadonlyArray<GuidedTarget>> = {
  en: [
    {
      term: "clarity",
      phonetic: "/ˈklær.ə.ti/",
      meaning: { vi: "sự rõ ràng, mạch lạc", en: "clearness of thought or expression", zh: "清晰，明晰" },
      example: "Short sentences bring clarity to every explanation.",
    },
    {
      term: "practice",
      phonetic: "/ˈpræk.tɪs/",
      meaning: { vi: "luyện tập hằng ngày", en: "regular exercise to build skill", zh: "练习，实践" },
      example: "Ten minutes of daily practice builds lasting fluency.",
    },
    {
      term: "routine",
      phonetic: "/ruːˈtiːn/",
      meaning: { vi: "thói quen đều đặn", en: "a steady daily habit", zh: "日常习惯" },
      example: "A calm morning routine makes studying effortless.",
    },
    {
      term: "fluent",
      phonetic: "/ˈfluː.ənt/",
      meaning: { vi: "lưu loát, tự nhiên", en: "able to speak smoothly and naturally", zh: "流利的" },
      example: "She became fluent after reading aloud every evening.",
    },
    {
      term: "dialogue",
      phonetic: "/ˈdaɪ.ə.lɒɡ/",
      meaning: { vi: "hội thoại giao tiếp", en: "a spoken exchange between people", zh: "对话，交谈" },
      example: "Listen closely to the dialogue before repeating each line.",
    },
    {
      term: "focus",
      phonetic: "/ˈfəʊ.kəs/",
      meaning: { vi: "sự tập trung", en: "centered attention on one task", zh: "专注，聚焦" },
      example: "Keep your focus on one phrase at a time.",
    },
    {
      term: "memory",
      phonetic: "/ˈmem.ər.i/",
      meaning: { vi: "trí nhớ, khả năng ghi nhớ", en: "the ability to recall what you learned", zh: "记忆力" },
      example: "Writing words by hand strengthens active memory.",
    },
    {
      term: "insight",
      phonetic: "/ˈɪn.saɪt/",
      meaning: { vi: "sự am hiểu sâu sắc", en: "a clear, deep understanding", zh: "洞察力，见解" },
      example: "Comparing examples gave me new insight into grammar.",
    },
  ],
  vi: [
    {
      term: "xin chào",
      phonetic: "/sin˧˧ t͡ɕaːw˨˩/",
      meaning: { vi: "lời chào lịch sự khi gặp mặt", en: "polite greeting / hello", zh: "你好（礼貌问候）" },
      example: "Xin chào, rất vui được học cùng bạn hôm nay.",
    },
    {
      term: "cảm ơn",
      phonetic: "/kaːm˧˩ ɤn˧˧/",
      meaning: { vi: "bày tỏ lòng biết ơn", en: "thank you", zh: "谢谢，感谢" },
      example: "Cảm ơn bạn đã giải thích câu này rất dễ hiểu.",
    },
    {
      term: "học tập",
      phonetic: "/hawk͡p˧˨ʔ təp˧˨ʔ/",
      meaning: { vi: "rèn luyện kiến thức và kỹ năng", en: "to study and learn", zh: "学习" },
      example: "Việc học tập đều đặn giúp bạn nhớ từ lâu hơn.",
    },
    {
      term: "kiên trì",
      phonetic: "/kiən˧˧ t͡ɕi˨˩/",
      meaning: { vi: "bền bỉ theo đuổi mục tiêu", en: "to persevere steadily", zh: "坚持不懈" },
      example: "Chỉ cần kiên trì mỗi ngày, bạn sẽ thấy tiến bộ rõ rệt.",
    },
    {
      term: "tiến bộ",
      phonetic: "/tiən˧˥ ɓo˧˨ʔ/",
      meaning: { vi: "phát triển tốt hơn trước", en: "to make progress", zh: "进步" },
      example: "Phát âm của bạn đã tiến bộ nhiều sau hai tuần.",
    },
    {
      term: "giao tiếp",
      phonetic: "/zaːw˧˧ tiəp˧˥/",
      meaning: { vi: "trao đổi thông tin với người khác", en: "communication / conversation", zh: "交流，沟通" },
      example: "Luyện đặt câu ngắn giúp giao tiếp tự tin hơn.",
    },
    {
      term: "hôm nay",
      phonetic: "/hom˧˧ naj˧˧/",
      meaning: { vi: "ngày hiện tại", en: "today", zh: "今天" },
      example: "Hôm nay chúng ta sẽ ôn năm cụm từ thông dụng.",
    },
    {
      term: "bạn bè",
      phonetic: "/ɓaːn˧˨ʔ ɓɛ˨˩/",
      meaning: { vi: "những người bạn thân thiết", en: "friends", zh: "朋友" },
      example: "Học cùng bạn bè tạo động lực rất tốt.",
    },
  ],
  zh: [
    {
      term: "你",
      phonetic: "nǐ",
      meaning: { vi: "bạn (đại từ ngôi thứ hai)", en: "you", zh: "第二人称：你" },
      example: "你好，请问你今天有空吗？",
    },
    {
      term: "好",
      phonetic: "hǎo",
      meaning: { vi: "tốt, khỏe, hay", en: "good / well", zh: "好，友好" },
      example: "今天天气很好，适合散步。",
    },
    {
      term: "人",
      phonetic: "rén",
      meaning: { vi: "con người", en: "person / people", zh: "人，人类" },
      example: "图书馆里有很多认真学习的人。",
    },
    {
      term: "我",
      phonetic: "wǒ",
      meaning: { vi: "tôi, mình", en: "I / me", zh: "第一人称：我" },
      example: "我每天早上都会练习写汉字。",
    },
    {
      term: "学",
      phonetic: "xué",
      meaning: { vi: "học tập, nghiên cứu", en: "to study / learn", zh: "学习，学问" },
      example: "学外语最重要的是多听多写。",
    },
    {
      term: "语",
      phonetic: "yǔ",
      meaning: { vi: "ngôn ngữ, lời nói", en: "language / speech", zh: "语言，话语" },
      example: "语言是连接不同文化的桥梁。",
    },
    {
      term: "谢",
      phonetic: "xiè",
      meaning: { vi: "cảm ơn", en: "to thank", zh: "感谢，谢谢" },
      example: "谢谢你耐心地帮我纠正发音。",
    },
    {
      term: "国",
      phonetic: "guó",
      meaning: { vi: "quốc gia, đất nước", en: "country / nation", zh: "国家" },
      example: "每个国家都有自己独特的问候方式。",
    },
    {
      term: "中",
      phonetic: "zhōng",
      meaning: { vi: "ở giữa, trung tâm", en: "center / middle", zh: "中间，中心" },
      example: "请把重点词写在页面中间。",
    },
    {
      term: "水",
      phonetic: "shuǐ",
      meaning: { vi: "nước", en: "water", zh: "水" },
      example: "学习累了记得喝一杯温水。",
    },
  ],
};

function workshopCopy(locale: Locale) {
  if (locale === "zh") {
    return {
      targetHeading: "当前练习目标",
      prev: "上一个",
      next: "下一个",
      exampleLabel: "例句",
      nextSample: "下一个范例",
      doneNext: "完成并继续",
      matched: "完全匹配",
      startTyping: "开始输入",
      keepTrying: "继续核对",
      traceHint: "沿淡色轮廓描摹书写",
    };
  }
  if (locale === "en") {
    return {
      targetHeading: "Guided Practice Target",
      prev: "Prev",
      next: "Next",
      exampleLabel: "Example",
      nextSample: "Next target",
      doneNext: "Done & Next",
      matched: "Matched!",
      startTyping: "Start typing",
      keepTrying: "Keep typing",
      traceHint: "Trace over the faint watermark guide",
    };
  }
  return {
    targetHeading: "Mục tiêu luyện tập",
    prev: "Trước",
    next: "Tiếp",
    exampleLabel: "Ví dụ",
    nextSample: "Mẫu tiếp theo",
    doneNext: "Hoàn thành & Tiếp",
    matched: "Đúng rồi",
    startTyping: "Bắt đầu gõ",
    keepTrying: "Chưa khớp",
    traceHint: "Đồ theo nét mờ bên trong khung tập viết",
  };
}

function WorkshopSpace() {
  const { t, user, isGuest, locale, activeCourseLanguage } = useApp();
  const modeSelectId = useId();
  const langSelectId = useId();
  const targetSelectId = useId();
  const typingInputId = useId();
  const copy = workshopCopy(locale);
  const characterKey = `polyglot.hanzi-active.${encodeURIComponent(user.id)}`;
  const [preferences, setPreferences] = useState(() =>
    workshopPreferences(user.id, activeCourseLanguage),
  );
  const { mode, language } = preferences;
  const [cacheFailed, setCacheFailed] = useState(false);
  const [character, setCharacter] = useState(() => lastCharacter(characterKey));
  const [savedHanzi, setSavedHanzi] = useState<string[]>(() => readSavedHanzi(user.id));
  const [autoPracticeToken, setAutoPracticeToken] = useState(0);
  const [targetIndex, setTargetIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [key, setKey] = useState("");
  const [composing, setComposing] = useState(false);
  const [activeUpgradeTab, setActiveUpgradeTab] = useState<"shadowing" | "dictation" | "graph" | "roleplay" | "voice">("shadowing");
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const plan = useData<StudyPlan>(!isGuest && user ? "/study-plan" : "");
  const eligible = (Array.isArray(plan.data?.enrollments) ? plan.data.enrollments : []).find(
    (enrollment) =>
      enrollment.language === language &&
      !["placement-required", "course-access-required", "course-unavailable"].includes(
        enrollment.status,
      ) &&
      (enrollment.next?.id || enrollment.review?.[0]?.id),
  );
  const lessonId = eligible?.next?.id ?? eligible?.review?.[0]?.id;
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
  const guidedTargets = useMemo(() => {
    const base = GUIDED_PRACTICE_TARGETS[language].map((item) => ({
      term: item.term,
      phonetic: item.phonetic,
      meaning: item.meaning[locale] ?? item.meaning.en,
      example: item.example,
    }));
    if (language === "zh") return base;
    const seen = new Set<string>();
    const combined: Array<{ term: string; phonetic?: string; meaning: string; example: string }> = [];
    for (const v of lesson.data?.vocabulary ?? []) {
      const term = v.term.trim();
      const meaning = text(v.meaning, locale).trim();
      if (term.length <= 1 || !meaning) continue;
      const keyNorm = term.toLowerCase();
      if (seen.has(keyNorm)) continue;
      seen.add(keyNorm);
      combined.push({
        term,
        phonetic: v.pinyin,
        meaning,
        example: lesson.data?.text?.split(/[.!?。\n]/).find((s) => s.toLowerCase().includes(keyNorm))?.trim() ?? `${term} — ${meaning}`,
      });
    }
    for (const item of base) {
      const keyNorm = item.term.toLowerCase();
      if (seen.has(keyNorm)) continue;
      seen.add(keyNorm);
      combined.push(item);
    }
    return combined;
  }, [language, lesson.data, locale]);
  const safeIndex = guidedTargets.length ? targetIndex % guidedTargets.length : 0;
  const activeTarget = guidedTargets[safeIndex] ?? {
    term: language === "zh" ? character : "clarity",
    phonetic: language === "zh" ? undefined : "/ˈklær.ə.ti/",
    meaning: "",
    example: "",
  };
  const activeTerm = language === "zh" ? character : activeTarget.term;
  const activeCue = useMemo(() => {
    if (language !== "zh") return activeTarget;
    const found = guidedTargets.find((item) => item.term === character);
    if (found) return found;
    const quick = HANZI_QUICK_CUE[character]?.[locale];
    return {
      term: character,
      phonetic: quick?.split("·")[0]?.trim(),
      meaning: quick?.split("·")[1]?.trim() ?? "",
      example: activeTarget.example,
    };
  }, [language, character, guidedTargets, locale, activeTarget]);
  const [strokes, setStrokes] = useState(() => workshopDrawing(user.id, activeTerm));
  useEffect(() => {
    if (language === "zh") {
      const idx = guidedTargets.findIndex((item) => item.term === character);
      if (idx >= 0 && idx !== targetIndex) setTargetIndex(idx);
    } else {
      setStrokes(workshopDrawing(user.id, activeTerm));
    }
  }, [language, activeTerm, user.id]);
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
    if (next.language !== language) {
      setTargetIndex(0);
      setTyped("");
      if (next.language === "zh") {
        const firstZh = GUIDED_PRACTICE_TARGETS.zh[0]!.term;
        setCharacter(firstZh);
        try {
          localStorage.setItem(characterKey, firstZh);
        } catch {}
      } else {
        const firstLatin = GUIDED_PRACTICE_TARGETS[next.language][0]!.term;
        setStrokes(workshopDrawing(user.id, firstLatin));
      }
    }
  }
  function selectTargetByIndex(rawIndex: number) {
    if (!guidedTargets.length) return;
    const nextIdx = ((rawIndex % guidedTargets.length) + guidedTargets.length) % guidedTargets.length;
    const nextItem = guidedTargets[nextIdx]!;
    setTargetIndex(nextIdx);
    setTyped("");
    if (language === "zh") {
      setCharacter(nextItem.term);
      try {
        localStorage.setItem(characterKey, nextItem.term);
      } catch {}
    } else {
      setStrokes(workshopDrawing(user.id, nextItem.term));
    }
  }
  function chooseCharacter(next: string) {
    setCharacter(next);
    setTyped("");
    const idx = guidedTargets.findIndex((item) => item.term === next);
    if (idx >= 0) setTargetIndex(idx);
    try {
      localStorage.setItem(characterKey, next);
    } catch {}
  }
  function chooseCharacterAndPractice(next: string) {
    chooseCharacter(next);
    setAutoPracticeToken((n) => n + 1);
  }
  const normalizedTarget = activeTerm.normalize("NFC");
  const normalizedTyped = typed.normalize("NFC");
  const targetChars = Array.from(normalizedTarget);
  const typedChars = Array.from(normalizedTyped);
  const isMatch =
    normalizedTyped.trim().length > 0 &&
    (language === "zh"
      ? normalizedTyped.trim() === normalizedTarget
      : normalizedTyped.trim().toLowerCase() === normalizedTarget.toLowerCase());
  const charFeedback = targetChars.map((ch, idx) => {
    if (idx >= typedChars.length) return { ch, state: "pending" as const };
    const matches =
      language === "zh"
        ? typedChars[idx] === ch
        : typedChars[idx]!.toLowerCase() === ch.toLowerCase();
    return { ch, state: matches ? ("match" as const) : ("mismatch" as const) };
  });
  const extraTyped = typedChars.length > targetChars.length ? typedChars.slice(targetChars.length).join("") : "";
  return (
    <div className="workshop-page">
      <PageHeader title={t("games")} />
      <div className="focus-toolbar-bar workshop-top-strip">
      <details className="workshop-trilingual-details">
        <summary className="workshop-trilingual-summary clean-details-summary">
          <AppIcon name="chevron-right" size={14} className="details-chevron" />
          <AppIcon name="globe" tone="sapphire" size={18} />
          <span>
            {locale === "vi"
              ? "Đối chiếu tam ngữ (Anh · Trung · Việt)"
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
        <label className="workshop-control-pill" htmlFor={modeSelectId}>
          <span className="workshop-control-label">
            {locale === "vi" ? "Chế độ" : locale === "zh" ? "练习模式" : "Mode"}
          </span>
          <select
            id={modeSelectId}
            name="workshopMode"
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

        <label className="workshop-control-pill" htmlFor={langSelectId}>
          <span className="workshop-control-label">{t("language")}</span>
          <select
            id={langSelectId}
            name="workshopLanguage"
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
            <option value="vi">Tiếng Việt</option>
          </select>
        </label>

        {language !== "zh" && (
          <label className="workshop-control-pill is-latin-target" htmlFor={targetSelectId}>
            <span className="workshop-control-label">{writingCopy(locale).target}</span>
            <select
              id={targetSelectId}
              name="workshopTarget"
              aria-label={writingCopy(locale).target}
              value={String(safeIndex)}
              onChange={(event) => selectTargetByIndex(Number(event.target.value))}
            >
              {guidedTargets.map((item, idx) => (
                <option key={item.term} value={String(idx)}>
                  {item.term}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      </div>
      <section
        className="card workshop-briefing-bar"
        data-testid="workshop-briefing-bar"
        aria-label={copy.targetHeading}
      >
        <div className="workshop-briefing-main">
          <div className="workshop-briefing-headline">
            <strong className="workshop-briefing-term" data-testid="workshop-briefing-term">
              {activeCue.term}
            </strong>
            {activeCue.phonetic && (
              <span className="workshop-briefing-phonetic" data-testid="workshop-briefing-phonetic">
                {activeCue.phonetic}
              </span>
            )}
            {activeCue.meaning && (
              <span className="workshop-briefing-meaning" data-testid="workshop-briefing-meaning">
                {activeCue.meaning}
              </span>
            )}
          </div>
          {activeCue.example && (
            <p className="workshop-briefing-example muted" data-testid="workshop-briefing-example">
              <strong>{copy.exampleLabel}:</strong> {activeCue.example}
            </p>
          )}
        </div>
        <div className="workshop-briefing-nav">
          <span className="workshop-briefing-progress" data-testid="workshop-target-progress">
            {safeIndex + 1} / {Math.max(1, guidedTargets.length)}
          </span>
          <button
            type="button"
            data-testid="workshop-prev-target"
            onClick={() => selectTargetByIndex(safeIndex - 1)}
          >
            {copy.prev}
          </button>
          <button
            type="button"
            className="primary"
            data-testid="workshop-next-target"
            onClick={() => selectTargetByIndex(safeIndex + 1)}
          >
            {copy.next}
          </button>
        </div>
      </section>
      <div className="workshop-grid" data-mode={mode}>
        <section className="card workshop-panel-card" hidden={mode === "drawing"}>
          <div className="workshop-card-header">
            <h2>
              <AppIcon name="keyboard" tone="sapphire" size={20} />
              <span>{t("typing")}</span>
            </h2>
            <span
              className={`badge workshop-status-pill ${isMatch ? "is-match" : ""}`}
              data-testid="workshop-typing-status"
              role="status"
              aria-live="polite"
            >
              {composing
                ? "IME…"
                : isMatch
                  ? copy.matched
                  : normalizedTyped.length === 0
                    ? copy.startTyping
                    : copy.keepTrying}
            </span>
          </div>
          <p className="target-text">{activeTerm}</p>
          <div
            className="workshop-typing-feedback"
            data-testid="workshop-typing-feedback"
            aria-live="polite"
          >
            <div className="workshop-char-track">
              {charFeedback.map((item, idx) => (
                <span key={idx} className={`workshop-char-${item.state}`}>
                  {item.ch === " " ? "\u00A0" : item.ch}
                </span>
              ))}
              {extraTyped && <span className="workshop-char-mismatch">{extraTyped}</span>}
            </div>
            <button
              type="button"
              className={isMatch ? "primary workshop-inline-next" : "workshop-inline-next"}
              data-testid="workshop-typing-next"
              onClick={() => selectTargetByIndex(safeIndex + 1)}
            >
              {copy.nextSample}
            </button>
          </div>
          <label htmlFor={typingInputId} className="visually-hidden">
            {t("typing")}
          </label>
          <ChineseInput
            id={typingInputId}
            name="workshopTyping"
            enabled={language === "zh"}
            locale={locale}
            aria-label={t("typing")}
            placeholder={
              language === "zh"
                ? locale === "vi"
                  ? "Gõ Pinyin (vd: ni hao) để chọn chữ Hán…"
                  : "Type Pinyin or Chinese characters…"
                : language === "vi"
                  ? locale === "vi"
                    ? `Gõ lại "${activeTerm}" tại đây…`
                    : locale === "zh"
                      ? `在此输入 "${activeTerm}"…`
                      : `Type "${activeTerm}" here…`
                  : locale === "vi"
                    ? `Gõ lại "${activeTerm}" tại đây…`
                    : `Type "${activeTerm}" here…`
            }
            value={typed}
            maxLength={2048}
            onChange={(e) => {
              setTyped(e.target.value);
              cache(
                workshopKey(user.id, `text-${language}`, activeTerm),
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
            <>
              {savedHanzi.length > 0 && (
                <div
                  className="workshop-saved-hanzi-strip"
                  data-testid="workshop-saved-hanzi-strip"
                >
                  <span className="workshop-saved-hanzi-label">
                    {locale === "vi"
                      ? "Chữ đã lưu từ bài học"
                      : locale === "zh"
                        ? "课程收藏汉字"
                        : "Saved from lessons"}
                  </span>
                  <div className="workshop-saved-hanzi-list">
                    {savedHanzi.map((ch) => (
                      <span key={ch} className="workshop-saved-hanzi-chip">
                        <button
                          type="button"
                          data-testid={`saved-hanzi-btn-${ch}`}
                          className={ch === character ? "selected" : ""}
                          onClick={() => chooseCharacterAndPractice(ch)}
                        >
                          {ch}
                        </button>
                        <button
                          type="button"
                          className="workshop-saved-hanzi-remove"
                          data-testid={`saved-hanzi-remove-${ch}`}
                          aria-label={
                            locale === "vi"
                              ? `Xóa chữ ${ch}`
                              : locale === "zh"
                                ? `移除 ${ch}`
                                : `Remove ${ch}`
                          }
                          onClick={() => setSavedHanzi(removeSavedHanzi(user.id, ch))}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <Handwriting
                character={character}
                userId={user.id}
                locale={locale}
                onCharacterChange={chooseCharacter}
                autoPracticeToken={autoPracticeToken}
              />
              <div className="action-row workshop-draw-actions">
                <button
                  type="button"
                  className="primary"
                  data-testid="workshop-draw-next"
                  onClick={() => selectTargetByIndex(safeIndex + 1)}
                >
                  {copy.doneNext}
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="target-text">{activeTerm}</p>
              <p className="workshop-target-cue muted">{copy.traceHint}</p>
              <FreehandPad
                strokes={strokes}
                guideText={activeTerm}
                onNext={() => selectTargetByIndex(safeIndex + 1)}
                nextLabel={copy.doneNext}
                onChange={(value) => {
                  setStrokes(value);
                  cache(
                    workshopKey(user.id, "latin-drawing", activeTerm),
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
        className="workshop-studio-accordion"
        data-testid="workshop-upgrade-studios"
        data-no-tilt
        open={upgradeOpen}
        onToggle={(e) => setUpgradeOpen((e.currentTarget as HTMLDetailsElement).open)}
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
                language={language === "zh" ? "zh" : language === "vi" ? "vi" : "en"}
                lessonText={lesson.data?.text}
                audioLocale={lesson.data?.audioLocale}
              />
            )}
            {activeUpgradeTab === "dictation" && (
              <DictationStudio
                locale={locale}
                language={language === "zh" ? "zh" : language === "vi" ? "vi" : "en"}
                lesson={lesson.data}
              />
            )}
            {activeUpgradeTab === "graph" && (
              <MorphemeKnowledgeGraph term={character} locale={locale} />
            )}
            {activeUpgradeTab === "roleplay" && (
              <RoleplayStudio
                locale={locale}
                initialLanguage={language === "zh" ? "zh" : language === "vi" ? "vi" : "en"}
              />
            )}
            {activeUpgradeTab === "voice" && (
              <VoiceProfilePicker locale={locale} />
            )}
          </div>
        )}
      </details>
      <Alert>{lesson.error}</Alert>
    </div>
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
  language: ArenaLanguage;
  locale: Locale;
  lessonWords: Array<{ term: string; meaning: string; pinyin?: string }>;
}) {
  const c = ARENA_LABELS[locale];
  const recallInputId = useId();
  const pool = useMemo(
    () => mergeArenaWords(lessonWords, language, locale, 6),
    [lessonWords, language, locale],
  );
  const [mode, setMode] = useState<GameMode>("match-blitz");
  const [difficulty, setDifficulty] = useState<GameDifficulty>("standard");
  const [dailyChallenge, setDailyChallenge] = useState(false);
  const [autoPronounce, setAutoPronounce] = useState(false);
  const [savedMissedToSrs, setSavedMissedToSrs] = useState(false);
  const [progress, setProgress] = useState(() => readArenaProgress(userId));
  const [focusMissed, setFocusMissed] = useState<string[]>([]);
  const [roundKey, setRoundKey] = useState(0);
  const dailySeed = dailyChallenge ? dailyChallengeDateSeed() : undefined;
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
  const [started, setStarted] = useState(false);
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

  const bestKey = `${language}:${mode}:${difficulty}${dailyChallenge ? `:daily:${dailySeed}` : ""}`;
  const bestScore = progress.bestScores[bestKey] ?? 0;
  const audioLocale = language === "zh" ? "zh-CN" : language === "vi" ? "vi-VN" : "en-US";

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

  function resetRoundState(
    nextDiff = difficulty,
    missedOverride: string[] = [],
    autoStart = false,
  ) {
    clearFlipTimer();
    const nextCfg = difficultyConfig(nextDiff);
    const nextDeck = selectArenaDeck(pool, progress.mastery, 6, missedOverride, Date.now(), dailySeed);
    setDeck(nextDeck);
    setFocusMissed(missedOverride);
    setSavedMissedToSrs(false);
    scoreRef.current = 0;
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setCorrectCount(0);
    setAttemptsCount(0);
    setMissedTerms([]);
    setResponseTimes([]);
    setFeedback("");
    setStarted(autoStart);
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
    if (autoStart) setRoundKey((k) => k + 1);
  }

  function prepareIdleRound(nextDiff = difficulty) {
    resetRoundState(nextDiff, [], false);
  }

  function startRound(
    _nextMode = mode,
    nextDiff = difficulty,
    missedOverride: string[] = [],
  ) {
    resetRoundState(nextDiff, missedOverride, true);
  }

  useEffect(() => {
    prepareIdleRound(difficulty);
    return () => clearFlipTimer();
  }, [pool, mode, difficulty, dailyChallenge]);

  useEffect(() => {
    if (!started || finished || cfg.timeLimitSec <= 0) return;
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
  }, [started, finished, cfg.timeLimitSec, roundKey]);

  useEffect(() => {
    if (finished) {
      persistBestScore(scoreRef.current);
      if (userId !== "guest" && attemptsCount >= 1 && roundActivityPostedRef.current !== roundKey) {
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
    if (autoPronounce && started && !finished && currentCard && (mode === "reflex-sprint" || mode === "typing-recall")) {
      playDialogueSpeech(currentCard.term, audioLocale);
    }
  }, [autoPronounce, started, finished, quizIndex, mode, currentCard?.term, audioLocale]);

  useEffect(() => {
    if (!started || finished || mode !== "reflex-sprint") return;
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
  }, [started, finished, mode, quizOptions]);

  useEffect(() => {
    const onArenaHotkey = (ev: globalThis.KeyboardEvent) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      const t = ev.target as HTMLElement | null;
      if (t && (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) || t.isContentEditable)) return;
      if (ev.key.toLowerCase() === "r" && started && !finished && currentCard) {
        ev.preventDefault();
        playDialogueSpeech(currentCard.term, audioLocale);
      } else if (ev.key === "Enter" && (!started || finished)) {
        if (t && ["BUTTON", "A"].includes(t.tagName)) return;
        ev.preventDefault();
        startRound(mode, difficulty, finished && missedTerms.length > 0 ? missedTerms : []);
      }
    };
    window.addEventListener("keydown", onArenaHotkey);
    return () => window.removeEventListener("keydown", onArenaHotkey);
  }, [started, finished, currentCard?.term, audioLocale, mode, difficulty, missedTerms]);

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
        <button
          type="button"
          data-testid="arena-daily-toggle"
          className={dailyChallenge ? "selected" : ""}
          aria-pressed={dailyChallenge}
          onClick={() => setDailyChallenge((v) => !v)}
        >
          {locale === "vi" ? "Thử thách ngày" : locale === "zh" ? "每日挑战" : "Daily Challenge"}
        </button>
        <button
          type="button"
          data-testid="arena-autopronounce-toggle"
          className={autoPronounce ? "selected" : ""}
          aria-pressed={autoPronounce}
          onClick={() => setAutoPronounce((v) => !v)}
        >
          <AppIcon name="volume" size={14} />
          <span>{locale === "vi" ? "Tự phát âm" : locale === "zh" ? "自动朗读" : "Auto Audio"}</span>
        </button>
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

      {!started && !finished && (
        <div className="arena-start-stage" data-testid="arena-start-screen">
          <div className="arena-start-summary">
            <strong>{c.modes[mode]}</strong>
            <p className="muted">
              {c.diffs[difficulty]} ·{" "}
              {cfg.timeLimitSec > 0
                ? `${cfg.timeLimitSec}s`
                : locale === "vi"
                  ? "Không giới hạn thời gian"
                  : locale === "zh"
                    ? "不限时"
                    : "Untimed"}{" "}
              · {deck.length}{" "}
              {locale === "vi" ? "từ vựng" : locale === "zh" ? "个词汇" : "terms"}
            </p>
          </div>
          <button
            type="button"
            className="primary arena-start-btn"
            data-testid="arena-start-btn"
            onClick={() => startRound(mode, difficulty, [])}
          >
            <Play size={16} weight="fill" aria-hidden="true" />
            <span>
              {locale === "vi"
                ? "Bắt đầu"
                : locale === "zh"
                  ? "开始挑战"
                  : "Start"}
            </span>
          </button>
        </div>
      )}

      {started && !finished && mode === "match-blitz" && (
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

      {started && !finished && mode === "reflex-sprint" && currentCard && (
        <div style={{ display: "grid", gap: "12px" }}>
          <div className="arena-prompt-stage">
            <strong style={{ fontSize: "1.6rem" }}>{currentCard.term}</strong>
            <button
              type="button"
              className="mini-pill"
              aria-label={locale === "vi" ? "Nghe phát âm (R)" : locale === "zh" ? "朗读发音 (R)" : "Listen (R)"}
              onClick={() => playDialogueSpeech(currentCard.term, audioLocale)}
            >
              <AppIcon name="volume" size={14} />
              <span>R</span>
            </button>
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

      {started && !finished && mode === "memory-flip" && (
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

      {started && !finished && mode === "typing-recall" && currentCard && (
        <form
          className="arena-typing-box"
          onSubmit={(ev) => {
            ev.preventDefault();
            handleTypingSubmit();
          }}
        >
          <div className="arena-prompt-stage">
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
          <label htmlFor={recallInputId} className="visually-hidden">
            {c.typePrompt}
          </label>
          <input
            id={recallInputId}
            name="arenaTypingRecall"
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
            {missedTerms.length > 0 && (
              <div className="arena-missed-review" data-testid="arena-missed-review" style={{ display: "grid", gap: "8px", marginTop: "8px" }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {missedTerms.map((term) => {
                    const entry = pool.find((w) => w.term === term);
                    return (
                      <span key={term} className="badge">
                        <strong>{term}</strong>{entry ? ` · ${entry.meaning}` : ""}
                      </span>
                    );
                  })}
                </div>
                <button
                  type="button"
                  data-testid="arena-save-missed-srs"
                  className="mini-pill"
                  disabled={savedMissedToSrs}
                  onClick={() => {
                    let q = readMinedCards(userId);
                    for (const term of missedTerms) {
                      const entry = pool.find((w) => w.term === term);
                      q = upsertMinedCard(
                        q,
                        createMinedCard({
                          term,
                          sentence: entry ? `${term} — ${entry.meaning}` : term,
                          language: language === "zh" ? "zh" : language === "vi" ? "vi" : "en",
                          sourceTitle: c.title,
                          meaningVi: locale === "vi" ? entry?.meaning : undefined,
                          meaningEn: locale === "en" ? entry?.meaning : undefined,
                        }),
                      );
                    }
                    saveMinedCards(userId, q);
                    setSavedMissedToSrs(true);
                  }}
                >
                  {savedMissedToSrs
                    ? locale === "vi" ? "✓ Đã lưu vào SRS" : locale === "zh" ? "✓ 已存入 SRS" : "✓ Saved to SRS"
                    : locale === "vi" ? "+ Lưu từ sai vào SRS" : locale === "zh" ? "+ 错词存入 SRS" : "+ Save Missed to SRS"}
                </button>
              </div>
            )}
          <div className="action-row">
            {missedTerms.length > 0 && (
              <button
                type="button"
                className="primary"
                onClick={() => startRound(mode, difficulty, missedTerms)}
              >
                <AppIcon name="rotate-ccw" size={15} />
                <span>{c.rematch} ({missedTerms.length})</span>
              </button>
            )}
            <button type="button" onClick={() => startRound(mode, difficulty, [])}>
              <AppIcon name="refresh" size={15} />
              <span>{c.newRound}</span>
            </button>
          </div>
        </div>
      )}

      {started && feedback && !finished && <p role="status">{feedback}</p>}
      {started && !finished && (
        <div className="action-row">
          <button type="button" onClick={() => startRound(mode, difficulty, [])}>
            <AppIcon name="refresh" size={15} />
            <span>{c.newRound}</span>
          </button>
          <button type="button" onClick={() => prepareIdleRound(difficulty)}>
            <Stop size={15} weight="bold" aria-hidden="true" />
            <span>{locale === "vi" ? "Dừng" : locale === "zh" ? "结束" : "Stop"}</span>
          </button>
        </div>
      )}
    </section>
  );
}
