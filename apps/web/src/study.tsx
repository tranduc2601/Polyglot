import { useEffect, useRef, useState } from "react";
import type {
  Course,
  Lesson,
  LessonSummary,
  Enrollment,
} from "../../../packages/contracts/index.js";
import { api, ApiError, useData, type DisplayError } from "./api.js";
import { isValidBirthDate } from "../../../packages/contracts/age.js";
import type { User } from "../../../packages/contracts/index.js";
import { useApp } from "./context.js";
import { text } from "./i18n.js";
import { PageHeader, LoadState, Empty, Badge, Alert } from "./ui.js";
import { DailyStudyPlan } from "./daily-study-plan.js";
import { CourseProgress } from "./course-progress.js";
import { learnerCopy } from "./learner-copy.js";
import { studyDays } from "./study-calendar.js";
import { ThemePicker } from "./theme-picker.js";
import { PresentationPicker } from "./presentation-picker.js";
import { SpatialLanguageHub } from "./spatial-language-hub.js";
import { SpatialPortalButton } from "./spatial-portal.js";
import { ProductFeedbackForm } from "./product-feedback.js";
import { CourseCurriculum } from "./course-curriculum.js";
import { curriculumCopy } from "./curriculum-copy.js";
import type { CurriculumRelease } from "../../../packages/contracts/curriculum-release.js";
import { checkpointCopy } from "./checkpoint-copy.js";
type DashboardData = {
  enrollments: Enrollment[];
  completed: number;
  studySessions: number;
  streak: number;
  dueReview: number;
  streakTimezone: string;
  activeDays: string[];
  serverTime: string;
};
export function Dashboard() {
  const { t, locale, user, go, revision, presentationMode } = useApp();
  const state = useData<DashboardData>("/dashboard", revision),
    catalog = useData<Course[]>("/courses");
  const review = useData<
    {
      id: string;
      title: Record<string, string>;
      lessonId: string;
      mistakes: number;
    }[]
  >("/review", revision);
  return (
    <>
      <PageHeader
        title={t("welcome")}
        description={`${user.name}, ${t("intro")}`}
      />
      {presentationMode === "cinematic" && (
        <section className="card spatial-hero-card">
          <div className="spatial-hero-content">
            <div className="spatial-hero-header">
              <div className="spatial-status-pill">
                <span className="spatial-live-pulse" />
                <span>
                  {locale === "vi"
                    ? "Vũ trụ 3D Đang hoạt động"
                    : locale === "zh"
                      ? "3D 空间语言图谱运行中"
                      : "3D Universe Active"}
                </span>
              </div>
              <SpatialPortalButton
                variant="hero"
                label={
                  locale === "vi"
                    ? "Mở 3D Studio Toàn Cảnh"
                    : locale === "zh"
                      ? "开启全屏 3D 工坊"
                      : "Launch 3D Studio"
                }
              />
            </div>
            <p className="spatial-hero-desc">
              {locale === "vi"
                ? "Khám phá không gian ba chiều đa ngôn ngữ: xoay góc nhìn, kiểm tra cao độ thanh điệu F0 tiếng Việt và phân rã bộ thủ Hán tự thời gian thực."
                : locale === "zh"
                  ? "沉浸式三维语言星系：实时旋转视角、试听越南语声调与动态拆解汉字部首。"
                  : "Immersive 3D language universe: orbit perspective, audition Vietnamese F0 pitch contours, and explore Hanzi radical structures."}
            </p>
          </div>
        </section>
      )}
      <LoadState {...state} />
      <DailyStudyPlan />
      {state.data && (
        <>
          <div className="stats-row">
            {[
              ["streak", state.data.streak],
              ["completed", state.data.completed],
              ["sessions", state.data.studySessions],
            ].map(([label, value]) => (
              <div key={String(label)}>
                <span className="metric">{value}</span>
                <span>{t(label as "streak")}</span>
              </div>
            ))}
          </div>
          <div className="dashboard-grid">
            <section className="card continue-card">
              <span className="eyebrow">01 / LEARNING PATH</span>
              <h2>{t("start")}</h2>
              {state.data.enrollments.length ? (
                state.data.enrollments.map((e) => (
                  <button
                    className="course-row"
                    key={e.id}
                    onClick={() => go(`courses/${e.courseId}`)}
                  >
                    <div>
                      <Badge>{e.language.toUpperCase()}</Badge>
                      <h3>
                        {text(
                          catalog.data?.find((c) => c.id === e.courseId)
                            ?.title ?? {},
                          locale,
                        )}
                      </h3>
                      <CourseProgress
                        completed={e.completedLessons.length}
                        total={
                          catalog.data?.find((c) => c.id === e.courseId)
                            ?.lessonCount ?? 0
                        }
                      />
                    </div>
                    <span>↗</span>
                  </button>
                ))
              ) : (
                <>
                  <p>{t("noCourse")}</p>
                  <button className="primary" onClick={() => go("courses")}>
                    {t("chooseCourse")}
                  </button>
                </>
              )}
            </section>
            <section className="card review-card">
              <span className="eyebrow">02 / RECALL</span>
              <h2>{t("review")}</h2>
              <p>{t("reviewIntro")}</p>
              {review.data?.length ? (
                review.data.map((r) => (
                  <button
                    className="review-row"
                    key={r.id}
                    onClick={() => go(`lesson/${r.lessonId}`)}
                  >
                    <strong>{text(r.title, locale)}</strong>
                    <span>{r.mistakes} ×</span>
                  </button>
                ))
              ) : (
                <Empty>{t("emptyReview")}</Empty>
              )}
            </section>
            <section className="card calendar-card">
              <span className="eyebrow">03 / SHOWING UP</span>
              <h3>{t("streak")}</h3>
              <div className="activity-grid">
                {studyDays(
                  state.data.serverTime,
                  state.data.streakTimezone,
                ).map((stamp) => (
                  <span
                    key={stamp}
                    title={stamp}
                    className={
                      state.data!.activeDays.includes(stamp)
                        ? "day studied"
                        : "day"
                    }
                  />
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </>
  );
}
export function Catalog() {
  const { t, locale, go, user, revision } = useApp();
  const state = useData<Course[]>("/courses");
  const enrolled = useData<Enrollment[]>("/enrollments", revision);
  const c = learnerCopy(locale);
  const [language, setLanguage] = useState(() => {
    try {
      return localStorage.getItem(`polyglot.catalog.${user.id}`) ?? "en";
    } catch {
      return "en";
    }
  });
  const languages = [
    ...new Set(state.data?.map((course) => course.language) ?? []),
  ];
  const selected = languages.includes(language) ? language : languages[0];
  return (
    <>
      <PageHeader title={t("courses")} />
      <LoadState {...state} />
      <div
        className="course-language-picker"
        role="group"
        aria-label={c.language}
      >
        {languages.map((code) => (
          <button
            key={code}
            type="button"
            aria-pressed={selected === code}
            onClick={() => {
              setLanguage(code);
              try {
                localStorage.setItem(`polyglot.catalog.${user.id}`, code);
              } catch {
                /* Selection still works without storage. */
              }
            }}
          >
            {code === "en" ? c.en : code === "zh" ? c.zh : code.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="course-grid">
        {state.data
          ?.filter((course) => course.language === selected)
          .map((course, i) => (
            <button
              className="card course-card"
              aria-label={text(course.title, locale)}
              key={course.id}
              onClick={() => go(`courses/${course.id}`)}
            >
              <div className="course-art">
                <span>{course.language === "zh" ? "字" : "Aa"}</span>
                <small>{String(i + 1).padStart(2, "0")}</small>
              </div>
              <Badge>{course.level}</Badge>
              <h2>{text(course.title, locale)}</h2>
              <p>{text(course.description, locale)}</p>
              <small>
                {course.lessonCount} {c.lessons}
              </small>
              {enrolled.data?.some((e) => e.courseId === course.id) && (
                <CourseProgress
                  completed={
                    enrolled.data.find((e) => e.courseId === course.id)!
                      .completedLessons.length
                  }
                  total={course.lessonCount}
                />
              )}
            </button>
          ))}
      </div>
    </>
  );
}
export function CoursePage({ id }: { id: string }) {
  const { t, locale, go, refresh, revision } = useApp();
  const state = useData<
      Course & {
        release?: CurriculumRelease;
        lessons: (LessonSummary & { version: number })[];
      }
    >(`/courses/${id}`, revision),
    enrolled = useData<Enrollment[]>("/enrollments", revision);
  const [goals, setGoals] = useState<string[]>([]),
    [phoneticChoice, setPhoneticChoice] = useState<{
      enrollmentId: string;
      value: boolean;
    } | null>(null),
    [savingPhonetics, setSavingPhonetics] = useState(false),
    [error, setError] = useState<DisplayError>("");
  const e = enrolled.data?.find((e) => e.courseId === id);
  const [reusingPlacement, setReusingPlacement] = useState(false);
  const reuseRequest = useRef<AbortController | null>(null);
  useEffect(() => () => reuseRequest.current?.abort(), []);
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
      if (!controller.signal.aborted) refresh();
    } catch (error) {
      if (!controller.signal.aborted) {
        setError(error as Error);
        refresh();
      }
    } finally {
      if (!controller.signal.aborted) {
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
      refresh();
      return true;
    } catch (e) {
      setError(e as Error);
      return false;
    }
  }
  return (
    <>
      <LoadState {...state} />
      <Alert>{error}</Alert>
      {state.data && (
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
            <section>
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
                  <button
                    className="primary"
                    onClick={() =>
                      void api("/enrollments", "POST", { courseId: id, goals })
                        .then(refresh)
                        .catch((e) => setError(e))
                    }
                  >
                    {t("enroll")}
                  </button>
                </div>
              ) : (state.data.access?.entryAssessmentRequired ?? e.placementLevel === null) || !accessAllowed ? (
                <div className="card placement-card">
                  <h2>{t("placement")}</h2>
                  <p>
                    {accessAllowed
                      ? t("placementNotice")
                      : checkpointCopy(locale).entryRequired}
                  </p>
                  <button
                    className="primary"
                    disabled={reusingPlacement}
                    onClick={() => go(`placement/${id}`)}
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
                  {state.data.access?.recommendedCourseId && (
                    <button
                      onClick={() =>
                        go(`courses/${state.data!.access!.recommendedCourseId}`)
                      }
                    >
                      {checkpointCopy(locale).suggested}
                    </button>
                  )}
                </div>
              ) : null}
              {!!optionalLessons.length && (
                <h2>{curriculum.requiredHeading}</h2>
              )}
              {requiredLessons.map((l) => (
                <button
                  className={`lesson-row ${e?.placementLevel && l.level >= e.placementLevel ? "recommended" : ""}`}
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
                    {e?.completedLessons.includes(l.id)
                      ? "✓"
                      : curriculum.skills[l.skill]}
                  </Badge>
                </button>
              ))}
              {!!optionalLessons.length && (
                <details className="course-optional-lessons">
                  <summary>
                    {curriculum.optional} ({optionalLessons.length})
                  </summary>
                  {optionalLessons.map((l) => (
                    <button
                      className="lesson-row"
                      key={l.id}
                      aria-label={text(l.title, locale)}
                      disabled={!accessAllowed}
                      onClick={() => go(`lesson/${l.id}`)}
                    >
                      <div>
                        <h3>{text(l.title, locale)}</h3>
                        <small>{l.minutes} min</small>
                      </div>
                      <Badge>
                        {e?.completedLessons.includes(l.id)
                          ? "✓"
                          : curriculum.skills[l.skill]}
                      </Badge>
                    </button>
                  ))}
                </details>
              )}
            </section>
            <aside className="card course-settings">
              <h3>{t("settings")}</h3>
              {e && (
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
              )}
            </aside>
          </div>
        </>
      )}
    </>
  );
}
export { PrivateHistoryPage as History } from "./private-history.js";
export function Settings() {
  const {
    t,
    user,
    updateUser,
    locale,
    themeMode,
    changeTheme,
    presentationMode,
    changePresentationMode,
    preferencesBusy,
    savePreferences,
  } = useApp();
  const [dateOfBirth, setDateOfBirth] = useState(user.dateOfBirth ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<DisplayError>("");
  return (
    <>
      <PageHeader title={t("settings")} />
      <section className="card settings-card">
        <h3>{user.name}</h3>
        <p>{user.email}</p>
        <div className="settings-pickers">
          {themeMode && changeTheme && (
            <ThemePicker
              locale={locale}
              mode={themeMode}
              onChange={changeTheme}
              disabled={preferencesBusy}
            />
          )}
          {presentationMode && changePresentationMode && (
            <PresentationPicker
              locale={locale}
              mode={presentationMode}
              onChange={changePresentationMode}
              disabled={preferencesBusy}
            />
          )}
        </div>
        <h3>{t("timezone")}</h3>
        <p>Asia/Saigon</p>
        <h3>{t("ageNotice")}</h3>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (saving) return;
            setMessage("");
            if (!isValidBirthDate(dateOfBirth)) {
              setMessage(
                new ApiError(400, "INVALID_BIRTH_DATE", "Invalid birth date"),
              );
              return;
            }
            setSaving(true);
            void (
              savePreferences
                ? savePreferences({ dateOfBirth })
                : api<User>("/me/preferences", "PATCH", { dateOfBirth }).then(
                    updateUser,
                  )
            )
              .catch((error) => setMessage(error))
              .finally(() => setSaving(false));
          }}
        >
          <label>
            {t("dateOfBirth")}
            <input
              type="date"
              min="1900-01-01"
              max={new Date().toISOString().slice(0, 10)}
              value={dateOfBirth}
              onChange={(event) => setDateOfBirth(event.target.value)}
              required
            />
          </label>
          <div className="action-row">
            <button className="primary" disabled={saving}>
              {saving ? t("loading") : t("save")}
            </button>
            <button
              type="button"
              onClick={() =>
                void api("/tutor/history", "DELETE")
                  .then(() => {
                    window.dispatchEvent(new Event("polyglot.clear-assistant"));
                    setMessage(t("clearTutor"));
                  })
                  .catch((e) => setMessage(e))
              }
            >
              {t("clearTutor")}
            </button>
          </div>
        </form>
        <Alert>{message}</Alert>
      </section>
      <ProductFeedbackForm key={user.id} />
    </>
  );
}
