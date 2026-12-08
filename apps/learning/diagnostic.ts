import { createHash } from "node:crypto";
import type { ContentLesson, ContentQuestion } from "./content.js";
import { placementQuestion } from "./placement-choices.js";
export interface DiagnosticSnapshot {
  levels: Record<string, number>;
  questionPassages: Record<string, string>;
  passages: { id: string; text: string; audioLocale: string }[];
}
export function diagnosticBank(
  lessons: ContentLesson[],
  userId: string,
  seed = userId,
) {
  const sourceIds = new Set<string>(),
    duplicateIds = new Set<string>();
  for (const lesson of lessons)
    for (const question of lesson.questions) {
      if (sourceIds.has(question.id)) duplicateIds.add(question.id);
      sourceIds.add(question.id);
    }
  const levels: DiagnosticSnapshot["levels"] = {},
    questionPassages: DiagnosticSnapshot["questionPassages"] = {},
    selected: ContentQuestion[] = [],
    passages = new Map<string, DiagnosticSnapshot["passages"][number]>();
  const bands = [...new Set(lessons.map((lesson) => lesson.level))].sort(
    (a, b) => a - b,
  );
  for (const level of bands) {
    const candidates = lessons
      .filter((lesson) => lesson.level === level)
      .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
    const offset =
      createHash("sha256")
        .update(`${seed}:${level}`)
        .digest()
        .readUInt32BE(0) % candidates.length;
    const ordered = [
      ...candidates.slice(offset),
      ...candidates.slice(0, offset),
    ];
    const readings: { lesson: ContentLesson; question: ContentQuestion }[] = [];
    for (const lesson of ordered) {
      const question = lesson.questions.find(
        (question) => question.skill === "reading",
      );
      if (question) readings.push({ lesson, question });
      if (readings.length === 2) break;
    }
    if (readings.length < 2)
      for (const lesson of ordered)
        for (const question of lesson.questions) {
          if (
            question.skill === "reading" &&
            !readings.some(
              (item) =>
                item.lesson.id === lesson.id &&
                item.question.id === question.id,
            ) &&
            readings.length < 2
          )
            readings.push({ lesson, question });
        }
    const typing = ordered.flatMap((lesson) =>
      lesson.questions
        .filter((question) => question.skill === "typing")
        .map((question) => ({ lesson, question })),
    )[0];
    for (const { lesson, question } of [
      ...readings,
      ...(typing ? [typing] : []),
    ]) {
      let id = question.id;
      if (duplicateIds.has(id)) {
        id = JSON.stringify([lesson.id, question.id]);
        while (sourceIds.has(id)) id = `diagnostic:${id}`;
      }
      selected.push({ ...placementQuestion(lesson, question, seed), id });
      levels[id] = level;
      questionPassages[id] = lesson.id;
      passages.set(lesson.id, {
        id: lesson.id,
        text: lesson.text,
        audioLocale: lesson.audioLocale,
      });
    }
  }
  return {
    questions: selected,
    snapshot: { levels, questionPassages, passages: [...passages.values()] },
  };
}
export function diagnosticLevel(
  questions: ContentQuestion[],
  snapshot: DiagnosticSnapshot,
  correct: Set<string>,
) {
  const readings = questions.filter((question) => question.skill === "reading"),
    bands = [...new Set(Object.values(snapshot.levels))].sort((a, b) => a - b);
  let result = bands[0] ?? 1;
  for (const level of bands) {
    const current = readings.filter(
        (question) => snapshot.levels[question.id] === level,
      ),
      cumulative = readings.filter(
        (question) => snapshot.levels[question.id]! <= level,
      );
    const accuracy = (items: ContentQuestion[]) =>
      items.length
        ? items.filter((question) => correct.has(question.id)).length /
          items.length
        : 0;
    if (accuracy(current) >= 0.75 && accuracy(cumulative) >= 0.7)
      result = level;
  }
  return result;
}
