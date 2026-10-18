import type { Lesson, Locale } from "../../packages/contracts/index.js";
import { curriculumAnswer } from "./evidence.js";

const normalize = (text: string) =>
  text
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/[.!?。！？]+$/u, "");
export function threadFollowup(
  lesson: Lesson,
  question: string,
  previousQuestions: string[],
  locale: Locale,
) {
  const q = normalize(question);
  const meaning =
    /^(?:and )?(?:what does it mean|can you explain (?:it|that) again|explain (?:it|that) again|nó nghĩa là gì|giải thích lại(?: giúp tôi)?|(?:它|这个|那)是什么意思)$/u.test(
      q,
    );
  const pronunciation =
    /^(?:and )?(?:how do i pronounce it|how is it pronounced|cách đọc (?:nó|từ đó)(?: thế nào)?|(?:它|这个|这个词)怎么读)$/u.test(
      q,
    );
  if (!meaning && !pronunciation) return;
  const items = new Map([
    ...lesson.vocabulary.map(
      (item) => [normalize(item.term), item.term] as const,
    ),
    ...(lesson.unit?.pronunciation.map(
      (item) => [normalize(item.text), item.text] as const,
    ) ?? []),
  ]);
  let target: string | undefined;
  for (const prior of previousQuestions.slice(0, 4)) {
    const quoted = [...prior.matchAll(/["“‘「]([^"”’」]{1,160})["”’」]/gu)].map(
      (match) => normalize(match[1]!),
    );
    const explicit = quoted.filter((text) => items.has(text));
    const candidates = explicit.length
      ? explicit
      : [...items.keys()].filter((text) => {
          if (/\p{Script=Han}/u.test(text))
            return normalize(prior).includes(text);
          const escaped = text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          return new RegExp(
            `(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`,
            "iu",
          ).test(prior);
        });
    if (new Set(candidates).size === 1) {
      target = items.get(candidates[0]!);
      break;
    }
    if (candidates.length > 1) return;
  }
  if (!target) return;
  if (meaning)
    return curriculumAnswer(lesson, `What does "${target}" mean?`, locale);
  const source = lesson.unit?.pronunciation.find(
    (item) => normalize(item.text) === normalize(target!),
  );
  if (!source) return;
  const reading =
    source.annotations
      ?.map((annotation) =>
        annotation.notation === "ipa"
          ? `/${annotation.value}/`
          : annotation.value,
      )
      .join(" ") ?? source.pinyin;
  return `${source.text}${reading ? ` — ${reading}` : ""}\n${source.guide[locale] ?? source.guide.en}`;
}
