import { useState } from "react";
import type {
  Course,
  Lesson,
  Enrollment,
  Grade,
} from "../../../packages/contracts/index.js";
import { api, ApiError, useData, type DisplayError } from "./api.js";
import { isValidBirthDate } from "../../../packages/contracts/age.js";
import type { User } from "../../../packages/contracts/index.js";
import { useApp } from "./context.js";
import { text } from "./i18n.js";
import { PageHeader, LoadState, Empty, Badge, Alert } from "./ui.js";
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
  const { t, locale, user, go, revision } = useApp();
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
      <LoadState {...state} />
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
                      <p>
                        {e.completedLessons.length}{" "}
                        {t("completed").toLowerCase()}
                      </p>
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
                {Array.from({ length: 28 }, (_, i) => {
                  const day = new Date(state.data!.serverTime);
                  day.setUTCDate(day.getUTCDate() - (27 - i));
                  const stamp = day.toISOString().slice(0, 10);
                  return (
                    <span
                      key={stamp}
                      title={stamp}
                      className={
                        state.data!.activeDays.includes(stamp)
                          ? "day studied"
                          : "day"
                      }
                    />
                  );
                })}
              </div>
              <small>
                {state.data.streakTimezone} · {t("serverTime")}
              </small>
            </section>
          </div>
        </>
      )}
    </>
  );
}
export function Catalog() {
  const { t, locale, go } = useApp();
  const state = useData<Course[]>("/courses");
  return (
    <>
      <PageHeader title={t("courses")} description={t("foundationNotice")} />
      <LoadState {...state} />
      <div className="course-grid">
        {state.data?.map((c, i) => (
          <button
            className="card course-card"
            aria-label={text(c.title, locale)}
            key={c.id}
            onClick={() => go(`courses/${c.id}`)}
          >
            <div className="course-art">
              <span>{c.language === "zh" ? "字" : "Aa"}</span>
              <small>0{i + 1}</small>
            </div>
            <Badge>
              {c.language.toUpperCase()} · {c.level}
            </Badge>
            <h2>{text(c.title, locale)}</h2>
            <p>{text(c.description, locale)}</p>
            <small>
              {c.lessonCount} {t("completed").toLowerCase()} · {c.script}
            </small>
          </button>
        ))}
      </div>
    </>
  );
}
export function CoursePage({ id }: { id: string }) {
  const { t, locale, go, refresh, revision } = useApp();
  const state = useData<Course & { lessons: Lesson[] }>(
      `/courses/${id}`,
      revision,
    ),
    enrolled = useData<Enrollment[]>("/enrollments", revision);
  const [goals, setGoals] = useState<string[]>([]),
    [error, setError] = useState<DisplayError>("");
  const e = enrolled.data?.find((e) => e.courseId === id);
  async function preferences(patch: Partial<Enrollment>) {
    if (!e) return;
    try {
      await api(`/enrollments/${e.id}/preferences`, "PATCH", patch);
      refresh();
    } catch (e) {
      setError(e as Error);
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
              ) : e.placementLevel === null ? (
                <div className="card placement-card">
                  <h2>{t("placement")}</h2>
                  <p>{t("placementNotice")}</p>
                  <button
                    className="primary"
                    onClick={() => go(`placement/${id}`)}
                  >
                    {t("placement")}
                  </button>
                </div>
              ) : (
                <div className="notice">
                  <strong>{t("recommendation")}</strong>
                  <p>{t("pendingSpeaking")}</p>
                </div>
              )}
              {state.data.lessons.map((l) => (
                <button
                  className={`lesson-row ${e?.placementLevel && l.level >= e.placementLevel ? "recommended" : ""}`}
                  key={l.id}
                  aria-label={text(l.title, locale)}
                  onClick={() => go(`lesson/${l.id}`)}
                >
                  <span className="lesson-number">
                    {String(l.position).padStart(2, "0")}
                  </span>
                  <div>
                    <h3>{text(l.title, locale)}</h3>
                    <small>
                      {l.minutes} min · {l.skill} · {t("version")} {l.version}
                    </small>
                  </div>
                  <Badge>
                    {e?.completedLessons.includes(l.id) ? "✓" : `L${l.level}`}
                  </Badge>
                </button>
              ))}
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
                      checked={e.showPinyin}
                      onChange={(event) =>
                        void preferences({ showPinyin: event.target.checked })
                      }
                    />
                    {t("pinyin")}
                  </label>
                </>
              )}
              <p>{t("foundationNotice")}</p>
            </aside>
          </div>
        </>
      )}
    </>
  );
}
export function History() {
  const { t, locale, revision } = useApp();
  const state = useData<
    {
      id: string;
      courseId: string;
      language: string;
      title: Record<string, string>;
      lessonVersion: number;
      mode: string;
      result: Grade;
      createdAt: string;
    }[]
  >("/history", revision);
  return (
    <>
      <PageHeader title={t("history")} />
      <LoadState {...state} />
      {state.data?.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t("courses")}</th>
                <th>{t("score")}</th>
                <th>{t("version")}</th>
                <th>{t("serverTime")}</th>
              </tr>
            </thead>
            <tbody>
              {state.data.map((h) => (
                <tr key={h.id}>
                  <td>
                    <Badge>{h.language.toUpperCase()}</Badge>
                    <strong>{text(h.title, locale)}</strong>
                    <small>
                      {h.courseId} · {h.mode}
                    </small>
                  </td>
                  <td>{h.result.score}%</td>
                  <td>{h.lessonVersion}</td>
                  <td>{new Date(h.createdAt).toLocaleString(locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>{t("noHistory")}</Empty>
      )}
    </>
  );
}
export function Settings() {
  const { t, user, updateUser } = useApp();
  const [dateOfBirth, setDateOfBirth] = useState(user.dateOfBirth ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<DisplayError>("");
  return (
    <>
      <PageHeader title={t("settings")} />
      <section className="card settings-card">
        <h3>{user.name}</h3>
        <p>{user.email}</p>
        <h3>{t("timezone")}</h3>
        <p>Asia/Saigon</p>
        <p className="muted">{t("timezoneNotice")}</p>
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
            void api<User>("/me/preferences", "PATCH", { dateOfBirth })
              .then(updateUser)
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
          <button disabled={saving}>{saving ? t("loading") : t("save")}</button>
        </form>
        <button
          onClick={() =>
            void api("/tutor/history", "DELETE")
              .then(() => setMessage(t("clearTutor")))
              .catch((e) => setMessage(e))
          }
        >
          {t("clearTutor")}
        </button>
        <Alert>{message}</Alert>
      </section>
    </>
  );
}
