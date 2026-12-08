import { useState } from "react";
import { api, useData, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import {
  PageHeader,
  Alert,
  Badge,
  LoadState,
  Empty,
  ValidatedForm,
} from "./ui.js";
import { text } from "./i18n.js";
import { AdminProductFeedback, feedbackCopy } from "./product-feedback.js";
import { AdminCurriculum } from "./admin-curriculum.js";
import { AdminObservationReviews } from "./admin-exam-reviews.js";
import { observationReviewCopy } from "../../../packages/contracts/exam-observation-review.js";
import { curriculumCopy } from "./curriculum-copy.js";
import { AppIcon } from "./app-icons.js";
import type {
  Course,
  Lesson,
  User,
} from "../../../packages/contracts/index.js";
type Language = {
  code: string;
  name: string;
  state: string;
  readiness: Record<string, unknown>;
};
type Report = {
  id: string;
  reporter: string;
  target_id: string;
  reason: string;
  state: string;
  match_id: string;
  created_at: string;
};
export function Admin() {
  const { t, user, locale } = useApp();
  const [tab, setTab] = useState("languages"),
    [revision, setRevision] = useState(0),
    [error, setError] = useState<DisplayError>(""),
    [notice, setNotice] = useState("");
  const languages = useData<Language[]>("/admin/languages", revision),
    courses = useData<{ id: string; content: Course; published: boolean }[]>(
      "/admin/courses",
      revision,
    );
  const [code, setCode] = useState(""),
    [name, setName] = useState(""),
    [selected, setSelected] = useState("vi"),
    [evidence, setEvidence] = useState(""),
    [checks, setChecks] = useState<Record<string, boolean>>({}),
    [courseJson, setCourseJson] = useState(
      JSON.stringify(
        {
          id: "vi-foundations",
          language: "vi",
          title: {
            vi: "Tiếng Việt nhập môn",
            en: "Vietnamese foundations",
            zh: "越南语基础",
          },
          description: {
            vi: "Khóa nhập môn cần soạn và duyệt.",
            en: "Draft foundation course.",
            zh: "待编写和审核的入门课程。",
          },
          level: "Foundation",
          lessonCount: 1,
          script: "Latin",
        },
        null,
        2,
      ),
    ),
    [lessonId, setLessonId] = useState("en-introductions"),
    [lessonJson, setLessonJson] = useState(""),
    [expectedVersion, setExpectedVersion] = useState(0);
  const reports = useData<Report[]>(
    user.role === "admin" ? "/admin/reports" : "",
    revision,
  );
  const accounts = useData<(User & { status: string })[]>(
    user.role === "admin" ? "/admin/accounts" : "",
    revision,
  );
  async function mutate(path: string, method: string, body: unknown) {
    setError("");
    setNotice("");
    try {
      await api(path, method, body);
      setRevision((n) => n + 1);
      setNotice(t("save"));
      return true;
    } catch (e) {
      setError(e as Error);
      return false;
    }
  }
  return (
    <>
      <PageHeader title={t("admin")} />
      <div className="tabs" role="group" aria-label={t("admin")}>
        <button
          type="button"
          aria-pressed={tab === "languages"}
          className={tab === "languages" ? "selected" : ""}
          onClick={() => setTab("languages")}
        >
          <AppIcon name="globe" size={15} />
          <span>{t("languages")}</span>
        </button>
        <button
          type="button"
          aria-pressed={tab === "content"}
          className={tab === "content" ? "selected" : ""}
          onClick={() => setTab("content")}
        >
          <AppIcon name="book-open" size={15} />
          <span>{t("content")}</span>
        </button>
        <button
          type="button"
          aria-pressed={tab === "curriculum"}
          className={tab === "curriculum" ? "selected" : ""}
          onClick={() => setTab("curriculum")}
        >
          <AppIcon name="layers" size={15} />
          <span>{curriculumCopy(locale).tabs}</span>
        </button>
        {user.role === "admin" && (
          <button
            type="button"
            aria-pressed={tab === "moderation"}
            className={tab === "moderation" ? "selected" : ""}
            onClick={() => setTab("moderation")}
          >
            <AppIcon name="shield" size={15} />
            <span>{t("moderation")}</span>
          </button>
        )}
        {user.role === "admin" && (
          <>
            <button
              type="button"
              aria-pressed={tab === "exam-reviews"}
              className={tab === "exam-reviews" ? "selected" : ""}
              onClick={() => setTab("exam-reviews")}
            >
              <AppIcon name="eye" size={15} />
              <span>{observationReviewCopy(locale).queue}</span>
            </button>
            <button
              type="button"
              aria-pressed={tab === "feedback"}
              className={tab === "feedback" ? "selected" : ""}
              onClick={() => setTab("feedback")}
            >
              <AppIcon name="message" size={15} />
              <span>{feedbackCopy(locale).title}</span>
            </button>
            <button
              type="button"
              aria-pressed={tab === "accounts"}
              className={tab === "accounts" ? "selected" : ""}
              onClick={() => setTab("accounts")}
            >
              <AppIcon name="user" size={15} />
              <span>{t("accounts")}</span>
            </button>
          </>
        )}
      </div>
      <Alert>{error}</Alert>
      {user.role === "admin" && tab === "exam-reviews" && (
        <AdminObservationReviews key={user.id} />
      )}
      {tab === "curriculum" && (
        <>
          <LoadState {...courses} />
          {courses.data && (
            <AdminCurriculum key={user.id} courses={courses.data} />
          )}
        </>
      )}
      {user.role === "admin" && tab === "feedback" && (
        <AdminProductFeedback key={user.id} />
      )}
      {tab === "accounts" && (
        <>
          <LoadState {...accounts} />
          <div className="table-wrap admin-table-wrap">
            <table className="admin-glass-table">
              <thead>
                <tr>
                  <th>{t("name")}</th>
                  <th>{t("email")}</th>
                  <th>{t("settings")}</th>
                </tr>
              </thead>
              <tbody>
                {accounts.data?.map((account) => (
                  <tr key={account.id} className="admin-table-row">
                    <td>
                      <div className="account-info-col">
                        <strong className="account-user-name">{account.name}</strong>
                        <small className="account-role-status">
                          {account.role} ·{" "}
                          {t(
                            account.status === "active"
                              ? "accountActive"
                              : "accountDisabled",
                          )}
                        </small>
                      </div>
                    </td>
                    <td className="account-email-cell">{account.email}</td>
                    <td>
                      {account.id !== user.id && (
                        <button
                          type="button"
                          className="admin-action-btn"
                          onClick={() =>
                            void mutate(
                              `/admin/accounts/${account.id}`,
                              "PATCH",
                              {
                                status:
                                  account.status === "active"
                                    ? "disabled"
                                    : "active",
                              },
                            )
                          }
                        >
                          {t(
                            account.status === "active"
                              ? "disableAccount"
                              : "enableAccount",
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {notice && (
        <div className="notice" role="status">
          {notice}
        </div>
      )}
      {tab === "languages" && (
        <div className="admin-grid">
          <section className="card">
            <LoadState {...languages} />
            {languages.data?.map((l) => (
              <button
                className="language-row"
                key={l.code}
                onClick={() => {
                  setSelected(l.code);
                  setChecks(
                    Object.fromEntries(
                      ["curriculum", "translations", "audio", "assessment"].map(
                        (k) => [k, l.readiness[k] === true],
                      ),
                    ),
                  );
                  setEvidence(
                    typeof l.readiness.evidence === "string"
                      ? l.readiness.evidence
                      : "",
                  );
                }}
              >
                <strong>{l.name}</strong>
                <Badge>
                  {l.code} / {l.state}
                </Badge>
              </button>
            ))}
            <ValidatedForm
              onSubmit={(e) => {
                e.preventDefault();
                void mutate("/admin/languages", "POST", { code, name });
              }}
            >
              <h3>{t("addLanguage")}</h3>
              <label>
                {t("code")}
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                  pattern="[a-z]{2,3}(-[A-Za-z]{2,8})?"
                />
              </label>
              <label>
                {t("name")}
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </label>
              <button>{t("addLanguage")}</button>
            </ValidatedForm>
          </section>
          {user.role === "admin" && (
            <section className="card">
              <h2>
                {t("readiness")} · {selected}
              </h2>
              <ValidatedForm
                onSubmit={(e) => {
                  e.preventDefault();
                  void mutate(`/admin/languages/${selected}/readiness`, "PUT", {
                    curriculum: !!checks.curriculum,
                    translations: !!checks.translations,
                    audio: !!checks.audio,
                    assessment: !!checks.assessment,
                    evidence,
                  });
                }}
              >
                {(
                  ["curriculum", "translations", "audio", "assessment"] as const
                ).map((k) => (
                  <label className="check-label" key={k}>
                    <input
                      type="checkbox"
                      checked={!!checks[k]}
                      onChange={(e) =>
                        setChecks((c) => ({ ...c, [k]: e.target.checked }))
                      }
                    />
                    {t(k)}
                  </label>
                ))}
                <label>
                  {t("evidence")}
                  <textarea
                    required
                    minLength={20}
                    value={evidence}
                    onChange={(e) => setEvidence(e.target.value)}
                  />
                </label>
                <button>{t("save")}</button>
              </ValidatedForm>
              <button
                className="primary"
                onClick={() =>
                  void mutate(
                    `/admin/languages/${selected}/publish`,
                    "POST",
                    {},
                  )
                }
              >
                {t("publish")}
              </button>
            </section>
          )}
        </div>
      )}
      {tab === "content" && (
        <div className="admin-grid">
          <section className="card">
            <h2>{t("courses")}</h2>
            {courses.data?.map((c) => (
              <div className="saved-row" key={c.id}>
                <strong>{text(c.content.title, locale)}</strong>
                <Badge>
                  {c.id} / {c.published ? "published" : "draft"}
                </Badge>
              </div>
            ))}
            <h3>{t("newCourse")}</h3>
            <ValidatedForm
              onSubmit={(e) => {
                e.preventDefault();
                try {
                  void mutate("/admin/courses", "POST", JSON.parse(courseJson));
                } catch (e) {
                  setError(e as Error);
                }
              }}
            >
              <label>
                {t("content")} (JSON import)
                <textarea
                  className="code-editor"
                  value={courseJson}
                  onChange={(e) => setCourseJson(e.target.value)}
                />
              </label>
              <button>{t("newCourse")}</button>
            </ValidatedForm>
          </section>
          <section className="card">
            <h2>{t("editLesson")}</h2>
            <label>
              {t("code")}
              <input
                value={lessonId}
                onChange={(e) => setLessonId(e.target.value)}
              />
            </label>
            <button
              onClick={() =>
                void api<Lesson>(
                  `/admin/lessons/${encodeURIComponent(lessonId)}`,
                )
                  .then((l) => {
                    setLessonJson(JSON.stringify(l, null, 2));
                    setExpectedVersion(l.version);
                  })
                  .catch((e) => setError(e))
              }
            >
              {t("refresh")}
            </button>
            <ValidatedForm
              onSubmit={(e) => {
                e.preventDefault();
                try {
                  void mutate(
                    `/admin/lessons/${encodeURIComponent(lessonId)}`,
                    "PUT",
                    { expectedVersion, lesson: JSON.parse(lessonJson) },
                  ).then((saved) => {
                    if (saved) setExpectedVersion((v) => v + 1);
                  });
                } catch (e) {
                  setError(e as Error);
                }
              }}
            >
              <label>
                {t("content")} (JSON import)
                <textarea
                  className="code-editor"
                  value={lessonJson}
                  onChange={(e) => setLessonJson(e.target.value)}
                />
              </label>
              <label>
                {t("version")}
                <input
                  type="number"
                  min={0}
                  value={expectedVersion}
                  onChange={(e) => setExpectedVersion(Number(e.target.value))}
                />
              </label>
              <button className="primary">{t("save")}</button>
            </ValidatedForm>
          </section>
        </div>
      )}
      {tab === "moderation" && (
        <>
          <LoadState {...reports} />
          {reports.data?.length ? (
            reports.data.map((r) => (
              <article className="card report-card" key={r.id}>
                <Badge>{r.state}</Badge>
                <h3>{r.reason}</h3>
                <p className="mono">
                  Reporter: {r.reporter}
                  <br />
                  Target: {r.target_id}
                  <br />
                  Room: {r.match_id}
                </p>
                <div className="action-row">
                  <button
                    onClick={() =>
                      void mutate(`/admin/reports/${r.id}`, "PATCH", {
                        state: "resolved",
                      })
                    }
                  >
                    {t("resolve")}
                  </button>
                  <button
                    onClick={() =>
                      void mutate(`/admin/reports/${r.id}`, "PATCH", {
                        state: "dismissed",
                      })
                    }
                  >
                    {t("dismiss")}
                  </button>
                  <button
                    onClick={() =>
                      void mutate("/admin/restrictions", "POST", {
                        userId: r.target_id,
                        reason: `Report ${r.id}: ${r.reason}`,
                        hours: 24,
                      })
                    }
                  >
                    {t("restriction")} · 24h
                  </button>
                </div>
              </article>
            ))
          ) : (
            <Empty>{t("moderation")}</Empty>
          )}
        </>
      )}
    </>
  );
}
