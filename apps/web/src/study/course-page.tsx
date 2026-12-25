import React, { useEffect, useRef, useState } from "react";
import type {
  Course,
  LessonSummary,
  Enrollment,
} from "../../../../packages/contracts/index.js";
import type { CurriculumRelease } from "../../../../packages/contracts/curriculum-release.js";
import {
  api,
  useData,
  type DisplayError,
} from "../api.js";
import { useApp } from "../context.js";
import { text } from "../i18n.js";
import { PageHeader, LoadState, Badge, Alert } from "../ui.js";
import { CourseProgress } from "../course-progress.js";
import { learnerCopy } from "../learner-copy.js";
import {
  readPassedMiniQuizzes,
  recordPassedMiniQuiz,
} from "../learner-level-bar.js";
import { MiniQuizModal } from "../mini-quiz-modal.js";
import { CourseCurriculum, SupplementalLessonsSection } from "../course-curriculum.js";
import { curriculumCopy } from "../curriculum-copy.js";
import { checkpointCopy } from "../checkpoint-copy.js";
import { AppIcon } from "../app-icons.js";
import {
  guestPreviewLessonLabel,
  isGuestPreviewCourse,
} from "../guest-mode.js";

export function CoursePage({ id }: { id: string }) {
  const { t, locale, go, refresh, revision, user, isGuest } = useApp();
  const state = useData<
      Course & {
        release?: CurriculumRelease;
        lessons: (LessonSummary & { version: number })[];
      }
    >(id ? `/courses/${encodeURIComponent(id)}` : "", revision),
    enrolled = useData<Enrollment[]>(!isGuest && user ? "/enrollments" : "", revision);
  const [goals, setGoals] = useState<string[]>([]),
    [phoneticChoice, setPhoneticChoice] = useState<{
      enrollmentId: string;
      value: boolean;
    } | null>(null),
    [savingPhonetics, setSavingPhonetics] = useState(false),
    [error, setError] = useState<DisplayError>("");
  const e = (Array.isArray(enrolled.data) ? enrolled.data : []).find((e) => e.courseId === id);
  const [reusingPlacement, setReusingPlacement] = useState(false);
  const [activeMiniQuiz, setActiveMiniQuiz] = useState<{
    checkpointIndex: number;
    lessons: LessonSummary[];
  } | null>(null);
  const [passedMiniQuizIds, setPassedMiniQuizIds] = useState<number[]>(() =>
    readPassedMiniQuizzes(user?.id),
  );
  useEffect(() => {
    setPassedMiniQuizIds(readPassedMiniQuizzes(user?.id));
  }, [user?.id]);
  const reuseRequest = useRef<AbortController | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      reuseRequest.current?.abort();
    };
  }, []);
  async function reusePlacement() {
    const source = state.data?.access?.reusablePlacement;
    if (!source || reuseRequest.current) return;
    const controller = new AbortController();
    reuseRequest.current = controller;
    setReusingPlacement(true);
    setError("");
    try {
      await api(
        `/courses/${encodeURIComponent(id)}/placement-access`,
        "POST",
        { attemptId: source.attemptId },
        controller.signal,
      );
      if (!controller.signal.aborted && alive.current) refresh();
    } catch (error) {
      if (!controller.signal.aborted && alive.current && (error as any)?.name !== "AbortError") {
        setError(error as Error);
        refresh();
      }
    } finally {
      if (!controller.signal.aborted && alive.current) {
        reuseRequest.current = null;
        setReusingPlacement(false);
      }
    }
  }
  const accessAllowed =
    !state.data?.access || state.data.access.state === "granted";
  const c = learnerCopy(locale);
  const curriculum = curriculumCopy(locale);
  const requiredIds = new Set(
    e?.requiredLessonIds ??
      state.data?.release?.requiredLessonIds ??
      state.data?.lessons.map((l) => l.id) ??
      [],
  );
  const requiredLessons =
    state.data?.lessons.filter((l) => requiredIds.has(l.id)) ?? [];
  const optionalLessons =
    state.data?.lessons.filter((l) => !requiredIds.has(l.id)) ?? [];
  async function preferences(patch: Partial<Enrollment>) {
    if (!e) return;
    try {
      await api(`/enrollments/${e.id}/preferences`, "PATCH", patch);
      if (alive.current) refresh();
      return true;
    } catch (e) {
      if (alive.current) setError(e as Error);
      return false;
    }
  }
  return (
    <>
      <LoadState loading={state.loading||enrolled.loading} error={state.error||enrolled.error} />
      {(state.error || enrolled.error) && !state.loading && !enrolled.loading && (
        <div className="course-error-actions" style={{ display: "flex", gap: "10px", marginTop: "12px", flexWrap: "wrap" }}>
          <button type="button" className="primary" onClick={() => go("courses")}>
            {t("courses")}
          </button>
          <button type="button" onClick={() => go("home")}>
            {t("home")}
          </button>
        </div>
      )}
      <Alert>{error}</Alert>
      {state.data && !enrolled.loading && !enrolled.error && (
        <>
          <PageHeader
            title={text(state.data.title, locale)}
            description={text(state.data.description, locale)}
          >
            <Badge>
              {state.data.language.toUpperCase()} · {state.data.level}
            </Badge>
          </PageHeader>
          <div className="course-detail-grid">
            <section className="course-main-column">
              {e && (
                <section className="card course-overview">
                  <CourseProgress
                    completed={
                      requiredLessons.filter((lesson) =>
                        e.completedLessons.includes(lesson.id),
                      ).length
                    }
                    total={requiredLessons.length}
                  />
                  <p>
                    {c.remaining}:{" "}
                    {
                      requiredLessons.filter(
                        (lesson) => !e.completedLessons.includes(lesson.id),
                      ).length
                    }
                  </p>
                  {accessAllowed &&
                    e.placementLevel !== null &&
                    (() => {
                      const next = requiredLessons.find(
                        (lesson) =>
                          !e.completedLessons.includes(lesson.id) &&
                          lesson.level >= e.placementLevel!,
                      );
                      return next ? (
                        <button
                          className="primary"
                          onClick={() => go(`lesson/${next.id}`)}
                        >
                          {c.next}: {text(next.title, locale)}
                        </button>
                      ) : null;
                    })()}
                  <CourseCurriculum
                    enrollment={e}
                    lessons={state.data.lessons}
                    courseId={id}
                    supplementalLessonCount={state.data.supplementalLessonCount}
                    initialSupplementalLessons={state.data.supplementalLessons}
                    accessAllowed={accessAllowed}
                  />
                  {accessAllowed && state.data.access?.recommendedCourseId && (
                    <button
                      className="primary"
                      onClick={() =>
                        go(`courses/${state.data!.access!.recommendedCourseId}`)
                      }
                    >
                      {checkpointCopy(locale).suggested}
                    </button>
                  )}
                  {accessAllowed && state.data.checkpointAvailable && (
                    <button onClick={() => go(`checkpoint/${id}`)}>
                      {checkpointCopy(locale).title}
                    </button>
                  )}
                </section>
              )}
              {!e ? (
                <div className="card">
                  <h3>{t("goals")}</h3>
                  <div className="goal-options">
                    {(
                      ["conversation", "reading", "work", "examGoal"] as const
                    ).map((g) => (
                      <label key={g}>
                        <input
                          type="checkbox"
                          checked={goals.includes(g)}
                          onChange={(event) =>
                            setGoals(
                              event.target.checked
                                ? [...goals, g]
                                : goals.filter((v) => v !== g),
                            )
                          }
                        />
                        {t(g)}
                      </label>
                    ))}
                  </div>
                  <div className="action-row" style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                    {isGuest && isGuestPreviewCourse(id) && requiredLessons[0] && (
                      <button
                        type="button"
                        className="primary"
                        data-testid="guest-preview-lesson-btn"
                        onClick={() => go(`lesson/${requiredLessons[0]!.id}`)}
                      >
                        <AppIcon name="play" size={15} />
                        <span>{guestPreviewLessonLabel(locale)}</span>
                      </button>
                    )}
                    <button
                      className={isGuest && isGuestPreviewCourse(id) && requiredLessons[0] ? "" : "primary"}
                      onClick={() => {
                        if (isGuest) {
                          go("signup");
                          return;
                        }
                        void api("/enrollments", "POST", { courseId: id, goals })
                          .then(refresh)
                          .catch((e) => setError(e));
                      }}
                    >
                      {t("enroll")}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="card placement-card" data-liquid-glass="card">
                  <h2>{t("placement")}</h2>
                  <p>
                    {accessAllowed
                      ? t("placementNotice")
                      : checkpointCopy(locale).entryRequired}
                  </p>
                  <button
                    className="primary"
                    disabled={reusingPlacement}
                    onClick={() => go(isGuest ? "signup" : `placement/${id}`)}
                  >
                    {t("placement")}
                  </button>
                  {state.data.access?.reusablePlacement && (
                    <button
                      disabled={reusingPlacement}
                      onClick={() => void reusePlacement()}
                    >
                      {checkpointCopy(locale).reusePlacement}
                      {" · "}
                      <time
                        dateTime={
                          state.data.access.reusablePlacement.assessedAt
                        }
                      >
                        {new Date(
                          state.data.access.reusablePlacement.assessedAt,
                        ).toLocaleDateString(locale)}
                      </time>
                    </button>
                  )}
                </div>
              )}
              {!!optionalLessons.length && (
                <h2>{curriculum.requiredHeading}</h2>
              )}
              <div className="lessons-list">
                {requiredLessons.flatMap((l, idx) => {
                  const canGuestPreviewRow = isGuest && isGuestPreviewCourse(id) && idx === 0;
                  const row = (
                    <button
                      className={`lesson-row ${e?.placementLevel && l.level >= e.placementLevel ? "recommended" : ""}`}
                      key={l.id}
                      aria-label={text(l.title, locale)}
                      disabled={!accessAllowed}
                      onClick={() => {
                        if (isGuest) {
                          go(canGuestPreviewRow ? `lesson/${l.id}` : "signup");
                          return;
                        }
                        go(`lesson/${l.id}`);
                      }}
                    >
                      <span className="lesson-number">
                        {String(l.position).padStart(2, "0")}
                      </span>
                      <div>
                        <h3>{text(l.title, locale)}</h3>
                        <small>{l.minutes} min</small>
                      </div>
                      <Badge>
                        {e?.completedLessons.includes(l.id) ? (
                          <AppIcon name="check" tone="emerald" size={14} />
                        ) : (
                          curriculum.skills[l.skill]
                        )}
                      </Badge>
                    </button>
                  );
                  if ((idx + 1) % 2 !== 0) return [row];
                  const checkpointIndex = Math.floor((idx + 1) / 2);
                  const pair = requiredLessons.slice(Math.max(0, idx - 1), idx + 1);
                  const isPassed = passedMiniQuizIds.includes(checkpointIndex);
                  return [
                    row,
                    <button
                      key={`mini-quiz-${checkpointIndex}`}
                      type="button"
                      className="lesson-row mini-quiz-checkpoint-row"
                      data-testid={`mini-quiz-btn-${checkpointIndex}`}
                      disabled={!accessAllowed}
                      onClick={() => {
                        if (isGuest) {
                          go("signup");
                          return;
                        }
                        setActiveMiniQuiz({ checkpointIndex, lessons: pair });
                      }}
                    >
                      <span className="lesson-number">Q{checkpointIndex}</span>
                      <div>
                        <h3>
                          {locale === "vi"
                            ? `Kiểm tra nhanh #${checkpointIndex}`
                            : locale === "zh"
                              ? `随堂小测 #${checkpointIndex}`
                              : `Mini-Quiz #${checkpointIndex}`}
                        </h3>
                        <small>
                          {locale === "vi"
                            ? "Ôn nhanh 2 bài vừa học (+30 XP)"
                            : locale === "zh"
                              ? "巩固刚学的两课（+30 XP）"
                              : "Quick 2-lesson review (+30 XP)"}
                        </small>
                      </div>
                      <Badge>
                        {isPassed ? (
                          <AppIcon name="check" tone="emerald" size={14} />
                        ) : locale === "vi" ? (
                          "2 phút"
                        ) : locale === "zh" ? (
                          "2 分钟"
                        ) : (
                          "2 min"
                        )}
                      </Badge>
                    </button>,
                  ];
                })}
              </div>
              {activeMiniQuiz && (
                <MiniQuizModal
                  open
                  checkpointIndex={activeMiniQuiz.checkpointIndex}
                  lessons={activeMiniQuiz.lessons}
                  locale={locale}
                  onPass={(cpIdx) => {
                    if (user?.id) {
                      setPassedMiniQuizIds(recordPassedMiniQuiz(user.id, cpIdx));
                    }
                  }}
                  onClose={() => setActiveMiniQuiz(null)}
                />
              )}
              {!!optionalLessons.length && (
                <details className="course-optional-lessons">
                  <summary>
                    {curriculum.optional} ({optionalLessons.length})
                  </summary>
                  <div className="lessons-list">
                    {optionalLessons.map((l) => (
                      <button
                        className="lesson-row"
                        key={l.id}
                        aria-label={text(l.title, locale)}
                        disabled={!accessAllowed}
                        onClick={() => go(`lesson/${l.id}`)}
                      >
                        <span className="lesson-number">
                          {String(l.position).padStart(2, "0")}
                        </span>
                        <div>
                          <h3>{text(l.title, locale)}</h3>
                          <small>{l.minutes} min</small>
                        </div>
                        <Badge>
                          {e?.completedLessons.includes(l.id) ? (
                            <AppIcon name="check" tone="emerald" size={13} />
                          ) : (
                            curriculum.skills[l.skill]
                          )}
                        </Badge>
                      </button>
                    ))}
                  </div>
                </details>
              )}
              <SupplementalLessonsSection
                courseId={id}
                supplementalLessonCount={state.data.supplementalLessonCount}
                initialData={state.data.supplementalLessons}
                accessAllowed={accessAllowed}
              />
            </section>
            <div className="course-sidebar-column">
            <aside className="card course-settings">
              <h3>{t("settings")}</h3>
              {e ? (
                <>
                  <label>
                    {t("explanation")}
                    <select
                      value={e.explanationLocale}
                      onChange={(event) =>
                        void preferences({
                          explanationLocale: event.target.value,
                        })
                      }
                    >
                      <option value="vi">Tiếng Việt</option>
                      <option value="en">English</option>
                      <option value="zh">中文</option>
                    </select>
                  </label>
                  <label className="check-label">
                    <input
                      type="checkbox"
                      disabled={savingPhonetics}
                      checked={
                        phoneticChoice?.enrollmentId === e.id
                          ? phoneticChoice.value
                          : (e.showPhonetics ?? e.showPinyin)
                      }
                      onChange={async (event) => {
                        if (savingPhonetics) return;
                        const previous = phoneticChoice;
                        const showPhonetics = event.target.checked;
                        setPhoneticChoice({
                          enrollmentId: e.id,
                          value: showPhonetics,
                        });
                        setSavingPhonetics(true);
                        if (!(await preferences({ showPhonetics })))
                          setPhoneticChoice(previous);
                        setSavingPhonetics(false);
                      }}
                    />
                    {t("pinyin")}
                  </label>
                </>
              ) : (
                <p style={{ margin: "6px 0 0", color: "var(--muted)", lineHeight: 1.5 }}>
                  {locale === "vi"
                    ? `${requiredLessons.length} bài cốt lõi (${state.data.level}). ${accessAllowed ? "Đăng ký khóa học để tùy chỉnh ngôn ngữ giải thích và phiên âm." : checkpointCopy(locale).entryRequired}`
                    : locale === "zh"
                      ? `包含 ${requiredLessons.length} 节核心课（${state.data.level}）。${accessAllowed ? "报名后可自定义讲解语言与注音提示。" : checkpointCopy(locale).entryRequired}`
                      : `${requiredLessons.length} core lessons (${state.data.level}). ${accessAllowed ? "Enroll to customize explanation language and phonetic cues." : checkpointCopy(locale).entryRequired}`}
                </p>
              )}
            </aside>
            </div>
          </div>
        </>
      )}
    </>
  );
}
