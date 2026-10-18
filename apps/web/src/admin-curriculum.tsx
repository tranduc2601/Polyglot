import { useEffect, useRef, useState } from "react";
import type { Course } from "../../../packages/contracts/index.js";
import type {
  CurriculumRelease,
  CurriculumPublicationReceipt,
  CurriculumValidationReport,
  FrameworkReference,
  PublishCurriculumRelease,
  RollbackCurriculumRelease,
} from "../../../packages/contracts/curriculum-release.js";
import { api, ApiError, useData, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import { Alert, LoadState, ValidatedForm } from "./ui.js";
import { text } from "./i18n.js";
import {
  adminCurriculumCopy,
  curriculumIssue,
} from "./admin-curriculum-copy.js";

type ReleaseList = {
  headRevision: number;
  publishedReleaseId: string | null;
  releases: CurriculumRelease[];
  draftLessons: {
    id: string;
    version: number;
    position: number;
    title: Course["title"];
  }[];
  historyLimit: number;
};
type AdminCourse = { id: string; content: Course; published: boolean };

export function AdminCurriculum({ courses }: { courses: AdminCourse[] }) {
  const { locale, user } = useApp(),
    c = adminCurriculumCopy(locale);
  const [courseId, setCourseId] = useState(""),
    [locked, setLocked] = useState(false);
  const course = courses.find((row) => row.id === courseId)?.content;
  return (
    <section className="curriculum-admin" aria-label={c.title}>
      <label>
        {c.course}
        <select
          aria-label={c.course}
          value={courseId}
          disabled={locked}
          onChange={(e) => setCourseId(e.target.value)}
        >
          <option value="">{c.choose}</option>
          {courses.map((row) => (
            <option key={row.id} value={row.id}>
              {text(row.content.title, locale)} · {row.content.level}
            </option>
          ))}
        </select>
      </label>
      {course && (
        <CourseReleases
          key={`${user.id}:${course.id}`}
          course={course}
          lock={setLocked}
        />
      )}
    </section>
  );
}

function CourseReleases({
  course,
  lock,
}: {
  course: Course;
  lock: (v: boolean) => void;
}) {
  const { locale } = useApp(),
    c = adminCurriculumCopy(locale);
  const [revision, setRevision] = useState(0),
    [notice, setNotice] = useState<"published" | "restored" | null>(null);
  const releases = useData<ReleaseList>(
    `/admin/courses/${course.id}/releases`,
    revision,
  );
  return (
    <>
      {notice && <p role="status">{c[notice]}</p>}
      <LoadState {...releases} />
      {!releases.loading && releases.data && (
        <ReleaseForm
          key={JSON.stringify([
            releases.data.headRevision,
            releases.data.draftLessons.map((l) => [l.id, l.version]),
          ])}
          course={course}
          data={releases.data}
          lock={lock}
          reload={() => {
            setNotice(null);
            setRevision((n) => n + 1);
          }}
          saved={(kind) => {
            setNotice(kind);
            setRevision((n) => n + 1);
          }}
        />
      )}
    </>
  );
}

function ReleaseForm({
  course,
  data,
  lock,
  reload,
  saved,
}: {
  course: Course;
  data: ReleaseList;
  lock: (v: boolean) => void;
  reload: () => void;
  saved: (kind: "published" | "restored") => void;
}) {
  const { locale, user } = useApp(),
    c = adminCurriculumCopy(locale);
  const current = data.releases.find((r) => r.id === data.publishedReleaseId);
  const [framework, setFramework] = useState<FrameworkReference>(
    current?.validationPolicy === "curriculum-v1"
      ? current.frameworkRef
      : {
          examFamily: "custom",
          version: "",
          sourceUrl: "",
          targetBand: course.level,
        },
  );
  const [blueprint, setBlueprint] = useState(
    current?.validationPolicy === "curriculum-v1" ? current.blueprintRef : "",
  );
  const [selection, setSelection] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      data.draftLessons.map((l) => [
        l.id,
        !current || current.requiredLessonIds.includes(l.id)
          ? "required"
          : current.optionalLessonIds.includes(l.id)
            ? "optional"
            : "excluded",
      ]),
    ),
  );
  const [report, setReport] = useState<CurriculumValidationReport | null>(null),
    [error, setError] = useState<DisplayError>("");
  const [busy, setBusy] = useState(false),
    [uncertain, setUncertain] = useState(false),
    [restoreId, setRestoreId] = useState(""),
    [restoreOpen, setRestoreOpen] = useState(false);
  const controller = useRef<AbortController | null>(null),
    working = useRef(false),
    mounted = useRef(true);
  const command = useRef<
    | { kind: "published"; body: PublishCurriculumRelease }
    | { kind: "restored"; body: RollbackCurriculumRelease }
    | null
  >(null);
  const path = `/admin/courses/${course.id}/releases`;
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      controller.current?.abort();
      lock(false);
    };
  }, [lock]);
  const selectedIds = (kind: string) =>
    data.draftLessons.filter((l) => selection[l.id] === kind).map((l) => l.id);
  const required = selectedIds("required"),
    optional = selectedIds("optional");
  function draft(): PublishCurriculumRelease {
    return {
      requestId: crypto.randomUUID(),
      expectedHeadRevision: data.headRevision,
      requiredLessonIds: required,
      optionalLessonIds: optional,
      lessonVersions: Object.fromEntries(
        data.draftLessons
          .filter((l) => selection[l.id] !== "excluded")
          .map((l) => [l.id, l.version]),
      ),
      frameworkRef: framework,
      blueprintRef: blueprint,
    };
  }
  function begin() {
    if (working.current) return null;
    working.current = true;
    setBusy(true);
    lock(true);
    setError("");
    const active = new AbortController();
    controller.current = active;
    return active;
  }
  function finish() {
    working.current = false;
    if (mounted.current) {
      setBusy(false);
      lock(!!command.current);
    }
  }
  async function check() {
    const active = begin();
    if (!active) return;
    setReport(null);
    try {
      const result = await api<CurriculumValidationReport>(
        path + "/validate",
        "POST",
        draft(),
        active.signal,
      );
      if (!active.signal.aborted && mounted.current) setReport(result);
    } catch (e) {
      if (mounted.current && !active.signal.aborted) setError(e as Error);
    } finally {
      finish();
    }
  }
  async function commit(kind: "published" | "restored") {
    if (
      user.role !== "admin" ||
      (!command.current && kind === "published" && !report?.valid)
    )
      return;
    const active = begin();
    if (!active) return;
    command.current ??=
      kind === "published"
        ? { kind, body: draft() }
        : {
            kind,
            body: {
              requestId: crypto.randomUUID(),
              expectedHeadRevision: data.headRevision,
              releaseId: restoreId,
            },
          };
    const pending = command.current;
    try {
      await api<CurriculumPublicationReceipt>(
        path + (pending.kind === "restored" ? "/rollback" : ""),
        "POST",
        pending.body,
        active.signal,
      );
      if (mounted.current && !active.signal.aborted) {
        command.current = null;
        setUncertain(false);
        saved(pending.kind);
      }
    } catch (e) {
      if (mounted.current && !active.signal.aborted) {
        const failure = e as ApiError;
        if (!failure.status || failure.status >= 500) {
          setUncertain(true);
          setError(new ApiError(0, "CURRICULUM_RESPONSE_INTERRUPTED", ""));
        } else {
          command.current = null;
          setUncertain(false);
          setReport(null);
          setError(failure);
        }
      }
    } finally {
      finish();
    }
  }
  const frozen = busy || uncertain;
  return (
    <>
      <Alert>{error}</Alert>
      {report?.valid && !uncertain && <p role="status">{c.ready}</p>}
      {report && !report.valid && (
        <ul className="curriculum-issues" role="alert">
          {report.issues.map((issue, i) => (
            <li key={`${issue.code}:${issue.lessonId}:${i}`}>
              {issue.lessonId && (
                <strong>
                  {text(
                    data.draftLessons.find((l) => l.id === issue.lessonId)
                      ?.title ?? {},
                    locale,
                  )}
                  :{" "}
                </strong>
              )}
              {curriculumIssue(issue.code, locale)}
            </li>
          ))}
        </ul>
      )}
      <ValidatedForm
        onSubmit={() => void check()}
        onChange={() => {
          if (!frozen) setReport(null);
        }}
      >
        <fieldset disabled={frozen} className="curriculum-fields">
          <label>
            {c.framework}
            <select
              aria-label={c.framework}
              value={framework.examFamily}
              onChange={(e) =>
                setFramework({
                  ...framework,
                  examFamily: e.target
                    .value as FrameworkReference["examFamily"],
                })
              }
            >
              {[
                "custom",
                "CEFR",
                "HSK",
                "TOEIC_LR",
                "TOEIC_SW",
                "IELTS_ACADEMIC",
                "IELTS_GENERAL",
              ].map((family) => (
                <option key={family} value={family}>
                  {(
                    {
                      custom:
                        locale === "vi"
                          ? "Tùy chỉnh"
                          : locale === "zh"
                            ? "自定义"
                            : "Custom",
                      TOEIC_LR: "TOEIC Listening & Reading",
                      TOEIC_SW: "TOEIC Speaking & Writing",
                      IELTS_ACADEMIC: "IELTS Academic",
                      IELTS_GENERAL: "IELTS General Training",
                    } as Record<string, string>
                  )[family] ?? family}
                </option>
              ))}
            </select>
          </label>
          <label>
            {c.frameworkVersion}
            <input
              required
              maxLength={120}
              value={framework.version}
              onChange={(e) =>
                setFramework({ ...framework, version: e.target.value })
              }
            />
          </label>
          <label>
            {c.source}
            <input
              required
              type="url"
              pattern="https://.*"
              maxLength={1000}
              value={framework.sourceUrl}
              onChange={(e) =>
                setFramework({ ...framework, sourceUrl: e.target.value })
              }
            />
          </label>
          <label>
            {c.band}
            <input
              required
              maxLength={120}
              value={framework.targetBand}
              onChange={(e) =>
                setFramework({ ...framework, targetBand: e.target.value })
              }
            />
          </label>
          <label>
            {c.blueprint}
            <input
              required
              maxLength={200}
              value={blueprint}
              onChange={(e) => setBlueprint(e.target.value)}
            />
          </label>
        </fieldset>
        <fieldset disabled={frozen} className="curriculum-selection">
          <legend>
            {c.lessons} · {c.counts(required.length, optional.length)}
          </legend>
          {data.draftLessons.map((lesson) => (
            <label key={lesson.id}>
              <span>
                {lesson.position}. {text(lesson.title, locale)}{" "}
                <small>· {c.version(lesson.version)}</small>
              </span>
              <select
                aria-label={text(lesson.title, locale)}
                value={selection[lesson.id]}
                onChange={(e) =>
                  setSelection({ ...selection, [lesson.id]: e.target.value })
                }
              >
                <option value="required">{c.required}</option>
                <option value="optional">{c.optional}</option>
                <option value="excluded">{c.excluded}</option>
              </select>
            </label>
          ))}
        </fieldset>
        <div className="curriculum-actions">
          <button type="submit" className="button secondary" disabled={frozen}>
            {c.check}
          </button>
          {user.role === "admin" ? (
            <button
              type="button"
              className="button"
              disabled={
                busy ||
                (!report?.valid && !uncertain) ||
                command.current?.kind === "restored"
              }
              onClick={() => void commit("published")}
            >
              {c.publish}
            </button>
          ) : (
            <p>{c.editor}</p>
          )}
          <button
            type="button"
            className="button secondary"
            disabled={frozen}
            onClick={reload}
          >
            {c.reload}
          </button>
        </div>
      </ValidatedForm>
      <h3>{c.history}</h3>
      {!data.releases.length && <p>{c.empty}</p>}
      <ol className="curriculum-release-history">
        {data.releases.map((release) => (
          <li key={release.id}>
            <strong>{c.version(release.revision)}</strong> ·{" "}
            {c.counts(
              release.requiredLessonIds.length,
              release.optionalLessonIds.length,
            )}
            {release.id === data.publishedReleaseId && (
              <span> · {c.current}</span>
            )}
          </li>
        ))}
      </ol>
      {data.releases.length >= data.historyLimit && <p>{c.bounded}</p>}
      {user.role === "admin" &&
        data.releases.some((r) => r.id !== data.publishedReleaseId) && (
          <div className="curriculum-restore">
            <label>
              {c.selectRestore}
              <select
                aria-label={c.selectRestore}
                value={restoreId}
                disabled={frozen}
                onChange={(e) => {
                  setRestoreId(e.target.value);
                  setRestoreOpen(false);
                }}
              >
                <option value="">{c.selectRestore}</option>
                {data.releases
                  .filter((r) => r.id !== data.publishedReleaseId)
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {c.version(r.revision)} ·{" "}
                      {c.counts(
                        r.requiredLessonIds.length,
                        r.optionalLessonIds.length,
                      )}
                    </option>
                  ))}
              </select>
            </label>
            {!restoreOpen ? (
              <button
                type="button"
                className="button secondary"
                disabled={frozen || !restoreId}
                onClick={() => setRestoreOpen(true)}
              >
                {c.restore}
              </button>
            ) : (
              <>
                <p>{c.restoreHelp}</p>
                <div className="curriculum-actions">
                  <button
                    type="button"
                    className="button"
                    disabled={busy || command.current?.kind === "published"}
                    onClick={() => void commit("restored")}
                  >
                    {c.confirmRestore}
                  </button>
                  <button
                    type="button"
                    className="button secondary"
                    disabled={frozen}
                    onClick={() => setRestoreOpen(false)}
                  >
                    {c.cancel}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
    </>
  );
}
