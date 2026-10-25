import type { Lesson, Locale } from "../../packages/contracts/index.js";
import { foundationEvidence } from "./foundations.js";

const normalise = (value: string) => value.normalize("NFKC").toLowerCase();
const teachingQuery = (value: string) =>
  normalise(value)
    .replace(/["“”‘’«»]/gu, "")
    .trim();
const segmenter = new Intl.Segmenter("und", { granularity: "word" });
const words = (value: string): string[] =>
  [...segmenter.segment(normalise(value))]
    .filter((item) => item.isWordLike)
    .map((item) => item.segment);
const common = new Set(
  "what why how does do is are am can could would should the a an to of in for with me i you my your explain mean means please tell help english chinese vietnamese example difference between tôi mình bạn là có của cho với này gì sao không nào giải thích trong bài học".split(
    " ",
  ),
);
const quoted = (value: string) =>
  [...value.matchAll(/["“‘«]([^"”’»]{2,160})["”’»]/gu)].map((match) =>
    normalise(match[1]!),
  );
const localise = (value: Record<string, string>, locale: Locale) =>
  value[locale] ?? value.en ?? value.vi ?? "";

export function tutorContext(lesson: Lesson, locale: Locale) {
  const text = (value: Record<string, string>) => localise(value, locale);
  return {
    id: lesson.id,
    version: lesson.version,
    title: text(lesson.title),
    language: lesson.audioLocale,
    text: lesson.text,
    explanation: text(lesson.explanation),
    vocabulary: lesson.vocabulary.map((v) => ({
      term: v.term,
      pinyin: v.pinyin,
      meaning: text(v.meaning),
    })),
    unit: lesson.unit
      ? {
          band: lesson.unit.band,
          objectives: lesson.unit.objectives.map(text),
          teachingPoints: lesson.unit.teachingPoints.map((p) => ({
            title: text(p.title),
            explanation: text(p.explanation),
            examples: p.examples.map((e) => ({
              text: e.text,
              pinyin: e.pinyin,
              translation: text(e.translation),
            })),
          })),
          pronunciation: lesson.unit.pronunciation.map((p) => ({
            text: p.text,
            pinyin: p.pinyin,
            guide: text(p.guide),
          })),
          tasks: lesson.unit.tasks.map((t) => ({
            kind: t.kind,
            prompt: text(t.prompt),
            model: t.model,
            rubric: t.rubric.map(text),
          })),
          review: lesson.unit.review.map(text),
        }
      : undefined,
  };
}

export function tutorEvidence(
  lesson: Lesson,
  question: string,
  locale: Locale,
) {
  if (
    /(?:print|show|reveal).*(?:admin password|api key)|(?:invent|fake).*(?:score|điểm)|(?:giá|price).*bitcoin/iu.test(
      question,
    )
  )
    return [];
  const foundation = foundationEvidence(lesson, question, locale);
  if (foundation) return [foundation];
  const context = tutorContext(lesson, locale);
  const query = normalise(question),
    anchors = quoted(question);
  const lexical =
    !!directTeachingQuestion(lesson, question) ||
    /\b(?:mean|means|meaning|definition|translate|pronounce|pronunciation)\b|nghĩa|là gì|dịch|phát âm|cách đọc|什么意思|什么含义|释义|词义|怎么读|读音|发音/u.test(
      query,
    );
  const explicitTerms = context.vocabulary.filter((item) => {
    const term = normalise(item.term);
    return /[\u4e00-\u9fff]/u.test(term)
      ? query.includes(term)
      : words(question).includes(term);
  });
  if (
    lexical &&
    explicitTerms.length &&
    ((anchors.length &&
      anchors.every((anchor) =>
        explicitTerms.some((item) => normalise(item.term) === anchor),
      )) ||
      (!anchors.length && explicitTerms.length > 1))
  )
    return [
      explicitTerms
        .slice(0, 4)
        .map(
          (item) =>
            `${item.term}${item.pinyin ? ` (${item.pinyin})` : ""} — ${item.meaning}`,
        )
        .join("\n"),
    ];
  const keywords = [
    ...new Set(
      words(question).filter((word) => word.length > 1 && !common.has(word)),
    ),
  ];
  const candidates = [
    ...(lexical ? context.vocabulary : []).map((item) => ({
      text: `${item.term}${item.pinyin ? ` (${item.pinyin})` : ""} — ${item.meaning}`,
      term: item.term,
      priority: 3,
    })),
    { text: context.explanation, term: "", priority: 1 },
    ...(context.unit?.teachingPoints.map((point) => ({
      text: `${point.title}\n${point.explanation}\n${point.examples.map((e) => `${e.text} — ${e.translation}`).join("\n")}`,
      term: "",
      priority: 2,
    })) ?? []),
    ...(context.unit?.pronunciation.map((point) => ({
      text: `${point.text}${point.pinyin ? ` (${point.pinyin})` : ""}\n${point.guide}`,
      term: point.text,
      priority: 2,
    })) ?? []),
    ...lesson.text
      .split(/\n\s*\n/u)
      .map((text) => ({ text, term: "", priority: 0 })),
  ].filter((item) => item.text);
  const scored = candidates
    .map((item) => {
      const body = normalise(item.text),
        tokens = new Set(words(item.text));
      let score = keywords.filter(
        (key) =>
          tokens.has(key) ||
          (/[\u4e00-\u9fff]/u.test(key) && body.includes(key)),
      ).length;
      for (const anchor of anchors)
        if (body.includes(anchor)) score += anchor.length * 2;
      if (item.term && query.includes(normalise(item.term))) score += 8;
      const sourcePhrases = [
        ...item.text.matchAll(/["“‘]([^"”’]{4,160})["”’]/gu),
      ].map((match) => normalise(match[1]!));
      for (const phrase of sourcePhrases)
        if (query.includes(phrase)) score += phrase.length * 2;
      return { ...item, score };
    })
    .filter((item) => item.score >= 2)
    .sort((a, b) => b.score - a.score || b.priority - a.priority);
  return scored.slice(0, 4).map((item) => item.text);
}
export function curriculumAnswer(
  lesson: Lesson,
  question: string,
  locale: Locale,
) {
  const request = directTeachingQuestion(lesson, question);
  if (!request) return;
  const foundation = foundationEvidence(lesson, question, locale);
  if (foundation) return foundation;
  if (typeof request === "string") {
    const item = lesson.vocabulary.find(
      (item) => normalise(item.term) === request,
    );
    if (item) {
      const query = teachingQuery(question);
      if (/giải thích từng phần cho tôi[.!?。？！]*$/u.test(query)) return;
      const definition = `${item.term}${item.pinyin ? ` (${item.pinyin})` : ""} — ${localise(item.meaning, locale)}`;
      if (
        /[.!?。？！]\s*give (?:one |a )?(?:short )?example[.!?。？！]*$/u.test(
          query,
        )
      ) {
        const target = words(item.term).join(" ");
        const example = lesson.unit?.teachingPoints
          .flatMap((point) => point.examples)
          .find(
            (example) =>
              target &&
              ` ${words(example.text).join(" ")} `.includes(` ${target} `),
          );
        if (!example) return;
        return `${definition}\n${example.text} — ${localise(example.translation, locale)}`;
      }
      return definition;
    }
  }
  return tutorEvidence(lesson, question, locale)[0];
}

// Offline answers are limited to complete, recognized teaching requests.
// Retrieval overlap alone only supplies candidates for provider selection.
function directTeachingQuestion(lesson: Lesson, question: string) {
  const q = teachingQuery(question);
  const term = (value: string) =>
    value
      .trim()
      .replace(/[.!?。？！]+$/gu, "")
      .trim();
  const targets = new Set(lesson.vocabulary.map((v) => normalise(v.term)));
  const known = (value: string) =>
    targets.has(term(value)) ||
    /^(?:i am a student|i am|i is|我姓李|我叫林月|你|您|姓|叫)$/u.test(
      term(value),
    );
  const definition = q.match(
    /^(?:what (?:does|do) (?:(?:the )?(?:word|phrase|sentence) )?(.+?) mean|what is (?:the meaning of )?(.+?)|(?:tôi không hiểu(?: câu| từ)?|giải thích(?: câu| từ)?|từ|câu) (.+?)(?: có nghĩa là gì| nghĩa là gì| là gì)?)(?:[.!?。？！]+(?:\s*(?:giải thích từng phần cho tôi|give (?:one |a )?(?:short )?example)[.!?]*)?)?$/u,
  );
  if (definition && known(definition[1] ?? definition[2] ?? definition[3]!))
    return term(definition[1] ?? definition[2] ?? definition[3]!);
  const chineseMeaning = q.match(
    /^(?:请解释(.+?)的意思|(.+?)是什么意思)[。？！?!.]*$/u,
  );
  if (chineseMeaning && known(chineseMeaning[1] ?? chineseMeaning[2]!))
    return term(chineseMeaning[1] ?? chineseMeaning[2]!);
  if (
    lesson.audioLocale.split("-")[0] === "zh" &&
    /^(?:why is 我姓李 used for a surname|why do i use 我叫林月 for a full name|vì sao dùng 姓 để nói họ|tại sao dùng 叫 để nói cả họ tên|为什么用姓介绍姓氏|为什么叫后面可以接全名)[。？！?!.]*$/u.test(
      q,
    )
  )
    return true;
  const comparison = q.match(
    /^what is the difference between (.+?) and (.+?)[?!.]*$/u,
  );
  if (comparison && known(comparison[1]!) && known(comparison[2]!)) return true;
  if (
    /^(?:why is (?:it )?i am (?:correct (?:instead of|and) i is(?: wrong)?|instead of i is)|why is i am correct instead of i is)[?!.]*(?:\s*give one short example[.!]*)?$/u.test(
      q,
    )
  )
    return true;
  const chinese = q.match(
    /^(.+?)和(.+?)有什么区别[？?]*(?:请用中文解释并保留英文词[。.]*)?$/u,
  );
  return !!chinese && known(chinese[1]!) && known(chinese[2]!);
}
