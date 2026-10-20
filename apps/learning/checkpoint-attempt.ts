import {
  publicQuestion,
  type AssessmentPassage,
  type CheckpointAttempt,
} from "../../packages/contracts/index.js";
import type { CheckpointListeningAudio } from "../../packages/contracts/course-checkpoint.js";
import {
  publicCheckpointForm,
  type CheckpointForm,
} from "./checkpoint-form.js";
import { scoreCheckpoint } from "./checkpoint-score.js";

export interface CheckpointSnapshot {
  kind: "course-checkpoint";
  form: CheckpointForm;
  audio: Record<string, CheckpointListeningAudio>;
}

export function createCheckpointSnapshot(
  form: CheckpointForm,
  manifest: unknown,
): CheckpointSnapshot {
  scoreCheckpoint(form, {}, false);
  const view = publicCheckpointForm(form, manifest);
  return {
    kind: "course-checkpoint",
    form: structuredClone(form),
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
  },
  snapshot: CheckpointSnapshot,
): CheckpointAttempt {
  const { form } = snapshot;
  if (snapshot.kind !== "course-checkpoint" || row.courseId !== form.courseId)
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
    mode: "exam",
    expiresAt: row.expiresAt,
    checkpoint: {
      releaseId: form.releaseId,
      blueprintRevision: form.blueprintRevision,
      bankRevision: form.bankRevision,
      bankContentSha256: form.bankContentSha256,
      formIndex: form.formIndex,
      passPolicy: { ...form.passPolicy },
    },
    questions: form.questions.map((q) => ({
      ...publicQuestion(q),
      options: [...q.options!],
    })),
    passages,
    savedAnswers: { ...row.savedAnswers },
    answerRevision: row.answerRevision,
  };
}
