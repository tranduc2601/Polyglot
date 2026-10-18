import type { ContentLesson } from "../content.js";
import { phoneticSpans } from "../../../packages/contracts/learning-unit.js";
import { phoneticSourceRevision } from "../phonetics.js";
import { englishIpa } from "./english-ipa.js";
import { chinesePhonetics } from "./chinese-phonetics.js";

export function withPhoneticAnnotations(lesson: ContentLesson): ContentLesson {
  if (!lesson.unit) return lesson;
  const notation = lesson.audioLocale.startsWith("zh") ? "pinyin" : "ipa";
  return {
    ...lesson,
    version: lesson.version + 1,
    unit: {
      ...lesson.unit,
      pronunciation: lesson.unit.pronunciation.map((item) => {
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
