import { Suspense, lazy, useEffect, useRef, useState, type ReactNode } from "react";
import { requestExamFullscreen } from "./exam-fullscreen.js";
import { ExamFullscreenNotice, useExamFullscreen } from "./exam-fullscreen-notice.js";
import { useExamObservation } from "./use-exam-observation.js";
import { ExamObservationSummary } from "./exam-observation-summary.js";
import { installExamSession, flushExamEvents } from "./exam-session.js";
import { examFeedbackCopy } from "./exam-feedback-copy.js";
import { readingParagraphs } from "./assessment-passage.js";
import { DialogueLine, playDialogueSpeech } from "./dialogue-speech.js";
import { PhoneticText } from "./phonetic-text.js";
import { extractLessonPhoneticAnnotations } from "./lesson-phonetics.js";
import { AppIcon } from "./app-icons.js";
import {
  GuestAccountGate,
  GuestLessonSignInPrompt,
  resolveGuestSampleCourseForLesson,
} from "./guest-mode.js";

const DictationStudio = lazy(() =>
  import("./dictation-studio.js").then((m) => ({ default: m.DictationStudio })),
);
const ShadowingStudio = lazy(() =>
  import("./shadowing-studio.js").then((m) => ({ default: m.ShadowingStudio })),
);
const ClickToMineText = lazy(() =>
  import("./click-to-mine.js").then((m) => ({ default: m.ClickToMineText })),
);
const SpeechPractice = lazy(() =>
  import("./speech.js").then((m) => ({ default: m.SpeechPractice })),
);
const LearningUnitView = lazy(() =>
  import("./learning-unit.js").then((m) => ({ default: m.LearningUnitView })),
);
const AssessmentWorkspace = lazy(() =>
  import("./assessment-workspace.js").then((m) => ({ default: m.AssessmentWorkspace })),
);
const MorphemeInspectorModal = lazy(() =>
  import("./morpheme-inspector-modal.js").then((m) => ({ default: m.MorphemeInspectorModal })),
);
const ExamReviewPanel = lazy(() =>
  import("./exam-review.js").then((m) => ({ default: m.ExamReviewPanel })),
);
const OwnedAssessmentResultReview = lazy(() =>
  import("./assessment-result.js").then((m) => ({ default: m.OwnedAssessmentResultReview })),
);
const ChineseInput = lazy(() =>
  import("./chinese-input.js").then((m) => ({ default: m.ChineseInput })),
);
import type {
  Course,
  Lesson,
  LessonSummary,
  Attempt,
  Grade,
  Enrollment,
  Locale,
} from "../../../packages/contracts/index.js";
import { createMinedCard, upsertMinedCard } from "../../../packages/contracts/sentence-mining.js";
import { readMinedCards, saveMinedCards } from "./click-to-mine.js";
import { isTermSavedInHanzi, readSavedHanzi, saveHanziFromTerm } from "./saved-hanzi.js";
import { api, ApiError, useData, getNotes, saveNote, deleteNote, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import { text } from "./i18n.js";
import { PageHeader, LoadState, Alert, Badge, ValidatedForm } from "./ui.js";
import { AudioSample } from "./audio-sample.js";
import { GrammarSpotlight } from "./grammar-spotlight.js";
import { unitCopy } from "./unit-copy.js";
import { LessonNavigation, focusLessonSection } from "./lesson-navigation.js";
import type { AttemptFormProps } from "./assessment-workspace.js";
import { assessmentCopy } from "./assessment-copy.js";
import {
  ChineseScriptVariantSwitch,
  formatWithScriptVariant,
  useChineseScriptVariant,
} from "./chinese-script-variants.js";
import { AccessibleModal } from "./accessible-modal.js";
import type {
  PlacementPreparation,
  PlacementPreview,
} from "../../../packages/contracts/placement.js";

import { renderInteractiveHanzi } from "./interactive-hanzi.js";

export function resolveLessonTargetLang(
  data: { audioLocale?: string; language?: string } | null | undefined,
  courseId?: string,
): "en" | "zh" | "vi" {
  const audioLocale = typeof data?.audioLocale === "string" ? data.audioLocale.toLowerCase() : "";
  const language = typeof data?.language === "string" ? data.language.toLowerCase() : "";
  const id = typeof courseId === "string" ? courseId.toLowerCase() : "";
  if (audioLocale.startsWith("zh") || language === "zh" || id.startsWith("zh")) {
    return "zh";
  }
  if (audioLocale.startsWith("vi") || language === "vi" || id.startsWith("vi")) {
    return "vi";
  }
  return "en";
}

function DeferredLessonSection({
  forceMount,
  minHeight = 240,
  fallback,
  children,
}: {
  forceMount?: boolean;
  minHeight?: number;
  fallback?: ReactNode;
  children: ReactNode;
}) {
  const [mounted, setMounted] = useState(
    () => typeof window === "undefined" || Boolean(forceMount),
  );
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (forceMount && !mounted) {
      setMounted(true);
    }
  }, [forceMount, mounted]);

  useEffect(() => {
    if (mounted) return;
    if (typeof window === "undefined") {
      setMounted(true);
      return;
    }
    const node = hostRef.current;
    if (typeof IntersectionObserver !== "undefined" && node) {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setMounted(true);
            observer.disconnect();
          }
        },
        { rootMargin: "40px 0px", threshold: 0.01 },
      );
      observer.observe(node);
      return () => observer.disconnect();
    }
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === "function") {
      const idleId = win.requestIdleCallback(() => setMounted(true), { timeout: 2500 });
      return () => win.cancelIdleCallback?.(idleId);
    }
    const timer = window.setTimeout(() => setMounted(true), 2200);
    return () => window.clearTimeout(timer);
  }, [mounted]);

  if (mounted) {
    return <>{children}</>;
  }
  return (
    <div
      ref={hostRef}
      className="lesson-deferred-slot"
      data-lesson-deferred="true"
      style={{ minHeight: `${minHeight}px` }}
    >
      {fallback ?? null}
    </div>
  );
}

const missingLessonPaths = new Set<string>();

function rememberMissingLessonPath(path: string) {
  if (!path) return;
  if (missingLessonPaths.size >= 64) {
    const first = missingLessonPaths.values().next().value;
    if (first) missingLessonPaths.delete(first);
  }
  missingLessonPaths.add(path);
}

export function LessonPage({
  lessonId,
  courseId,
}: {
  lessonId?: string;
  courseId?: string;
}) {
  const { t, locale, go, refresh, revision, user, isGuest, setExamMode, studyFocus, setStudyFocus } = useApp();
  const [inspectingTerm, setInspectingTerm] = useState<string | null>(null);
  const [revealReadingInPractice, setRevealReadingInPractice] = useState(false);
  const [revealDeferredSections, setRevealDeferredSections] = useState(false);
  const [activeStudioTab, setActiveStudioTab] = useState<"dictation" | "shadowing" | "mine">("dictation");
  const [activeLessonStep, setActiveLessonStep] = useState<"input" | "grammar" | "output" | "fluency">("input");
  const [guestPhonetics, setGuestPhonetics] = useState(true);
  const [guestExplain, setGuestExplain] = useState<Locale>(locale);
  const [scriptVariant] = useChineseScriptVariant();
  const [retryLookupBump, setRetryLookupBump] = useState(0);
  const prevAuthKeyRef = useRef<string>(isGuest ? "guest" : (user?.id ?? "anon"));
  const currentAuthKey = isGuest ? "guest" : (user?.id ?? "anon");
  if (prevAuthKeyRef.current !== currentAuthKey) {
    prevAuthKeyRef.current = currentAuthKey;
    missingLessonPaths.clear();
  }
  const guestSampleCourseId =
    isGuest && lessonId ? resolveGuestSampleCourseForLesson(lessonId) : null;
  const rawLessonPath =
    isGuest && guestSampleCourseId
      ? `/courses/${encodeURIComponent(guestSampleCourseId)}/sample-lesson`
      : isGuest
        ? ""
        : lessonId
          ? `/lessons/${encodeURIComponent(lessonId)}`
          : courseId
            ? `/courses/${encodeURIComponent(courseId)}`
            : "";
  const lookupCacheKey = `${currentAuthKey}:${rawLessonPath}`;
  const skippedKnownMissing = Boolean(rawLessonPath) && missingLessonPaths.has(lookupCacheKey);
  const lessonPath = skippedKnownMissing ? "" : rawLessonPath;
  const rawState = useData<Lesson>(lessonPath, retryLookupBump);
  useEffect(() => {
    if (
      rawLessonPath &&
      rawState.error instanceof ApiError &&
      rawState.error.status === 404
    ) {
      rememberMissingLessonPath(lookupCacheKey);
    }
  }, [rawLessonPath, lookupCacheKey, rawState.error]);
  const state = skippedKnownMissing
    ? {
        data: null,
        error: new ApiError(404, "LESSON_NOT_FOUND", "Không tìm thấy bài học."),
        loading: false,
        onRetry: () => {
          missingLessonPaths.delete(lookupCacheKey);
          setRetryLookupBump((n) => n + 1);
        },
      }
    : rawState;
  const enrolled = useData<Enrollment[]>(!isGuest && user ? "/enrollments" : "", revision);
  const courseDetail = useData<Course & { lessons?: LessonSummary[] }>(
    !courseId && state.data?.courseId ? `/courses/${encodeURIComponent(state.data.courseId)}` : "",
    revision,
  );
  const [noteOpen, setNoteOpen] = useState(false),
    [noteText, setNoteText] = useState(""),
    [noteStatus, setNoteStatus] = useState<"" | "saved" | "deleted">(""),
    [savingNote, setSavingNote] = useState(false);
  const [minedTerms, setMinedTerms] = useState<Set<string>>(() => new Set());
  const [savedHanzi, setSavedHanzi] = useState<string[]>(() => readSavedHanzi(user?.id ?? "guest"));
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const leaveResolver = useRef<((allowed: boolean) => void) | null>(null);
  const resolveLeaveConfirm = (allowed: boolean) => {
    setLeaveConfirmOpen(false);
    const resolve = leaveResolver.current;
    leaveResolver.current = null;
    resolve?.(allowed);
  };
  useEffect(() => () => resolveLeaveConfirm(false), []);
  useEffect(() => {
    setSavedHanzi(readSavedHanzi(user?.id ?? "guest"));
  }, [user?.id]);
  useEffect(() => {
    if (isGuest || !user?.id || !lessonId || !state.data) return;
    const ac = new AbortController();
    const timer = window.setTimeout(() => {
      getNotes("lesson", lessonId, ac.signal)
        .then((rows) => {
          if (!ac.signal.aborted && rows[0]) {
            setNoteText(rows[0].content);
          }
        })
        .catch(() => {});
    }, 220);
    return () => {
      window.clearTimeout(timer);
      ac.abort();
    };
  }, [user?.id, lessonId, isGuest, Boolean(state.data)]);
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
  const enrollment = (Array.isArray(enrolled.data) ? enrolled.data : []).find(
    (e) => e.courseId === (courseId ?? state.data?.courseId),
  );
  const explain = isGuest ? guestExplain : (enrollment?.explanationLocale ?? locale);
  const showPhonetics = isGuest
    ? guestPhonetics
    : phoneticChoice && phoneticChoice.enrollmentId === enrollment?.id
      ? phoneticChoice!.value
      : (enrollment?.showPhonetics ?? enrollment?.showPinyin ?? false);
  const togglePhonetics = async (nextVal: boolean) => {
    if (isGuest) {
      setGuestPhonetics(nextVal);
      return;
    }
    if (!enrollment || savingPhonetics) return;
    const previous = phoneticChoice;
    setPhoneticChoice({ enrollmentId: enrollment.id, value: nextVal });
    setSavingPhonetics(true);
    try {
      await api(`/enrollments/${enrollment.id}/preferences`, "PATCH", { showPhonetics: nextVal });
      refresh();
    } catch (err) {
      setPhoneticChoice(previous);
      setError(err as Error);
    } finally {
      setSavingPhonetics(false);
    }
  };
  const courseLessons = courseDetail.data?.lessons ?? [];
  const currentLessonIdx = state.data ? courseLessons.findIndex((l) => l.id === state.data!.id) : -1;
  const nextLesson = currentLessonIdx >= 0 ? courseLessons[currentLessonIdx + 1] : undefined;
  const lessonTargetLang = resolveLessonTargetLang(
    state.data as (Lesson & { language?: string }) | null | undefined,
    courseId,
  );
  const assessment = !!courseId || attempt?.mode === "exam";
  const examActive = !!attempt && (attempt.mode === "placement" || attempt.mode === "exam") && !result;
  const studyAttemptActive = !!attempt && attempt.mode !== "placement" && !result;
  const practiceActive = !!attempt && attempt.mode === "practice" && !result;
  useEffect(() => {
    setRevealReadingInPractice(false);
  }, [attempt?.id]);
  useEffect(() => {
    setRevealDeferredSections(false);
  }, [lessonId]);
  const leaveHandler = useRef<() => Promise<boolean>>(async () => false);
  leaveHandler.current = async () => {
    if (!attempt) return false;
    const confirmed = await new Promise<boolean>((resolve) => {
      leaveResolver.current = resolve;
      setLeaveConfirmOpen(true);
    });
    if (!confirmed) return false;
    await flushExamEvents(attempt.id);
    const grade = await api<Grade>(`/attempts/${attempt.id}/abandon`, "POST", {});
    setResult(grade);
    refresh();
    return true;
  };
  useEffect(() => {
    if (!examActive || !attempt) return;
    setExamMode?.(
      true,
      attempt.mode === "placement"
        ? { attemptId: attempt.id, attemptKind: "placement" }
        : { attemptId: attempt.id },
    );
    const release = installExamSession({id:attempt.id,leave:()=>leaveHandler.current()});
    const warn = (event: BeforeUnloadEvent) => {event.preventDefault();event.returnValue = "";};
    window.addEventListener("beforeunload", warn);
    return () => {release();setExamMode?.(false);window.removeEventListener("beforeunload", warn);};
  }, [examActive, attempt?.id, attempt?.mode, setExamMode]);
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
    if (isGuest) {
      go("signup");
      return;
    }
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
    if (isGuest || (!courseId && !lessonId) || (!courseId && !state.data)) {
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
          const activeAttempt =
            value && typeof value === "object" && typeof value.id === "string"
              ? value
              : null;
          setAttempt(activeAttempt);
          setResult(activeAttempt?.result ?? null);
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
  }, [courseId, lessonId, isGuest, Boolean(state.data)]);
  if (isGuest && !guestSampleCourseId) {
    return (
      <GuestAccountGate
        locale={locale}
        route="lesson"
        onSignIn={() => go("login")}
        onSignUp={() => go("signup")}
        onBrowseCatalog={() => go("courses")}
        onOpenWorkshop={() => go("workshop")}
      />
    );
  }
  return (
    <>
      {!state.loading && !state.data && state.error ? (
        <section
          className="card lesson-error-card"
          data-testid="lesson-error-card"
          role="region"
          aria-live="polite"
        >
          <h1>
            {locale === "vi"
              ? "Không tìm thấy bài học"
              : locale === "zh"
                ? "未找到该课程"
                : "Lesson unavailable"}
          </h1>
          <Alert>{state.error}</Alert>
          <div className="lesson-error-actions">
            {state.onRetry && (
              <button
                type="button"
                className="primary"
                data-testid="lesson-error-retry-btn"
                onClick={state.onRetry}
              >
                {t("retry")}
              </button>
            )}
            <button
              type="button"
              className="secondary-btn"
              data-testid="lesson-error-back-courses-btn"
              onClick={() => go("courses")}
            >
              {locale === "vi"
                ? "Quay lại Khóa học"
                : locale === "zh"
                  ? "返回课程列表"
                  : "Back to Courses"}
            </button>
          </div>
        </section>
      ) : (
        <LoadState {...state} />
      )}
      {error && (
        <div ref={errorNode} tabIndex={-1}>
          <Alert>{error}</Alert>
        </div>
      )}
      {state.data && (
        <>
          <PageHeader title={text(state.data.title, locale)}>
            {!examActive && setStudyFocus && (() => {
              const focusLabel = studyFocus
                ? locale === "vi"
                  ? "Thoát tập trung (Alt+F)"
                  : locale === "zh"
                    ? "退出专注 (Alt+F)"
                    : "Exit focus (Alt+F)"
                : locale === "vi"
                  ? "Tập trung tối đa (Alt+F)"
                  : locale === "zh"
                    ? "专注学习模式 (Alt+F)"
                    : "Maximum focus (Alt+F)";
              return (
                <button
                  type="button"
                  data-testid="study-focus-toggle"
                  className={`study-focus-btn ${studyFocus ? "is-active" : ""}`}
                  aria-pressed={!!studyFocus}
                  aria-label={focusLabel}
                  onClick={() => setStudyFocus(!studyFocus)}
                  title={focusLabel}
                >
                  <AppIcon name="target" size={18} />
                </button>
              );
            })()}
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
            <>
              <div
                className="hybrid-stepper"
                data-testid="lesson-four-step-stepper"
                role="tablist"
                aria-label={
                  locale === "vi"
                    ? "4 bước học tập trung"
                    : locale === "zh"
                      ? "4 步专注学习流程"
                      : "4-Step Focused Lesson Flow"
                }
                onKeyDown={(e) => {
                  const order = ["input", "grammar", "output", "fluency"] as const;
                  const idx = order.indexOf(activeLessonStep);
                  if (e.key === "ArrowRight") {
                    e.preventDefault();
                    const next = order[(idx + 1) % order.length]!;
                    setActiveLessonStep(next);
                    if (next === "output") setRevealDeferredSections(true);
                  } else if (e.key === "ArrowLeft") {
                    e.preventDefault();
                    const prev = order[(idx - 1 + order.length) % order.length]!;
                    setActiveLessonStep(prev);
                    if (prev === "output") setRevealDeferredSections(true);
                  }
                }}
              >
                {(
                  [
                    [
                      "input",
                      locale === "vi"
                        ? "1. Input"
                        : locale === "zh"
                          ? "1. 输入 Input"
                          : "1. Input",
                    ],
                    [
                      "grammar",
                      locale === "vi"
                        ? "2. Ngữ pháp"
                        : locale === "zh"
                          ? "2. 语法 Grammar"
                          : "2. Grammar",
                    ],
                    [
                      "output",
                      locale === "vi"
                        ? "3. Thực hành"
                        : locale === "zh"
                          ? "3. 输出 Output"
                          : "3. Output",
                    ],
                    [
                      "fluency",
                      locale === "vi"
                        ? "4. Lưu loát"
                        : locale === "zh"
                          ? "4. 流利 Fluency"
                          : "4. Fluency",
                    ],
                  ] as const
                ).map(([stepId, stepLabel]) => (
                  <button
                    key={stepId}
                    type="button"
                    role="tab"
                    data-testid={`lesson-step-tab-${stepId}`}
                    className={`hybrid-step-tab ${activeLessonStep === stepId ? "is-active" : ""}`}
                    aria-selected={activeLessonStep === stepId}
                    onClick={() => {
                      setActiveLessonStep(stepId);
                      if (stepId === "output") setRevealDeferredSections(true);
                    }}
                  >
                    {stepLabel}
                  </button>
                ))}
              </div>
              <LessonNavigation
                lesson={state.data}
                onRevealSection={(sectionId) => {
                  setRevealDeferredSections(true);
                  if (sectionId === "lesson-reading") {
                    setActiveLessonStep("input");
                  } else if (sectionId === "lesson-grammar-spotlight") {
                    setActiveLessonStep("grammar");
                  } else if (sectionId === "lesson-questions") {
                    setActiveLessonStep("fluency");
                  } else {
                    setActiveLessonStep("output");
                  }
                }}
              />
              {!isGuest && lessonId && user?.id && (
                <div className="lesson-quick-notes-wrap" style={{ marginBottom: "12px" }}>
                  <button
                    type="button"
                    data-testid="lesson-notes-toggle"
                    className="mini-pill"
                    aria-expanded={noteOpen}
                    onClick={() => setNoteOpen((v) => !v)}
                  >
                    <AppIcon name="book" size={14} />
                    <span>{locale === "vi" ? "Ghi chú nhanh" : locale === "zh" ? "速记笔记" : "Quick Notes"}</span>
                    {noteText.trim() ? <Badge>1</Badge> : null}
                  </button>
                  {noteOpen && (
                    <div className="card" style={{ marginTop: "8px", padding: "12px", display: "grid", gap: "8px" }} data-testid="lesson-notes-panel">
                      <textarea
                        id={`lesson-quick-notes-${lessonId}`}
                        name="lessonQuickNotes"
                        rows={3}
                        maxLength={4000}
                        value={noteText}
                        onChange={(e) => {
                          setNoteText(e.target.value);
                          setNoteStatus("");
                        }}
                        placeholder={
                          locale === "vi"
                            ? "Ghi chú ngữ pháp, từ khóa hoặc mẹo nhớ của bài học…"
                            : locale === "zh"
                              ? "记录本课语法点、生词或记忆技巧……"
                              : "Jot down grammar reminders, collocations, or memory hooks…"
                        }
                        aria-label={locale === "vi" ? "Ghi chú bài học" : locale === "zh" ? "课时笔记" : "Lesson notes"}
                      />
                      <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="primary"
                          disabled={savingNote || !noteText.trim()}
                          onClick={() => {
                            setSavingNote(true);
                            void saveNote({ targetKind: "lesson", targetId: lessonId, content: noteText })
                              .then(() => setNoteStatus("saved"))
                              .catch((err) => setError(err))
                              .finally(() => setSavingNote(false));
                          }}
                        >
                          {locale === "vi" ? "Lưu ghi chú" : locale === "zh" ? "保存笔记" : "Save note"}
                        </button>
                        {noteText.trim() && (
                          <button
                            type="button"
                            disabled={savingNote}
                            onClick={() => {
                              setSavingNote(true);
                              void deleteNote("lesson", lessonId)
                                .then(() => {
                                  setNoteText("");
                                  setNoteStatus("deleted");
                                })
                                .catch((err) => setError(err))
                                .finally(() => setSavingNote(false));
                            }}
                          >
                            {locale === "vi" ? "Xóa" : locale === "zh" ? "清空" : "Clear"}
                          </button>
                        )}
                        {noteStatus && (
                          <span role="status" className="muted" style={{ fontSize: "0.82rem" }}>
                            {noteStatus === "saved"
                              ? locale === "vi" ? "Đã lưu ghi chú" : locale === "zh" ? "笔记已保存" : "Saved"
                              : locale === "vi" ? "Đã xóa ghi chú" : locale === "zh" ? "笔记已清空" : "Cleared"}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
          {recovering ? (
            <p>{t("loading")}</p>
          ) : assessment ? null : (
            <div
              className="lesson-layout"
              hidden={!attempt && !result && activeLessonStep !== "input"}
              data-lesson-step-panel="input"
            >
              <section
                id="lesson-reading"
                data-lesson-section
                tabIndex={-1}
                className="card reading-card"
              >
                <div className="reading-card-toolbar">
                  <button
                    type="button"
                    data-testid="reading-phonetic-toggle"
                    className={`mini-pill ${showPhonetics ? "active" : ""}`}
                    aria-pressed={showPhonetics}
                    disabled={!enrollment || enrolled.loading || savingPhonetics}
                    onClick={() => void togglePhonetics(!showPhonetics)}
                  >
                    <AppIcon name="keyboard" size={13} />
                    <span>{showPhonetics ? "IPA / Pinyin: ON" : "IPA / Pinyin: OFF"}</span>
                  </button>
                </div>
                <AudioSample
                  lesson={state.data}
                  hideText={practiceActive && !revealReadingInPractice}
                  showPhonetics={showPhonetics}
                  defaultRate={
                    state.data.id.startsWith("en-a0-") ||
                    state.data.id.startsWith("zh-hsk0-") ||
                    state.data.id.startsWith("vi-a0-")
                      ? 0.85
                      : 1
                  }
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
                    <label className="explanation-select-label" htmlFor={`lesson-explain-locale-${lessonId}`}>
                      {t("explanation")}
                      <select
                        id={`lesson-explain-locale-${lessonId}`}
                        name="lessonExplanationLocale"
                        aria-label={t("explanation")}
                        value={explain}
                        onChange={(e) => {
                          if (isGuest) {
                            setGuestExplain(e.target.value as Locale);
                            return;
                          }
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
                      <label className="visually-hidden" htmlFor={`lesson-parallel-locale-${lessonId}`}>
                        {t("parallel")}
                        <select
                          id={`lesson-parallel-locale-${lessonId}`}
                          name="lessonParallelLocale"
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
                  {(state.data.vocabulary ?? []).map((v) => (
                    <div
                      key={v.term}
                      className="vocabulary-item-interactive"
                    >
                      <div className="vocab-term-row">
                        <button
                          type="button"
                          className="vocab-inspect-btn"
                          onClick={() => setInspectingTerm(v.term)}
                          title={locale === "vi" ? "Bấm để tra cứu chiết tự & âm Hán-Việt" : locale === "zh" ? "点击查看字源与构词解析" : "Click to inspect morpheme & etymology"}
                        >
                          <strong className="target-text">
                            {formatWithScriptVariant(v.term, scriptVariant)}
                          </strong>
                          {/\p{Script=Han}/u.test(v.term) && (
                            <span className="vocab-inspect-badge" style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                              <AppIcon name="search" size={12} tone="cyan" />
                              Hán-Việt
                            </span>
                          )}
                        </button>
                        <div className="vocab-chip-actions">
                          <button
                            type="button"
                            className="vocab-speak-btn"
                            aria-label={`${t("listen")}: ${v.term}`}
                            title={t("listen")}
                            onClick={() => {
                              playDialogueSpeech(v.term, state.data!.audioLocale);
                            }}
                          >
                            <AppIcon name="volume" size={18} />
                          </button>
                          <button
                            type="button"
                            data-testid={`vocab-add-srs-${v.term}`}
                            className="mini-pill"
                            onClick={() => {
                              const uid = user?.id ?? "guest";
                              const card = createMinedCard({
                                term: v.term,
                                sentence: state.data!.text.slice(0, 200) || v.term,
                                language: lessonTargetLang,
                                sourceTitle: text(state.data!.title, locale),
                                meaningVi: v.meaning.vi,
                                meaningEn: v.meaning.en,
                              });
                              saveMinedCards(uid, upsertMinedCard(readMinedCards(uid), card));
                              setMinedTerms((prev) => new Set([...prev, v.term]));
                            }}
                            title={locale === "vi" ? "Thêm vào thẻ ôn tập SRS" : locale === "zh" ? "加入 SRS 复习卡片" : "Add to SRS deck"}
                          >
                            {minedTerms.has(v.term) ? "✓ SRS" : "+ SRS"}
                          </button>
                          {lessonTargetLang === "zh" && /\p{Script=Han}/u.test(v.term) && (() => {
                            const isSaved = isTermSavedInHanzi(savedHanzi, v.term);
                            const label = isSaved
                              ? locale === "vi"
                                ? "✓ Đã lưu Luyện viết"
                                : locale === "zh"
                                  ? "✓ 已收藏到练字"
                                  : "✓ Saved to Writing"
                              : locale === "vi"
                                ? "Lưu vào Luyện viết"
                                : locale === "zh"
                                  ? "收藏到练字"
                                  : "Save to Writing";
                            return (
                              <button
                                type="button"
                                data-testid={`vocab-save-hanzi-${v.term}`}
                                className={`mini-pill ${isSaved ? "active" : ""}`}
                                aria-pressed={isSaved}
                                title={label}
                                onClick={() => {
                                  const uid = user?.id ?? "guest";
                                  setSavedHanzi(saveHanziFromTerm(uid, v.term));
                                }}
                              >
                                {label}
                              </button>
                            );
                          })()}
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
              <DeferredLessonSection forceMount={revealDeferredSections} minHeight={120}>
                <Suspense fallback={<p className="muted">{t("loading")}</p>}>
                  <SpeechPractice lessonId={state.data.id} />
                </Suspense>
              </DeferredLessonSection>
            </div>
          )}
          {!recovering && !assessment && state.data && (
            <div
              hidden={!attempt && !result && activeLessonStep !== "grammar"}
              data-lesson-step-panel="grammar"
            >
              <GrammarSpotlight
                lessonId={state.data.id}
                language={lessonTargetLang}
                locale={locale}
                onOpenHub={(gid) => go(gid ? `grammar/${gid}` : "grammar")}
              />
            </div>
          )}
          {!recovering && !assessment && state.data.unit && (
            <div
              hidden={!attempt && !result && activeLessonStep !== "output"}
              data-lesson-step-panel="output"
            >
            <DeferredLessonSection
              forceMount={revealDeferredSections || activeLessonStep === "output"}
              minHeight={360}
              fallback={
                <section
                  id="lesson-objectives"
                  data-lesson-section
                  tabIndex={-1}
                  className="card"
                >
                  <h2>{unitCopy(locale).objectives}</h2>
                  <ul>
                    {(state.data.unit.objectives ?? []).map((objective, i) => (
                      <li key={i}>{text(objective, explain)}</li>
                    ))}
                  </ul>
                </section>
              }
            >
              <div className="lesson-phonetic-bar" style={{ flexWrap: "wrap", gap: 8, minWidth: 0 }}>
                <button
                  type="button"
                  className={`phonetic-toggle-pill ${showPhonetics ? "active" : ""}`}
                  style={{ flexWrap: "wrap", minWidth: 0, maxWidth: "100%" }}
                  aria-pressed={showPhonetics}
                  disabled={!enrollment || enrolled.loading || savingPhonetics}
                  onClick={() => void togglePhonetics(!showPhonetics)}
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
              <Suspense fallback={<p className="muted">{t("loading")}</p>}>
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
              </Suspense>
            </DeferredLessonSection>
            </div>
          )}
          {!recovering && !assessment && state.data && (
            <section
              id="lesson-active-practice"
              data-lesson-section
              hidden={!attempt && !result && activeLessonStep !== "output"}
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
                      onClick={() => {
                        setRevealDeferredSections(true);
                        setActiveStudioTab(tabId);
                      }}
                    >
                      {tabLabel}
                    </button>
                  ))}
                </div>
              </div>
              <DeferredLessonSection forceMount={revealDeferredSections} minHeight={260}>
                <Suspense fallback={<p className="muted">{t("loading")}</p>}>
                  {activeStudioTab === "dictation" ? (
                    <DictationStudio
                      locale={locale}
                      language={state.data.audioLocale.startsWith("zh") ? "zh" : state.data.audioLocale.startsWith("vi") ? "vi" : "en"}
                      lesson={state.data}
                    />
                  ) : activeStudioTab === "shadowing" ? (
                    <ShadowingStudio
                      locale={locale}
                      language={state.data.audioLocale.startsWith("zh") ? "zh" : state.data.audioLocale.startsWith("vi") ? "vi" : "en"}
                      lessonText={state.data.text}
                      audioLocale={state.data.audioLocale}
                    />
                  ) : (
                    <ClickToMineText
                      userId={user.id}
                      text={state.data.text}
                      language={state.data.audioLocale.startsWith("zh") ? "zh" : state.data.audioLocale.startsWith("vi") ? "vi" : "en"}
                      sourceTitle={text(state.data.title, locale)}
                      locale={locale}
                    />
                  )}
                </Suspense>
              </DeferredLessonSection>
            </section>
          )}
          {!recovering && !courseId && !attempt && !result && (
            <div
              hidden={activeLessonStep !== "fluency"}
              data-lesson-step-panel="fluency"
            >
            {isGuest ? (
              <GuestLessonSignInPrompt
                locale={locale}
                onSignIn={() => go("login")}
                onSignUp={() => go("signup")}
              />
            ) : (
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
            </div>
          )}
          {!recovering && !assessment && !attempt && !result && (
            <div className="hybrid-step-footer" data-testid="lesson-step-footer">
              <button
                type="button"
                className="secondary-btn"
                data-testid="lesson-step-prev"
                disabled={activeLessonStep === "input"}
                onClick={() => {
                  const order = ["input", "grammar", "output", "fluency"] as const;
                  const idx = order.indexOf(activeLessonStep);
                  if (idx > 0) setActiveLessonStep(order[idx - 1]!);
                }}
              >
                <AppIcon name="arrow-left" size={15} />
                <span>{locale === "vi" ? "Bước trước" : locale === "zh" ? "上一步" : "Previous"}</span>
              </button>
              <button
                type="button"
                className="primary"
                data-testid="lesson-step-next"
                disabled={activeLessonStep === "fluency"}
                onClick={() => {
                  const order = ["input", "grammar", "output", "fluency"] as const;
                  const idx = order.indexOf(activeLessonStep);
                  if (idx < order.length - 1) {
                    const next = order[idx + 1]!;
                    setActiveLessonStep(next);
                    if (next === "output") setRevealDeferredSections(true);
                  }
                }}
              >
                <span>{locale === "vi" ? "Bước tiếp theo" : locale === "zh" ? "下一步" : "Next Step"}</span>
                <AppIcon name="arrow-right" size={15} />
              </button>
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
                  {(attempt.passages ?? []).map((passage, i) => (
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
                lesson={courseId ? undefined : (state.data ?? undefined)}
                targetLanguage={enrollment?.language ?? lessonTargetLang}
                draftKey={`${user.id}:${attempt.id}`}
                showPhonetics={showPhonetics}
                onTogglePhonetics={(val) => togglePhonetics(val)}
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
              {result.score >= 80 && (
                <div className="badge" data-testid="lesson-celebration-banner" style={{ marginLeft: "8px", background: "rgba(16, 185, 129, 0.16)", color: "#10B981" }}>
                  {locale === "vi" ? "Hoàn thành xuất sắc!" : locale === "zh" ? "表现出色！" : "Great mastery!"}
                </div>
              )}
              {result.outcome === "deadline" && (
                <p>{assessmentCopy(locale).deadlineResult}</p>
              )}
              {result.outcome === "tab-switch-limit" && <p role="alert">{examFeedbackCopy(locale).stopped}</p>}
              {result.outcome === "abandoned" && <p>{examFeedbackCopy(locale).abandoned}</p>}
              {result.integrity && <p>{examFeedbackCopy(locale).switches}: <strong>{result.integrity.tabSwitchCount} / 3</strong></p>}
              <h2>{result.score}%</h2>
              {attempt?.mode !== "practice" && (
                <Suspense fallback={null}>
                  <ExamReviewPanel resourceId={result.attemptId} />
                </Suspense>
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
              {attempt?.mode === "placement" && (
                <Suspense fallback={null}>
                  <OwnedAssessmentResultReview result={result} locale={locale} />
                </Suspense>
              )}
              {attempt?.mode !== "placement" && !result.review?.length && (result.feedback ?? []).map((f) => (
                <p key={f.questionId}>
                  <Badge>{t(f.correct ? "correct" : "incorrect")}</Badge>{" "}
                  {f.explanation ??
                    (attempt?.questions ?? []).find((q) => q.id === f.questionId)
                      ?.prompt}
                </p>
              ))}
              <div className="action-row" style={{ flexWrap: "wrap", gap: "8px" }}>
                {nextLesson && !courseId && (
                  <button
                    type="button"
                    className="primary"
                    data-testid="lesson-continue-next"
                    onClick={() => go(`lesson/${nextLesson.id}`)}
                  >
                    {locale === "vi" ? `Bài tiếp: ${text(nextLesson.title, locale)}` : locale === "zh" ? `下一课：${text(nextLesson.title, locale)}` : `Next: ${text(nextLesson.title, locale)}`}
                  </button>
                )}
                {result.correct < result.total && !courseId && (
                  <button
                    type="button"
                    data-testid="lesson-retry-missed"
                    disabled={busy}
                    onClick={() => {
                      setResult(null);
                      void start("practice");
                    }}
                  >
                    {locale === "vi" ? "Luyện lại câu sai" : locale === "zh" ? "重练错题" : "Retry Missed"}
                  </button>
                )}
                <button
                  className={nextLesson ? undefined : "primary"}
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
              </div>
            </section>
          )}
        </>
      )}
      {inspectingTerm && (
        <Suspense fallback={null}>
          <MorphemeInspectorModal
            term={inspectingTerm}
            locale={locale}
            secondaryLocale={secondary || "en"}
            onClose={() => setInspectingTerm(null)}
          />
        </Suspense>
      )}
      <AccessibleModal
        open={leaveConfirmOpen}
        label={examFeedbackCopy(locale).confirm}
        onClose={() => resolveLeaveConfirm(false)}
      >
        <div className="card" data-testid="leave-exam-confirm-modal" style={{ padding: "20px", maxWidth: "420px", display: "grid", gap: "12px" }}>
          <p style={{ margin: 0 }}>{examFeedbackCopy(locale).confirm}</p>
          <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
            <button type="button" onClick={() => resolveLeaveConfirm(false)}>
              {locale === "vi" ? "Ở lại làm bài" : locale === "zh" ? "继续作答" : "Stay"}
            </button>
            <button type="button" className="primary" onClick={() => resolveLeaveConfirm(true)}>
              {locale === "vi" ? "Rời khỏi bài thi" : locale === "zh" ? "确认离开" : "Leave exam"}
            </button>
          </div>
        </div>
      </AccessibleModal>
    </>
  );
}
export function AttemptForm(props: AttemptFormProps) {
  return props.attempt.mode === "placement" ||
    props.attempt.scope === "course-checkpoint" ? (
    <Suspense fallback={<p className="muted">...</p>}>
      <AssessmentWorkspace key={props.draftKey} {...props} />
    </Suspense>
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
    questionIds: (attempt.questions ?? []).map((q) => q.id),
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
    try {
      localStorage.setItem(`polyglot.draft.${draftKey}`, JSON.stringify(answers));
    } catch {}
  }, [answers, draftKey]);
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const controller = new AbortController();
    api<{ serverTime: string }>("/time", "GET", undefined, controller.signal)
      .then(({ serverTime }) => {
        if (controller.signal.aborted) return;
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
      .catch(() => {
        if (!controller.signal.aborted) setError(t("retry"));
      });
    return () => {
      controller.abort();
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
      {(attempt.questions ?? []).map((q, i) => (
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
            <Suspense fallback={<input id={`attempt-fallback-${q.id}`} name={`attempt_${q.id}`} aria-label={q.prompt} value={answers[q.id] ?? ""} readOnly />}>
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
            </Suspense>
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
