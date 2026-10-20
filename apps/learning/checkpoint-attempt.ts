import {
  publicQuestion,
  type AssessmentPassage,
  type CheckpointAttempt,
} from "../../packages/contracts/index.js";
import type { CheckpointListeningAudio } from "../../packages/contracts/course-checkpoint.js";
import type { CheckpointProgression } from "../../packages/contracts/course-checkpoint.js";
import { checkpointProgression } from "./checkpoint-progression.js";
import {
  publicCheckpointForm,
  type CheckpointForm,
} from "./checkpoint-form.js";
import { scoreCheckpoint } from "./checkpoint-score.js";

export interface CheckpointSnapshot {
  kind: "course-checkpoint";
  form: CheckpointForm;
  audio: Record<string, CheckpointListeningAudio>;
  progression: CheckpointProgression;
}

export function createCheckpointSnapshot(
  form: CheckpointForm,
  manifest: unknown,
): CheckpointSnapshot {
  scoreCheckpoint(form, {}, false);
  const progression = checkpointProgression(form.courseId);
  if (!progression) throw new Error("Checkpoint progression is not configured");
  const view = publicCheckpointForm(form, manifest);
  return {
    kind: "course-checkpoint",
    form: structuredClone(form),
    progression,
    audio: Object.fromEntries(
      view.passages.flatMap((passage) =>
        passage.kind === "listening"
          ? [[passage.id, { ...passage.audio }]]
          : [],
      ),
    ),
  };
}

export function checkpointAttemptView(
  row: {
    id: string;
    courseId: string;
    language: string;
    expiresAt: string;
    savedAnswers: Record<string, string>;
    answerRevision: number;
    mode?: "exam" | "practice";
    state?: "open" | "submitted" | "cancelled";
  },
  snapshot: CheckpointSnapshot,
): CheckpointAttempt {
  const { form } = snapshot;
  if (
    snapshot.kind !== "course-checkpoint" ||
    row.courseId !== form.courseId ||
    snapshot.progression.sourceCourseId !== form.courseId ||
    snapshot.progression.language !== row.language
  )
    throw new Error("Checkpoint attempt course binding does not match");
  const passages: AssessmentPassage[] = form.sources.map((source) => {
    const base = { id: source.questionId, audioLocale: source.audioLocale };
    if (source.kind === "reading")
      return { ...base, kind: "reading", text: source.text };
    const audio = snapshot.audio[source.questionId];
    if (!audio) throw new Error("Checkpoint listening snapshot unavailable");
    return {
      ...base,
      kind: "listening",
      audio: {
        src: audio.src,
        sha256: audio.sha256,
        durationSeconds: audio.durationSeconds,
      },
    };
  });
  return {
    id: row.id,
    courseId: row.courseId,
    language: row.language,
    scope: "course-checkpoint",
    mode: row.mode ?? "exam",
    state: row.state ?? "open",
    expiresAt: row.expiresAt,
    checkpoint: {
      releaseId: form.releaseId,
      blueprintRevision: form.blueprintRevision,
      bankRevision: form.bankRevision,
      bankContentSha256: form.bankContentSha256,
      formIndex: form.formIndex,
      passPolicy: { ...form.passPolicy },
      progressionRevision: snapshot.progression.revision,
      targetCourseId: snapshot.progression.targetCourseId,
    },
    questions: form.questions.map((q) => ({
      ...publicQuestion(q),
      options: [...q.options!],
    })),
    passages,
    ...(row.mode === "practice"
      ? {
          practiceSources: form.sources.map((source) => ({
            questionId: source.questionId,
            lessonId: source.lessonId,
            lessonVersion: source.lessonVersion,
          })),
        }
      : {}),
    savedAnswers: { ...row.savedAnswers },
    answerRevision: row.answerRevision,
  };
}
