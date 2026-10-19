import type { ContentLesson, ContentQuestion } from "../../content.js";
import { L } from "../en-a1.js";
import { writingTask } from "../writing-progression.js";
import { phoneticSpans } from "../../../../packages/contracts/learning-unit.js";
import { phoneticSourceRevision } from "../../phonetics.js";

type Triple = [string, string, string];
export type ChineseCandidate = {
  title: Triple;
  text: string;
  vi: string;
  en: string;
  objectives: Triple[];
  points: NonNullable<ContentLesson["unit"]>["teachingPoints"];
  vocabulary: [string, string, string, string, string][];
  questions: Omit<ContentQuestion, "id">[];
  sound: [string, string, Triple];
  write: ["glyph" | "word" | "sentence", string[]];
  speak: [Triple, string];
  review: Triple;
  primarySkill?: ContentLesson["skill"];
};

export function chinesePoint(
  title: Triple,
  explanation: Triple,
  examples: [string, string, string, string][],
) {
  return {
    title: L(...title),
    explanation: L(...explanation),
    examples: examples.map(([text, pinyin, vi, en]) => ({
      text,
      pinyin,
      translation: L(vi, en, text),
    })),
  };
}

export function buildChineseFoundation(
  position: number,
  draft: ChineseCandidate,
): ContentLesson {
  return buildChineseCandidate("Foundation", position, draft);
}

export function buildChineseCandidate(
  band: "Foundation" | 1 | 2 | 3,
  position: number,
  draft: ChineseCandidate,
): ContentLesson {
  const courseId = band === "Foundation" ? "zh-foundations" : `zh-${band}`;
  const id = `${courseId}-${String(position).padStart(2, "0")}`;
  const [text, pinyin, guide] = draft.sound;
  const syllables = pinyin.split(/\s+/u),
    spans = phoneticSpans(text, "pinyin");
  if (spans.length !== syllables.length)
    throw new Error(`${id}: pinyin does not align`);
  return {
    id,
    courseId,
    title: L(...draft.title),
    skill: draft.primarySkill ?? "reading",
    level: band === "Foundation" ? 1 : band,
    minutes:
      band === "Foundation" ? 20 : band === 1 ? 25 : band === 2 ? 30 : 35,
    position,
    version: 1,
    audioLocale: "zh-CN",
    text: draft.text,
    explanation: draft.points[0]!.explanation,
    vocabulary: draft.vocabulary.map(([term, pinyin, vi, en, zh]) => ({
      term,
      pinyin,
      meaning: L(vi, en, zh),
    })),
    provenance: {
      kind: "AI-SYNTHESIZED",
      revision: `p07-${courseId}-author-check-1`,
      reviewedLocales: ["vi", "en", "zh"],
    },
    questions: draft.questions.map((q, i) => {
      const shift = (position + i) % (q.options?.length ?? 1);
      return {
        ...q,
        id: `${id}-q${i + 1}`,
        ...(q.options
          ? {
              options: [
                ...q.options.slice(shift),
                ...q.options.slice(0, shift),
              ],
            }
          : {}),
      };
    }),
    unit: {
      band: band === "Foundation" ? "Foundation" : `Chinese ${band}`,
      objectives: draft.objectives.map((t) => L(...t)),
      readingTranslation: L(draft.vi, draft.en, draft.text),
      teachingPoints: draft.points,
      pronunciation: [
        {
          text,
          pinyin,
          guide: L(...guide),
          annotations: spans.map((span, i) => ({
            ...span,
            notation: "pinyin" as const,
            value: syllables[i]!,
            sourceRevision: phoneticSourceRevision(text),
          })),
        },
      ],
      tasks: [
        ...draft.write[1].map((model, i) =>
          writingTask(`${id}-writing-${i + 1}`, draft.write[0], model, "zh"),
        ),
        {
          id: `${id}-speaking`,
          kind: "speaking",
          prompt: L(...draft.speak[0]),
          model: draft.speak[1],
          minLength:
            band === "Foundation" ? 1 : band === 1 ? 20 : band === 2 ? 35 : 50,
          maxLength:
            band === "Foundation"
              ? 100
              : band === 1
                ? 140
                : band === 2
                  ? 200
                  : 280,
          lengthUnit: "characters",
          rubric: [
            L(
              "Nói đủ ý được yêu cầu; nghe lại mẫu nếu cần.",
              "Include the requested meaning; replay the model if needed.",
              "说出要求的信息；需要时重听范例。",
            ),
            L(
              "Chú ý âm đầu, âm cuối và thanh điệu trọng tâm của bài.",
              "Attend to the lesson's target initial, final and tone.",
              "注意本课重点声母、韵母和声调。",
            ),
            L(
              "Ngắt theo cụm nghĩa và thử lại phần còn vấp.",
              "Pause between meaning groups and retry difficult parts.",
              "按意思停顿，重练不熟的部分。",
            ),
          ],
        },
      ],
      review: [
        L(...draft.review),
        L(
          `Che mẫu và thử lại: ${draft.speak[0][0]}`,
          `Hide the model and try again: ${draft.speak[0][1]}`,
          `遮住范例再试：${draft.speak[0][2]}`,
        ),
      ],
      sources: [
        {
          title: "Hanyu Pinyin Scheme (1958): spelling and tone marks",
          url: "https://www.moe.gov.cn/jyb_sjzl/ziliao/A19/195802/t19580201_186000.html",
        },
        {
          title:
            "Tsinghua University Press: Language Arts Training, second edition, phonetics sample",
          url: "https://www.tup.tsinghua.edu.cn/upload/books/yz/074983-03.pdf",
        },
        {
          title: "Shandong Business Institute: connected-speech tone changes",
          url: "https://jc.sdbi.edu.cn/info/1028/1650.htm",
        },
        ...(band === "Foundation"
          ? []
          : [
              {
                title:
                  "Official HSK syllabus, published2025-11, printed implementation2026-07: authoring reference, no score equivalence",
                url: "https://hsk.cn-bj.ufileos.com/3.0/%E6%96%B0%E7%89%88HSK%E8%80%83%E8%AF%95%E5%A4%A7%E7%BA%B21219.pdf",
              },
            ]),
      ],
    },
  };
}
