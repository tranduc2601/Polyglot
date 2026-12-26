import type { ContentLesson } from "../../content-types.js";
import { buildLesson, choice, task } from "../en-a1.js";
import { writingTask } from "../writing-progression.js";
import { phoneticSpans } from "../../../../packages/contracts/learning-unit.js";
import { phoneticSourceRevision } from "../../phonetics.js";
import { createHash } from "node:crypto";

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
  primarySkill?: ContentLesson["skill"];
  extraWriting?: {
    prompt: Triple;
    model: string;
    limits: [number, number];
    rubric: Triple[];
  };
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
const sourceSpeakingRubric: Triple[] = [
  [
    "Giữ đúng nguồn, vai trò và mức chắc chắn của phát biểu.",
    "Preserve source attribution, roles and the strength of each claim.",
    "保留来源、角色与各项主张的确定程度。",
  ],
  [
    "Liên kết bằng chứng, giải thích và đề nghị mà không thêm kết quả chưa có.",
    "Connect evidence, explanation and recommendation without inventing outcomes.",
    "连接证据、解释与建议，不虚构结果。",
  ],
  [
    "Nói theo cụm nghĩa, nhấn điều kiện trọng tâm và dùng văn phong phù hợp người nghe.",
    "Use meaning groups, emphasize consequential conditions and match register to the listener.",
    "按意群表达，突出关键条件，语域适合听众。",
  ],
];

export function buildEnglishCandidate(
  courseId: string,
  band: "Foundation" | "A1" | "A2" | "B1" | "B2" | "C1" | "C2",
  position: number,
  draft: EnglishCandidate,
): ContentLesson {
  const id = `${courseId}-${String(position).padStart(2, "0")}`;
  const [sound, ipa, guide] = draft.sound;
  const spans = phoneticSpans(sound, "ipa");
  if (spans.length !== ipa.length)
    throw new Error(`${id}: phonetics do not align`);
  const lesson = buildLesson(band === "A2" ? "A2" : "A1", position, {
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
      task(
        "speaking",
        draft.speak[0],
        draft.speak[1],
        band === "C2"
          ? [150, 250]
          : band === "C1"
            ? [100, 210]
            : band === "B2"
              ? [100, 170]
              : band === "B1"
                ? [70, 130]
                : [5, 40],
        band === "C1" || band === "C2" ? sourceSpeakingRubric : speakingRubric,
      ),
    ],
    review: [
      draft.review,
      [
        `Không nhìn mẫu, thực hiện lại yêu cầu này: ${draft.speak[0][0]}`,
        `With the model hidden, try this again: ${draft.speak[0][1]}`,
        `遮住范例，再次完成：${draft.speak[0][2]}`,
      ],
    ],
    minutes:
      band === "Foundation"
        ? 15
        : band === "A1"
          ? 25
          : band === "A2"
            ? 30
            : band === "B1"
              ? 40
              : band === "B2"
                ? 45
                : 50,
  });
  const questions = lesson.questions.map((question, index) => ({
    ...question,
    id: `${id}-q${index + 1}`,
    ...(question.options
      ? {
          options: question.options
            .map((value) => ({
              value,
              key: createHash("sha256")
                .update(`${id}:${index}:${value}`)
                .digest("hex"),
            }))
            .sort((a, b) => a.key.localeCompare(b.key))
            .map((item) => item.value),
        }
      : {}),
  }));
  const choices = questions.filter((q) => q.type === "choice");
  if (
    choices.length > 1 &&
    new Set(choices.map((q) => q.options!.indexOf(q.answer))).size === 1
  ) {
    const last = choices.at(-1)!;
    last.options = [...last.options!.slice(1), last.options![0]!];
  }
  return {
    ...lesson,
    id,
    courseId,
    level:
      band === "C2"
        ? 6
        : band === "C1"
          ? 5
          : band === "B2"
            ? 4
            : band === "B1"
              ? 3
              : lesson.level,
    skill: draft.primarySkill ?? lesson.skill,
    provenance: {
      kind: "AI-SYNTHESIZED",
      revision:
        band === "Foundation"
          ? "p07-foundation-author-check-1"
          : `p07-${courseId}-author-check-1`,
      reviewedLocales: ["vi", "en", "zh"],
    },
    questions,
    unit: {
      ...lesson.unit!,
      band,
      tasks: [
        ...lesson.unit!.tasks.map((t) => ({ ...t, id: `${id}-${t.kind}` })),
        ...(draft.extraWriting
          ? [
              {
                ...task(
                  "writing",
                  draft.extraWriting.prompt,
                  draft.extraWriting.model,
                  draft.extraWriting.limits,
                  draft.extraWriting.rubric,
                ),
                id: `${id}-writing-extended`,
                practiceTier: "paragraph" as const,
                optional: true,
              },
            ]
          : []),
      ],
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
