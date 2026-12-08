import React, { useEffect, useRef, useState } from "react";
import type { WorkFeedback } from "../../../packages/contracts/productive-work.js";
import { text } from "./i18n.js";
import { useApp } from "./context.js";
import { api, type DisplayError } from "./api.js";
import { Alert } from "./ui.js";
import { writingCopy } from "./writing-copy.js";
import { lookupHanziOrWord } from "./sino-vietnamese-dictionary.js";
import { useHanziDictionary } from "./use-hanzi-dictionary.js";
import { AppIcon } from "./app-icons.js";

export interface MistakeClinicItem {
  code: string;
  message: Record<string, string>;
  evidence: string;
  replacement?: string;
  practice: Record<string, string>;
  lessonId?: string;
  lessonTitle?: string;
  language?: string;
  date?: string;
}

export function getMnemonicAdvice(
  item: MistakeClinicItem,
  locale: "vi" | "en" | "zh" = "vi",
): {
  tip: string;
  sinoReading?: string;
  radicalNote?: string;
} {
  const repl = item.replacement || "";
  const ev = item.evidence || "";

  // 1. Chinese Negative 是 vs 有
  if (ev.includes("没是") || repl.includes("不是")) {
    return {
      tip:
        locale === "vi"
          ? "Mẹo nhớ: '是' luôn đi với '不' thành '不是' (không phải là); '有' luôn đi với '没' thành '没有' (không có). Tuyệt đối không bao giờ dùng '没是' hay '不有'!"
          : locale === "zh"
            ? "助记口诀：“是”配“不”成“不是”；“有”配“没”成“没有”。切记不可混淆用作“没是”或“不有”！"
            : "Mnemonic: 'Shì' (to be) pairs with 'Bù' ('Bù shì' = is not); 'Yǒu' (to have) pairs with 'Méi' ('Méiyǒu' = do not have). Never use 'Méi shì' or 'Bù yǒu'!",
      sinoReading: "HÁN TỰ: BẤT THỊ (不是)",
    };
  }
  if (ev.includes("不有") || repl.includes("没有")) {
    return {
      tip:
        locale === "vi"
          ? "Mẹo nhớ: Phủ định của '有' bắt buộc phải dùng '没' thành '没有' (không có), không được dùng '不有'."
          : locale === "zh"
            ? "助记：“有”的否定形式唯一固定为“没有”，绝不可用“不有”。"
            : "Mnemonic: The negation of 'Yǒu' is strictly 'Méiyǒu' (do not have), never 'Bù yǒu'.",
      sinoReading: "HÁN TỰ: MỘT HỮU (没有)",
    };
  }

  // 2. Chinese Hanzi Lookup
  const hanChars = (repl + ev).match(/\p{Script=Han}/gu);
  if (hanChars && hanChars.length > 0) {
    const targetLookup = lookupHanziOrWord(repl.trim() || hanChars[0]!);
    if (targetLookup) {
      const charInfo = targetLookup.chars[0];
      const rad = charInfo ? (
        locale === "zh" ? `部首 ${charInfo.radical} (${charInfo.radicalName})` :
        locale === "vi" ? `Bộ ${charInfo.radical} (${charInfo.radicalName})` :
        `Radical ${charInfo.radical} (${charInfo.radicalName})`
      ) : "";
      const morpheme = charInfo?.morphemeNote[locale] || charInfo?.morphemeNote.vi || "";
      return {
        tip:
          locale === "vi"
            ? `Mẹo chiết tự: ${morpheme || "Phân tích bộ thủ và liên tưởng hình tượng để ghi nhớ bền vững."}`
            : locale === "zh"
              ? `字形字源助记：${charInfo?.morphemeNote.zh || "通过偏旁部首表意特征加深联想记忆。"}`
              : `Morpheme Mnemonic: ${charInfo?.morphemeNote.en || "Analyze radical meaning to reinforce visual memory."}`,
        sinoReading: targetLookup.sinoVietnamese ? (
          locale === "zh" ? `汉越读音: ${targetLookup.sinoVietnamese}` :
          locale === "vi" ? `Âm Hán-Việt: ${targetLookup.sinoVietnamese}` :
          `Sino-Vietnamese: ${targetLookup.sinoVietnamese}`
        ) : undefined,
        radicalNote: rad || undefined,
      };
    }
  }

  // 3. English Be-verb Agreement
  if (
    item.code === "be-verb" ||
    ev.includes("I are") ||
    ev.includes("He am") ||
    ev.includes("You is") ||
    repl.includes("I am") ||
    repl.includes("He is") ||
    repl.includes("You are")
  ) {
    return {
      tip:
        locale === "vi"
          ? "Mẹo nhớ ngôi thứ: 'I am', 'He/She/It is', 'You/We/They are'. Chủ ngữ số ít dùng 'is', số nhiều dùng 'are'!"
          : locale === "zh"
            ? "人称口诀：我用 am，你用 are，is 连着他/她/它；单数 is，复数 are！"
            : "Subject-Verb Mnemonic: 'I am', 'He/She/It is', 'You/We/They are'. Singular takes 'is', plural takes 'are'!",
    };
  }

  // 4. Repetition
  if (item.code === "repetition") {
    return {
      tip:
        locale === "vi"
          ? "Mẹo diễn đạt: Thay vì lặp lại từ nhiều lần, hãy dùng đại từ thay thế (nó, điều đó, họ) hoặc liên từ kết nối."
          : locale === "zh"
            ? "表达技巧：避免机械重复同一词汇，可使用代词或近义词丰富句式层次。"
            : "Style Mnemonic: Avoid verbatim repetition; utilize pronouns (it, they, this) or transitional synonyms.",
    };
  }

  // 5. General Practice fallback
  const practiceGuide = item.practice ? text(item.practice, locale) : "";
  return {
    tip:
      locale === "vi"
        ? `Mẹo phản xạ: ${practiceGuide || "Đọc to câu chuẩn hóa 3 lần theo nhịp điệu để tai và não ghi nhớ cấu trúc tự nhiên."}`
        : locale === "zh"
          ? `记忆贴士：${practiceGuide || "大声朗读标准句型3遍，让语音语调形成肌肉记忆与听觉条件反射。"}`
          : `Practice Tip: ${practiceGuide || "Read the corrected phrase aloud three times with cadence to reinforce auditory memory."}`,
  };
}

export function MistakeClinicDeck({
  issues,
  explanation,
  onRetrySentence,
  onOpenLesson,
}: {
  issues: MistakeClinicItem[];
  explanation: string;
  onRetrySentence?: (sentence: string) => void;
  onOpenLesson?: (lessonId: string) => void;
}) {
  const { locale } = useApp();
  useHanziDictionary(issues.some(item => /\p{Script=Han}/u.test((item.replacement ?? "") + item.evidence)));
  const [retryingIdx, setRetryingIdx] = useState<number | null>(null);
  const [drillInput, setDrillInput] = useState("");

  const handleStartRetry = (index: number) => {
    const item = issues[index];
    const targetCorrect =
      item ? (item.replacement || (item.practice ? text(item.practice, explanation) : "")) : "";
    if (retryingIdx === index) {
      setRetryingIdx(null);
      setDrillInput("");
    } else {
      setRetryingIdx(index);
      // Pre-fill target sentence so learner can immediately drill without empty stall
      setDrillInput(targetCorrect || (item ? item.evidence : ""));
      if (onRetrySentence && item) {
        onRetrySentence(targetCorrect || item.evidence);
      }
      setTimeout(() => {
        const drawer = document.getElementById(`clinic-drill-drawer-${index}`);
        if (drawer) {
          drawer.scrollIntoView({ behavior: "smooth", block: "center" });
          const input = drawer.querySelector<HTMLInputElement>("input.clinic-drill-input");
          if (input) input.focus();
        }
      }, 60);
    }
  };

  return (
    <ul className="issues-cards-list mistake-clinic-list">
      {issues.map((item, index) => {
        const targetCorrect =
          item.replacement || (item.practice ? text(item.practice, explanation) : "");
        const mnemonic = getMnemonicAdvice(item, locale as "vi" | "en" | "zh");
        const isRetrying = retryingIdx === index;
        const isMatched =
          drillInput.trim().length > 0 &&
          (drillInput.trim().toLowerCase() === targetCorrect.trim().toLowerCase() ||
            (item.replacement && drillInput.trim().includes(item.replacement.trim())));

        return (
          <li className="issue-card clinic-error-card" key={index} data-testid={`clinic-issue-card-${index}`}>
            {/* Optional lesson context header when used in history */}
            {(item.lessonTitle || item.language) && (
              <div className="clinic-card-meta-bar">
                {item.language && (
                  <span className={`clinic-lang-badge lang-badge-${item.language}`}>
                    {item.language.toUpperCase()}
                  </span>
                )}
                {item.lessonTitle && (
                  <strong className="clinic-lesson-name">{item.lessonTitle}</strong>
                )}
                {item.date && (
                  <span className="clinic-date-text">
                    {new Date(item.date).toLocaleDateString(locale)}
                  </span>
                )}
              </div>
            )}

            {/* Error Message Header */}
            <div className="clinic-issue-header">
              <span className="clinic-warning-icon">
                <AppIcon name="warning" tone="amber" size={16} />
              </span>
              <p className="issue-message">{text(item.message, explanation)}</p>
            </div>

            {/* 4-Step Error Clinic Progression */}
            <div className="clinic-four-steps-grid">
              {/* Step 1: Lỗi đã mắc */}
              <div className="clinic-step-box mistake-step">
                <span className="clinic-step-tag error-tag" style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <AppIcon name="close" tone="rose" size={13} />
                  {locale === "vi" ? "Lỗi đã mắc:" : locale === "zh" ? "原错题表达：" : "Mistake:"}
                </span>
                <blockquote className="issue-evidence clinic-evidence-text">
                  <span className="evidence-orig">{item.evidence}</span>
                </blockquote>
              </div>

              {/* Step 2: Cách viết / dùng chuẩn */}
              <div className="clinic-step-box standard-step">
                <span className="clinic-step-tag standard-tag" style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <AppIcon name="check" tone="emerald" size={13} />
                  {locale === "vi" ? "Cách dùng chuẩn:" : locale === "zh" ? "规范表达：" : "Standard Correction:"}
                </span>
                <div className="clinic-standard-content">
                  <strong className="replacement-text clinic-correct-text">{targetCorrect}</strong>
                </div>
              </div>

              {/* Step 3: Mẹo nhớ nhanh / Chiết tự vui */}
              <div className="clinic-step-box mnemonic-step">
                <div className="mnemonic-tag-row">
                  <span className="clinic-step-tag mnemonic-tag" style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                    <AppIcon name="lightbulb" tone="amber" size={14} />
                    {locale === "vi" ? "Mẹo nhớ nhanh:" : locale === "zh" ? "助记口诀/字形解析：" : "Mnemonic Tip:"}
                  </span>
                  {mnemonic.sinoReading && (
                    <span className="clinic-sino-pill">{mnemonic.sinoReading}</span>
                  )}
                  {mnemonic.radicalNote && (
                    <span className="clinic-radical-pill">{mnemonic.radicalNote}</span>
                  )}
                </div>
                <p className="clinic-mnemonic-text">{mnemonic.tip}</p>
              </div>

              {/* Step 4: Nút Luyện lại ngay câu này (1-Tap Retry) */}
              <div className="clinic-step-box retry-action-step">
                <button
                  type="button"
                  className={`clinic-retry-btn ${isRetrying ? "active" : ""}`}
                  onClick={() => handleStartRetry(index)}
                  data-testid={`clinic-retry-btn-${index}`}
                  title={locale === "zh" ? "一键重练此句 (1-Tap Retry)" : (locale === "vi" ? "Luyện lại ngay câu này (1-Tap Retry)" : "1-Tap Retry This Sentence")}
                  aria-label={locale === "zh" ? "一键重练此句 (1-Tap Retry)" : (locale === "vi" ? "Luyện lại ngay câu này (1-Tap Retry)" : "1-Tap Retry This Sentence")}
                >
                  <span className="btn-icon">
                    <AppIcon name="rotate-ccw" size={14} />
                  </span>
                  <span>
                    {isRetrying
                      ? (locale === "vi" ? "Đang luyện tập..." : locale === "zh" ? "正在练习中..." : "Practicing...")
                      : (locale === "vi" ? "Luyện lại (1-Tap Retry)" : locale === "zh" ? "重练此句 (1-Tap Retry)" : "1-Tap Retry")}
                  </span>
                </button>
                {onOpenLesson && item.lessonId && (
                  <button
                    type="button"
                    className="clinic-open-lesson-btn"
                    onClick={() => onOpenLesson(item.lessonId!)}
                  >
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                      {locale === "zh" ? "打开课程" : (locale === "vi" ? "Mở bài học" : "Open Lesson")}
                      <AppIcon name="external-link" size={13} />
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Interactive Inline Retype Drill Drawer */}
            {isRetrying && (
              <div className="clinic-inline-drill-drawer" id={`clinic-drill-drawer-${index}`} data-testid={`clinic-drill-drawer-${index}`}>
                <div className="drill-drawer-header">
                  <span className="drill-label" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                    <AppIcon name="pencil" tone="cyan" size={14} />
                    {locale === "vi"
                      ? "Gõ lại chính xác câu / từ chuẩn bên dưới để xóa lỗi:"
                      : locale === "zh"
                        ? "请在下方输入正确句子以纠正错误："
                        : "Retype the corrected sentence below to master it:"}
                  </span>
                  <code className="drill-target-hint">{targetCorrect}</code>
                </div>

                <div className="drill-input-row">
                  <input
                    type="text"
                    className={`clinic-drill-input ${isMatched ? "matched" : ""}`}
                    value={drillInput}
                    onChange={(e) => setDrillInput(e.target.value)}
                    placeholder={locale === "zh" ? "在此输入正确句子..." : (locale === "vi" ? "Gõ lại câu chuẩn tại đây..." : "Type the correct sentence...")}
                    autoFocus
                  />
                  {isMatched && (
                    <span className="match-success-badge" data-testid="clinic-match-success">
                      <AppIcon name="check" tone="emerald" size={13} />
                      <span>{locale === "vi" ? "Chính xác 100%!" : locale === "zh" ? "完全正确！" : "100% Match!"}</span>
                    </span>
                  )}
                </div>

                {isMatched && (
                  <div className="drill-actions-bottom">
                    {onRetrySentence && (
                      <button
                        type="button"
                        className="adopt-sentence-btn"
                        onClick={() => {
                          onRetrySentence(targetCorrect);
                          setRetryingIdx(null);
                        }}
                      >
                        {locale === "zh" ? "插入草稿 ➔" : (locale === "vi" ? "Chèn câu chuẩn này vào bài viết ➔" : "Insert into draft ➔")}
                      </button>
                    )}
                    <button
                      type="button"
                      className="finish-drill-btn"
                      onClick={() => setRetryingIdx(null)}
                    >
                      <AppIcon name="check" tone="emerald" size={13} />
                      <span>{locale === "zh" ? "已纠正完成" : locale === "vi" ? "Đã khắc phục xong" : "Done"}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const copy = {
  en: {
    title: "Feedback on this response",
    change: "What to revise",
    next: "Try next",
    observed: "What your response shows",
    compare:
      "Compare your ideas with the model and check each requirement below.",
    focus: "Optional words to practise",
    history: "Earlier feedback",
    retry: "Retry",
    revision: "Response",
  },
  vi: {
    title: "Nhận xét bài nộp",
    change: "Phần cần sửa",
    next: "Luyện tiếp",
    observed: "Điều ghi nhận trong bài",
    compare:
      "Đối chiếu ý của bạn với câu mẫu và kiểm tra từng yêu cầu bên dưới.",
    focus: "Từ có thể luyện thêm",
    history: "Nhận xét trước đây",
    retry: "Thử lại",
    revision: "Bản bài nộp",
  },
  zh: {
    title: "本次作答反馈",
    change: "需要修改",
    next: "接下来练习",
    observed: "已观察到的内容",
    compare: "对照范文中的意思，并逐项检查下面的要求。",
    focus: "可进一步练习的词语",
    history: "以往反馈",
    retry: "重试",
    revision: "作答版本",
  },
};
export function FeedbackDetails({
  feedback,
  explanation,
  onRetrySentence,
  onOpenLesson,
}: {
  feedback: WorkFeedback;
  explanation: string;
  onRetrySentence?: (sentence: string) => void;
  onOpenLesson?: (lessonId: string) => void;
}) {
  const { locale } = useApp(),
    c = copy[locale];
  return (
    <div className="feedback-details">
      {feedback.targetMatch && (
        <div className="target-match-capsule" data-testid="writing-target-match">
          <div className="target-match-header">
            <span className="match-label">
              <strong>{writingCopy(locale).match}</strong>
            </span>
            <span className="match-percent">{feedback.targetMatch.percent}%</span>
          </div>
          <div
            className="target-match-meter-track"
            role="progressbar"
            aria-valuenow={feedback.targetMatch.percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="target-match-meter-fill"
              style={{
                width: `${Math.min(100, Math.max(0, feedback.targetMatch.percent))}%`,
              }}
            />
          </div>
        </div>
      )}
      {!!feedback.observed.length && <h4>{c.observed}</h4>}
      {feedback.observed.length > 0 && (
        <div className="observed-cards-list">
          {feedback.observed.map((item) => (
            <div className="observed-card" key={item.code}>
              <span className="observed-check"><AppIcon name="check" tone="emerald" size={14} /></span>
              <p>{text(item.message, explanation)}</p>
            </div>
          ))}
        </div>
      )}
      {feedback.issues.length > 0 && (
        <div className="issues-section mistake-clinic-section" data-testid="mistake-clinic-deck">
          <div className="clinic-deck-header">
            <span className="clinic-deck-badge">
              <span className="clinic-badge-icon">
                <AppIcon name="stethoscope" tone="cyan" size={18} />
              </span>
              <strong>
                {locale === "vi"
                  ? "Trạm Khắc Phục Lỗi Sai & Mẹo Ghi Nhớ (Error Clinic)"
                  : locale === "zh"
                    ? "错题诊所与字形助记 (Error Clinic)"
                    : "Mistake Clinic & Mnemonic Hub"}
              </strong>
            </span>
            <span className="clinic-count-badge">
              {feedback.issues.length}{" "}
              {locale === "zh" ? "项待修复问题" : (locale === "vi" ? "lỗi cần sửa" : "issues to resolve")}
            </span>
          </div>

          <MistakeClinicDeck
            issues={feedback.issues}
            explanation={explanation}
            onRetrySentence={onRetrySentence}
            onOpenLesson={onOpenLesson}
          />
        </div>
      )}
      {!feedback.targetMatch && (
        <>
          <p>{c.compare}</p>
          <details className="rubric-details">
            <summary>{c.next}</summary>
            <p className="target-text">{feedback.model}</p>
            <ul>
              {feedback.rubric.map((criterion, index) => (
                <li key={index}>{text(criterion, explanation)}</li>
              ))}
            </ul>
          </details>
        </>
      )}
      {!!feedback.focus.length && (
        <div className="mnemonic-tips-deck">
          <h4 className="mnemonic-deck-title">
            <span className="mnemonic-icon">
              <AppIcon name="lightbulb" tone="amber" size={18} />
            </span>
            <span>
              {locale === "vi"
                ? "Mẹo nhớ chữ & Từ vựng trọng tâm (Mnemonic Tips)"
                : locale === "zh"
                  ? "汉字字形助记与重点词汇 (Mnemonic)"
                  : "Mnemonic Tips & Key Vocabulary"}
            </span>
          </h4>
          <div className="mnemonic-cards-grid">
            {feedback.focus.map((item) => (
              <div className="mnemonic-card" key={item.text}>
                <div className="mnemonic-char-badge">
                  <strong className="target-text mnemonic-char">{item.text}</strong>
                  {item.pinyin && <span className="mnemonic-pinyin">{item.pinyin}</span>}
                </div>
                <p className="mnemonic-guide">{text(item.guide, explanation)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
export function ResponseFeedback({
  workId,
  feedback,
  explanation,
}: {
  workId: string;
  feedback: WorkFeedback;
  explanation: string;
}) {
  const { locale } = useApp(),
    c = copy[locale];
  const [history, setHistory] = useState<WorkFeedback[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<DisplayError>("");
  const controller = useRef<AbortController | null>(null),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      controller.current?.abort();
    };
  }, []);
  async function load() {
    if (busy) return;
    setBusy(true);
    setError("");
    const current = new AbortController();
    controller.current = current;
    try {
      const records = await api<WorkFeedback[]>(
        `/work/${encodeURIComponent(workId)}/feedback`,
        "GET",
        undefined,
        current.signal,
      );
      if (alive.current) setHistory(records);
    } catch (e) {
      if (alive.current && !current.signal.aborted) setError(e as Error);
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  return (
    <section className="work-feedback" aria-label={c.title} aria-live="polite">
      <h3>{c.title}</h3>
      <FeedbackDetails feedback={feedback} explanation={explanation} />
      <button type="button" disabled={busy} onClick={() => void load()}>
        {error ? c.retry : c.history}
      </button>
      <Alert>{error}</Alert>
      {history
        .filter((item) => item.inputRevision !== feedback.inputRevision)
        .map((item) => (
          <details key={item.inputRevision}>
            <summary>
              {c.revision} {item.inputRevision} ·{" "}
              {new Date(item.createdAt).toLocaleString(locale)}
            </summary>
            <FeedbackDetails feedback={item} explanation={explanation} />
          </details>
        ))}
    </section>
  );
}
