import { createHash } from "node:crypto";
import type { ContentLesson, ContentQuestion } from "./content-types.js";
import authored from "./placement-options.json" with { type: "json" };

const options = new Map(
  authored.map((item) => [
    JSON.stringify([item.lessonId, item.questionId]),
    item,
  ]),
);
export function placementQuestion(
  lesson: ContentLesson,
  question: ContentQuestion,
  userId: string,
): ContentQuestion {
  if (question.type !== "choice" || !question.options) return { ...question };
  const sourceHash = createHash("sha256")
    .update(
      JSON.stringify([
        lesson.id,
        question.id,
        question.prompt,
        question.options,
        question.answer,
        lesson.text,
      ]),
    )
    .digest("hex");
  const extra = options.get(JSON.stringify([lesson.id, question.id]));
  const choices = [...question.options];
  if (
    extra &&
    (extra.sourceHash === sourceHash ||
      extra.successorSourceHashes?.includes(sourceHash)) &&
    choices.length === 3 &&
    !choices.includes(extra.option)
  )
    choices.push(extra.option);
  const ordered = choices
    .map((value) => ({
      value,
      order: createHash("sha256")
        .update(JSON.stringify([userId, lesson.id, question.id, value]))
        .digest("hex"),
    }))
    .sort(
      (a, b) =>
        a.order.localeCompare(b.order) || a.value.localeCompare(b.value),
    );
  return { ...question, options: ordered.map(({ value }) => value) };
}
