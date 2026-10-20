import { useEffect, useRef, useState } from "react";
import type {
  Enrollment,
  LessonSummary,
} from "../../../packages/contracts/index.js";
import type {
  CurriculumUpgradePreview,
  CurriculumUpgradeHistory,
  UpgradeCurriculum,
} from "../../../packages/contracts/curriculum-release.js";
import { api, ApiError, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import { Alert } from "./ui.js";
import { text } from "./i18n.js";
import { curriculumCopy } from "./curriculum-copy.js";

export function CourseCurriculum({
  enrollment,
  lessons,
}: {
  enrollment: Enrollment;
  lessons: LessonSummary[];
}) {
  const { user } = useApp();
  if (!enrollment.releaseId) return null;
  return (
    <UpgradePanel
      key={`${user.id}:${enrollment.id}:${enrollment.curriculumRevision}`}
      enrollment={enrollment}
      lessons={lessons}
    />
  );
}

function UpgradePanel({
  enrollment,
  lessons,
}: {
  enrollment: Enrollment;
  lessons: LessonSummary[];
}) {
  const { locale, user, revision, refresh, go } = useApp(),
    c = curriculumCopy(locale);
  const [preview, setPreview] = useState<CurriculumUpgradePreview | null>(null),
    [history, setHistory] = useState<CurriculumUpgradeHistory | null>(null);
  const [open, setOpen] = useState(false),
    [historyOpen, setHistoryOpen] = useState(false),
    [pending, setPending] = useState(false),
    [historyPending, setHistoryPending] = useState(false);
  const [error, setError] = useState<DisplayError>(""),
    [reload, setReload] = useState(0);
  const epoch = useRef(0),
    mounted = useRef(true),
    busy = useRef(false),
    syncRequested = useRef(false),
    command = useRef<UpgradeCurriculum | null>(null);
  const readController = useRef<AbortController | null>(null),
    postController = useRef<AbortController | null>(null);
  const path = `/enrollments/${enrollment.id}/curriculum-upgrade`;
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      epoch.current++;
      readController.current?.abort();
      postController.current?.abort();
    };
  }, []);
  useEffect(() => {
    const controller = new AbortController(),
      version = ++epoch.current;
    readController.current = controller;
    Promise.all([
      api<CurriculumUpgradePreview>(path, "GET", undefined, controller.signal),
      api<CurriculumUpgradeHistory>(
        path + "/history",
        "GET",
        undefined,
        controller.signal,
      ),
    ])
      .then(([next, records]) => {
        if (
          !mounted.current ||
          controller.signal.aborted ||
          version !== epoch.current
        )
          return;
        if (next.enrollmentRevision !== enrollment.curriculumRevision) {
          if (!syncRequested.current) {
            syncRequested.current = true;
            refresh();
          }
          return;
        }
        setPreview(next);
        setHistory(records);
      })
      .catch((e: Error) => {
        if (
          mounted.current &&
          !controller.signal.aborted &&
          version === epoch.current
        )
          setError(e);
      });
    return () => controller.abort();
  }, [path, enrollment.curriculumRevision, revision, reload]);
  useEffect(() => {
    const focus = () => {
      if (!busy.current) refresh();
    };
    window.addEventListener("focus", focus);
    return () => window.removeEventListener("focus", focus);
  }, [refresh]);

  async function switchCurriculum() {
    if (!preview?.targetRelease || !preview.canUpgrade || busy.current) return;
    busy.current = true;
    setPending(true);
    setError("");
    command.current ??= {
      requestId: crypto.randomUUID(),
      fromReleaseId: preview.currentRelease.id,
      targetReleaseId: preview.targetRelease.id,
      expectedEnrollmentRevision: preview.enrollmentRevision,
    };
    const controller = new AbortController();
    postController.current = controller;
    try {
      await api(path, "POST", command.current, controller.signal);
      if (!mounted.current || controller.signal.aborted) return;
      command.current = null;
      setOpen(false);
      refresh();
    } catch (e) {
      if (!mounted.current || controller.signal.aborted) return;
      const failure = e as ApiError;
      if (failure.status === 0 || failure.status >= 500)
        setError(
          new ApiError(
            failure.status,
            "CURRICULUM_RESPONSE_INTERRUPTED",
            failure.message,
          ),
        );
      else {
        setError(failure);
        command.current = null;
        if (
          [
            "ENROLLMENT_RELEASE_CONFLICT",
            "RELEASE_CONFLICT",
            "UPGRADE_ACTIVE_ATTEMPT",
          ].includes(failure.code)
        ) {
          if (failure.code === "UPGRADE_ACTIVE_ATTEMPT") setError("");
          else setOpen(false);
          setReload((n) => n + 1);
          refresh();
        }
      }
    } finally {
      busy.current = false;
      if (mounted.current && !controller.signal.aborted) setPending(false);
    }
  }
  async function earlier() {
    if (!history?.nextBeforeRevision || historyPending) return;
    setHistoryPending(true);
    const version = epoch.current;
    try {
      const next = await api<CurriculumUpgradeHistory>(
        path + `/history?beforeRevision=${history.nextBeforeRevision}`,
        "GET",
        undefined,
        readController.current?.signal,
      );
      if (mounted.current && version === epoch.current)
        setHistory((old) =>
          old
            ? {
                items: [...old.items, ...next.items],
                nextBeforeRevision: next.nextBeforeRevision,
              }
            : next,
        );
    } catch (e) {
      if (
        mounted.current &&
        version === epoch.current &&
        (e as Error).name !== "AbortError"
      )
        setError(e as Error);
    } finally {
      if (mounted.current && version === epoch.current)
        setHistoryPending(false);
    }
  }
  function close() {
    setOpen(false);
    setError("");
    command.current = null;
    setReload((n) => n + 1);
    refresh();
  }
  if (!preview?.targetRelease && !history?.items.length && !error) return null;
  const required = new Set(preview?.targetRelease?.requiredLessonIds ?? []);
  return (
    <section className="curriculum-upgrade" aria-label={c.region}>
      <Alert>{error}</Alert>
      {preview?.targetRelease && (
        <>
          <h3>{c.available}</h3>
          {!open ? (
            <button
              onClick={() => {
                setError("");
                setOpen(true);
              }}
            >
              {c.review}
            </button>
          ) : (
            <>
              <dl className="curriculum-comparison">
                <div>
                  <dt>{c.current}</dt>
                  <dd>{c.version(preview.currentRelease.revision)}</dd>
                  <dd>
                    {c.required(
                      preview.currentRelease.requiredLessonIds.length,
                    )}
                  </dd>
                </div>
                <div>
                  <dt>{c.next}</dt>
                  <dd>{c.version(preview.targetRelease.revision)}</dd>
                  <dd>
                    {c.required(preview.targetRelease.requiredLessonIds.length)}
                  </dd>
                </div>
              </dl>
              <dl className="curriculum-credit-summary">
                <div>
                  <dt>{c.carried}</dt>
                  <dd>
                    {
                      preview.carriedCompletedLessonIds.filter((id) =>
                        required.has(id),
                      ).length
                    }
                  </dd>
                </div>
                <div>
                  <dt>{c.revisit}</dt>
                  <dd>
                    {
                      preview.needsReviewLessonIds.filter((id) =>
                        required.has(id),
                      ).length
                    }
                  </dd>
                </div>
                <div>
                  <dt>{c.added}</dt>
                  <dd>{preview.newRequiredLessonIds.length}</dd>
                </div>
              </dl>
              {!!preview.needsReviewLessonIds.length && (
                <ul>
                  {preview.needsReviewLessonIds.map((id) => (
                    <li key={id}>
                      {text(
                        lessons.find((l) => l.id === id)?.title ?? {},
                        locale,
                      ) || id}
                    </li>
                  ))}
                </ul>
              )}
              {!!preview.activeAttempts.length && (
                <>
                  <Alert>{c.active}</Alert>
                  <button
                    onClick={() => {
                      const a = preview.activeAttempts[0]!;
                      go(
                        a.scope === "course-checkpoint"
                          ? `checkpoint/${a.courseId}`
                          : a.mode === "placement"
                            ? `placement/${enrollment.courseId}`
                            : `lesson/${a.lessonId}`,
                      );
                    }}
                  >
                    {c.resume}
                  </button>
                </>
              )}
              <div className="curriculum-actions">
                <button
                  className="primary"
                  disabled={pending || !preview.canUpgrade}
                  onClick={() => void switchCurriculum()}
                >
                  {c.switch}
                </button>
                <button disabled={pending} onClick={close}>
                  {command.current ? c.close : c.keep}
                </button>
              </div>
            </>
          )}
        </>
      )}
      {!!history?.items.length && (
        <>
          <button
            aria-expanded={historyOpen}
            onClick={() => setHistoryOpen((v) => !v)}
          >
            {c.history}
          </button>
          {historyOpen && (
            <ol className="curriculum-history">
              {history.items.map((item) => (
                <li key={item.id}>
                  <strong>{c.version(item.fromRevision)}</strong>
                  <span>
                    {item.fromCompletedRequiredCount} / {item.fromRequiredCount}
                  </span>
                  <time dateTime={item.createdAt}>
                    {new Intl.DateTimeFormat(locale, {
                      dateStyle: "medium",
                      timeZone: user.timezone,
                    }).format(new Date(item.createdAt))}
                  </time>
                </li>
              ))}
            </ol>
          )}
          {historyOpen && history.nextBeforeRevision !== null && (
            <button disabled={historyPending} onClick={() => void earlier()}>
              {c.more}
            </button>
          )}
        </>
      )}
    </section>
  );
}
