import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { requestExamFullscreen } from "./exam-fullscreen.js";
import { ExamFullscreenNotice, useExamFullscreen } from "./exam-fullscreen-notice.js";
import { useExamObservation } from "./use-exam-observation.js";
import { ExamObservationSummary } from "./exam-observation-summary.js";
import { ExamReviewPanel } from "./exam-review.js";
import { installExamSession, flushExamEvents } from "./exam-session.js";
import { OwnedAssessmentResultReview } from "./assessment-result.js";
import { examFeedbackCopy } from "./exam-feedback-copy.js";
import { readingParagraphs } from "./assessment-passage.js";
import { DialogueLine, playDialogueSpeech } from "./dialogue-speech.js";
import { PhoneticText } from "./phonetic-text.js";
import { extractLessonPhoneticAnnotations } from "./lesson-phonetics.js";
import { AppIcon } from "./app-icons.js";

const DictationStudio = lazy(() =>
  import("./dictation-studio.js").then((m) => ({ default: m.DictationStudio })),
);
const ShadowingStudio = lazy(() =>
  import("./shadowing-studio.js").then((m) => ({ default: m.ShadowingStudio })),
);
const ClickToMineText = lazy(() =>
  import("./click-to-mine.js").then((m) => ({ default: m.ClickToMineText })),
);
import type {
  Lesson,
  Attempt,
  Grade,
  Enrollment,
  Locale,
} from "../../../packages/contracts/index.js";
import { api, useData, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import { text } from "./i18n.js";
import { PageHeader, LoadState, Alert, Badge, ValidatedForm } from "./ui.js";
import { SpeechPractice } from "./speech.js";
import { AudioSample } from "./audio-sample.js";
import { ChineseInput } from "./chinese-input.js";
import { LearningUnitView } from "./learning-unit.js";
import { unitCopy } from "./unit-copy.js";
import { LessonNavigation, focusLessonSection } from "./lesson-navigation.js";
import {
  AssessmentWorkspace,
  type AttemptFormProps,
} from "./assessment-workspace.js";
import { assessmentCopy } from "./assessment-copy.js";
import {
  ChineseScriptVariantSwitch,
  formatWithScriptVariant,
  useChineseScriptVariant,
} from "./chinese-script-variants.js";
import { MorphemeInspectorModal } from "./morpheme-inspector-modal.js";
import type {
  PlacementPreparation,
  PlacementPreview,
} from "../../../packages/contracts/placement.js";

function renderInteractiveHanzi(
  content: string,
  currentLocale: string,
  onSelect: (term: string) => void
) {
  if (!content || !/\p{Script=Han}/u.test(content)) return content;
  const tokens = content.split(/(\p{Script=Han}+)/gu);
  return tokens.map((token, idx) => {
    if (/\p{Script=Han}+/u.test(token)) {
      return (
        <span
          key={idx}
          role="button"
          tabIndex={0}
          className="interactive-hanzi-token clickable"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(token);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              onSelect(token);
            }
          }}
          title={
            currentLocale === "vi"
              ? `Bấm để tra cứu chiết tự & âm Hán-Việt cho '${token}'`
              : currentLocale === "zh"
                ? `点击查阅 '${token}' 的字源与汉越音`
                : `Click to inspect morpheme & etymology for '${token}'`
          }
          style={{
            cursor: "pointer",
            textDecoration: "underline dotted rgba(56, 189, 248, 0.6)",
            textUnderlineOffset: "3px",
          }}
        >
          {token}
        </span>
      );
    }
    return token;
  });
}

export function LessonPage({
  lessonId,
  courseId,
}: {
  lessonId?: string;
  courseId?: string;
}) {
  const { t, locale, go, refresh, revision, user, setExamMode, studyFocus, setStudyFocus } = useApp();
  const [inspectingTerm, setInspectingTerm] = useState<string | null>(null);
  const [revealReadingInPractice, setRevealReadingInPractice] = useState(false);
  const [activeStudioTab, setActiveStudioTab] = useState<"dictation" | "shadowing" | "mine">("dictation");
  const [scriptVariant] = useChineseScriptVariant();
  const lessonPath = lessonId
    ? `/lessons/${encodeURIComponent(lessonId)}`
    : courseId
      ? `/courses/${encodeURIComponent(courseId)}`
      : "";
  const state = useData<Lesson>(lessonPath);
  const enrolled = useData<Enrollment[]>(user ? "/enrollments" : "", revision);
  const [attempt, setAttempt] = useState<Attempt | null>(null),
    [result, setResult] = useState<Grade | null>(null),
    [unaccepted, setUnaccepted] = useState(false),
    [error, setError] = useState<DisplayError>(""),
    [busy, setBusy] = useState(false),
    [savingPhonetics, setSavingPhonetics] = useState(false),
    [phoneticChoice, setPhoneticChoice] = useState<{
      enrollmentId: string;
      value: boolean;
    } | null>(null),
    [recovering, setRecovering] = useState(true),
    [secondary, setSecondary] = useState("");
  const [preparation, setPreparation] = useState<PlacementPreview | null>(null);
  const placementRequest = useRef<AbortController | null>(null);
  const placementRetake = useRef<string | undefined>(undefined);
  const enrollment = enrolled.data?.find(
    (e) => e.courseId === (courseId ?? state.data?.courseId),
  );
  const explain = enrollment?.explanationLocale ?? locale;
  const showPhonetics =
    phoneticChoice && phoneticChoice.enrollmentId === enrollment?.id
      ? phoneticChoice!.value
      : (enrollment?.showPhonetics ?? enrollment?.showPinyin ?? false);
  const assessment = !!courseId || attempt?.mode === "exam";
  const examActive = !!attempt && attempt.mode === "placement" && !result;
  const studyAttemptActive = !!attempt && attempt.mode !== "placement" && !result;
  const practiceActive = !!attempt && attempt.mode === "practice" && !result;
  useEffect(() => {
    setRevealReadingInPractice(false);
  }, [attempt?.id]);
  const leaveHandler = useRef<() => Promise<boolean>>(async () => false);
  leaveHandler.current = async () => {
    if (!attempt || !window.confirm(examFeedbackCopy(locale).confirm)) return false;
    await flushExamEvents(attempt.id);
    const grade = await api<Grade>(`/attempts/${attempt.id}/abandon`, "POST", {});
    setResult(grade);
    refresh();
    return true;
  };
  useEffect(() => {
    if (!examActive || !attempt) return;
    setExamMode?.(true);
    const release = installExamSession({id:attempt.id,leave:()=>leaveHandler.current()});
    const warn = (event: BeforeUnloadEvent) => {event.preventDefault();event.returnValue = "";};
    window.addEventListener("beforeunload", warn);
    return () => {release();setExamMode?.(false);window.removeEventListener("beforeunload", warn);};
  }, [examActive, attempt?.id, setExamMode]);
  useEffect(() => {
    if (!studyAttemptActive) return;
    setStudyFocus?.(true);
    return () => setStudyFocus?.(false);
  }, [studyAttemptActive, setStudyFocus]);
  useEffect(() => {
    return () => setStudyFocus?.(false);
  }, [setStudyFocus]);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (examActive || !event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key.toLowerCase() !== "f") return;
      event.preventDefault();
      setStudyFocus?.(!studyFocus);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [examActive, studyFocus, setStudyFocus]);
  const resultNode = useRef<HTMLElement>(null),
    errorNode = useRef<HTMLDivElement>(null);
  useEffect(() => {
    focusLessonSection(
      error ? errorNode.current : result ? resultNode.current : null,
    );
  }, [error, result]);
  async function start(mode: "practice" | "exam") {
    if (placementRequest.current) return;
    const controller = new AbortController();
    placementRequest.current = controller;
    setBusy(true);
    setError("");
    try {
      if (mode === "exam") await requestExamFullscreen();
      if (controller.signal.aborted) return;
      setResult(null);
      const issued = await api<Attempt>(
        "/attempts",
        "POST",
        {
          lessonId,
          mode,
        },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setAttempt(issued);
    } catch (e) {
      if (!controller.signal.aborted && (e as any)?.name !== "AbortError") setError(e as Error);
    } finally {
      if (!controller.signal.aborted) {
        placementRequest.current = null;
        setBusy(false);
      }
    }
  }
  async function loadPlacement(signal: AbortSignal, retakeOf?: string) {
    if (!courseId) return;
    const loaded = await api<PlacementPreparation>(
      `/courses/${encodeURIComponent(courseId)}/placement/preparation${retakeOf ? `?retakeOf=${encodeURIComponent(retakeOf)}` : ""}`,
      "GET",
      undefined,
      signal,
    );
    if (signal.aborted) return;
    placementRetake.current = retakeOf;
    setPreparation(loaded.preview);
    setAttempt(loaded.attempt);
    setResult(loaded.attempt?.result ?? null);
    setUnaccepted(false);
  }
  async function preparePlacement(retakeOf?: string) {
    if (placementRequest.current || !courseId) return;
    const controller = new AbortController();
    placementRequest.current = controller;
    setBusy(true);
    setError("");
    try {
      await loadPlacement(controller.signal, retakeOf);
    } catch (e) {
      if (!controller.signal.aborted && (e as any)?.name !== "AbortError") setError(e as Error);
    } finally {
      if (!controller.signal.aborted) {
        placementRequest.current = null;
        setBusy(false);
      }
    }
  }
  async function startPlacement() {
    if (!preparation || placementRequest.current) return;
    const controller = new AbortController();
    placementRequest.current = controller;
    setBusy(true);
    setError("");
    try {
      await requestExamFullscreen();
      if (controller.signal.aborted) return;
      const issued = await api<Attempt>(
        "/placement",
        "POST",
        {
          courseId,
          previewId: preparation.id,
          ...(preparation.retakeOf ? { retakeOf: preparation.retakeOf } : {}),
        },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setAttempt(issued);
      setResult(issued.result ?? null);
      setPreparation(null);
      setUnaccepted(false);
      refresh();
    } catch (e) {
      if (!controller.signal.aborted) setError(e as Error);
    } finally {
      if (!controller.signal.aborted) {
        placementRequest.current = null;
        setBusy(false);
      }
    }
  }
  useEffect(() => {
    if (!courseId && !lessonId) {
      setBusy(false);
      setRecovering(false);
      return;
    }
    const controller = new AbortController();
    setBusy(true);
    setRecovering(true);
    const request = courseId
      ? loadPlacement(controller.signal).then(() => undefined)
      : api<Attempt | null>(
          `/attempts/active?lessonId=${encodeURIComponent(lessonId!)}`,
          "GET",
          undefined,
          controller.signal,
        );
    request
      .then((value) => {
        if (!controller.signal.aborted && !courseId) {
          setAttempt(value ?? null);
          setResult(value?.result ?? null);
          setUnaccepted(false);
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted && (e as any)?.name !== "AbortError") setError(e);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setBusy(false);
          setRecovering(false);
        }
      });
    return () => {
      controller.abort();
      placementRequest.current?.abort();
    };
  }, [courseId, lessonId]);
  return (
    <>
      <LoadState {...state} />
      {error && (
        <div ref={errorNode} tabIndex={-1}>
          <Alert>{error}</Alert>
        </div>
      )}
      {state.data && (
        <>
          <PageHeader title={text(state.data.title, locale)}>
            {!examActive && setStudyFocus && (
              <button
                type="button"
                data-testid="study-focus-toggle"
                className={`study-focus-btn ${studyFocus ? "is-active" : ""}`}
                aria-pressed={!!studyFocus}
                onClick={() => setStudyFocus(!studyFocus)}
                title={
                  locale === "vi"
                    ? "Tập trung tối đa (Alt+F)"
                    : locale === "zh"
                      ? "专注学习模式 (Alt+F)"
                      : "Maximum focus (Alt+F)"
                }
              >
                <AppIcon name="target" size={15} />
                <span>
                  {studyFocus
                    ? locale === "vi"
                      ? "Thoát tập trung"
                      : locale === "zh"
                        ? "退出专注"
                        : "Exit focus"
                    : locale === "vi"
                      ? "Tập trung"
                      : locale === "zh"
                        ? "专注模式"
                        : "Focus mode"}
                </span>
              </button>
            )}
            <button
              onClick={() => go(`courses/${courseId ?? state.data!.courseId}`)}
            >
              {t("backCourse")}
            </button>
          </PageHeader>
          {!recovering && courseId && preparation && (
            <section
              className="card placement-preparation"
              aria-label={assessmentCopy(locale).preparation}
            >
              <h2>{assessmentCopy(locale).preparation}</h2>
              <p>
                {assessmentCopy(locale).questions}: {preparation.questionCount}
              </p>
              <p>
                {assessmentCopy(locale).duration}:{" "}
                {Math.ceil(preparation.durationSeconds / 60)}{" "}
                {assessmentCopy(locale).minutes}
              </p>
              <p className="exam-policy">{examFeedbackCopy(locale).policy}</p>
              <button type="button" disabled={busy} onClick={() => go('mock-exams')}>
                {locale === 'vi' ? 'Làm đề thi thử' : locale === 'zh' ? '开始模拟练习' : 'Practice Test'}
              </button>
              <button
                className="primary"
                disabled={busy}
                onClick={() => void startPlacement()}
              >
                {assessmentCopy(locale).start}
              </button>
            </section>
          )}
          {!recovering && courseId && error && (
            <div className="action-row">
              <button
                type="button"
                disabled={busy}
                onClick={() => void preparePlacement(placementRetake.current)}
              >
                {t("retry")}
              </button>
              <button type="button" onClick={() => go("courses")}>
                {t("courses")}
              </button>
            </div>
          )}
          {!recovering && !assessment && (
            <LessonNavigation lesson={state.data} />
          )}
          {recovering ? (
            <p>{t("loading")}</p>
          ) : assessment ? null : (
            <div className="lesson-layout">
              <section
                id="lesson-reading"
                data-lesson-section
                tabIndex={-1}
                className="card reading-card"
              >
                <AudioSample
                  lesson={state.data}
                  hideText={practiceActive && !revealReadingInPractice}
                  showPhonetics={showPhonetics}
                />
                {practiceActive && (
                  <div className="active-recall-bar">
                    <span>
                      {revealReadingInPractice
                        ? locale === "vi"
                          ? "Đang hiển thị bài đọc và từ vựng để đối chiếu."
                          : locale === "zh"
                            ? "当前已显示课文与词汇供对照。"
                            : "Passage and vocabulary revealed for checking."
                        : locale === "vi"
                          ? "Chế độ tự nhớ lại (Active Recall): Bài đọc đang tạm ẩn khi làm bài."
                          : locale === "zh"
                            ? "主动回忆模式：做题时暂时隐藏课文。"
                            : "Active Recall: passage hidden while you answer from memory."}
                    </span>
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => setRevealReadingInPractice((v) => !v)}
                    >
                      {revealReadingInPractice
                        ? locale === "vi"
                          ? "Ẩn bài đọc"
                          : locale === "zh"
                            ? "隐藏课文"
                            : "Hide passage"
                        : locale === "vi"
                          ? "Hiện bài đọc đối chiếu"
                          : locale === "zh"
                            ? "查看课文对照"
                            : "Reveal passage"}
                    </button>
                  </div>
                )}
                {(!practiceActive || revealReadingInPractice) && (
                <div className="lesson-bento-grid">
                  <div className="explanation-panel">
                  <div className="explanation-header-bar">
                    <label className="explanation-select-label">
                      {t("explanation")}
                      <select
                        aria-label={t("explanation")}
                        value={explain}
                        onChange={(e) => {
                          if (enrollment)
                            void api(
                              `/enrollments/${enrollment.id}/preferences`,
                              "PATCH",
                              {
                                explanationLocale: e.target.value,
                              },
                            )
                              .then(refresh)
                              .catch((e) => setError(e));
                        }}
                      >
                        <option value="vi">Tiếng Việt</option>
                        <option value="en">English</option>
                        <option value="zh">中文</option>
                      </select>
                    </label>
                    <div className="bilingual-toggle-cluster">
                      <span className="bilingual-toggle-label">{t("parallel")}:</span>
                      <div className="bilingual-chips-row">
                        <button
                          type="button"
                          className={`bilingual-chip ${secondary === "" ? "active" : ""}`}
                          onClick={() => setSecondary("")}
                        >
                          {locale === "vi" ? "Chỉ bản chính" : locale === "zh" ? "仅主语言" : "Primary only"}
                        </button>
                        {(["vi", "en", "zh"] as const)
                          .filter((loc) => loc !== explain)
                          .map((loc) => (
                            <button
                              type="button"
                              key={loc}
                              className={`bilingual-chip ${secondary === loc ? "active" : ""}`}
                              onClick={() => setSecondary(loc === secondary ? "" : loc)}
                            >
                              {loc === "vi" ? "Tiếng Việt" : loc === "en" ? "English" : "中文"}
                            </button>
                          ))}
                      </div>
                      <label className="visually-hidden">
                        {t("parallel")}
                        <select
                          aria-label={t("parallel")}
                          value={secondary}
                          onChange={(e) => setSecondary(e.target.value)}
                        >
                          <option value="">—</option>
                          <option value="vi">Tiếng Việt</option>
                          <option value="en">English</option>
                          <option value="zh">中文</option>
                        </select>
                      </label>
                    </div>
                  </div>

                  <div className="bilingual-explanation-container">
                    {secondary && secondary !== explain ? (
                      <div className="bilingual-explanation-grid">
                        <div className="bilingual-pane primary-pane">
                          <div className="bilingual-pane-header">
                            <span className="bilingual-tag primary-tag">
                              {explain === "vi" ? "Tiếng Việt" : explain === "zh" ? "中文" : "English"}
                            </span>
                            <span className="bilingual-role-label">
                              {locale === "vi" ? "Bản giải thích chính" : locale === "zh" ? "主要讲解" : "Primary Explanation"}
                            </span>
                          </div>
                          <div className="bilingual-pane-content">
                            <p className="bilingual-text">{renderInteractiveHanzi(text(state.data.explanation, explain), locale, setInspectingTerm)}</p>
                          </div>
                        </div>
                        <div className="bilingual-pane secondary-pane">
                          <div className="bilingual-pane-header">
                            <span className="bilingual-tag secondary-tag">
                              {secondary === "vi" ? "Tiếng Việt" : secondary === "zh" ? "中文" : "English"}
                            </span>
                            <span className="bilingual-role-label">
                              {locale === "vi" ? "Bản đối chiếu song ngữ" : locale === "zh" ? "双语对照" : "Parallel Reference"}
                            </span>
                          </div>
                          <div className="bilingual-pane-content">
                            <p className="bilingual-text parallel">{renderInteractiveHanzi(text(state.data.explanation, secondary), locale, setInspectingTerm)}</p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="bilingual-pane single-pane">
                        <p className="bilingual-text">{text(state.data.explanation, explain)}</p>
                        {secondary ? (
                          <p className="parallel">{text(state.data.explanation, secondary)}</p>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>
                <div className="vocabulary">
                  {state.data.vocabulary.map((v) => (
                    <div
                      key={v.term}
                      className="vocabulary-item-interactive"
                      onClick={() => setInspectingTerm(v.term)}
                      title={locale === "vi" ? "Bấm để tra cứu chiết tự & âm Hán-Việt" : "Click to inspect morpheme & etymology"}
                    >
                      <div className="vocab-term-row">
                        <strong className="target-text">
                          {formatWithScriptVariant(v.term, scriptVariant)}
                        </strong>
                        <div className="vocab-chip-actions">
                          <button
                            type="button"
                            className="vocab-speak-btn"
                            aria-label={`${t("listen")}: ${v.term}`}
                            title={t("listen")}
                            onClick={(e) => {
                              e.stopPropagation();
                              playDialogueSpeech(v.term, state.data!.audioLocale);
                            }}
                          >
                            <AppIcon name="volume" size={13} />
                          </button>
                          {/\p{Script=Han}/u.test(v.term) && (
                            <span className="vocab-inspect-badge" style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                              <AppIcon name="search" size={12} tone="cyan" />
                              Hán-Việt
                            </span>
                          )}
                        </div>
                      </div>
                      {showPhonetics && v.pinyin && (
                        <small className="phonetic-annotation">{v.pinyin}</small>
                      )}
                      <span>{text(v.meaning, explain)}</span>
                    </div>
                  ))}
                </div>
                </div>
                )}
              </section>
              <SpeechPractice lessonId={state.data.id} />
            </div>
          )}
          {!recovering && !assessment && state.data.unit && (
            <div className="lesson-phonetic-bar" style={{ flexWrap: "wrap", gap: 8, minWidth: 0 }}>
              <button
                type="button"
                className={`phonetic-toggle-pill ${showPhonetics ? "active" : ""}`}
                style={{ flexWrap: "wrap", minWidth: 0, maxWidth: "100%" }}
                aria-pressed={showPhonetics}
                disabled={!enrollment || enrolled.loading || savingPhonetics}
                onClick={async () => {
                  if (!enrollment || savingPhonetics) return;
                  const nextVal = !showPhonetics;
                  const previous = phoneticChoice;
                  setPhoneticChoice({
                    enrollmentId: enrollment.id,
                    value: nextVal,
                  });
                  setSavingPhonetics(true);
                  try {
                    await api(
                      `/enrollments/${enrollment.id}/preferences`,
                      "PATCH",
                      { showPhonetics: nextVal },
                    );
                    refresh();
                  } catch (error) {
                    setPhoneticChoice(previous);
                    setError(error as Error);
                  } finally {
                    setSavingPhonetics(false);
                  }
                }}
              >
                <span className="phonetic-toggle-icon" aria-hidden="true" style={{ display: "inline-flex", alignItems: "center" }}>
                  <AppIcon name="keyboard" size={14} tone="cyan" />
                </span>
                <span>
                  {locale === "vi"
                    ? "Hiện IPA / Pinyin khi luyện"
                    : locale === "zh"
                      ? "练习时显示拼音/音标"
                      : "Show IPA / Pinyin when practicing"}
                </span>
                <span className={`phonetic-toggle-indicator ${showPhonetics ? "on" : "off"}`} style={{ flexShrink: 0 }}>
                  {showPhonetics ? "ON" : "OFF"}
                </span>
              </button>
              {state.data.audioLocale.startsWith("zh") && (
                <ChineseScriptVariantSwitch locale={locale} />
              )}
            </div>
          )}
          {!recovering && !assessment && state.data.unit && (
            <LearningUnitView
              lesson={state.data}
              explanation={explain}
              secondary={secondary}
              showPinyin={showPhonetics}
              showPhonetics={showPhonetics}
              language={
                enrollment?.language ?? state.data.audioLocale.split("-")[0]!
              }
            />
          )}
          {!recovering && !assessment && state.data && (
            <section
              id="lesson-active-practice"
              data-lesson-section
              tabIndex={-1}
              className="card active-practice-section"
            >
              <div className="active-practice-head">
                <h2>
                  {locale === "vi"
                    ? "Luyện chủ động tại bài"
                    : locale === "zh"
                      ? "本课主动精练"
                      : "Active Lesson Practice"}
                </h2>
                <div className="active-practice-tabs" role="tablist">
                  {(
                    [
                      [
                        "dictation",
                        locale === "vi"
                          ? "Chép chính tả"
                          : locale === "zh"
                            ? "听写训练"
                            : "Dictation",
                      ],
                      [
                        "shadowing",
                        locale === "vi"
                          ? "Đọc nhại câu"
                          : locale === "zh"
                            ? "跟读训练"
                            : "Shadowing",
                      ],
                      [
                        "mine",
                        locale === "vi"
                          ? "Khai thác câu"
                          : locale === "zh"
                            ? "句中采词"
                            : "Word Mining",
                      ],
                    ] as const
                  ).map(([tabId, tabLabel]) => (
                    <button
                      key={tabId}
                      type="button"
                      role="tab"
                      aria-selected={activeStudioTab === tabId}
                      className={`studio-tab-btn ${activeStudioTab === tabId ? "is-active" : ""}`}
                      onClick={() => setActiveStudioTab(tabId)}
                    >
                      {tabLabel}
                    </button>
                  ))}
                </div>
              </div>
              <Suspense fallback={<p className="muted">{t("loading")}</p>}>
                {activeStudioTab === "dictation" ? (
                  <DictationStudio
                    locale={locale}
                    language={state.data.audioLocale.startsWith("zh") ? "zh" : "en"}
                    lesson={state.data}
                  />
                ) : activeStudioTab === "shadowing" ? (
                  <ShadowingStudio
                    locale={locale}
                    language={state.data.audioLocale.startsWith("zh") ? "zh" : "en"}
                    lessonText={state.data.text}
                    audioLocale={state.data.audioLocale}
                  />
                ) : (
                  <ClickToMineText
                    userId={user.id}
                    text={state.data.text}
                    language={state.data.audioLocale.startsWith("zh") ? "zh" : "en"}
                    sourceTitle={text(state.data.title, locale)}
                    locale={locale}
                  />
                )}
              </Suspense>
            </section>
          )}
          {!recovering && !courseId && !attempt && !result && (
            <div
              id="lesson-questions"
              data-lesson-section
              tabIndex={-1}
              className="action-row"
              aria-busy={busy}
            >
              <button
                className="primary"
                disabled={busy}
                onClick={() => void start("practice")}
              >
                {t("lessonPractice")}
              </button>
              <button disabled={busy} onClick={() => void start("exam")}>
                {t("exam")}
              </button>
              {busy && <span role="status">{t("loading")}</span>}
            </div>
          )}
          {attempt && !result && (
            <>
              {attempt.mode !== "placement" && attempt.passages?.length ? (
                <section
                  className="card assessment-reading"
                  aria-label={unitCopy(locale).assessmentReading}
                >
                  <h2>{unitCopy(locale).assessmentReading}</h2>
                  {attempt.passages.map((passage, i) => (
                    <article
                      id={`passage-${attempt.id}-${passage.id}`}
                      key={passage.id}
                    >
                      <h3>
                        {unitCopy(locale).passage} {i + 1}
                      </h3>
                      {readingParagraphs(passage.text ?? "").map((line, index) => (
                        <DialogueLine
                          key={index}
                          text={line}
                          lang={passage.audioLocale}
                          className="target-text"
                        />
                      ))}
                    </article>
                  ))}
                </section>
              ) : null}
              <AttemptForm
                key={attempt.id}
                attempt={attempt}
                lesson={state.data ?? undefined}
                targetLanguage={enrollment?.language}
                draftKey={`${user.id}:${attempt.id}`}
                showPhonetics={showPhonetics}
                onTogglePhonetics={async (val) => {
                  if (!enrollment) return;
                  const previous = phoneticChoice;
                  setPhoneticChoice({
                    enrollmentId: enrollment.id,
                    value: val,
                  });
                  setSavingPhonetics(true);
                  try {
                    await api(
                      `/enrollments/${enrollment.id}/preferences`,
                      "PATCH",
                      { showPhonetics: val },
                    );
                    refresh();
                  } catch (error) {
                    setPhoneticChoice(previous);
                    setError(error as Error);
                  } finally {
                    setSavingPhonetics(false);
                  }
                }}
                onResult={(grade) => {setStudyFocus?.(false);setResult(grade);refresh();}}
                onFinish={async (unacceptedChanges) => {
                  const grade = await api<Grade>(
                    `/attempts/${attempt.id}/finish`,
                    "POST",
                    {},
                  );
                  setStudyFocus?.(false);
                  setResult(grade);
                  setUnaccepted(!!unacceptedChanges);
                  refresh();
                }}
                onSubmit={async (answers) => {
                  const grade = await api<Grade>(
                    `/attempts/${attempt.id}/submit`,
                    "POST",
                    { answers },
                  );
                  setStudyFocus?.(false);
                  setResult(grade);
                  localStorage.removeItem(
                    `polyglot.draft.${user.id}:${attempt.id}`,
                  );
                  refresh();
                }}
                onCancel={async () => {
                  setStudyFocus?.(false);
                  if (attempt.mode === "placement") {await leaveHandler.current();return;}
                  await api(`/attempts/${attempt.id}/cancel`, "POST", {});
                  setAttempt(null);
                  go(`courses/${courseId ?? state.data!.courseId}`);
                }}
              />
            </>
          )}
          {result && (
            <section
              id="lesson-questions"
              data-lesson-section
              tabIndex={-1}
              className="card result-card"
              role="status"
              ref={resultNode}
            >
              <Badge><AppIcon name="award" tone="crimson" size={14} /> {t("score")}</Badge>
              {result.outcome === "deadline" && (
                <p>{assessmentCopy(locale).deadlineResult}</p>
              )}
              {result.outcome === "tab-switch-limit" && <p role="alert">{examFeedbackCopy(locale).stopped}</p>}
              {result.outcome === "abandoned" && <p>{examFeedbackCopy(locale).abandoned}</p>}
              {result.integrity && <p>{examFeedbackCopy(locale).switches}: <strong>{result.integrity.tabSwitchCount} / 3</strong></p>}
              <h2>{result.score}%</h2>
              {attempt?.mode !== "practice" && (
                <ExamReviewPanel resourceId={result.attemptId} />
              )}
              {attempt?.mode !== "practice" && (
                <ExamObservationSummary
                  key={`${user.id}:${result.attemptId}`}
                  resourceId={result.attemptId}
                />
              )}
              {attempt?.mode === "placement" &&
                (unaccepted ||
                  (() => {
                    try {
                      return !!localStorage.getItem(
                        `polyglot.placement.${user.id}:${attempt.id}`,
                      );
                    } catch {
                      return false;
                    }
                  })()) && (
                  <p role="alert">{assessmentCopy(locale).retained}</p>
                )}
              <p>
                {result.correct} / {result.total}
              </p>
              {attempt?.mode === "placement" && <OwnedAssessmentResultReview result={result} locale={locale} />}
              {attempt?.mode !== "placement" && !result.review?.length && result.feedback.map((f) => (
                <p key={f.questionId}>
                  <Badge>{t(f.correct ? "correct" : "incorrect")}</Badge>{" "}
                  {f.explanation ??
                    attempt?.questions.find((q) => q.id === f.questionId)
                      ?.prompt}
                </p>
              ))}
              <button
                className="primary"
                onClick={() =>
                  go(`courses/${courseId ?? state.data!.courseId}`)
                }
              >
                {t("backCourse")}
              </button>
              {courseId && attempt && (
                <button
                  disabled={busy}
                  onClick={() => void preparePlacement(attempt.id)}
                >
                  {assessmentCopy(locale).retake}
                </button>
              )}
            </section>
          )}
        </>
      )}
      {inspectingTerm && (
        <MorphemeInspectorModal
          term={inspectingTerm}
          locale={locale}
          secondaryLocale={secondary || "en"}
          onClose={() => setInspectingTerm(null)}
        />
      )}
    </>
  );
}
export function AttemptForm(props: AttemptFormProps) {
  return props.attempt.mode === "placement" ||
    props.attempt.scope === "course-checkpoint" ? (
    <AssessmentWorkspace key={props.draftKey} {...props} />
  ) : (
    <LessonAttemptForm {...props} />
  );
}
function LessonAttemptForm({
  attempt,
  targetLanguage,
  draftKey,
  onSubmit,
  onCancel,
  observationPrefix,
  showPhonetics,
  onTogglePhonetics,
  lesson,
}: AttemptFormProps) {
  const { t, locale } = useApp();
  const [revealedListeningIds, setRevealedListeningIds] = useState<Record<string, boolean>>({});
  const renderWithPhonetics = (content: string) => {
    if (attempt.mode !== "practice" || !showPhonetics || !lesson || !content) {
      return content;
    }
    const annotations = extractLessonPhoneticAnnotations(content, lesson);
    if (annotations.length === 0) return content;
    return <PhoneticText text={content} annotations={annotations} show={true} />;
  };
  const observation = useExamObservation({
    resourceId: attempt.id,
    questionIds: attempt.questions.map((q) => q.id),
    enabled: attempt.mode === "exam",
    prefix: observationPrefix,
  });
  const fullscreen = useExamFullscreen();
  const formNode = useRef<HTMLFormElement>(null);
  useEffect(() => {
    focusLessonSection(formNode.current);
  }, [attempt.id]);
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
      try {
        return JSON.parse(
          localStorage.getItem(`polyglot.draft.${draftKey}`) ?? "{}",
        );
      } catch {
        return {};
      }
    }),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<DisplayError>(""),
    [left, setLeft] = useState<number | null>(null),
    [composing, setComposing] = useState(false);
  useEffect(() => {
    localStorage.setItem(`polyglot.draft.${draftKey}`, JSON.stringify(answers));
  }, [answers, draftKey]);
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    let cancelled = false;
    api<{ serverTime: string }>("/time")
      .then(({ serverTime }) => {
        if (cancelled) return;
        const start = performance.now(),
          server = Date.parse(serverTime);
        const update = () =>
          setLeft(
            Math.max(
              0,
              Math.ceil(
                (Date.parse(attempt.expiresAt) -
                  server -
                  (performance.now() - start)) /
                  1000,
              ),
            ),
          );
        update();
        timer = setInterval(update, 1000);
      })
      .catch(() => setError(t("retry")));
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [attempt.id, attempt.expiresAt]);
  const disabled = busy || left === 0 ||
    (attempt.mode === "exam" && !fullscreen);
  return (
    <ValidatedForm
      ref={formNode}
      id="lesson-questions"
      data-lesson-section
      tabIndex={-1}
      className="card attempt-card"
      onSubmit={async (e) => {
        e.preventDefault();
        if (disabled || composing) return;
        setBusy(true);
        setError("");
        await observation.finish();
        onSubmit(answers)
          .catch((e) => {
            observation.resume();
            setError(e);
          })
          .finally(() => setBusy(false));
      }}
    >
      <ExamFullscreenNotice
        required={attempt.mode === "exam"}
        locale={locale}
      />
      <div className="attempt-heading">
        <h2>{t(attempt.mode === "exam" ? "exam" : "lessonPractice")}</h2>
        <div className="attempt-heading-actions">
          {attempt.mode === "practice" && onTogglePhonetics && (
            <button
              type="button"
              className={`phonetic-toggle-pill ${showPhonetics ? "active" : ""}`}
              aria-pressed={showPhonetics}
              onClick={() => onTogglePhonetics(!showPhonetics)}
            >
              <span className="phonetic-toggle-icon" aria-hidden="true" style={{ display: "inline-flex", alignItems: "center" }}>
                <AppIcon name="keyboard" size={14} tone="cyan" />
              </span>
              <span>
                {locale === "vi"
                  ? "Hiện IPA / Pinyin khi luyện"
                  : locale === "zh"
                    ? "练习时显示拼音/音标"
                    : "Show IPA / Pinyin when practicing"}
              </span>
              <span className={`phonetic-toggle-indicator ${showPhonetics ? "on" : "off"}`}>
                {showPhonetics ? "ON" : "OFF"}
              </span>
            </button>
          )}
          <Badge>
            {left === null
              ? "—"
              : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}
          </Badge>
        </div>
      </div>
      {attempt.questions.map((q, i) => (
        <fieldset
          key={q.id}
          disabled={disabled}
          onFocusCapture={() => observation.setQuestion(q.id)}
        >
          <legend>
            <span>{String(i + 1).padStart(2, "0")}</span>
            {renderWithPhonetics(q.prompt)}
          </legend>
          {q.skill === "listening" && attempt.mode === "practice" && lesson && (
            <div className="listening-question-tools">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => playDialogueSpeech(lesson.text, lesson.audioLocale)}
              >
                <AppIcon name="volume" size={14} />
                <span>
                  {locale === "vi" ? "Nghe đoạn âm" : locale === "zh" ? "播放听力音频" : "Listen to passage"}
                </span>
              </button>
              <button
                type="button"
                className="secondary-btn"
                aria-expanded={Boolean(revealedListeningIds[q.id])}
                onClick={() =>
                  setRevealedListeningIds((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                }
              >
                {revealedListeningIds[q.id]
                  ? locale === "vi"
                    ? "Ẩn lời thoại"
                    : locale === "zh"
                      ? "隐藏原文"
                      : "Hide transcript"
                  : locale === "vi"
                    ? "Hiện lời thoại"
                    : locale === "zh"
                      ? "查看听力原文"
                      : "Show transcript"}
              </button>
              {revealedListeningIds[q.id] && (
                <p className="listening-transcript-box target-text" lang={lesson.audioLocale}>
                  {renderWithPhonetics(lesson.text)}
                </p>
              )}
            </div>
          )}
          {q.passageId &&
            attempt.passages?.some((passage) => passage.id === q.passageId) && (
              <a href={`#passage-${attempt.id}-${q.passageId}`}>
                {unitCopy(locale).passage}{" "}
                {attempt.passages.findIndex(
                  (passage) => passage.id === q.passageId,
                ) + 1}
              </a>
            )}
          {q.type === "choice" ? (
            <div className="answer-options">
              {q.options?.map((option) => (
                <button
                  type="button"
                  aria-pressed={answers[q.id] === option}
                  className={
                    answers[q.id] === option ? "answer selected" : "answer"
                  }
                  key={option}
                  onClick={() => setAnswers((a) => ({ ...a, [q.id]: option }))}
                >
                  {renderWithPhonetics(option)}
                </button>
              ))}
            </div>
          ) : (
            <ChineseInput
              enabled={(targetLanguage ?? attempt.language) === "zh"}
              showHelp={attempt.mode === "practice"}
              locale={locale}
              aria-label={q.prompt}
              autoComplete="off"
              value={answers[q.id] ?? ""}
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={(e) => {
                const value = e.currentTarget.value;
                setComposing(false);
                setAnswers((a) => ({ ...a, [q.id]: value }));
              }}
              onChange={(e) =>
                setAnswers((a) => ({ ...a, [q.id]: e.target.value }))
              }
            />
          )}
        </fieldset>
      ))}
      <Alert>{error}</Alert>
      <div className="action-row">
        <button className="primary" disabled={disabled || composing}>
          {busy ? t("loading") : t("submit")}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            onCancel()
              .catch((e) => setError(e))
              .finally(() => setBusy(false));
          }}
        >
          {t("cancel")}
        </button>
      </div>
    </ValidatedForm>
  );
}
