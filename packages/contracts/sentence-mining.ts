import { sha256HexSync } from "./fsrs-engine.js";

export interface MiningToken {
  surface: string;
  startOffset: number;
  endOffset: number;
  mineable: boolean;
}

export interface MinedCard {
  id: string;
  term: string;
  sentence: string;
  language: "en" | "zh" | "vi";
  sourceTitle: string;
  meaningVi?: string;
  meaningEn?: string;
  createdAt: string;
}

export interface MinedSrsDraft {
  id: string;
  term: string;
  clozePrompt: string;
  answer: string;
  language: "en" | "zh" | "vi";
  sourceTitle: string;
}

const KNOWN_ZH_COMPOUNDS = new Set([
  "微服务", "网关", "高并发", "分布式", "缓存", "延迟", "数据库",
  "信用卡", "借记卡", "手续费", "实时汇率", "多币种", "电子回单", "退换货",
  "图书馆", "校园卡", "选修课", "时间表", "人工智能", "电脑", "学习",
  "语言", "汉语", "英语", "说明", "明白", "明天", "发明", "证明",
  "合同", "汇率", "面试", "复盘", "跨部门", "验收", "流程", "保价",
  "我们", "部署", "独立", "前端", "系统", "架构",
]);

export function sanitizeMinedText(raw: string): string {
  return String(raw ?? "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenizeForMining(text: string, language: "en" | "zh" | "vi"): MiningToken[] {
  const tokens: MiningToken[] = [];
  if (!text) return tokens;

  if (language === "en" || language === "vi") {
    const normalized = text.normalize("NFC");
    const regex = /([\p{L}][\p{L}\p{N}'’-]*)|([^\p{L}]+)/gu;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(normalized)) !== null) {
      const surface = match[0];
      const mineable = Boolean(match[1] && surface.length >= 2);
      tokens.push({
        surface,
        startOffset: match.index,
        endOffset: match.index + surface.length,
        mineable,
      });
    }
    return tokens;
  }

  // Chinese segmentation: longest greedy match against curated compounds (len 4..2) with 1-Hanzi fallback
  let idx = 0;
  while (idx < text.length) {
    const ch = text[idx]!;
    if (/\p{Script=Han}/u.test(ch)) {
      let matched = ch;
      for (const size of [4, 3, 2]) {
        const candidate = text.slice(idx, idx + size);
        if (candidate.length === size && KNOWN_ZH_COMPOUNDS.has(candidate)) {
          matched = candidate;
          break;
        }
      }
      tokens.push({
        surface: matched,
        startOffset: idx,
        endOffset: idx + matched.length,
        mineable: true,
      });
      idx += matched.length;
    } else {
      let end = idx + 1;
      while (end < text.length && !/\p{Script=Han}/u.test(text[end]!)) {
        end += 1;
      }
      tokens.push({
        surface: text.slice(idx, end),
        startOffset: idx,
        endOffset: end,
        mineable: false,
      });
      idx = end;
    }
  }
  return tokens;
}

export function extractContextSentence(fullText: string, offset: number, maxLen = 220): string {
  if (!fullText) return "";
  const safeOffset = Math.max(0, Math.min(fullText.length - 1, offset));
  const boundaryRe = /[.!?。！？\n]/;

  let start = safeOffset;
  while (start > 0 && !boundaryRe.test(fullText[start - 1]!)) {
    start -= 1;
  }
  let end = safeOffset;
  while (end < fullText.length && !boundaryRe.test(fullText[end]!)) {
    end += 1;
  }
  if (end < fullText.length && /[.!?。！？]/.test(fullText[end]!)) {
    end += 1;
  }

  const clean = sanitizeMinedText(fullText.slice(start, end));
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
}

export function createMinedCard(input: {
  term: string;
  sentence: string;
  language: "en" | "zh" | "vi";
  sourceTitle: string;
  meaningVi?: string;
  meaningEn?: string;
  now?: Date;
}): MinedCard {
  const term = sanitizeMinedText(input.term).slice(0, 80);
  const sentence = sanitizeMinedText(input.sentence).slice(0, 260);
  const sourceTitle = sanitizeMinedText(input.sourceTitle).slice(0, 120);
  const normalizedKey = `${input.language}\n${term.toLowerCase()}\n${sentence.toLowerCase()}`;
  const id = sha256HexSync(normalizedKey);
  return {
    id,
    term,
    sentence,
    language: input.language,
    sourceTitle,
    ...(input.meaningVi ? { meaningVi: sanitizeMinedText(input.meaningVi) } : {}),
    ...(input.meaningEn ? { meaningEn: sanitizeMinedText(input.meaningEn) } : {}),
    createdAt: (input.now ?? new Date()).toISOString(),
  };
}

export function upsertMinedCard(queue: readonly MinedCard[], card: MinedCard): MinedCard[] {
  if (queue.some((c) => c.id === card.id)) {
    return [...queue];
  }
  return [card, ...queue].slice(0, 200);
}

export function removeMinedCard(queue: readonly MinedCard[], id: string): MinedCard[] {
  return queue.filter((c) => c.id !== id);
}

export function exportMinedCardsAsSrsDrafts(queue: readonly MinedCard[]): MinedSrsDraft[] {
  return queue.map((card) => {
    const escaped = card.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const clozePrompt = escaped
      ? card.sentence.replace(new RegExp(escaped, "i"), "_____")
      : card.sentence;
    return {
      id: card.id,
      term: card.term,
      clozePrompt: clozePrompt === card.sentence ? `${card.sentence} (_____)` : clozePrompt,
      answer: card.term,
      language: card.language,
      sourceTitle: card.sourceTitle,
    };
  });
}
