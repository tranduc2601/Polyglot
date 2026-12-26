import { createHash } from "node:crypto";
import { publicQuestion } from "../../packages/contracts/index.js";
import { findAudioSample } from "../../packages/contracts/audio.js";
import type { CurriculumRelease } from "../../packages/contracts/curriculum-release.js";
import { CHECKPOINT_PASS_POLICY } from "../../packages/contracts/course-checkpoint.js";
import type { ContentLesson, ContentQuestion } from "./content-types.js";
import {
  validateCheckpointBank,
  type CheckpointBank,
} from "./checkpoint-bank.js";

export interface CheckpointForm {
  courseId: string;
  releaseId: string;
  bankRevision: string;
  bankContentSha256: string;
  blueprintRevision: string;
  formIndex: number;
  formKey: string;
  passPolicy: typeof CHECKPOINT_PASS_POLICY;
  questions: ContentQuestion[];
  sources: {
    questionId: string;
    lessonId: string;
    lessonVersion: number;
    objectiveIndex: number;
    kind: "reading" | "listening";
    text: string;
    audioLocale: string;
  }[];
}

const digest = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");

export function buildCheckpointForm(
  bank: CheckpointBank,
  release: CurriculumRelease,
  pinnedRequiredLessons: ContentLesson[],
  formIndex: number,
  seed: string,
): CheckpointForm {
  const required = new Set(release.requiredLessonIds);
  const byId = new Map(
    pinnedRequiredLessons.map((lesson) => [lesson.id, lesson]),
  );
  if (
    (formIndex !== 0 && formIndex !== 1) ||
    !seed.trim() ||
    seed.length > 128 ||
    bank.courseId !== release.courseId ||
    !release.id ||
    !required.size ||
    required.size > 300 ||
    required.size !== release.requiredLessonIds.length ||
    release.optionalLessonIds.some((id) => required.has(id)) ||
    byId.size !== pinnedRequiredLessons.length ||
    byId.size !== required.size ||
    [...required].some((id) => !byId.has(id))
  )
    throw new Error("Invalid pinned checkpoint form scope");
  const entries = bank.entries.filter((entry) => required.has(entry.lessonId));
  if (
    validateCheckpointBank({ ...bank, entries }, pinnedRequiredLessons).length
  )
    throw new Error("Checkpoint bank does not cover the pinned source");
  const byLesson = new Map(entries.map((entry) => [entry.lessonId, entry]));
  const order = [...required].sort(
    (a, b) =>
      digest([seed, a]).localeCompare(digest([seed, b])) || a.localeCompare(b),
  );
  const reading = new Set(order.filter((_, index) => index % 2 === formIndex));
  const bankContentSha256 = digest(bank);
  const form: CheckpointForm = {
    courseId: release.courseId,
    releaseId: release.id,
    bankRevision: bank.revision,
    bankContentSha256,
    blueprintRevision: bank.blueprintRevision,
    formIndex,
    formKey: digest([release.id, bankContentSha256, formIndex, seed]),
    passPolicy: { ...CHECKPOINT_PASS_POLICY },
    questions: [],
    sources: [],
  };
  for (const kind of ["reading", "listening"] as const) {
    for (const id of required) {
      if (reading.has(id) !== (kind === "reading")) continue;
      const lesson = byId.get(id)!,
        item = byLesson.get(id)![kind];
      const questionId =
        "cp-" +
        digest([release.id, bankContentSha256, id, lesson.version, kind]).slice(
          0,
          32,
        );
      const options = [...item.options].sort(
        (a, b) =>
          digest([seed, questionId, a]).localeCompare(
            digest([seed, questionId, b]),
          ) || a.localeCompare(b),
      );
      form.questions.push({
        id: questionId,
        passageId: questionId,
        prompt: item.prompt,
        type: "choice",
        skill: kind,
        options,
        answer: item.answer,
        feedback: item.feedback,
      });
      form.sources.push({
        questionId,
        lessonId: id,
        lessonVersion: lesson.version,
        objectiveIndex: item.objectiveIndex,
        kind,
        text: lesson.text,
        audioLocale: lesson.audioLocale,
      });
    }
  }
  return form;
}

export function publicCheckpointForm(form: CheckpointForm, manifest: unknown) {
  const passages = form.sources.map((source) => {
    const base = { id: source.questionId, audioLocale: source.audioLocale };
    if (source.kind === "reading")
      return { ...base, kind: "reading" as const, text: source.text };
    const asset = findAudioSample(manifest, source.text, source.audioLocale);
    if (!asset || asset.text !== source.text)
      throw new Error("Checkpoint listening audio unavailable");
    return {
      ...base,
      kind: "listening" as const,
      audio: {
        src: asset.src,
        sha256: asset.sha256,
        durationSeconds: asset.durationSeconds,
      },
    };
  });
  return {
    passPolicy: { ...form.passPolicy },
    questions: form.questions.map((question) => ({
      ...publicQuestion(question),
      options: [...question.options!],
    })),
    passages,
  };
}
