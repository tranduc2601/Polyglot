import type { ContentLesson } from "../content-types.js";
import type {
  LearningUnit,
  WritingTier,
} from "../../../packages/contracts/learning-unit.js";
import { productiveLength } from "../../../packages/contracts/productive-work.js";
import { writingTargets } from "./writing-targets.js";

const l = (vi: string, en: string, zh: string) => ({ vi, en, zh });
type Task = LearningUnit["tasks"][number];
const prompts = {
  glyph: l(
    "Luyện một chữ theo mẫu. Bạn có thể gõ, vẽ hoặc chọn cả hai.",
    "Practice one character from the model. Choose typing, drawing or both.",
    "按范字练习单个字母或汉字，可以选择打字、手写或两者。",
  ),
  word: l(
    "Luyện từ hoặc cụm từ ngắn theo mẫu. Chú ý từng chữ và khoảng trắng.",
    "Practice the model word or short phrase, paying attention to each character and space.",
    "按范例练习词语或短语，注意每个字和空格。",
  ),
  sentence: l(
    "Viết lại câu mẫu, chú ý khoảng trắng và dấu câu. Sau đó thử viết khi che mẫu.",
    "Copy the model sentence, including spaces and punctuation. Then try with the model hidden.",
    "抄写范句，注意空格和标点，然后遮住范例再试一次。",
  ),
};
const rubric = [
  l(
    "Đối chiếu từng chữ với mẫu.",
    "Compare each character with the model.",
    "逐字对照范例。",
  ),
  l(
    "Kiểm tra chữ hoa, dấu và khoảng trắng.",
    "Check capitalization, diacritics and spaces.",
    "检查大小写、附加符号和空格。",
  ),
  l(
    "Làm lại những chỗ còn nhầm trước khi chuyển tiếp.",
    "Retry the parts you confuse before moving on.",
    "先重练容易混淆的部分，再继续。",
  ),
];

export function writingTask(
  id: string,
  tier: Exclude<WritingTier, "paragraph">,
  model: string,
  language: "en" | "zh" | "vi",
): Task {
  return {
    id,
    kind: "writing",
    practiceTier: tier,
    optional: false,
    prompt: prompts[tier],
    model,
    minLength: 1,
    maxLength: Math.max(
      2,
      productiveLength(
        model,
        language === "zh" || tier === "glyph" ? "characters" : "words",
      ) * 2,
    ),
    lengthUnit: language === "zh" || tier === "glyph" ? "characters" : "words",
    rubric,
  };
}

export function withWritingProgression(lesson: ContentLesson): ContentLesson {
  if (!lesson.unit) return lesson;
  const plan = writingTargets[lesson.id];
  if (!plan) return lesson;
  const original = lesson.unit.tasks.find((task) => task.kind === "writing");
  if (!original) throw new Error(`${lesson.id}: missing authored writing task`);
  const language = lesson.audioLocale.startsWith("zh") ? "zh" : "en";
  const advanced =
    language === "zh"
      ? lesson.level >= 4
      : ["B2", "C1", "C2"].includes(lesson.unit.band);
  if (plan.tier === "paragraph")
    throw new Error("Short practice must precede optional paragraphs");
  const practice = plan.targets.map((target, index) =>
    writingTask(
      index === 0 ? original.id : `${original.id}-choice-${index + 1}`,
      plan.tier as Exclude<WritingTier, "paragraph">,
      target,
      language,
    ),
  );
  const tasks = [
    ...practice,
    ...(advanced
      ? [
          {
            ...original,
            id: `${original.id}-extended`,
            practiceTier: "paragraph" as const,
            optional: true,
          },
        ]
      : []),
    ...lesson.unit.tasks.filter((task) => task.kind !== "writing"),
  ];
  return {
    ...lesson,
    version: lesson.version + 1,
    unit: { ...lesson.unit, tasks },
  };
}
