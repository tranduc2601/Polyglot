import type { ContentLesson } from "../content-types.js";

export function withEditorialClarification(
  lesson: ContentLesson,
): ContentLesson {
  const correction =
    lesson.id === "en-c1-05"
      ? {
          version: 4,
          locale: "en" as const,
          replacements: [["an available option", "a possible alternative"]],
        }
      : lesson.id === "zh-8-20"
        ? {
            version: 1,
            locale: "zh" as const,
            replacements: [
              ["每周三晚", "每周三个晚上"],
              ["每周一晚", "每周一个晚上"],
            ],
          }
        : undefined;
  if (!correction || lesson.version !== correction.version) return lesson;
  if (
    !lesson.unit ||
    !lesson.provenance ||
    lesson.unit.readingTranslation[correction.locale] !== lesson.text
  )
    throw new Error(`Editorial source/rendition mismatch: ${lesson.id}`);
  let text = lesson.text;
  for (const [from, to] of correction.replacements) {
    if (text.split(from!).length !== 2)
      throw new Error(`Editorial source wording changed: ${lesson.id}`);
    text = text.replace(from!, to!);
  }
  return {
    ...lesson,
    version: lesson.version + 1,
    text,
    provenance: {
      ...lesson.provenance!,
      revision: "p07-editorial-clarification-1",
    },
    unit: {
      ...lesson.unit,
      readingTranslation: {
        ...lesson.unit.readingTranslation,
        [correction.locale]: text,
      },
    },
  };
}
