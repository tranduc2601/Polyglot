import type { ContentLesson } from "../content-types.js";
import { phoneticSpans } from "../../../packages/contracts/learning-unit.js";
import {
  phoneticSourceRevision,
  validPhoneticAnnotations,
} from "../phonetics.js";
import { englishIpa } from "./english-ipa.js";
import { chinesePhonetics } from "./chinese-phonetics.js";

export function withPhoneticAnnotations(lesson: ContentLesson): ContentLesson {
  if (!lesson.unit) return lesson;
  if (lesson.audioLocale.startsWith("vi")) return lesson;
  if (!validPhoneticAnnotations(lesson.unit, lesson.audioLocale))
    throw new Error(`Invalid authored phonetic annotations for ${lesson.id}`);
  if (
    lesson.unit.pronunciation.length &&
    lesson.unit.pronunciation.every((item) => item.annotations !== undefined)
  )
    return lesson;
  const notation = lesson.audioLocale.startsWith("zh") ? "pinyin" : "ipa";
  return {
    ...lesson,
    version: lesson.version + 1,
    unit: {
      ...lesson.unit,
      pronunciation: lesson.unit.pronunciation.map((item) => {
        if (item.annotations !== undefined) return item;
        const spans = phoneticSpans(item.text, notation);
        const sounds =
          notation === "pinyin"
            ? chinesePhonetics[item.text]
            : spans.map((span) => {
                const word = item.text
                  .slice(span.startOffset, span.endOffset)
                  .toLowerCase();
                if (
                  word === "use" &&
                  /productive use|community use/.test(item.text)
                )
                  return "juːs";
                return englishIpa[word];
              });
        if (
          !sounds ||
          sounds.length !== spans.length ||
          sounds.some((sound) => !sound)
        )
          throw new Error(
            `Author phonetics before releasing ${lesson.id}: ${item.text}`,
          );
        return {
          ...item,
          annotations: spans.map((span, i) => ({
            ...span,
            notation,
            value: sounds[i]!,
            sourceRevision: phoneticSourceRevision(item.text),
          })),
        };
      }),
    },
  };
}
