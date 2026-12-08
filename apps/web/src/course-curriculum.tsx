import React, { useEffect, useRef, useState } from "react";
import type {
  Enrollment,
  LessonSummary,
  SupplementalLessonPage,
} from "../../../packages/contracts/index.js";
import type {
  CurriculumUpgradePreview,
  CurriculumUpgradeHistory,
  UpgradeCurriculum,
} from "../../../packages/contracts/curriculum-release.js";
import { api, getSupplementalLessons, ApiError, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import { Alert } from "./ui.js";
import { text } from "./i18n.js";
import { curriculumCopy } from "./curriculum-copy.js";

interface IconProps {
  size?: number;
  color?: string;
  weight?: string;
  className?: string;
}

function BookOpen({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M224,48H160a40,40,0,0,0-32,16A40,40,0,0,0,96,48H32A16,16,0,0,0,16,64V192a16,16,0,0,0,16,16H96a24,24,0,0,1,24,24,8,8,0,0,0,16,0,24,24,0,0,1,24-24h64a16,16,0,0,0,16-16V64A16,16,0,0,0,224,48ZM96,192H32V64H96a24,24,0,0,1,24,24V200A39.81,39.81,0,0,0,96,192Zm128,0H160a39.81,39.81,0,0,0-24,8V88a24,24,0,0,1,24-24h64Z" />
    </svg>
  );
}

function CaretDown({ size = 16, color = "currentColor", className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} className={className} aria-hidden="true">
      <path d="M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,48,88H208a8,8,0,0,1,5.66,13.66Z" />
    </svg>
  );
}

function CaretLeft({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M165.66,202.34a8,8,0,0,1-11.32,0l-80-80a8,8,0,0,1,0-11.32l80-80a8,8,0,0,1,11.32,11.32L91.31,120l74.35,74.34A8,8,0,0,1,165.66,202.34Z" />
    </svg>
  );
}

function CaretRight({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M181.66,133.66l-80,80a8,8,0,0,1-11.32-11.32L164.69,128,90.34,53.66a8,8,0,0,1,11.32-11.32l80,80A8,8,0,0,1,181.66,133.66Z" />
    </svg>
  );
}

function CheckCircle({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm45.66,85.66-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z" />
    </svg>
  );
}

function Sparkle({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M213.85,125.46l-46.72-17.52L149.61,61.22a16,16,0,0,0-30.08,0L102,107.94,55.33,125.46a16,16,0,0,0,0,30.08l46.72,17.52,17.52,46.72a16,16,0,0,0,30.08,0l17.52-46.72,46.72-17.52a16,16,0,0,0,0-30.08Z" />
    </svg>
  );
}

export interface SupplementalLessonsSectionProps {
  courseId: string;
  supplementalLessonCount?: number;
  initialData?: SupplementalLessonPage;
  accessAllowed?: boolean;
  className?: string;
  defaultOpen?: boolean;
}

export function SupplementalLessonsSection({
  courseId,
  supplementalLessonCount,
  initialData,
  accessAllowed = true,
  className,
  defaultOpen = false,
}: SupplementalLessonsSectionProps) {
  const { locale, go } = useApp();
  const c = curriculumCopy(locale);
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [page, setPage] = useState(1);
  const [pageData, setPageData] = useState<SupplementalLessonPage | null>(
    initialData && initialData.page === 1 ? initialData : null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<DisplayError>("");

  useEffect(() => {
    if (!isOpen && page === 1 && initialData) {
      setPageData(initialData);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError("");
    getSupplementalLessons(courseId, page, 8, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setPageData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : String(err));
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [courseId, page, isOpen]);

  const totalCount =
    pageData?.total ?? supplementalLessonCount ?? initialData?.total ?? 0;
  const items = pageData?.items ?? initialData?.items ?? [];
  const completedCount = items.filter((item) => item.completed).length;
  const totalPages = Math.max(1, Math.ceil(totalCount / 8));

  if (totalCount === 0 && items.length === 0 && !loading && !error) {
    return null;
  }

  return (
    <section
      className={`collapsible-supplemental-section liquid-glass-card ${className ?? ""}`}
      aria-label={c.supplementalHeading}
    >
      <details
        className="supplemental-liquid-details"
        open={isOpen}
        onToggle={(e) => setIsOpen(e.currentTarget.open)}
      >
        <summary className="supplemental-summary-bar" style={{flexWrap:'wrap'}}>
          <div className="summary-left">
            <div className="icon-disc">
              <BookOpen size={20} weight="bold" color="#38BDF8" />
            </div>
            <div className="summary-text-group">
              <div className="title-row">
                <h3 className="section-title">{c.supplementalHeading}</h3>
                <span className="count-pill">
                  <Sparkle size={12} weight="fill" color="#F43F5E" />
                  <span>{c.supplementalTotal(totalCount)}</span>
                </span>
              </div>
              <p className="summary-subtitle">{c.supplementalDesc}</p>
            </div>
          </div>
          <div className="summary-right">
            {totalCount > 0 && (
              <span className="completion-status-pill">
                {c.supplementalCompleted(completedCount, totalCount)}
              </span>
            )}
            <span
              className={`toggle-chevron ${isOpen ? "open" : ""}`}
              aria-hidden="true"
            >
              <CaretDown size={18} weight="bold" />
            </span>
          </div>
        </summary>

        <div className="supplemental-expanded-body">
          {loading && !pageData ? (
            <div className="supplemental-loading-skeleton">
              <span className="pulse-text">
                {locale === "vi"
                  ? "Đang tải bài học mở rộng..."
                  : locale === "zh"
                    ? "正在加载拓展单元..."
                    : "Loading supplemental units..."}
              </span>
            </div>
          ) : error ? (
            <Alert>{error}</Alert>
          ) : items.length === 0 ? (
            <p className="empty-supplemental-notice">{c.supplementalEmpty}</p>
          ) : (
            <>
              <div className="supplemental-lessons-grid">
                {items.map((item) => {
                  const isCompleted = Boolean(item.completed);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`supplemental-card-item ${isCompleted ? "completed" : ""}`}
                      disabled={!accessAllowed}
                      onClick={() => go(`lesson/${item.id}`)}
                      title={text(item.title, locale)}
                    >
                      <div className="card-top-row">
                        <span className="unit-badge">
                          {String(item.position).padStart(2, "0")}
                        </span>
                        <span className="optional-tag">
                          {c.supplementalBadge}
                        </span>
                        <span className="duration-tag">
                          {item.minutes} {c.minutes}
                        </span>
                      </div>

                      <h4 className="card-lesson-title">
                        {text(item.title, locale)}
                      </h4>

                      <div className="card-bottom-row">
                        <span className="skill-indicator">
                          <BookOpen size={13} weight="bold" color="#38BDF8" />
                          <span>{c.skills[item.skill] || "Reading"}</span>
                        </span>

                        <span
                          className={`completion-tag ${
                            isCompleted ? "is-completed" : "not-completed"
                          }`}
                        >
                          {isCompleted ? (
                            <>
                              <CheckCircle size={13} weight="fill" color="#10B981" />
                              <span>{c.completed}</span>
                            </>
                          ) : (
                            <span>{c.notCompleted}</span>
                          )}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className="supplemental-pagination-bar">
                  <button
                    type="button"
                    className="page-nav-btn"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label={c.prevPage}
                  >
                    <CaretLeft size={16} weight="bold" />
                    <span>{c.prevPage}</span>
                  </button>

                  <span className="page-counter">
                    {c.pageOf(page, totalPages)}
                  </span>

                  <button
                    type="button"
                    className="page-nav-btn"
                    disabled={
                      !pageData?.hasNextPage || page >= totalPages || loading
                    }
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    aria-label={c.nextPage}
                  >
                    <span>{c.nextPage}</span>
                    <CaretRight size={16} weight="bold" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </details>
    </section>
  );
}

export function CourseCurriculum({
  enrollment,
  lessons,
  courseId,
  supplementalLessonCount,
  initialSupplementalLessons,
  showSupplements = false,
  accessAllowed = true,
}: {
  enrollment?: Enrollment;
  lessons?: LessonSummary[];
  courseId?: string;
  supplementalLessonCount?: number;
  initialSupplementalLessons?: SupplementalLessonPage;
  showSupplements?: boolean;
  accessAllowed?: boolean;
}) {
  const { user } = useApp();
  const effectiveCourseId = courseId ?? enrollment?.courseId;

  return (
    <>
      {enrollment?.releaseId && lessons && (
        <UpgradePanel
          key={`${user.id}:${enrollment.id}:${enrollment.curriculumRevision}`}
          enrollment={enrollment}
          lessons={lessons}
        />
      )}
      {showSupplements && effectiveCourseId && (
        <SupplementalLessonsSection
          courseId={effectiveCourseId}
          supplementalLessonCount={supplementalLessonCount}
          initialData={initialSupplementalLessons}
          accessAllowed={accessAllowed}
        />
      )}
    </>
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
