import { createHash } from "node:crypto";
import type {
  UserDocAttemptKind,
  UserDocDictationPrompt,
  UserDocLanguage,
  UserDocLanguageInput,
  UserDocQuizItemFeedback,
  UserDocQuizQuestionPublic,
  UserDocQuizQuestionStored,
  UserDocReadingSection,
  UserDocVocabItem,
  UserDocWritingPack,
} from "../../packages/contracts/user-docs.js";
import type { TargetCharacter } from "../../packages/contracts/writing-drills.js";
import { chinesePhonetics } from "./curriculum/chinese-phonetics.js";
import { lessonWritingDrills } from "./writing-drills.js";
import type { ContentLesson } from "./content-types.js";

const HAN_CHAR_RE = /\p{Script=Han}/gu;
const EN_WORD_RE = /[A-Za-z][A-Za-z'-]{2,}/g;
const EN_STOPWORDS = new Set([
  "the", "and", "for", "that", "this", "with", "from", "are", "was", "were", "have", "has", "had",
  "been", "being", "will", "would", "shall", "should", "could", "can", "may", "might", "must",
  "not", "but", "you", "your", "yours", "our", "ours", "their", "theirs", "his", "her", "hers",
  "its", "who", "whom", "whose", "which", "what", "when", "where", "why", "how", "all", "any",
  "both", "each", "few", "more", "most", "other", "some", "such", "than", "too", "very", "just",
  "about", "above", "after", "again", "against", "along", "among", "around", "before", "behind",
  "below", "between", "during", "into", "over", "through", "under", "until", "while", "within",
  "without", "also", "only", "even", "then", "there", "here", "these", "those", "them", "they",
  "she", "him", "does", "did", "doing", "done", "make", "made", "like", "well", "many", "much",
  "new", "old", "one", "two", "three", "first", "last", "next", "same", "own", "out", "off",
  "pass", "passed", "fail", "failed", "verified", "unverified", "inferred", "exit", "code",
  "tests", "test", "true", "false", "null", "undefined", "const", "return", "import", "export",
  "async", "await", "function", "http", "https", "json", "stdout", "stderr", "error", "errors",
  "status", "line", "lines", "file", "files", "path", "paths", "bash", "node", "pnpm", "vitest",
  "playwright", "localhost", "port", "info", "warn", "warning", "debug", "todo", "none", "item",
  "items", "data", "value", "type", "name", "string", "number", "boolean", "object", "array",
  "void", "default", "class", "interface", "script", "scripts", "build", "dist", "server",
  "client", "route", "routes", "check", "checks", "logs", "exitcode", "guardrail", "guardrails",
  "typecheck", "eslint", "tsconfig", "tsx", "npm", "npx", "cmd", "git", "diff", "commit",
]);
const ZH_STOPCHARS = new Set([
  "的", "了", "是", "在", "有", "不", "这", "那", "也", "和", "就", "都", "而", "及", "与", "着",
  "过", "吧", "呢", "啊", "吗", "很", "更", "最", "把", "被", "让", "给", "对", "从", "向", "到",
  "为", "以", "于", "之", "其", "我", "你", "他", "她", "它", "们", "上", "下", "中", "里", "来",
  "去", "个", "会", "要", "能", "可", "但", "并", "或", "又", "已", "还", "再", "才", "只", "先",
]);
const EN_DISTRACTOR_FALLBACK = ["context", "structure", "analysis", "practice", "evidence", "pattern"];
const ZH_DISTRACTOR_FALLBACK = ["学习", "练习", "理解", "内容", "方法", "表达"];

const KNOWN_ZH_TERMS = Object.keys(chinesePhonetics)
  .filter((k) => !k.includes("；") && !k.includes("、") && k.length >= 1 && k.length <= 4)
  .sort((a, b) => b.length - a.length);

function stableRank(seed: string): number {
  return createHash("sha256").update(seed).digest().readUInt32BE(0);
}

export function detectDocumentLanguage(text: string, hint: UserDocLanguageInput = "auto"): UserDocLanguage {
  if (hint === "en" || hint === "zh") return hint;
  const nonWs = text.replace(/\s+/g, "");
  if (!nonWs.length) return "en";
  const hanMatches = text.match(HAN_CHAR_RE);
  const hanRatio = (hanMatches?.length ?? 0) / nonWs.length;
  return hanRatio >= 0.15 ? "zh" : "en";
}

const CODE_FENCE_BLOCK_RE = /```[\s\S]*?```/g;
const INLINE_CODE_RE = /`[^`]*`/g;
const URL_TOKEN_RE = /https?:\/\/\S+/gi;
const FILE_PATH_TOKEN_RE = /(?:[A-Za-z]:\\|\.?\.?[\\/])?(?:[\w.-]+[\\/])+[\w.-]+/g;
const HEX_TOKEN_RE = /\b[0-9a-f]{7,}\b/gi;
const MD_LINK_RE = /\[([^\]]+)\]\([^)]*\)/g;
const MD_DECOR_RE = /[*_`~#>|]+/g;

function cleanSectionHeading(raw: string, fallback: string): string {
  const cleaned = raw
    .replace(MD_LINK_RE, "$1")
    .replace(URL_TOKEN_RE, "")
    .replace(MD_DECOR_RE, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return fallback;
  if (cleaned.length <= 64) return cleaned;
  const sliced = cleaned.slice(0, 64);
  const lastSpace = sliced.lastIndexOf(" ");
  return (lastSpace >= 28 ? sliced.slice(0, lastSpace) : sliced).trim();
}

function stripCodeAndPathsForVocab(text: string): string {
  return text
    .replace(CODE_FENCE_BLOCK_RE, " ")
    .replace(INLINE_CODE_RE, " ")
    .replace(URL_TOKEN_RE, " ")
    .replace(FILE_PATH_TOKEN_RE, " ")
    .replace(HEX_TOKEN_RE, " ")
    .replace(MD_LINK_RE, "$1");
}

function splitSentences(text: string, language: UserDocLanguage): string[] {
  const prose = stripCodeAndPathsForVocab(text);
  const raw = prose
    .split(language === "zh" ? /(?<=[。！？；\n])/ : /(?<=[.!?\n])\s+/)
    .map((s) => s.replace(/^#+/, "").replace(/[*_`~]+/g, "").trim())
    .filter((s) => s.length > 0);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of raw) {
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out;
}

function countBodyWords(body: string, language: UserDocLanguage): number {
  return language === "zh"
    ? (body.match(HAN_CHAR_RE)?.length ?? body.length)
    : body.split(/\s+/).filter(Boolean).length;
}

function normalizeHeadingKey(raw: string): string {
  return raw
    .replace(/^#+\s*/, "")
    .replace(/[*_`~]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function stripLeadingDuplicateHeading(body: string, heading: string): string {
  const lines = body.split("\n");
  const headingKey = normalizeHeadingKey(heading);
  let idx = 0;
  while (idx < lines.length && lines[idx]!.trim() === "") idx += 1;
  if (idx < lines.length && normalizeHeadingKey(lines[idx]!) === headingKey) {
    idx += 1;
    while (idx < lines.length && lines[idx]!.trim() === "") idx += 1;
    return lines.slice(idx).join("\n").trim();
  }
  return body.trim();
}

export function sanitizeStudySections(sections: UserDocReadingSection[]): UserDocReadingSection[] {
  const seenHeadings = new Set<string>();
  const out: UserDocReadingSection[] = [];
  for (const sec of sections) {
    const heading = cleanSectionHeading(sec.heading, `Section ${out.length + 1}`);
    const key = normalizeHeadingKey(heading);
    const body = stripLeadingDuplicateHeading(sec.body, heading);
    if (seenHeadings.has(key)) continue;
    seenHeadings.add(key);
    out.push({
      ...sec,
      heading,
      body,
    });
  }
  return out.length > 0 ? out : sections.slice(0, 1);
}

export function sanitizeStudyVocabulary(items: UserDocVocabItem[]): UserDocVocabItem[] {
  const seen = new Set<string>();
  const out: UserDocVocabItem[] = [];
  for (const item of items) {
    const normalized = item.term.trim().toLowerCase();
    if (!normalized) continue;
    if (EN_STOPWORDS.has(normalized) || ZH_STOPCHARS.has(normalized)) continue;
    if (/^[0-9a-f]{7,}$/i.test(normalized)) continue;
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    out.push(item);
  }
  return out;
}

export function buildReadingSections(text: string, language: UserDocLanguage): UserDocReadingSection[] {
  const rawLines = text.split("\n");
  const blocks: Array<{ heading: string; lines: string[] }> = [];
  let current: { heading: string; lines: string[] } = { heading: "Section 1", lines: [] };
  let inCodeFence = false;

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (/^```/.test(trimmed)) {
      inCodeFence = !inCodeFence;
      current.lines.push(rawLine);
      continue;
    }
    if (!inCodeFence) {
      const headingMatch = /^#{1,4}\s+(.+)$/.exec(trimmed);
      if (headingMatch) {
        const nextHeading = cleanSectionHeading(
          headingMatch[1]!,
          `Section ${blocks.length + 1}`,
        );
        if (current.lines.some((l) => l.trim().length > 0)) {
          blocks.push(current);
        }
        current = { heading: nextHeading, lines: [] };
        continue;
      }
    }
    if (trimmed.length > 0 || current.lines.length > 0) {
      current.lines.push(rawLine);
    }
  }
  if (current.lines.some((l) => l.trim().length > 0)) {
    blocks.push(current);
  }

  const mergedBlocks: Array<{ heading: string; body: string }> = [];
  for (const block of blocks) {
    const body = block.lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
    if (!body) continue;
    const prev = mergedBlocks[mergedBlocks.length - 1];
    if (prev && prev.heading.toLowerCase() === block.heading.toLowerCase()) {
      prev.body = `${prev.body}\n\n${body}`;
    } else {
      mergedBlocks.push({ heading: block.heading, body });
    }
  }

  const sections: UserDocReadingSection[] = [];
  const usedHeadingCounts = new Map<string, number>();
  const pushSection = (rawHeading: string, body: string) => {
    if (!body.trim() || sections.length >= 24) return;
    const base = cleanSectionHeading(rawHeading, `Section ${sections.length + 1}`);
    const key = base.toLowerCase();
    const seenCount = usedHeadingCounts.get(key) ?? 0;
    usedHeadingCounts.set(key, seenCount + 1);
    const uniqueHeading = seenCount === 0 ? base : `${base} (${seenCount + 1})`;
    sections.push({
      id: `sec-${sections.length + 1}`,
      heading: uniqueHeading,
      body: body.trim(),
      wordCount: countBodyWords(body, language),
    });
  };

  if (mergedBlocks.length === 1) {
    const single = mergedBlocks[0]!;
    const sentences = splitSentences(single.body, language);
    if (sentences.length >= 6 && !single.body.includes("```")) {
      const chunkSize = Math.max(4, Math.ceil(sentences.length / Math.min(4, Math.ceil(sentences.length / 5))));
      for (let i = 0; i < sentences.length && sections.length < 20; i += chunkSize) {
        const chunk = sentences.slice(i, i + chunkSize).join(language === "zh" ? "" : " ").trim();
        pushSection(single.heading, chunk);
      }
    } else {
      pushSection(single.heading, single.body);
    }
  } else {
    for (const block of mergedBlocks) {
      if (sections.length >= 24) break;
      if (block.body.length <= 2400) {
        pushSection(block.heading, block.body);
        continue;
      }
      const paragraphs = block.body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
      let buffer = "";
      for (const para of paragraphs) {
        if (buffer && buffer.length + para.length + 2 > 2200) {
          pushSection(block.heading, buffer);
          buffer = para;
        } else {
          buffer = buffer ? `${buffer}\n\n${para}` : para;
        }
      }
      if (buffer) pushSection(block.heading, buffer);
    }
  }

  if (sections.length === 0 && text.trim().length > 0) {
    const body = text.trim().slice(0, 1200);
    sections.push({
      id: "sec-1",
      heading: "Section 1",
      body,
      wordCount: countBodyWords(body, language),
    });
  }
  return sections;
}

function findContextSentence(sentences: string[], term: string): string {
  const lower = term.toLowerCase();
  const hit = sentences.find((s) => s.toLowerCase().includes(lower));
  return (hit ?? sentences[0] ?? term).slice(0, 280);
}

function extractEnglishVocab(text: string, sentences: string[]): UserDocVocabItem[] {
  const prose = stripCodeAndPathsForVocab(text);
  const counts = new Map<string, { display: string; count: number }>();
  for (const match of prose.matchAll(EN_WORD_RE)) {
    const raw = match[0]!.replace(/^[-']+|[-']+$/g, "");
    const lower = raw.toLowerCase();
    if (lower.length < 4 || EN_STOPWORDS.has(lower)) continue;
    if (/^[0-9a-f]{6,}$/.test(lower)) continue;
    const prev = counts.get(lower);
    if (prev) prev.count++;
    else counts.set(lower, { display: lower, count: 1 });
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || b.display.length - a.display.length || a.display.localeCompare(b.display))
    .slice(0, 30)
    .map((entry) => ({
      term: entry.display,
      frequency: entry.count,
      contextSentence: findContextSentence(sentences, entry.display),
    }));
}

function extractChineseVocab(text: string, sentences: string[]): UserDocVocabItem[] {
  const counts = new Map<string, number>();
  for (const known of KNOWN_ZH_TERMS) {
    if (known.length < 2 && ZH_STOPCHARS.has(known)) continue;
    let pos = text.indexOf(known);
    let hits = 0;
    while (pos !== -1) {
      hits++;
      pos = text.indexOf(known, pos + known.length);
    }
    if (hits > 0) counts.set(known, hits);
  }
  const runs = text.match(/[\p{Script=Han}]{2,}/gu) ?? [];
  for (const run of runs) {
    for (let i = 0; i < run.length - 1; i++) {
      const bigram = run.slice(i, i + 2);
      if (ZH_STOPCHARS.has(bigram[0]!) && ZH_STOPCHARS.has(bigram[1]!)) continue;
      if (ZH_STOPCHARS.has(bigram[0]!) || ZH_STOPCHARS.has(bigram[1]!)) continue;
      counts.set(bigram, Math.max(counts.get(bigram) ?? 0, 0) + 1);
    }
  }
  const sorted = [...counts.entries()]
    .sort((a, b) => {
      const aKnown = chinesePhonetics[a[0]] ? 1 : 0;
      const bKnown = chinesePhonetics[b[0]] ? 1 : 0;
      return b[1] - a[1] || bKnown - aKnown || b[0].length - a[0].length || a[0].localeCompare(b[0]);
    })
    .slice(0, 30);
  if (sorted.length < 12) {
    const seen = new Set(sorted.map(([t]) => t));
    const chars = [...text.matchAll(HAN_CHAR_RE)].map((m) => m[0]!);
    const charCounts = new Map<string, number>();
    for (const ch of chars) {
      if (ZH_STOPCHARS.has(ch) || seen.has(ch)) continue;
      charCounts.set(ch, (charCounts.get(ch) ?? 0) + 1);
    }
    for (const [ch, cnt] of [...charCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
      sorted.push([ch, cnt]);
      if (sorted.length >= 24) break;
    }
  }
  return sorted.map(([term, frequency]) => {
    const py = chinesePhonetics[term]?.join(" ");
    return {
      term,
      frequency,
      contextSentence: findContextSentence(sentences, term),
      ...(py ? { pinyin: py } : {}),
    };
  });
}

function buildHanziTargets(text: string, vocab: UserDocVocabItem[]): TargetCharacter[] {
  const uniqueChars: string[] = [];
  const seen = new Set<string>();
  for (const ch of text.match(HAN_CHAR_RE) ?? []) {
    if (ZH_STOPCHARS.has(ch) || seen.has(ch)) continue;
    seen.add(ch);
    uniqueChars.push(ch);
    if (uniqueChars.length >= 24) break;
  }
  if (uniqueChars.length === 0) return [];
  const syntheticVocab = [
    ...vocab.filter((v) => /\p{Script=Han}/u.test(v.term)).slice(0, 12).map((v) => ({
      term: v.term,
      meaning: { vi: v.term, en: v.term, zh: v.term },
      ...(v.pinyin ? { pinyin: v.pinyin } : {}),
    })),
    ...uniqueChars.map((ch) => ({
      term: ch,
      meaning: { vi: ch, en: ch, zh: ch },
      ...(chinesePhonetics[ch] ? { pinyin: chinesePhonetics[ch]!.join(" ") } : {}),
    })),
  ];
  const syntheticLesson: ContentLesson = {
    id: "user-doc-hanzi",
    courseId: "user-doc",
    title: { vi: "User doc", en: "User doc", zh: "User doc" },
    skill: "handwriting",
    level: 1,
    minutes: 5,
    position: 1,
    version: 1,
    text: "",
    explanation: {},
    vocabulary: syntheticVocab,
    questions: [],
    audioLocale: "zh-CN",
  };
  return lessonWritingDrills(syntheticLesson).targetCharacters.slice(0, 24);
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildQuizPack(
  vocab: UserDocVocabItem[],
  sentences: string[],
  language: UserDocLanguage,
): UserDocQuizQuestionStored[] {
  const pool = [...new Set([...vocab.map((v) => v.term), ...(language === "zh" ? ZH_DISTRACTOR_FALLBACK : EN_DISTRACTOR_FALLBACK)])];
  const minSentenceLen = language === "zh" ? 8 : 20;
  const candidateSentences = sentences.filter((s) => s.length >= minSentenceLen);
  const questions: UserDocQuizQuestionStored[] = [];
  const usedTerms = new Set<string>();

  for (const item of vocab) {
    if (questions.length >= 15) break;
    const key = item.term.toLowerCase();
    if (usedTerms.has(key)) continue;
    const sentence = candidateSentences.find((s) => s.toLowerCase().includes(key)) ?? item.contextSentence;
    const matcher = language === "zh"
      ? new RegExp(escapeRegExp(item.term))
      : new RegExp(`\\b${escapeRegExp(item.term)}\\b`, "i");
    if (!matcher.test(sentence)) continue;

    const distractors = pool
      .filter((candidate) => candidate.toLowerCase() !== key)
      .sort((a, b) => stableRank(`${item.term}:${a}`) - stableRank(`${item.term}:${b}`))
      .slice(0, 3);
    if (distractors.length < 3) continue;

    const options = [item.term, ...distractors].sort(
      (a, b) => stableRank(`opt:${item.term}:${a}`) - stableRank(`opt:${item.term}:${b}`),
    );
    const correctIndex = options.indexOf(item.term);
    const prompt = sentence.replace(matcher, "_____");
    const qType: "choice" | "cloze" = questions.length % 3 === 2 ? "cloze" : "choice";
    questions.push({
      id: `q-${questions.length + 1}`,
      prompt,
      options,
      type: qType,
      targetTerm: item.term,
      correctIndex,
      answer: item.term,
      explanation: {
        vi: `Đáp án đúng từ tài liệu là "${item.term}".`,
        en: `The matching term from your document is "${item.term}".`,
        zh: `文档中的正确词语是“${item.term}”。`,
      },
    });
    usedTerms.add(key);
  }
  return questions;
}

export function publicQuizQuestions(questions: UserDocQuizQuestionStored[]): UserDocQuizQuestionPublic[] {
  return questions.map((q) => ({
    id: q.id,
    prompt: q.prompt,
    options: [...q.options],
    type: q.type,
    targetTerm: q.targetTerm,
  }));
}

export function generateStudyPack(
  cleanedText: string,
  languageHint: UserDocLanguageInput = "auto",
): {
  language: UserDocLanguage;
  sections: UserDocReadingSection[];
  vocabulary: UserDocVocabItem[];
  quizQuestions: UserDocQuizQuestionStored[];
  writingPack: UserDocWritingPack;
} {
  const language = detectDocumentLanguage(cleanedText, languageHint);
  const sentences = splitSentences(cleanedText, language);
  const sections = buildReadingSections(cleanedText, language);
  const vocabulary = language === "zh"
    ? extractChineseVocab(cleanedText, sentences)
    : extractEnglishVocab(cleanedText, sentences);
  const quizQuestions = buildQuizPack(vocabulary, sentences, language);

  const minDictLen = language === "zh" ? 8 : 24;
  const dictationPrompts: UserDocDictationPrompt[] = sentences
    .filter((s) => s.length >= minDictLen && s.length <= 220)
    .slice(0, 5)
    .map((text, idx) => ({
      id: `dict-${idx + 1}`,
      text,
      hint: language === "zh"
        ? `共 ${text.replace(/\s+/g, "").length} 字`
        : `${text.split(/\s+/).filter(Boolean).length} words`,
    }));

  const targetKeywords = vocabulary.slice(0, Math.min(8, Math.max(5, vocabulary.length))).map((v) => v.term);
  const hanziTargets = buildHanziTargets(cleanedText, vocabulary);

  return {
    language,
    sections,
    vocabulary,
    quizQuestions,
    writingPack: {
      dictationPrompts,
      hanziTargets,
      summaryPrompt: {
        prompt: {
          vi: "Viết tóm tắt ngắn nội dung chính và sử dụng các từ khóa mục tiêu.",
          en: "Write a concise summary of the main ideas using the target keywords.",
          zh: "使用目标关键词简要总结本文的主要内容。",
        },
        targetKeywords,
        minLength: language === "zh" ? 20 : 12,
        maxLength: 2000,
      },
    },
  };
}

export function gradeQuizSubmission(
  questions: UserDocQuizQuestionStored[],
  answers: Record<string, string | number>,
): { score: number; correct: number; total: number; items: UserDocQuizItemFeedback[] } {
  let correct = 0;
  const items: UserDocQuizItemFeedback[] = questions.map((q) => {
    const raw = answers[q.id];
    let selectedAnswer = "";
    let isCorrect = false;
    if (typeof raw === "number" && Number.isInteger(raw)) {
      selectedAnswer = q.options[raw] ?? "";
      isCorrect = raw === q.correctIndex;
    } else if (typeof raw === "string") {
      selectedAnswer = raw.trim();
      isCorrect = selectedAnswer.toLowerCase() === q.answer.toLowerCase();
    }
    if (isCorrect) correct++;
    return {
      id: q.id,
      correct: isCorrect,
      selectedAnswer,
      correctAnswer: q.answer,
      explanation: q.explanation,
    };
  });
  const total = questions.length;
  const score = total === 0 ? 0 : Math.round((correct / total) * 100);
  return { score, correct, total, items };
}

function normalizeForMatch(s: string): string {
  return s.toLowerCase().replace(/[\p{P}\p{S}\s]+/gu, "");
}

export function gradeWritingSubmission(
  writingPack: UserDocWritingPack,
  language: UserDocLanguage,
  input: { kind: Extract<UserDocAttemptKind, "dictation" | "summary">; promptId?: string; text: string },
): {
  score: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  feedback: Record<"vi" | "en" | "zh", string>;
} {
  const submitted = input.text.trim();
  if (input.kind === "dictation") {
    const prompt = input.promptId
      ? writingPack.dictationPrompts.find((p) => p.id === input.promptId)
      : writingPack.dictationPrompts[0];
    if (!prompt) {
      return {
        score: 0,
        matchedKeywords: [],
        missingKeywords: [],
        feedback: {
          vi: "Không tìm thấy câu chép chính tả.",
          en: "Dictation prompt not found.",
          zh: "未找到听写句子。",
        },
      };
    }
    const targetNorm = normalizeForMatch(prompt.text);
    const subNorm = normalizeForMatch(submitted);
    if (targetNorm.length > 0 && targetNorm === subNorm) {
      return {
        score: 100,
        matchedKeywords: [prompt.text],
        missingKeywords: [],
        feedback: {
          vi: "Chép chính tả khớp hoàn toàn.",
          en: "Exact dictation match.",
          zh: "听写完全正确。",
        },
      };
    }
    const units = language === "zh"
      ? [...targetNorm]
      : prompt.text.toLowerCase().match(/[a-z0-9'-]+/g) ?? [];
    const subUnits = new Set(
      language === "zh" ? [...subNorm] : submitted.toLowerCase().match(/[a-z0-9'-]+/g) ?? [],
    );
    const uniqueUnits = [...new Set(units)];
    const hitCount = uniqueUnits.filter((u) => subUnits.has(u)).length;
    const score = uniqueUnits.length === 0 ? 0 : Math.round((hitCount / uniqueUnits.length) * 100);
    const missing = uniqueUnits.filter((u) => !subUnits.has(u)).slice(0, 8);
    return {
      score,
      matchedKeywords: uniqueUnits.filter((u) => subUnits.has(u)).slice(0, 8),
      missingKeywords: missing,
      feedback: {
        vi: `Độ khớp từ/ký tự: ${score}%.`,
        en: `Token match score: ${score}%.`,
        zh: `词字匹配度：${score}%。`,
      },
    };
  }

  const lower = submitted.toLowerCase();
  const targetKeywords = writingPack.summaryPrompt.targetKeywords;
  const matchedKeywords = targetKeywords.filter((kw) => lower.includes(kw.toLowerCase()));
  const missingKeywords = targetKeywords.filter((kw) => !lower.includes(kw.toLowerCase()));
  const kwRatio = targetKeywords.length === 0 ? 1 : matchedKeywords.length / targetKeywords.length;
  const lengthValue = language === "zh"
    ? (submitted.match(HAN_CHAR_RE)?.length ?? 0)
    : submitted.split(/\s+/).filter(Boolean).length;
  const lengthRatio = Math.min(1, lengthValue / Math.max(1, writingPack.summaryPrompt.minLength));
  const sentenceCount = submitted.split(/[.!?。！？]+/).filter((s) => s.trim().length > 0).length;
  const structureScore = sentenceCount >= 2 ? 15 : sentenceCount === 1 ? 8 : 0;
  const score = Math.min(100, Math.round(kwRatio * 60 + lengthRatio * 25 + structureScore));
  return {
    score,
    matchedKeywords,
    missingKeywords,
    feedback: {
      vi: `Đã dùng ${matchedKeywords.length}/${targetKeywords.length} từ khóa mục tiêu (điểm ${score}/100).`,
      en: `Used ${matchedKeywords.length}/${targetKeywords.length} target keywords (score ${score}/100).`,
      zh: `已使用 ${matchedKeywords.length}/${targetKeywords.length} 个目标关键词（得分 ${score}/100）。`,
    },
  };
}
