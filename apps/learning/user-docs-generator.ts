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

function splitSentences(text: string, language: UserDocLanguage): string[] {
  const raw = text
    .split(language === "zh" ? /(?<=[。！？；\n])/ : /(?<=[.!?\n])\s+/)
    .map((s) => s.replace(/^#+/, "").trim())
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

export function buildReadingSections(text: string, language: UserDocLanguage): UserDocReadingSection[] {
  const lines = text.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);
  const blocks: Array<{ heading: string; paragraphs: string[] }> = [];
  let current: { heading: string; paragraphs: string[] } = { heading: "Section 1", paragraphs: [] };
  for (const line of lines) {
    const headingMatch = /^#{1,4}\s+(.+)$/.exec(line);
    if (headingMatch) {
      if (current.paragraphs.length > 0) blocks.push(current);
      current = { heading: headingMatch[1]!.trim().slice(0, 120), paragraphs: [] };
    } else {
      current.paragraphs.push(line);
    }
  }
  if (current.paragraphs.length > 0) blocks.push(current);

  const sections: UserDocReadingSection[] = [];
  let idx = 1;
  for (const block of blocks) {
    const sentences = splitSentences(block.paragraphs.join("\n"), language);
    for (let i = 0; i < sentences.length && sections.length < 60; i += 3) {
      const chunk = sentences.slice(i, i + 3).join(language === "zh" ? "" : " ").trim();
      if (!chunk) continue;
      const wordCount = language === "zh"
        ? (chunk.match(HAN_CHAR_RE)?.length ?? chunk.length)
        : chunk.split(/\s+/).filter(Boolean).length;
      sections.push({
        id: `sec-${idx}`,
        heading: i === 0 ? block.heading : `${block.heading} (${Math.floor(i / 3) + 1})`,
        body: chunk,
        wordCount,
      });
      idx++;
    }
    if (sections.length >= 60) break;
  }
  if (sections.length === 0 && text.trim().length > 0) {
    const body = text.trim().slice(0, 800);
    sections.push({ id: "sec-1", heading: "Section 1", body, wordCount: body.length });
  }
  return sections;
}

function findContextSentence(sentences: string[], term: string): string {
  const lower = term.toLowerCase();
  const hit = sentences.find((s) => s.toLowerCase().includes(lower));
  return (hit ?? sentences[0] ?? term).slice(0, 280);
}

function extractEnglishVocab(text: string, sentences: string[]): UserDocVocabItem[] {
  const counts = new Map<string, { display: string; count: number }>();
  for (const match of text.matchAll(EN_WORD_RE)) {
    const raw = match[0]!.replace(/^[-']+|[-']+$/g, "");
    const lower = raw.toLowerCase();
    if (lower.length < 4 || EN_STOPWORDS.has(lower)) continue;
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
