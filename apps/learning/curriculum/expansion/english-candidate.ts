import type { ContentLesson } from "../../content.js";
import { buildLesson, choice, task } from "../en-a1.js";
import { writingTask } from "../writing-progression.js";
import { phoneticSpans } from "../../../../packages/contracts/learning-unit.js";
import { phoneticSourceRevision } from "../../phonetics.js";

type Triple = [string, string, string];
export type EnglishCandidate = {
  title: Triple;
  text: string;
  vi: string;
  zh: string;
  objectives: Triple[];
  points: NonNullable<ContentLesson["unit"]>["teachingPoints"];
  vocabulary: [string, string, string, string][];
  questions: ReturnType<typeof choice>[];
  write: ["word" | "sentence", string];
  speak: [Triple, string];
  sound: [string, string[], Triple];
  review: Triple;
};
const speakingRubric: Triple[] = [
  [
    "Dùng mẫu câu của bài để diễn đạt ý rõ ràng.",
    "Use the lesson pattern to express a clear meaning.",
    "用本课句型清楚表达意思。",
  ],
  [
    "Nói rõ thông tin được yêu cầu và thử lại chỗ còn vấp.",
    "Include the requested detail and retry any difficult part.",
    "说出要求的信息，并重练不流利的部分。",
  ],
  [
    "Nói rõ từ trọng tâm và ngắt giữa các ý.",
    "Make key words clear and separate ideas with pauses.",
    "说清重点词，并在不同意思之间停顿。",
  ],
];

export function buildEnglishCandidate(
  courseId: string,
  band: "Foundation" | "A1",
  position: number,
  draft: EnglishCandidate,
): ContentLesson {
  const id = `${courseId}-${String(position).padStart(2, "0")}`;
  const [sound, ipa, guide] = draft.sound;
  const spans = phoneticSpans(sound, "ipa");
  if (spans.length !== ipa.length)
    throw new Error(`${id}: phonetics do not align`);
  const lesson = buildLesson("A1", position, {
    title: draft.title,
    text: draft.text,
    translation: [draft.vi, draft.zh],
    explanation: [
      draft.points[0]!.explanation.vi!,
      draft.points[0]!.explanation.en!,
      draft.points[0]!.explanation.zh!,
    ],
    objectives: draft.objectives,
    points: draft.points,
    vocabulary: draft.vocabulary,
    questions: draft.questions,
    pronunciation: [[sound, ...guide]],
    tasks: [
      writingTask("writing", draft.write[0], draft.write[1], "en"),
      task("speaking", draft.speak[0], draft.speak[1], [5, 40], speakingRubric),
    ],
    review: [
      draft.review,
      [
        `Không nhìn mẫu, thực hiện lại yêu cầu này: ${draft.speak[0][0]}`,
        `With the model hidden, try this again: ${draft.speak[0][1]}`,
        `遮住范例，再次完成：${draft.speak[0][2]}`,
      ],
    ],
    minutes: band === "Foundation" ? 15 : 25,
  });
  return {
    ...lesson,
    id,
    courseId,
    provenance: {
      kind: "AI-SYNTHESIZED",
      revision:
        band === "Foundation"
          ? "p07-foundation-author-check-1"
          : "p07-en-a1-author-check-1",
      reviewedLocales: ["vi", "en", "zh"],
    },
    questions: lesson.questions.map((q, i) => ({
      ...q,
      id: `${id}-q${i + 1}`,
    })),
    unit: {
      ...lesson.unit!,
      band,
      tasks: lesson.unit!.tasks.map((t) => ({ ...t, id: `${id}-${t.kind}` })),
      pronunciation: lesson.unit!.pronunciation.map((p) => ({
        ...p,
        annotations: spans.map((span, i) => ({
          ...span,
          notation: "ipa" as const,
          value: ipa[i]!,
          sourceRevision: phoneticSourceRevision(sound),
        })),
      })),
    },
  };
}
