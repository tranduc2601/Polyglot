import type { VaultFormat, VaultResource } from "./vault.js";

export type VaultStudyMode =
  | "skim_then_drill"
  | "deep_reading"
  | "sentence_mining"
  | "exam_practice";

export interface VaultReaderSection {
  index: number;
  id: string;
  heading: string;
  level: number;
  markdown: string;
  preview: string;
  estimatedMinutes: number;
}

export interface VaultKeyTerm {
  term: string;
  contextSentence: string;
}

export interface VaultDocumentBriefing {
  tldr: string;
  estimatedMinutes: number;
  difficultyLevel: string;
  format: VaultFormat;
  suggestedMode: VaultStudyMode;
  sections: VaultReaderSection[];
  keyTakeaways: string[];
  keyTerms: VaultKeyTerm[];
}

export interface VaultMicroDrillQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface VaultReadingPack {
  id: string;
  title: string;
  language: VaultResource["language"];
  levelBand: string;
  category: VaultResource["category"];
  totalMinutes: number;
  itemCount: number;
  items: VaultResource[];
}

function stripMarkdownFormatting(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_~>]+/g, "")
    .replace(/\|/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

/** Deterministic estimated reading time in minutes (1..60). */
export function estimateVaultReadMinutes(
  resource: Pick<VaultResource, "startLine" | "endLine" | "excerpt" | "kind"> & {
    readingMinutes?: number;
  },
): number {
  if (
    typeof resource.readingMinutes === "number" &&
    Number.isFinite(resource.readingMinutes) &&
    resource.readingMinutes >= 1
  ) {
    return clamp(Math.round(resource.readingMinutes), 1, 60);
  }
  const lineSpan = Math.max(1, (resource.endLine ?? 1) - (resource.startLine ?? 1) + 1);
  const fromLines = lineSpan / (resource.kind === "document" ? 26 : 18);
  const excerptWords = (resource.excerpt ?? "").trim().split(/\s+/).filter(Boolean).length;
  const fromWords = excerptWords / 110;
  return clamp(Math.round(Math.max(fromLines, fromWords, 1)), 1, 60);
}

/** Classify Vault document into an intuitive study format without mutating raw files. */
export function classifyVaultFormat(
  resource: Pick<VaultResource, "title" | "sourcePath" | "category" | "skillTags" | "kind">,
): VaultFormat {
  const pathLower = (resource.sourcePath ?? "").toLowerCase();
  const titleLower = (resource.title ?? "").toLowerCase();
  if (
    resource.category === "exam-testbank" ||
    pathLower.includes("testbank-") ||
    /(exam|mock|vstep|hsk\s*\d|quiz|đề thi|luyện thi|模拟)/i.test(titleLower)
  ) {
    return "exam-prep";
  }
  if (
    resource.skillTags.includes("grammar") ||
    /(grammar|glossary|dictionary|reference|handbook|ngữ pháp|tra cứu|语法|词典)/i.test(titleLower)
  ) {
    return "reference";
  }
  if (
    resource.skillTags.includes("reading") ||
    /(story|dialogue|conversation|reader|hội thoại|truyện|bài đọc|阅读|对话)/i.test(titleLower)
  ) {
    return "graded-reader";
  }
  return "study-guide";
}

function splitLongProseIntoChunks(text: string, targetChars = 420): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [""];
  if (trimmed.length <= targetChars * 1.35) return [trimmed];

  const paragraphs = trimmed.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const chunks: string[] = [];
  let buf = "";

  for (const para of paragraphs) {
    if (!buf) {
      buf = para;
      continue;
    }
    if (buf.length + 2 + para.length <= targetChars) {
      buf = `${buf}\n\n${para}`;
    } else {
      chunks.push(buf);
      buf = para;
    }
  }
  if (buf) chunks.push(buf);

  // If still a single giant block without blank lines, split by sentences.
  if (chunks.length === 1 && chunks[0]!.length > targetChars * 1.5) {
    const sentences = chunks[0]!.split(/(?<=[.!?。！？])\s+/).filter(Boolean);
    const out: string[] = [];
    let sBuf = "";
    for (const s of sentences) {
      if (!sBuf) {
        sBuf = s;
      } else if (sBuf.length + 1 + s.length <= targetChars) {
        sBuf = `${sBuf} ${s}`;
      } else {
        out.push(sBuf);
        sBuf = s;
      }
    }
    if (sBuf) out.push(sBuf);
    if (out.length > 0) return out;
  }

  return chunks;
}

const VAULT_META_LINE_RE =
  /^(?:[-*]\s*)?(?:\*\*)?(?:id|language|level|levels|category|skills?|tags?|quality\s+tier|provenance|target\s+reading\s+time|reading\s+time|estimated\s+time|source|author|version|notes?)(?:\*\*)?\s*:/i;
const VAULT_META_TERM_RE =
  /^(?:id|language|level|levels|category|skills?|tags?|quality\s+tier|provenance|graded-core|ai-academic-draft|exam-source|target\s+reading\s+time|reading\s+time|estimated\s+time|source|author|version|notes?):?$/i;

function isMetadataToken(token: string): boolean {
  const clean = token.replace(/[:*`]/g, "").trim();
  if (!clean || VAULT_META_TERM_RE.test(clean)) return true;
  if (/^[a-z]{2}-[a-z0-9]{1,4}-\d{1,3}$/i.test(clean)) return true;
  if (/^(en|zh|vi|a1|a2|b1|b2|c1|c2|hsk\d)$/i.test(clean)) return true;
  return false;
}

function extractKeyTerms(markdown: string, limit = 8): VaultKeyTerm[] {
  const lines = markdown
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith("#") && !VAULT_META_LINE_RE.test(l));
  const seen = new Set<string>();
  const terms: VaultKeyTerm[] = [];

  for (const line of lines) {
    const cleanLine = stripMarkdownFormatting(line);
    if (cleanLine.length < 4) continue;
    const boldMatches = line.matchAll(/\*\*([^*]{2,36})\*\*|`([^`]{2,36})`|“([^”]{2,36})”/g);
    for (const m of boldMatches) {
      const candidate = (m[1] ?? m[2] ?? m[3] ?? "").trim().replace(/:+$/, "");
      if (
        !candidate ||
        candidate.length < 2 ||
        isMetadataToken(candidate) ||
        seen.has(candidate.toLowerCase())
      )
        continue;
      seen.add(candidate.toLowerCase());
      terms.push({
        term: candidate,
        contextSentence: cleanLine.slice(0, 180),
      });
      if (terms.length >= limit) return terms;
    }
  }

  // Fallback: extract key lexicon tokens/phrases from bullet points
  for (const line of lines) {
    if (!/^[-*]\s+/.test(line)) continue;
    const clean = stripMarkdownFormatting(line.replace(/^[-*]\s+/, ""));
    const head = clean.split(/[:\-–—]/)[0]?.trim() ?? "";
    if (
      head.length >= 2 &&
      head.length <= 36 &&
      !isMetadataToken(head) &&
      !seen.has(head.toLowerCase())
    ) {
      seen.add(head.toLowerCase());
      terms.push({ term: head, contextSentence: clean.slice(0, 180) });
      if (terms.length >= limit) return terms;
    }
  }

  return terms;
}

export function parseVaultDocumentBriefing(
  markdown: string,
  meta: Pick<
    VaultResource,
    "title" | "level" | "language" | "category" | "skillTags" | "sourcePath" | "kind" | "startLine" | "endLine" | "excerpt"
  > & { readingMinutes?: number },
): VaultDocumentBriefing {
  const format = classifyVaultFormat(meta);
  const estimatedMinutes = estimateVaultReadMinutes({
    startLine: meta.startLine,
    endLine: meta.endLine,
    excerpt: meta.excerpt || markdown.slice(0, 220),
    kind: meta.kind,
    readingMinutes: meta.readingMinutes,
  });

  const suggestedMode: VaultStudyMode =
    format === "exam-prep"
      ? "exam_practice"
      : format === "graded-reader"
        ? "sentence_mining"
        : estimatedMinutes >= 6
          ? "skim_then_drill"
          : "deep_reading";

  const lines = (markdown || meta.excerpt || meta.title).split(/\r?\n/);
  const rawHeadingSections: Array<{ heading: string; level: number; body: string }> = [];
  let currentHeading = meta.title;
  let currentLevel = 1;
  let buffer: string[] = [];

  for (const line of lines) {
    const match = /^(#{1,3})\s+(.+?)\s*$/.exec(line);
    if (match) {
      if (buffer.join("\n").trim().length > 0) {
        rawHeadingSections.push({
          heading: currentHeading,
          level: currentLevel,
          body: buffer.join("\n").trim(),
        });
      }
      currentLevel = match[1]!.length;
      currentHeading = stripMarkdownFormatting(match[2]!) || meta.title;
      buffer = [];
    } else {
      buffer.push(line);
    }
  }
  if (buffer.join("\n").trim().length > 0 || rawHeadingSections.length === 0) {
    rawHeadingSections.push({
      heading: currentHeading,
      level: currentLevel,
      body: buffer.join("\n").trim() || meta.excerpt || meta.title,
    });
  }

  const sections: VaultReaderSection[] = [];
  let sectionIdx = 0;
  for (const raw of rawHeadingSections) {
    const subChunks = splitLongProseIntoChunks(raw.body, 480);
    for (let i = 0; i < subChunks.length; i++) {
      const bodyChunk = subChunks[i]!;
      const suffix = subChunks.length > 1 ? ` (${i + 1}/${subChunks.length})` : "";
      const heading = `${raw.heading}${suffix}`;
      const cleanPreview = stripMarkdownFormatting(bodyChunk).slice(0, 140);
      const chunkMinutes = Math.max(
        1,
        Math.round(Math.max(1, bodyChunk.split(/\s+/).length / 110)),
      );
      sections.push({
        index: sectionIdx,
        id: `sec-${sectionIdx}`,
        heading,
        level: raw.level,
        markdown: `### ${heading}\n\n${bodyChunk}`,
        preview: cleanPreview || meta.title,
        estimatedMinutes: chunkMinutes,
      });
      sectionIdx++;
    }
  }

  // Extract up to 4 key takeaways from bullets or section headings
  const takeaways: string[] = [];
  for (const line of lines) {
    const m = /^[-*]\s+(.+)$/.exec(line.trim());
    if (!m) continue;
    const cleaned = stripMarkdownFormatting(m[1]!).slice(0, 120);
    if (cleaned.length >= 6 && !takeaways.includes(cleaned)) {
      takeaways.push(cleaned);
    }
    if (takeaways.length >= 4) break;
  }
  if (takeaways.length === 0) {
    for (const sec of sections) {
      if (!takeaways.includes(sec.heading)) takeaways.push(sec.heading);
      if (takeaways.length >= 3) break;
    }
  }

  const firstBodyClean = stripMarkdownFormatting(
    sections[0]?.markdown.replace(/^###\s+.*\n+/, "") ?? meta.excerpt ?? meta.title,
  );
  const tldr =
    firstBodyClean.length > 18
      ? `${firstBodyClean.slice(0, 165)}${firstBodyClean.length > 165 ? "…" : ""}`
      : stripMarkdownFormatting(meta.excerpt || meta.title);

  return {
    tldr,
    estimatedMinutes,
    difficultyLevel: meta.level,
    format,
    suggestedMode,
    sections,
    keyTakeaways: takeaways,
    keyTerms: extractKeyTerms(markdown || ""),
  };
}

/** Generate a 3-question micro-drill grounded in the document's headings, terms, and metadata. */
export function buildVaultMicroDrill(
  briefing: VaultDocumentBriefing,
  meta: Pick<VaultResource, "id" | "title" | "level" | "skillTags">,
): VaultMicroDrillQuestion[] {
  const firstHeading = briefing.sections[0]?.heading ?? meta.title;
  const secondHeading =
    briefing.sections[1]?.heading ?? briefing.keyTakeaways[0] ?? meta.title;
  const topTerm = briefing.keyTerms[0];
  const primarySkill = meta.skillTags[0] ?? "reading";

  const q1: VaultMicroDrillQuestion = {
    id: `${meta.id}-drill-1`,
    prompt: `Which section opens the main concept in "${meta.title}"?`,
    options: [
      firstHeading,
      "Unrelated appendix metrics",
      "Archived bibliography index",
    ],
    correctIndex: 0,
    explanation: `Section 1 introduces "${firstHeading}" at ${meta.level}.`,
  };

  const q2: VaultMicroDrillQuestion = topTerm
    ? {
        id: `${meta.id}-drill-2`,
        prompt: `Which sentence matches the key term "${topTerm.term}" from this reading?`,
        options: [
          topTerm.contextSentence,
          "A random weather broadcast unrelated to the topic.",
          "An empty placeholder row without target vocabulary.",
        ],
        correctIndex: 0,
        explanation: `Appears directly in context: ${topTerm.contextSentence}`,
      }
    : {
        id: `${meta.id}-drill-2`,
        prompt: `Which focus takeaway or section belongs to this resource?`,
        options: [
          secondHeading,
          "Quantum compiler register allocation",
          "Legacy unindexed archive",
        ],
        correctIndex: 0,
        explanation: `Covered inside "${secondHeading}".`,
      };

  const q3: VaultMicroDrillQuestion = {
    id: `${meta.id}-drill-3`,
    prompt: `What is the target level and core skill focus of "${meta.title}"?`,
    options: [
      `${meta.level} · ${primarySkill}`,
      "Expert Research Only · physics",
      "Unclassified · random",
    ],
    correctIndex: 0,
    explanation: `Calibrated for ${meta.level} learners practicing ${primarySkill}.`,
  };

  return [q1, q2, q3];
}

const PACK_ORDER_WEIGHT: Record<string, number> = {
  "A1-A2": 1,
  "HSK1-3": 1,
  "B1-B2": 2,
  "HSK4-6": 2,
  "C1-C2": 3,
  "HSK7-9": 3,
  "VSTEP1-6": 2,
};

const CATEGORY_LABEL_EN: Record<VaultResource["category"], string> = {
  "core-communication": "Core Communication Path",
  "business-finance-law": "Workplace & Business Briefings",
  "tech-ai-semiconductor": "Tech & AI Literacy Pack",
  "quantum-deep-science": "Science Explorer Pack",
  "idioms-hanviet-culture": "Idioms & Culture Track",
  "exam-testbank": "Exam Prep Circuit",
};

/** Group standalone Vault resources into structured Guided Reading Packs without altering raw vault files. */
export function groupVaultReadingPacks(
  items: readonly VaultResource[],
  maxPacks = 6,
): VaultReadingPack[] {
  const buckets = new Map<string, VaultResource[]>();
  for (const item of items) {
    const key = `${item.language}::${item.category}::${item.level}`;
    const list = buckets.get(key);
    if (list) list.push(item);
    else buckets.set(key, [item]);
  }

  const packs: VaultReadingPack[] = [];
  for (const [key, group] of buckets.entries()) {
    if (group.length === 0) continue;
    const sorted = [...group].sort((a, b) => {
      const mDiff = estimateVaultReadMinutes(a) - estimateVaultReadMinutes(b);
      if (mDiff !== 0) return mDiff;
      return (PACK_ORDER_WEIGHT[a.level] ?? 9) - (PACK_ORDER_WEIGHT[b.level] ?? 9);
    });
    const picked = sorted.slice(0, 5);
    const head = picked[0]!;
    const totalMinutes = picked.reduce(
      (sum, doc) => sum + estimateVaultReadMinutes(doc),
      0,
    );
    packs.push({
      id: `pack-${key.replace(/[^a-z0-9-]+/gi, "-").toLowerCase()}`,
      title: `${CATEGORY_LABEL_EN[head.category] ?? head.category} · ${head.level}`,
      language: head.language,
      levelBand: head.level,
      category: head.category,
      totalMinutes,
      itemCount: picked.length,
      items: picked,
    });
  }

  packs.sort(
    (a, b) =>
      b.itemCount - a.itemCount ||
      (PACK_ORDER_WEIGHT[a.levelBand] ?? 9) - (PACK_ORDER_WEIGHT[b.levelBand] ?? 9) ||
      a.totalMinutes - b.totalMinutes,
  );
  return packs.slice(0, maxPacks);
}
