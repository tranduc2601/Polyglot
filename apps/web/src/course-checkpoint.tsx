import { useEffect, useRef, useState } from "react";
import type {
  CheckpointAttempt,
  Course,
  Enrollment,
  Grade,
  Lesson,
  Locale,
} from "../../../packages/contracts/index.js";
import type {
  CheckpointReadiness,
  CheckpointSkillProfile,
  IssueCheckpoint,
} from "../../../packages/contracts/course-checkpoint.js";
import { api, ApiError, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import { PageHeader, Alert, LoadState } from "./ui.js";
import { AssessmentWorkspace } from "./assessment-workspace.js";
import {
  CheckpointPreparation,
  CheckpointResult,
  CheckpointSkills,
} from "./checkpoint-panels.js";
import { checkpointCopy } from "./checkpoint-copy.js";
import {
  checkpointPendingKey,
  parsePendingCheckpoint,
} from "./checkpoint-pending.js";
import { text } from "./i18n.js";
import { AudioSample } from "./audio-sample.js";
import { assessmentCopy } from "./assessment-copy.js";
import { requestExamFullscreen } from "./exam-fullscreen.js";
import { ExamObservationSummary } from "./exam-observation-summary.js";
import { ExamReviewPanel } from "./exam-review.js";
import { StudyAssistant } from "./lesson-assistant.js";

export function CourseCheckpointPage({ courseId }: { courseId: string }) {
  const { user } = useApp();
  return <OwnedCheckpoint key={`${user.id}:${courseId}`} courseId={courseId} />;
}

function OwnedCheckpoint({ courseId }: { courseId: string }) {
  const { user, locale, go, refresh } = useApp(),
    c = checkpointCopy(locale);
  const path = `/courses/${encodeURIComponent(courseId)}`;
  const storageKey = checkpointPendingKey(user.id, courseId);
  const [mode, setMode] = useState<"exam" | "practice">("exam"),
    [preparing, setPreparing] = useState(false);
  const [course, setCourse] = useState<Course | null>(null),
    [ready, setReady] = useState<CheckpointReadiness | null>(null),
    [profile, setProfile] = useState<CheckpointSkillProfile | null>(null);
  const [explanation, setExplanation] = useState<Locale>(locale);
  const [attempt, setAttempt] = useState<CheckpointAttempt | null>(null),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [reload, setReload] = useState(0);
  const [error, setError] = useState<DisplayError>(""),
    [unaccepted, setUnaccepted] = useState(false),
    [storageFailed, setStorageFailed] = useState(false);
  const [pending, setPending] = useState<IssueCheckpoint | null>(() => {
    try {
      return parsePendingCheckpoint(
        localStorage.getItem(storageKey),
        user.id,
        courseId,
      );
    } catch {
      return null;
    }
  });
  const [remediation, setRemediation] = useState<
    NonNullable<Grade["checkpoint"]>["remediation"][number] | null
  >(null);
  const mounted = useRef(true),
    action = useRef(false),
    resultNode = useRef<HTMLDivElement>(null);
  const requests = useRef(new Set<AbortController>());
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      for (const controller of requests.current) controller.abort();
    };
  }, []);
  function clearPending() {
    setPending(null);
    try {
      localStorage.removeItem(storageKey);
    } catch {
      setStorageFailed(true);
    }
  }
  async function issue(input: IssueCheckpoint, signal: AbortSignal) {
    const issued = await api<CheckpointAttempt>(
      `${path}/checkpoint/attempts`,
      "POST",
      input,
      signal,
    );
    if (!signal.aborted && mounted.current) {
      clearPending();
      setAttempt(issued);
      setPreparing(false);
      refresh();
    }
    return issued;
  }
  useEffect(() => {
    const controller = new AbortController();
    requests.current.add(controller);
    setLoading(true);
    setError("");
    setRemediation(null);
    const receive = async () => {
      let recovered: CheckpointAttempt | null = null;
      if (pending) {
        try {
          recovered = await api<CheckpointAttempt | null>(
            `${path}/checkpoint/receipts/${encodeURIComponent(pending.requestId)}`,
            "GET",
            undefined,
            controller.signal,
          );
          if (recovered && !controller.signal.aborted && mounted.current) {
            clearPending();
            setPreparing(false);
          }
        } catch (e) {
          if (controller.signal.aborted) return;
          if (
            e instanceof ApiError &&
            e.status >= 400 &&
            e.status < 500 &&
            e.status !== 429
          )
            clearPending();
          setError(e as Error);
        }
      }
      const [loadedCourse, eligibility, evidence, active, enrollments] =
        await Promise.all([
          api<Course>(path, "GET", undefined, controller.signal),
          api<CheckpointReadiness>(
            `${path}/checkpoint/eligibility?mode=${mode}`,
            "GET",
            undefined,
            controller.signal,
          ),
          api<CheckpointSkillProfile>(
            `${path}/skill-profile`,
            "GET",
            undefined,
            controller.signal,
          ),
          api<CheckpointAttempt | null>(
            `/attempts/active?scope=course-checkpoint&courseId=${encodeURIComponent(courseId)}`,
            "GET",
            undefined,
            controller.signal,
          ),
          api<Enrollment[]>(
            "/enrollments",
            "GET",
            undefined,
            controller.signal,
          ),
        ]);
      let current = active ?? recovered;
      if (!current && !preparing && evidence.history[0])
        current = await api<CheckpointAttempt>(
          `/attempts/${evidence.history[0].attemptId}`,
          "GET",
          undefined,
          controller.signal,
        );
      if (controller.signal.aborted || !mounted.current) return;
      setCourse(loadedCourse);
      const preferred = enrollments.find(
        (e) => e.courseId === courseId,
      )?.explanationLocale;
      setExplanation(
        preferred === "vi" || preferred === "en" || preferred === "zh"
          ? preferred
          : locale,
      );
      setReady(eligibility);
      setProfile(evidence);
      setAttempt(current);
      setUnaccepted(false);
    };
    void receive()
      .catch((e) => {
        if (!controller.signal.aborted && mounted.current) setError(e);
      })
      .finally(() => {
        requests.current.delete(controller);
        if (!controller.signal.aborted && mounted.current) setLoading(false);
      });
    return () => controller.abort();
  }, [courseId, mode, reload]);
  useEffect(() => {
    if (attempt?.result) resultNode.current?.focus();
  }, [attempt?.id, attempt?.result]);

  async function start() {
    if (
      action.current ||
      (!pending &&
        (!ready?.preview || !ready.eligible || ready.blockers.length))
    )
      return;
    action.current = true;
    setBusy(true);
    setError("");
    const controller = new AbortController();
    requests.current.add(controller);
    if ((pending?.mode ?? mode) === "exam") {
      try {
        await requestExamFullscreen();
        if (controller.signal.aborted) return;
      } catch (error) {
        if (!controller.signal.aborted && mounted.current)
          setError(error as Error);
        requests.current.delete(controller);
        action.current = false;
        if (mounted.current) setBusy(false);
        return;
      }
    }
    const input = pending ?? {
      requestId: crypto.randomUUID(),
      releaseId: ready!.releaseId,
      previewId: ready!.preview!.id,
      mode,
      ...(ready!.preview!.retakeOf
        ? { retakeOf: ready!.preview!.retakeOf }
        : {}),
    };
    setPending(input);
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ userId: user.id, courseId, input }),
      );
    } catch {
      setStorageFailed(true);
    }
    try {
      await issue(input, controller.signal);
    } catch (e) {
      if (!controller.signal.aborted && mounted.current) {
        if (
          e instanceof ApiError &&
          e.status >= 400 &&
          e.status < 500 &&
          e.status !== 429
        ) {
          clearPending();
          setReload((n) => n + 1);
        }
        setError(e as Error);
      }
    } finally {
      requests.current.delete(controller);
      action.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  async function submit(
    answers: Record<string, string>,
    deadlineOnly = false,
    retained = false,
  ) {
    if (!attempt) return;
    const controller = new AbortController();
    requests.current.add(controller);
    try {
      const result = await api<Grade>(
        `/attempts/${attempt.id}/${deadlineOnly ? "finish" : "submit"}`,
        "POST",
        deadlineOnly ? {} : { answers },
        controller.signal,
      );
      if (!mounted.current || controller.signal.aborted) return;
      setAttempt({ ...attempt, result, state: "submitted" });
      setUnaccepted(retained);
      refresh();
      try {
        const evidence = await api<CheckpointSkillProfile>(
          `${path}/skill-profile`,
          "GET",
          undefined,
          controller.signal,
        );
        if (mounted.current && !controller.signal.aborted) setProfile(evidence);
      } catch (e) {
        if (mounted.current && !controller.signal.aborted) setError(e as Error);
      }
    } finally {
      requests.current.delete(controller);
    }
  }
  function nextPreparation(selected: "exam" | "practice") {
    setPreparing(true);
    setMode(selected);
    setAttempt(null);
    setReload((n) => n + 1);
    setRemediation(null);
  }
  const open = attempt?.state === "open" && !attempt.result;
  return (
    <>
      <PageHeader
        title={course ? `${text(course.title, locale)} · ${c.title}` : c.title}
      >
        <button disabled={busy} onClick={() => go(`courses/${courseId}`)}>
          {c.back}
        </button>
      </PageHeader>
      <LoadState loading={loading} error={error} />
      {!!error && (
        <div className="action-row">
          <button
            type="button"
            disabled={busy || loading}
            onClick={() => setReload((n) => n + 1)}
          >
            {c.retry}
          </button>
          <button type="button" onClick={() => go("courses")}>
            {locale === "vi" ? "Mở khóa học" : locale === "zh" ? "浏览课程" : "Open Courses"}
          </button>
        </div>
      )}
      {storageFailed && <Alert>{assessmentCopy(locale).storage}</Alert>}
      {pending && (
        <div className="notice" role="status">
          <p>{c.pending}</p>
          <button
            type="button"
            disabled={busy || loading}
            onClick={() => void start()}
          >
            {c.retry}
          </button>
        </div>
      )}
      {!loading && open && (
        <AssessmentWorkspace
          key={attempt.id}
          attempt={attempt}
          targetLanguage={attempt.language}
          draftKey={`${user.id}:${attempt.id}`}
          onSubmit={(answers) => submit(answers)}
          onFinish={(retained) => submit({}, true, retained)}
          renderAssistance={(question) => {
            return (
              <StudyAssistant
                key={`${attempt.id}:${question.id}`}
                scope={{
                  kind: "checkpointPractice",
                  attemptId: attempt.id,
                  questionId: question.id,
                }}
                lessonMode
                locale={locale}
                explanation={explanation}
              />
            );
          }}
          onCancel={async () => {
            await api(`/attempts/${attempt.id}/cancel`, "POST", {});
            if (mounted.current) {
              setAttempt({ ...attempt, state: "cancelled" });
              setPreparing(true);
              refresh();
              setReload((n) => n + 1);
            }
          }}
        />
      )}
      {!loading && !open && (
        <>
          {attempt?.result ? (
            <div ref={resultNode} tabIndex={-1}>
              {unaccepted && <Alert>{c.savedDraft}</Alert>}
              <CheckpointResult
                result={attempt.result}
                locale={locale}
                onCourse={(target) => go(`courses/${target ?? courseId}`)}
                onRetake={() => nextPreparation("exam")}
                onPractice={() => nextPreparation("practice")}
                onRemediate={setRemediation}
              />
              {attempt.mode !== "practice" && (
                <ExamReviewPanel resourceId={attempt.id} />
              )}
              {attempt.mode !== "practice" && (
                <ExamObservationSummary
                  key={`${user.id}:${attempt.id}`}
                  resourceId={attempt.id}
                />
              )}
            </div>
          ) : (
            ready && (
              <>
                <label>
                  {c.assistanceChoice}
                  <select
                    disabled={busy || !!pending}
                    value={mode}
                    onChange={(e) => {
                      setPreparing(true);
                      setMode(e.target.value as "exam" | "practice");
                    }}
                  >
                    <option value="exam">{c.formal}</option>
                    <option value="practice">{c.assisted}</option>
                  </select>
                </label>
                <CheckpointPreparation
                  readiness={ready}
                  locale={locale}
                  busy={busy || !!pending}
                  onStart={() => void start()}
                />
              </>
            )
          )}
          {remediation && (
            <CheckpointRemediation
              key={`${remediation.lessonId}:${remediation.lessonVersion}`}
              source={remediation}
              onClose={() => setRemediation(null)}
            />
          )}
          {profile && (
            <section className="card checkpoint-profile" aria-label={c.profile}>
              <h2>{c.profile}</h2>
              {(["formal", "assisted"] as const).map((bucket) => {
                const evidence = profile[bucket];
                return (
                  <section key={bucket}>
                    <h3>
                      {bucket === "formal"
                        ? c.formalEvidence
                        : c.practiceEvidence}
                    </h3>
                    {evidence ? (
                      <>
                        <p>
                          {c.assessedOn}:{" "}
                          <time dateTime={evidence.assessedAt}>
                            {new Date(evidence.assessedAt).toLocaleString(
                              locale,
                            )}
                          </time>
                        </p>
                        <CheckpointSkills
                          skills={evidence.skills}
                          locale={locale}
                        />
                      </>
                    ) : (
                      <p>{c.noEvidence}</p>
                    )}
                  </section>
                );
              })}
            </section>
          )}
        </>
      )}
      {!remediation && !(open && attempt?.mode === "practice") && (
        <StudyAssistant
          key={`${attempt?.id ?? "preparation"}:${attempt?.state ?? "ready"}`}
          scope={{
            kind: "course",
            courseId,
            releaseId:
              attempt?.checkpoint.releaseId ?? ready?.releaseId ?? "current",
          }}
          locale={locale}
          explanation={explanation}
          locked={!!open && attempt?.mode === "exam"}
        />
      )}
    </>
  );
}

function CheckpointRemediation({
  source,
  onClose,
}: {
  source: NonNullable<Grade["checkpoint"]>["remediation"][number];
  onClose: () => void;
}) {
  const { locale, user } = useApp(),
    c = checkpointCopy(locale);
  const [lesson, setLesson] = useState<Lesson | null>(null),
    [error, setError] = useState<DisplayError>(""),
    [reload, setReload] = useState(0);
  const [explanation, setExplanation] = useState<string>(locale);
  useEffect(() => {
    const controller = new AbortController();
    setLesson(null);
    setError("");
    void Promise.all([
      api<Lesson>(
        `/lessons/${encodeURIComponent(source.lessonId)}/versions/${source.lessonVersion}`,
        "GET",
        undefined,
        controller.signal,
      ),
      api<Enrollment[]>("/enrollments", "GET", undefined, controller.signal),
    ])
      .then(([unit, enrollments]) => {
        if (!controller.signal.aborted) {
          setLesson(unit);
          setExplanation(
            enrollments.find((e) => e.courseId === unit.courseId)
              ?.explanationLocale ?? locale,
          );
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e);
      });
    return () => controller.abort();
  }, [source.lessonId, source.lessonVersion, user.id, reload]);
  return (
    <section className="card checkpoint-review" aria-label={c.review}>
      <h2>{c.review}</h2>
      <LoadState loading={!lesson && !error} error={error} />
      {!!error && (
        <button onClick={() => setReload((n) => n + 1)}>{c.retry}</button>
      )}
      {lesson && (
        <>
          <h3>{text(lesson.title, locale)}</h3>
          {lesson.unit?.objectives[source.objectiveIndex] && (
            <p>
              {text(
                lesson.unit.objectives[source.objectiveIndex]!,
                explanation,
              )}
            </p>
          )}
          <AudioSample lesson={lesson} />
          {lesson.unit?.readingTranslation && (
            <p>{text(lesson.unit.readingTranslation, explanation)}</p>
          )}
          {lesson.unit?.teachingPoints.map((point, index) => (
            <article key={index}>
              <h3>{text(point.title, explanation)}</h3>
              <p>{text(point.explanation, explanation)}</p>
              {point.examples.map((example) => (
                <p key={example.text}>
                  <span lang={lesson.audioLocale}>{example.text}</span> —{" "}
                  {text(example.translation, explanation)}
                </p>
              ))}
            </article>
          ))}
          <StudyAssistant
            key={`${user.id}:${lesson.id}:${lesson.version}`}
            scope={{
              kind: "lesson",
              lessonId: lesson.id,
              version: lesson.version,
            }}
            lessonMode
            locale={locale}
            explanation={
              explanation === "en" || explanation === "zh" ? explanation : "vi"
            }
          />
        </>
      )}
      <button onClick={onClose}>{c.close}</button>
    </section>
  );
}
