import { readFile, rename, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { FastifyInstance } from "fastify";
import { objectSchema, principalOf } from "../../packages/runtime/http.js";
import { AppError } from "../../packages/runtime/security.js";
import {
  vaultLanguages,
  vaultLevels,
  vaultCategories,
  vaultSkills,
  vaultQualityTiers,
  vaultFormats,
  type VaultQuery,
  type VaultResource,
  type VaultCategory,
  type VaultLevel,
  type VaultQualityTier,
  type VaultFormat,
  type VaultPage,
  type VaultResourceDetail,
} from "../../packages/contracts/vault.js";
import {
  classifyVaultFormat,
  estimateVaultReadMinutes,
} from "../../packages/contracts/vault-reader.js";
import {
  expandMultilingualQuery,
  fieldHasGroup,
  latinSingularVariants,
  normalizeSearchText,
  scoreMultilingualMatch,
  stripPinyinToken,
  type ExpandedMultilingualQuery,
  type NormalizedGroup,
} from "../../packages/contracts/multilingual-search.js";

const INDEX_CACHE_FORMAT = 3;
const INDEX_CACHE_FILE = ".vault-index-v2.json";

const LANG_BIT = new Map(vaultLanguages.map((v, i) => [v, 1 << i] as const));
const CAT_BIT = new Map(vaultCategories.map((v, i) => [v, 1 << i] as const));
const LEVEL_BIT = new Map(vaultLevels.map((v, i) => [v, 1 << i] as const));
const SKILL_BIT = new Map(vaultSkills.map((v, i) => [v, 1 << i] as const));
const TIER_BIT = new Map(vaultQualityTiers.map((v, i) => [v, 1 << i] as const));
const ACADEMIC_DRAFT_BIT = TIER_BIT.get("ai-academic-draft") ?? 0;

type Catalog = {
  schemaVersion: 1;
  revision: string;
  items: (VaultResource & { searchText: string })[];
};
type CachedSearchResult = {
  indices: Int32Array;
  facets: VaultPage["facets"];
};
type DiskIndexPayload = {
  formatVersion: number;
  catalogSize: number;
  catalogMtimeMs: number;
  schemaVersion: 1;
  revision: string;
  items: VaultResource[];
  normPrimary: string[];
  normSecondary: string[];
  normTags: string[];
  tokenDocs: [string, number[]][];
  cjkCharDocs: [string, number[]][];
  defaultFacets: VaultPage["facets"];
};
type IndexedCatalog = {
  schemaVersion: 1;
  revision: string;
  items: VaultResource[];
  byId: Map<string, VaultResource>;
  normPrimary: string[];
  normSecondary: string[];
  normTags: string[];
  langBits: Uint8Array;
  catBits: Uint16Array;
  levelBits: Uint32Array;
  skillBits: Uint32Array;
  tierBits: Uint8Array;
  kindBits: Uint8Array;
  tokenDocs: Map<string, number[]>;
  cjkCharDocs: Map<string, number[]>;
  vocabKeys: string[];
  groupFieldMaskCache: Map<NormalizedGroup, Uint8Array>;
  searchCache: Map<string, CachedSearchResult>;
  defaultFacets: VaultPage["facets"];
};

function buildFacetBitArrays(items: readonly VaultResource[]) {
  const n = items.length;
  const langBits = new Uint8Array(n);
  const catBits = new Uint16Array(n);
  const levelBits = new Uint32Array(n);
  const skillBits = new Uint32Array(n);
  const tierBits = new Uint8Array(n);
  const kindBits = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const item = items[i]!;
    langBits[i] = LANG_BIT.get(item.language) ?? 0;
    catBits[i] = CAT_BIT.get(item.category) ?? 0;
    let lvMask = 0;
    for (let j = 0; j < item.levels.length; j++) lvMask |= LEVEL_BIT.get(item.levels[j]!) ?? 0;
    levelBits[i] = lvMask;
    let skMask = 0;
    for (let j = 0; j < item.skillTags.length; j++) skMask |= SKILL_BIT.get(item.skillTags[j]!) ?? 0;
    skillBits[i] = skMask;
    tierBits[i] = item.qualityTier ? (TIER_BIT.get(item.qualityTier) ?? 0) : 0;
    kindBits[i] = item.kind === "section" ? 1 : 0;
  }
  return { langBits, catBits, levelBits, skillBits, tierBits, kindBits };
}

function selectionsMask<T extends string>(
  values: readonly T[],
  map: ReadonlyMap<T, number>,
): number {
  let mask = 0;
  for (let i = 0; i < values.length; i++) mask |= map.get(values[i]!) ?? 0;
  return mask;
}

const HAN_CHECK_RE = /[\u3007\u3400-\u9FFF\uF900-\uFAFF\uD840-\uD8BF]/;
const HAN_CHAR_RE = /\p{Script=Han}/u;

function indexFieldTokensAndHanzi(
  text: string,
  docIdx: number,
  tokenDocs: Map<string, number[]>,
  cjkCharDocs: Map<string, number[]>,
) {
  if (!text) return;
  let start = 0;
  const len = text.length;
  while (start < len) {
    while (start < len && text.charCodeAt(start) === 32) start++;
    if (start >= len) break;
    let end = text.indexOf(" ", start);
    if (end === -1) end = len;
    const tok = text.slice(start, end);
    let list = tokenDocs.get(tok);
    if (!list) {
      tokenDocs.set(tok, [docIdx]);
    } else if (list[list.length - 1] !== docIdx) {
      list.push(docIdx);
    }
    start = end + 1;
  }

  if (!HAN_CHECK_RE.test(text)) return;
  for (let i = 0; i < len; i++) {
    const code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < len) {
      const cp = text.codePointAt(i)!;
      i++;
      if (cp >= 0x20000 && cp <= 0x323af) {
        const ch = String.fromCodePoint(cp);
        let list = cjkCharDocs.get(ch);
        if (!list) cjkCharDocs.set(ch, [docIdx]);
        else if (list[list.length - 1] !== docIdx) list.push(docIdx);
      }
      continue;
    }
    if (
      (code >= 0x4e00 && code <= 0x9fff) ||
      (code >= 0x3400 && code <= 0x4dbf) ||
      (code >= 0xf900 && code <= 0xfaff) ||
      code === 0x3007
    ) {
      const ch = text[i]!;
      let list = cjkCharDocs.get(ch);
      if (!list) cjkCharDocs.set(ch, [docIdx]);
      else if (list[list.length - 1] !== docIdx) list.push(docIdx);
    }
  }
}

function intersectSorted(lists: readonly (readonly number[])[]): number[] {
  if (lists.length === 0) return [];
  if (lists.length === 1) return [...lists[0]!];
  const ordered = [...lists].sort((a, b) => a.length - b.length);
  if (ordered[0]!.length === 0) return [];
  let acc: readonly number[] = ordered[0]!;
  for (let k = 1; k < ordered.length; k++) {
    const next = ordered[k]!;
    const merged: number[] = [];
    let i = 0;
    let j = 0;
    while (i < acc.length && j < next.length) {
      const aVal = acc[i]!;
      const bVal = next[j]!;
      if (aVal === bVal) {
        merged.push(aVal);
        i++;
        j++;
      } else if (aVal < bVal) {
        i++;
      } else {
        j++;
      }
    }
    if (merged.length === 0) return [];
    acc = merged;
  }
  return acc as number[];
}

function markPostingList(
  mask: Uint8Array,
  list: readonly number[] | Int32Array | undefined,
) {
  if (!list) return;
  for (let i = 0; i < list.length; i++) {
    mask[list[i]!] = 1;
  }
}

function extractHanChars(term: string): string[] {
  const seen = new Set<string>();
  for (const ch of term) {
    if (HAN_CHAR_RE.test(ch)) seen.add(ch);
  }
  return [...seen];
}

function getGroupFieldMask(
  data: IndexedCatalog,
  group: NormalizedGroup,
): Uint8Array {
  const cached = data.groupFieldMaskCache.get(group);
  if (cached) return cached;

  const n = data.items.length;
  const candMask = new Uint8Array(n);
  const longPrefixes: string[] = [];

  for (const term of group.singleLatinSet) {
    markPostingList(candMask, data.tokenDocs.get(term));
    if (term.length >= 5) longPrefixes.push(term);
  }

  if (longPrefixes.length > 0) {
    for (let i = 0; i < data.vocabKeys.length; i++) {
      const key = data.vocabKeys[i]!;
      for (let j = 0; j < longPrefixes.length; j++) {
        if (key.startsWith(longPrefixes[j]!)) {
          markPostingList(candMask, data.tokenDocs.get(key));
          break;
        }
      }
    }
  }

  for (const phrase of group.multiWordLatin) {
    const words = phrase.split(" ").filter(Boolean);
    if (words.length > 0) {
      const lists = words.map((w) => data.tokenDocs.get(w) ?? []);
      markPostingList(candMask, intersectSorted(lists));
    }
  }

  for (const cjk of group.cjkTerms) {
    const hanChars = extractHanChars(cjk);
    if (hanChars.length > 0) {
      const lists = hanChars.map((ch) => data.cjkCharDocs.get(ch) ?? []);
      markPostingList(candMask, intersectSorted(lists));
    }
  }

  const fieldMask = new Uint8Array(n);
  for (let idx = 0; idx < n; idx++) {
    if (candMask[idx] !== 1) continue;
    const pNorm = data.normPrimary[idx]!;
    const tNorm = data.normTags[idx]!;
    const sNorm = data.normSecondary[idx]!;
    let bits = 0;
    if (pNorm && fieldHasGroup(pNorm, ` ${pNorm} `, group)) bits |= 1;
    if (tNorm && fieldHasGroup(tNorm, ` ${tNorm} `, group)) bits |= 2;
    if (sNorm && fieldHasGroup(sNorm, ` ${sNorm} `, group)) bits |= 4;
    fieldMask[idx] = bits;
  }
  data.groupFieldMaskCache.set(group, fieldMask);
  return fieldMask;
}

function buildCandidateMasks(
  data: IndexedCatalog,
  expanded: ExpandedMultilingualQuery,
): {
  unionMask: Uint8Array;
  strictSuperMask: Uint8Array;
  groupMasks: Uint8Array[];
} {
  const n = data.items.length;
  const tokLen = expanded.literalTokens.length;
  const tokMasks: Uint8Array[] = Array.from(
    { length: tokLen },
    () => new Uint8Array(n),
  );
  const subTargets: { tok: string; tokIdx: number }[] = [];
  const prefixTargets: { v: string; tokIdx: number }[] = [];

  for (let t = 0; t < tokLen; t++) {
    const tok = expanded.literalTokens[t]!;
    const tm = tokMasks[t]!;
    if (HAN_CHAR_RE.test(tok)) {
      const hanChars = extractHanChars(tok);
      if (hanChars.length > 0) {
        const lists = hanChars.map((ch) => data.cjkCharDocs.get(ch) ?? []);
        markPostingList(tm, intersectSorted(lists));
      }
      continue;
    }

    markPostingList(tm, data.tokenDocs.get(tok));
    const stripped = stripPinyinToken(tok);
    if (stripped !== tok) {
      markPostingList(tm, data.tokenDocs.get(stripped));
    }
    const singulars = latinSingularVariants(tok);
    for (let i = 0; i < singulars.length; i++) {
      const v = singulars[i]!;
      markPostingList(tm, data.tokenDocs.get(v));
      if (tok.length >= 3 && v.length >= 3) {
        prefixTargets.push({ v, tokIdx: t });
      }
    }
    if (tok.length >= 3) {
      subTargets.push({ tok, tokIdx: t });
    }
  }

  if (subTargets.length > 0 || prefixTargets.length > 0) {
    for (let i = 0; i < data.vocabKeys.length; i++) {
      const key = data.vocabKeys[i]!;
      let list: number[] | undefined;
      for (let j = 0; j < subTargets.length; j++) {
        const target = subTargets[j]!;
        if (key.includes(target.tok)) {
          list ??= data.tokenDocs.get(key);
          markPostingList(tokMasks[target.tokIdx]!, list);
        }
      }
      for (let j = 0; j < prefixTargets.length; j++) {
        const target = prefixTargets[j]!;
        if (key.startsWith(target.v)) {
          list ??= data.tokenDocs.get(key);
          markPostingList(tokMasks[target.tokIdx]!, list);
        }
      }
    }
  }

  const groupMasks = expanded.matchedGroups.map((g) => getGroupFieldMask(data, g));
  const grpLen = groupMasks.length;
  const unionMask = new Uint8Array(n);
  const strictSuperMask = new Uint8Array(n);

  for (let idx = 0; idx < n; idx++) {
    let anyHit = false;
    let allTokens = tokLen > 0;
    for (let t = 0; t < tokLen; t++) {
      if (tokMasks[t]![idx] === 1) anyHit = true;
      else allTokens = false;
    }
    let allGroups = grpLen > 0;
    for (let g = 0; g < grpLen; g++) {
      if (groupMasks[g]![idx] !== 0) anyHit = true;
      else allGroups = false;
    }
    if (anyHit) {
      unionMask[idx] = 1;
      if (allTokens || allGroups) strictSuperMask[idx] = 1;
    }
  }

  return { unionMask, strictSuperMask, groupMasks };
}

const ANSWER_KEY_HEADING =
  /^(?:(?:section|part|phần)\s*5\b|(?:fifth\s+part|第五部分)\b|(?:\d+[.):]\s*)?(?:(?:section|part|phần)\s*\d*\s*[:\-–.]?\s*)?(?:(?:comprehensive|analytical|detailed)\s+)?(?:(?:reading|listening)\s+comprehension\s+)?(?:answer\s*key|answers?\s*(?:&|and)?\s*(?:explanations?|rationales?)|bảng\s*(?:tra\s*cứu\s*)?đáp\s*án|đáp\s*án(?:\s*(?:phân\s*tích|và|giải\s*thích|\())?|giải\s*thích\s*đáp\s*án|câu\s*hỏi\s*\d+\s*:\s*đáp\s*án\s*đúng|bài\s*(?:luận|viết)\s*mẫu|bài\s*mẫu(?:\s*(?:tham\s*khảo|chuẩn))?|(?:benchmark|exemplary|candidate)\s+(?:band\s*\d+\s+)?model\s+(?:essay|defense|answer|solution)|model\s*(?:defense|answer|solution)(?:\s*response)?|sample\s*(?:high-scoring\s*)?(?:answer|response)|band\s*\d+(?:\.\d+)?\s*exemplar\s+response|phân\s*tích\s*chuyên\s*gia\s*\(model\s*answer\)|(?:band\s*\d+\s+)?(?:scoring|assessment)\s*(?:rubric|key)|tiêu\s*chí\s*chấm\s*điểm|rubric|transcript\s*&\s*key)\b|(?:.*?(?:参考答案|标准答案|答案与解析|参考范文|详尽解析答案|\((?:analytical\s+answer\s+key|mcq\s+answer\s+key|model\s+answer|benchmark\s+model\s+essay)[^)]*\))))/i;

const EXAM_ANSWER_KEY_LINE_RE =
  /^[\s>*-]*\*{0,2}(?:correct\s*answer|answer\s*key|answer|ans|solution|key|đáp\s*án(?:\s*đúng)?|lời\s*giải|正确答案|标准答案|答案)\*{0,2}\s*[:：].*$/gimu;

export function sanitizeVaultMarkdown(
  markdown: string,
  category: string,
): string {
  const scrubbedPaths = markdown.replace(
    /[A-Za-z]:\\(?:[^\s`"'<>|)\]]+)/g,
    "[redacted-path]",
  );
  if (category !== "exam-testbank") return scrubbedPaths;

  const lines = scrubbedPaths.split(/\r?\n/);
  const filtered: string[] = [];
  let skipHeadingLevel = 0;
  let inCodeFence = false;
  for (const line of lines) {
    if (/^\s*```/.test(line)) inCodeFence = !inCodeFence;
    if (!inCodeFence) {
      const heading = /^(#{1,6})\s+(.+?)\s*$/.exec(line);
      if (heading) {
        const level = heading[1]!.length;
        const headingText = heading[2]!.replace(/[*_`]/g, "").trim();
        if (skipHeadingLevel > 0 && level <= skipHeadingLevel) {
          skipHeadingLevel = 0;
        }
        if (skipHeadingLevel === 0 && ANSWER_KEY_HEADING.test(headingText)) {
          skipHeadingLevel = level;
          continue;
        }
      }
    }
    if (skipHeadingLevel > 0) continue;
    filtered.push(line);
  }
  return filtered
    .join("\n")
    .replace(EXAM_ANSWER_KEY_LINE_RE, "[Redacted Answer Key]")
    .replace(/\s*[([]\s*(?:ĐÚNG|CORRECT(?:\s+ANSWER)?)\s*[)\]]/gi, "")
    .trim();
}
const invalid = () =>
  new AppError(400, "INVALID_INPUT", "Bộ lọc kho học liệu không hợp lệ.");
const unavailable = () =>
  new AppError(503, "VAULT_UNAVAILABLE", "Kho học liệu chưa sẵn sàng.");
const missing = () =>
  new AppError(404, "VAULT_RESOURCE_NOT_FOUND", "Không tìm thấy học liệu.");
function bounded(value: number | undefined, fallback: number, max: number) {
  const result = value ?? fallback;
  if (!Number.isSafeInteger(result) || result < 1 || result > max)
    throw invalid();
  return result;
}
function selections<T extends string>(
  value: T[] | undefined,
  allowed: readonly T[],
): T[] {
  if (value === undefined) return [];
  if (
    !Array.isArray(value) ||
    value.length > allowed.length ||
    value.some((item) => !allowed.includes(item))
  )
    throw invalid();
  return [...new Set(value)];
}
const EXCLUDED_VAULT_FILE_RE =
  /(?:^|\/)(?:content-research-progress\.md|[^/]*progress[^/]*\.md|readme[^/]*\.md|_meta[^/]*\.md|bookshelf_map\.md|00[-_]index\.md|human_spotcheck\.md|progress_all\.txt)$/iu;
const EXCLUDED_VAULT_PATH_RE = new RegExp(
  "(?:^|/)(?:01_raw_mirror|02_bookshelf|_control|_logs)/",
  "iu",
);
const INTERNAL_TRACKER_RE =
  /(?:PERPETUAL\s+GOAL\s+ACTIVE|Chế\s*độ\s*vận\s*hành:\s*\/goal)/iu;

export function isExcludedVaultItem(item: {
  sourcePath: string;
  title: string;
  excerpt: string;
}): boolean {
  const pathNorm = item.sourcePath.replaceAll("\\", "/").trim();
  if (EXCLUDED_VAULT_FILE_RE.test(pathNorm)) return true;
  if (EXCLUDED_VAULT_PATH_RE.test(pathNorm)) return true;
  if (
    INTERNAL_TRACKER_RE.test(item.title) ||
    INTERNAL_TRACKER_RE.test(item.excerpt)
  )
    return true;
  return false;
}

export function sanitizeVaultExcerpt(raw: string, category?: string): string {
  if (!raw) return "";
  let text =
    category === "exam-testbank"
      ? raw
          .replace(EXAM_ANSWER_KEY_LINE_RE, "[Redacted Answer Key]")
          .replace(/\s*[([]\s*(?:ĐÚNG|CORRECT(?:\s+ANSWER)?)\s*[)\]]/gi, "")
      : raw;
  text = text
    .replace(/[A-Za-z]:\\(?:[^\s`"'<>|)\]]+)/g, "")
    .replace(/TaiLieu\/[^\s|]+/gi, "")
    .replace(/^---\s*/g, "")
    .replace(/\s+---\s+/g, " ")
    .replace(
      /(?:^|\s)[-•*]?\s*THÔNG\s+TIN\s+(?:ĐỊNH\s+DANH\s+VĂN\s+BẢN|CHUYÊN\s+KHẢO|TẬP\s+NGỮ\s+LIỆU)\s*(?:\([^)]*(?:METADATA|VOLUME|CORPUS)[^)]*\))?/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*Bản\s+Quyền\s*&\s*Định\s+Danh\s+Tài\s+Liệu\s*(?:\([^)]*Metadata[^)]*\))?/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*(?:Dải\s+chỉ\s+mục\s+bài\s+học|Unit\s+Index\s+Range|Total\s+Academic\s+(?:Units|Learning\s+Units)\s+in\s+Volume)\s*(?:\([^)]*\))?\s*:\s*(?:UNIT\s*\d+(?:\s+(?:đến|to|-|–)\s+UNIT\s*\d+)?|\d+)?/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*(?:Document\s+ID|Monograph\s+ID|Dossier\s+ID|Corpus\s+Suite\s+ID|Corpus\s+Identifier|Tập\s+phân\s+loại|Tập\s+hồ\s+sơ(?:\s+lưu\s+trữ)?|Lưu\s+trữ|Mã\s+tài\s+liệu|Mã\s+chuyên\s+khảo|Mã\s+tập\s+ngữ\s+liệu|Mã\s+hồ\s+sơ(?:\s+lưu\s+trữ)?)\s*(?:\([^)]*\))?\s*:[ \t]*(?:(?:Dossier\s*\d+|Cycle\s*\d+|\d+\s*\/\s*\d+|(?!(?:Dải|Unit|Lĩnh|Subject|Chủ|Phân|Chuyên|Tiêu|Cấp|Hậu|Trilingual|Nhãn|Ghi|Số|Chu|Mã|Tập|Dossier\s+(?:ID|Number|Sequence)|Document\s+ID|Corpus\s+(?:Suite|Identifier)|PROVENANCE|Total\s+Academic)\b)[A-Za-z0-9._/-]+)(?:\s+of\s+\d+\s*(?:\([^)]*\))?)?)?/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*(?:Dossier\s+Number|Dossier\s+Sequence(?:\s+Number)?|Số\s+thứ\s+tự\s+(?:dossier|hồ\s+sơ))\s*(?:\([^)]*\))?\s*:\s*\d+(?:\s*\/\s*\d+)?/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*(?:Chu\s+kỳ\s+(?:nghiên\s+cứu|sản\s+xuất|thực\s+thi)|Cycle\s+Milestone)\s*(?:\([^)]*\))?\s*:\s*(?:Cycle\s*)?\d+\b/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*(?:Nhãn\s+xuất\s+xứ(?:\s+bắt\s+buộc)?|Ghi\s+chú\s+nguồn\s+gốc\s+xuất\s+xứ|Provenance)\s*(?:\([^)]*\))?\s*:\s*/gi,
      " ",
    )
    .replace(/>\s*\[!IMPORTANT\]\s*(?:>\s*)?/gi, " ")
    .replace(/PROVENANCE\s+NOTICE\s*:\s*AI-SYNTHESIZED(?:\s*\/\s*DO\s+AI\s+TẠO)?/gi, " ")
    .replace(/\[(?:▶\s*)?PERPETUAL\s+GOAL[^\]]*\]/gi, "")
    .replace(/\[PROVENANCE:[^\]]*\]/gi, "");
  // Strip Markdown pipe table header separators and pipes
  text = text
    .replace(/\|(?:\s*:?-{2,}:?\s*\|)+/g, " ")
    .replace(/\|+/g, " ")
    .replace(/(?:^|\s)[-*]\s+(?=[A-ZÀ-Ỹa-zà-ỹ0-9])/g, " ");
  // Strip raw LaTeX/TeX delimiters and commands, while formatting simple chemical/math sub/superscripts
  text = text
    .replace(/\$\$([^$]+)\$\$/g, "$1")
    .replace(/\$([^$\n]+)\$/g, "$1")
    .replace(/\\(?:text|mathrm|mathbf|mathit|mathcal|operatorname)\{([^}]*)\}/g, "$1")
    .replace(/\bext\{([^}]*)\}/g, "$1")
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, "$1/$2")
    .replace(
      /([A-Za-z])_\{?([0-9]+)\}?/g,
      (_, base: string, digits: string) =>
        `${base}${digits.replace(/[0-9]/g, (d) => SUBSCRIPT_DIGITS[d] ?? d)}`,
    )
    .replace(
      /([A-Za-z0-9])\^\{?([0-9]+)\}?/g,
      (_, base: string, digits: string) =>
        `${base}${digits.replace(/[0-9]/g, (d) => SUPERSCRIPT_DIGITS[d] ?? d)}`,
    )
    .replace(/[_^]\{([^}]*)\}/g, "$1")
    .replace(/\\approx\b/g, "≈")
    .replace(/\\([A-Za-z]+)/g, "$1")
    .replace(/\bapprox\b/g, "≈")
    .replace(/[{}]/g, "");
  const normalized = text.replace(/\s+/g, " ");
  const hadTrailingHyphen = /\p{L}-\s*$/u.test(normalized);
  const cleaned = normalized
    .replace(/^[\s\-–—/|]+|[\s\-–—/|]+$/g, "")
    .trim();
  if (hadTrailingHyphen && cleaned.length >= 16 && !/[.…]$/.test(cleaned)) {
    return `${cleaned}…`;
  }
  return cleaned;
}

const QUANTUM_SCIENCE_RE =
  /quantum|luong tu|cosmo|astro|space|universe|vu tru|biomed|y sinh|energy|nang luong|paleo|paleoclimat|climate|holocene|pleistocene|quaternary|glaci|8\.2-?ka|agassiz|oceanograph|atmospher|teleconnection|meltwater|neolithic|anatolia|ecolog|geoarchaeolog|homo|archae|isotope|tectonic|sediment|qubit|topolog|superconduc|photonic|plasmon|graphene|perovskite|spintronic|neuromorphic|spin|dna|crispr|oncology|cardio|virolog|immunolog|geolog|physics|vat ly|dirac|semimetal|chiral|cdw|tas2|charge density|mott|hydrodynamic|fermion|kinetics|dong hoc|aerodynamic|aviation|aerospace|condensed matter|battery|lithium|photovoltaic|propulsion|orbital|satellite/;
const TECH_SEMI_RE =
  /semiconductor|ban dan|llm|neural|artificial|robot|cyber|transistor|lithography|materials corpus|software|cryptograph|compiler|distributed|kubernetes|silicon|wafer|asic|fpga|gpu|tensor/;
const BUS_LAW_RE =
  /\b(?:business|finance|law|logistics|trade)\b|kinh te|tai chinh|luat|supply.chain|doanh nghiep|thuong mai|macroeconom|monetary|central bank|fiscal|antitrust|arbitration|treaty|jurisdiction|bankruptcy|derivatives|valuation|tariff|maritime/;
const EXAM_BANK_RE = /\b(?:exam|testbank|ielts|cpe|vstep)\b|de thi|viva voce/;
const ADVANCED_LEVEL_RE =
  /viva voce|chuyen gia|expert|theoretical|monograph|luan an|nguyen ly|dong hoc|kinetics|dirac|semimetal|quantum|chiral|holocene|paleoclimat|oceanograph|neolithic|advanced|chuyen sau|hoc thuat/;
const BEGINNER_LEVEL_RE =
  /\b(?:a1|a2|beginner|basics|greetings|foundation)\b|so cap|nhap mon|co ban|chao hoi|hang ngay|nen tang/;

const SUBSCRIPT_DIGITS: Record<string, string> = {
  "0": "₀",
  "1": "₁",
  "2": "₂",
  "3": "₃",
  "4": "₄",
  "5": "₅",
  "6": "₆",
  "7": "₇",
  "8": "₈",
  "9": "₉",
};

const SUPERSCRIPT_DIGITS: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
};

function resolveRegexCategory(
  item: VaultResource,
  normTopic: string,
): VaultCategory {
  if (
    item.category === "exam-testbank" ||
    /^testbank-/i.test(item.sourcePath.replaceAll("\\", "/").split("/").pop() ?? "")
  ) {
    return "exam-testbank";
  }
  if (/dirac|semimetal/i.test(normTopic)) {
    return "quantum-deep-science";
  }
  if (item.category !== "core-communication") return item.category;
  if (QUANTUM_SCIENCE_RE.test(normTopic)) return "quantum-deep-science";
  if (TECH_SEMI_RE.test(normTopic)) return "tech-ai-semiconductor";
  if (BUS_LAW_RE.test(normTopic)) return "business-finance-law";
  if (EXAM_BANK_RE.test(normTopic)) return "exam-testbank";
  return item.category;
}

function categoryPriority(cat: VaultCategory): number {
  switch (cat) {
    case "quantum-deep-science":
    case "tech-ai-semiconductor":
    case "business-finance-law":
    case "exam-testbank":
      return 2;
    case "idioms-hanviet-culture":
      return 1;
    default:
      return 0;
  }
}

function inferQualityTier(
  item: VaultResource,
  category: VaultCategory,
): VaultQualityTier {
  if (item.qualityTier && vaultQualityTiers.includes(item.qualityTier)) {
    return item.qualityTier;
  }
  if (
    item.sourcePath.startsWith("graded-readers/") ||
    item.sourcePath.includes("/graded-readers/")
  ) {
    return "graded-core";
  }
  if (category === "exam-testbank" || /^testbank-/i.test(item.sourcePath)) {
    return "exam-source";
  }
  return "ai-academic-draft";
}

function estimateReadingMinutes(
  item: VaultResource,
  qualityTier: VaultQualityTier,
): number {
  if (
    typeof item.readingMinutes === "number" &&
    Number.isFinite(item.readingMinutes) &&
    item.readingMinutes >= 1
  ) {
    return Math.round(item.readingMinutes);
  }
  const lineSpan = Math.max(1, item.endLine - item.startLine + 1);
  if (qualityTier === "graded-core") {
    return Math.max(4, Math.min(12, Math.round(lineSpan / 10)));
  }
  return Math.max(3, Math.min(25, Math.round(lineSpan / 18)));
}

function normalizeVaultCatalogItem(
  item: VaultResource,
  normTopic: string,
  resolvedCat: VaultCategory,
  siblingCategory?: VaultCategory,
  siblingAdvanced = false,
): VaultResource {
  let category: VaultCategory = resolvedCat;
  if (category === "core-communication" && siblingCategory) {
    category = siblingCategory;
  }

  let level: VaultLevel = item.level;
  let levels: VaultLevel[] = item.levels;
  if (item.inferredLevel) {
    const advancedDomains =
      category === "quantum-deep-science" ||
      category === "tech-ai-semiconductor" ||
      category === "business-finance-law" ||
      category === "exam-testbank";
    if (advancedDomains || siblingAdvanced || ADVANCED_LEVEL_RE.test(normTopic)) {
      const adv: VaultLevel =
        item.language === "zh"
          ? "HSK7-9"
          : item.language === "vi"
            ? "VSTEP1-6"
            : "C1-C2";
      level = adv;
      levels = [adv];
    } else if (!BEGINNER_LEVEL_RE.test(normTopic)) {
      const mid: VaultLevel =
        item.language === "zh"
          ? "HSK4-6"
          : item.language === "vi"
            ? "VSTEP1-6"
            : "B1-B2";
      level = mid;
      levels = [mid];
    }
  }

  const qualityTier = inferQualityTier(item, category);
  const readingMinutes = estimateReadingMinutes(item, qualityTier);
  const excerpt = sanitizeVaultExcerpt(item.excerpt, category);

  return { ...item, excerpt, category, level, levels, qualityTier, readingMinutes };
}

function publicResource(item: VaultResource): VaultResource {
  return item;
}

function computeVaultFacetsFromBits(
  langBits: Uint8Array,
  catBits: Uint16Array,
  levelBits: Uint32Array,
  skillBits: Uint32Array,
  indices?: Int32Array,
): VaultPage["facets"] {
  const nLang = vaultLanguages.length;
  const nCat = vaultCategories.length;
  const nLvl = vaultLevels.length;
  const nSkl = vaultSkills.length;
  const langCounts = new Uint32Array(nLang);
  const catCounts = new Uint32Array(nCat);
  const lvlCounts = new Uint32Array(nLvl);
  const sklCounts = new Uint32Array(nSkl);
  const count = indices ? indices.length : langBits.length;
  for (let k = 0; k < count; k++) {
    const idx = indices ? indices[k]! : k;
    const lb = langBits[idx]!;
    for (let b = 0; b < nLang; b++) if (lb & (1 << b)) langCounts[b] = langCounts[b]! + 1;
    const cb = catBits[idx]!;
    for (let b = 0; b < nCat; b++) if (cb & (1 << b)) catCounts[b] = catCounts[b]! + 1;
    const lvb = levelBits[idx]!;
    for (let b = 0; b < nLvl; b++) if (lvb & (1 << b)) lvlCounts[b] = lvlCounts[b]! + 1;
    const skb = skillBits[idx]!;
    for (let b = 0; b < nSkl; b++) if (skb & (1 << b)) sklCounts[b] = sklCounts[b]! + 1;
  }
  return {
    languages: vaultLanguages.map((value, i) => ({ value, count: langCounts[i]! })),
    levels: vaultLevels.map((value, i) => ({ value, count: lvlCounts[i]! })),
    categories: vaultCategories.map((value, i) => ({ value, count: catCounts[i]! })),
    skills: vaultSkills.map((value, i) => ({ value, count: sklCounts[i]! })),
  };
}

export function createVaultStore({
  root = fileURLToPath(new URL("../../data/vault/", import.meta.url)),
} = {}) {
  let pending: Promise<IndexedCatalog> | undefined;
  const markdownCache = new Map<string, string>();
  async function catalog() {
    pending ??= (async (): Promise<IndexedCatalog> => {
      const catPath = join(root, "catalog.json");
      const cachePath = join(root, INDEX_CACHE_FILE);
      const useDiskCache = process.env.POLYGLOT_VAULT_INDEX_CACHE !== "0";
      const catStat = await stat(catPath);
      const catalogMtimeMs = Math.trunc(catStat.mtimeMs);

      if (useDiskCache) {
        try {
          const cachedRaw = await readFile(cachePath, "utf8");
          const cached = JSON.parse(cachedRaw) as Partial<DiskIndexPayload>;
          if (
            cached.formatVersion === INDEX_CACHE_FORMAT &&
            cached.catalogSize === catStat.size &&
            cached.catalogMtimeMs === catalogMtimeMs &&
            cached.schemaVersion === 1 &&
            typeof cached.revision === "string" &&
            /^[a-f0-9]{64}$/.test(cached.revision) &&
            Array.isArray(cached.items) &&
            Array.isArray(cached.normPrimary) &&
            Array.isArray(cached.normSecondary) &&
            Array.isArray(cached.normTags) &&
            cached.items.length === cached.normPrimary.length &&
            cached.items.length === cached.normSecondary.length &&
            cached.items.length === cached.normTags.length &&
            Array.isArray(cached.tokenDocs) &&
            Array.isArray(cached.cjkCharDocs) &&
            cached.defaultFacets
          ) {
            const byId = new Map<string, VaultResource>();
            for (let i = 0; i < cached.items.length; i++) {
              const it = cached.items[i]!;
              byId.set(it.id, it);
            }
            const tokenDocs = new Map<string, number[]>(cached.tokenDocs);
            const cjkCharDocs = new Map<string, number[]>(cached.cjkCharDocs);
            const bits = buildFacetBitArrays(cached.items);
            return {
              schemaVersion: 1,
              revision: cached.revision,
              items: cached.items,
              byId,
              normPrimary: cached.normPrimary,
              normSecondary: cached.normSecondary,
              normTags: cached.normTags,
              ...bits,
              tokenDocs,
              cjkCharDocs,
              vocabKeys: Array.from(tokenDocs.keys()),
              groupFieldMaskCache: new Map<NormalizedGroup, Uint8Array>(),
              searchCache: new Map<string, CachedSearchResult>(),
              defaultFacets: cached.defaultFacets,
            };
          }
        } catch {
          // Cache miss or corrupt cache -> rebuild cleanly from catalog.json
        }
      }

      const text = await readFile(catPath, "utf8");
      const data = JSON.parse(text) as Catalog;
      if (
        data.schemaVersion !== 1 ||
        !/^[a-f0-9]{64}$/.test(data.revision) ||
        !Array.isArray(data.items) ||
        data.items.some(
          (item) =>
            !/^vault-[a-f0-9]{24}$/.test(item.id) ||
            !/^[a-f0-9]{64}$/.test(item.sourceHash) ||
            typeof item.searchText !== "string" ||
            !Array.isArray(item.levels) ||
            !Array.isArray(item.skillTags),
        )
      )
        throw unavailable();

      const items: VaultResource[] = [];
      const byId = new Map<string, VaultResource>();
      const normPrimary: string[] = [];
      const normSecondary: string[] = [];
      const normTags: string[] = [];
      const tokenDocs = new Map<string, number[]>();
      const cjkCharDocs = new Map<string, number[]>();

      const nItems = data.items.length;
      const normTopics = new Array<string | undefined>(nItems);
      const pass1Cats = new Array<VaultCategory | undefined>(nItems);
      const sourceCategory = new Map<string, VaultCategory>();
      const sourceAdvanced = new Set<string>();
      for (let i = 0; i < nItems; i++) {
        const rawItem = data.items[i]!;
        if (isExcludedVaultItem(rawItem)) continue;
        const isDiracSemimetal = /dirac|semimetal/i.test(`${rawItem.sourcePath} ${rawItem.title}`);
        const normTopic =
          rawItem.category === "core-communication" || rawItem.inferredLevel || isDiracSemimetal
            ? normalizeSearchText(`${rawItem.sourcePath} ${rawItem.title}`)
            : "";
        normTopics[i] = normTopic;
        const resolvedCat = resolveRegexCategory(rawItem, normTopic);
        pass1Cats[i] = resolvedCat;
        if (resolvedCat !== "core-communication") {
          const existing = sourceCategory.get(rawItem.sourceId);
          if (!existing || categoryPriority(resolvedCat) > categoryPriority(existing)) {
            sourceCategory.set(rawItem.sourceId, resolvedCat);
          }
        }
        if (!rawItem.inferredLevel && (rawItem.level === "C1-C2" || rawItem.level === "HSK7-9")) {
          sourceAdvanced.add(rawItem.sourceId);
        }
      }

      for (let i = 0; i < nItems; i++) {
        const normTopic = normTopics[i];
        if (normTopic === undefined) continue;
        const rawItem = data.items[i]!;

        const { searchText, ...rawResource } = rawItem;
        const resource = normalizeVaultCatalogItem(
          rawResource,
          normTopic,
          pass1Cats[i]!,
          sourceCategory.get(rawResource.sourceId),
          sourceAdvanced.has(rawResource.sourceId),
        );
        const docIdx = items.length;
        const pNorm = normalizeSearchText(resource.title);
        const sNorm = normalizeSearchText(searchText);
        const langWords =
          resource.language === "en"
            ? ["english"]
            : resource.language === "zh"
              ? ["chinese", "mandarin"]
              : resource.language === "vi"
                ? ["vietnamese"]
                : ["trilingual", "english", "chinese", "vietnamese"];
        const tNorm = [
          resource.language,
          ...langWords,
          resource.category,
          ...resource.levels,
          ...resource.skillTags,
        ]
          .map(normalizeSearchText)
          .filter(Boolean)
          .join(" ");

        items.push(resource);
        byId.set(resource.id, resource);
        normPrimary.push(pNorm);
        normSecondary.push(sNorm);
        normTags.push(tNorm);

        indexFieldTokensAndHanzi(pNorm, docIdx, tokenDocs, cjkCharDocs);
        indexFieldTokensAndHanzi(sNorm, docIdx, tokenDocs, cjkCharDocs);
        indexFieldTokensAndHanzi(tNorm, docIdx, tokenDocs, cjkCharDocs);
      }

      const bits = buildFacetBitArrays(items);
      const defaultFacets = computeVaultFacetsFromBits(
        bits.langBits,
        bits.catBits,
        bits.levelBits,
        bits.skillBits,
      );

      if (useDiskCache && items.length >= 200) {
        const payload: DiskIndexPayload = {
          formatVersion: INDEX_CACHE_FORMAT,
          catalogSize: catStat.size,
          catalogMtimeMs,
          schemaVersion: 1,
          revision: data.revision,
          items,
          normPrimary,
          normSecondary,
          normTags,
          tokenDocs: Array.from(tokenDocs.entries()),
          cjkCharDocs: Array.from(cjkCharDocs.entries()),
          defaultFacets,
        };
        const tmpPath = `${cachePath}.tmp.${process.pid}`;
        try {
          await writeFile(tmpPath, JSON.stringify(payload), "utf8");
          await rename(tmpPath, cachePath);
        } catch {
          // Best-effort cache write; ignore read-only environments
        }
      }

      return {
        schemaVersion: data.schemaVersion,
        revision: data.revision,
        items,
        byId,
        normPrimary,
        normSecondary,
        normTags,
        ...bits,
        tokenDocs,
        cjkCharDocs,
        vocabKeys: Array.from(tokenDocs.keys()),
        groupFieldMaskCache: new Map<NormalizedGroup, Uint8Array>(),
        searchCache: new Map<string, CachedSearchResult>(),
        defaultFacets,
      };
    })().catch(() => {
      pending = undefined;
      throw unavailable();
    });
    return pending;
  }
  return {
    async search(query: VaultQuery = {}): Promise<VaultPage> {
      const page = bounded(query.page, 1, 100000),
        pageSize = bounded(query.pageSize, 20, 100);
      if (
        query.q !== undefined &&
        (typeof query.q !== "string" || query.q.length > 160)
      )
        throw invalid();
      if (
        query.kind !== undefined &&
        !["document", "section"].includes(query.kind)
      )
        throw invalid();
      const languages = selections(query.language, vaultLanguages),
        levels = selections(query.level, vaultLevels);
      const categories = selections(query.category, vaultCategories),
        skills = selections(query.skillTags, vaultSkills);
      const qualityTiers = selections(query.qualityTier, vaultQualityTiers);
      const formats = selections(query.format, vaultFormats);
      const maxReadMinutes =
        typeof query.maxReadMinutes === "number" && Number.isFinite(query.maxReadMinutes)
          ? bounded(query.maxReadMinutes, 120, 120)
          : undefined;
      const includeAcademicDrafts = query.includeAcademicDrafts !== false;
      const rawQ = query.q?.trim() ?? "";
      const data = await catalog();

      const cacheKey = JSON.stringify([
        rawQ,
        languages,
        levels,
        categories,
        skills,
        qualityTiers,
        includeAcademicDrafts,
        query.kind ?? "",
        formats,
        maxReadMinutes ?? null,
      ]);
      let cached = data.searchCache.get(cacheKey);
      if (cached) {
        data.searchCache.delete(cacheKey);
        data.searchCache.set(cacheKey, cached);
      } else {
        const expanded = rawQ ? expandMultilingualQuery(rawQ) : null;
        const langMask = selectionsMask(languages, LANG_BIT);
        const levelMask = selectionsMask(levels, LEVEL_BIT);
        const catMask = selectionsMask(categories, CAT_BIT);
        const skillMask = selectionsMask(skills, SKILL_BIT);
        const tierMask = selectionsMask(qualityTiers, TIER_BIT);
        const disallowAcademic = !includeAcademicDrafts;
        const kindFilter = query.kind === "document" ? 0 : query.kind === "section" ? 1 : -1;
        const formatSet = formats.length ? new Set<VaultFormat>(formats) : null;

        const matchesIdx = (idx: number) =>
          (langMask === 0 || (data.langBits[idx]! & langMask) !== 0) &&
          (levelMask === 0 || (data.levelBits[idx]! & levelMask) !== 0) &&
          (catMask === 0 || (data.catBits[idx]! & catMask) !== 0) &&
          (skillMask === 0 || (data.skillBits[idx]! & skillMask) === skillMask) &&
          (tierMask === 0 || (data.tierBits[idx]! & tierMask) !== 0) &&
          (!disallowAcademic || (data.tierBits[idx]! & ACADEMIC_DRAFT_BIT) === 0) &&
          (kindFilter === -1 || data.kindBits[idx] === kindFilter) &&
          (formatSet === null || formatSet.has(classifyVaultFormat(data.items[idx]!))) &&
          (maxReadMinutes === undefined ||
            estimateVaultReadMinutes(data.items[idx]!) <= maxReadMinutes);

        const isUnfilteredDefault =
          (!expanded || !expanded.normalizedQuery) &&
          langMask === 0 &&
          levelMask === 0 &&
          catMask === 0 &&
          skillMask === 0 &&
          tierMask === 0 &&
          !disallowAcademic &&
          kindFilter === -1 &&
          formatSet === null &&
          maxReadMinutes === undefined;

        let resultIndices: Int32Array;
        const nTotal = data.items.length;
        if (!expanded || !expanded.normalizedQuery) {
          const idxBuf: number[] = [];
          for (let i = 0; i < nTotal; i++) {
            if (matchesIdx(i)) idxBuf.push(i);
          }
          resultIndices = Int32Array.from(idxBuf);
        } else {
          const { unionMask, strictSuperMask, groupMasks } = buildCandidateMasks(
            data,
            expanded,
          );
          const groupBitsBuf = new Array<number>(groupMasks.length);
          const tagsBuf = [""];
          const docBuf = { primary: "", secondary: "", tags: tagsBuf };
          const scoreDoc = (idx: number) => {
            for (let g = 0; g < groupMasks.length; g++) {
              groupBitsBuf[g] = groupMasks[g]![idx]!;
            }
            docBuf.primary = data.normPrimary[idx]!;
            docBuf.secondary = data.normSecondary[idx]!;
            tagsBuf[0] = data.normTags[idx]!;
            return scoreMultilingualMatch(expanded, docBuf, true, groupBitsBuf);
          };

          const strictHits: { idx: number; score: number }[] = [];
          const fallbackScored: { idx: number; score: number }[] = [];

          for (let idx = 0; idx < nTotal; idx++) {
            if (strictSuperMask[idx] !== 1 || !matchesIdx(idx)) continue;
            const m = scoreDoc(idx);
            if (m.score > 0) {
              if (m.strictMatch) strictHits.push({ idx, score: m.score });
              else fallbackScored.push({ idx, score: m.score });
            }
          }

          if (strictHits.length === 0) {
            for (let idx = 0; idx < nTotal; idx++) {
              if (unionMask[idx] !== 1 || strictSuperMask[idx] === 1 || !matchesIdx(idx)) continue;
              const m = scoreDoc(idx);
              if (m.score > 0) fallbackScored.push({ idx, score: m.score });
            }
          }

          const pool = strictHits.length > 0 ? strictHits : fallbackScored;
          pool.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx));
          resultIndices = new Int32Array(pool.length);
          for (let i = 0; i < pool.length; i++) resultIndices[i] = pool[i]!.idx;
        }

        const facets = isUnfilteredDefault
          ? data.defaultFacets
          : computeVaultFacetsFromBits(
              data.langBits,
              data.catBits,
              data.levelBits,
              data.skillBits,
              resultIndices,
            );
        cached = { indices: resultIndices, facets };
        if (data.searchCache.size >= 256) {
          const oldest = data.searchCache.keys().next().value;
          if (oldest !== undefined) data.searchCache.delete(oldest);
        }
        data.searchCache.set(cacheKey, cached);
      }

      const start = (page - 1) * pageSize;
      const end = Math.min(start + pageSize, cached.indices.length);
      const pageItems: VaultResource[] = [];
      for (let i = start; i < end; i++) {
        pageItems.push(publicResource(data.items[cached.indices[i]!]!));
      }
      return {
        revision: data.revision,
        items: pageItems,
        total: cached.indices.length,
        page,
        pageSize,
        pageCount: Math.ceil(cached.indices.length / pageSize),
        hasNextPage: page * pageSize < cached.indices.length,
        facets: cached.facets,
      };
    },
    async resource(id: string): Promise<VaultResourceDetail> {
      if (!/^vault-[a-f0-9]{24}$/.test(id)) throw missing();
      const data = await catalog(),
        item = data.byId.get(id);
      if (!item) throw missing();
      const cacheKey = `${id}:${item.sourceHash}:${item.startLine}:${item.endLine}:${item.category}`;
      let sanitized = markdownCache.get(cacheKey);
      if (sanitized !== undefined) {
        markdownCache.delete(cacheKey);
        markdownCache.set(cacheKey, sanitized);
      } else {
        let markdown: string;
        try {
          markdown = (
            await readFile(
              join(root, "documents", `${item.sourceHash}.md`),
              "utf8",
            )
          )
            .split("\n")
            .slice(item.startLine - 1, item.endLine)
            .join("\n")
            .trim();
        } catch {
          throw unavailable();
        }
        sanitized = sanitizeVaultMarkdown(markdown, item.category);
        if (markdownCache.size >= 128) {
          const oldest = markdownCache.keys().next().value;
          if (oldest !== undefined) markdownCache.delete(oldest);
        }
        markdownCache.set(cacheKey, sanitized);
      }
      return {
        ...publicResource(item),
        revision: data.revision,
        markdown: sanitized,
      };
    },
  };
}

type VaultHttpQuery = {
  q?: string;
  language?: string;
  level?: string;
  category?: string;
  skillTags?: string;
  qualityTier?: string;
  format?: string;
  maxReadMinutes?: number;
  includeAcademicDrafts?: boolean | string;
  kind?: "document" | "section";
  page?: number;
  pageSize?: number;
};
export function registerVaultRoutes(
  app: FastifyInstance,
  secret: string,
  store = createVaultStore(),
  options: {
    isSourceLockedForUser?: (userId: string, sourceHash: string) => Promise<boolean>;
    concurrency?: { maxGlobal?: number; maxPerAccount?: number };
  } = {},
) {
  const maxGlobal = Math.max(1, Math.trunc(options.concurrency?.maxGlobal ?? 8));
  const maxPerAccount = Math.max(
    1,
    Math.trunc(options.concurrency?.maxPerAccount ?? 3),
  );
  let activeGlobal = 0;
  const activeByAccount = new Map<string, number>();

  async function withVaultSlot<T>(
    userId: string,
    reply: { header(name: string, value: string): unknown },
    work: () => Promise<T>,
  ): Promise<T> {
    const accountCount = activeByAccount.get(userId) ?? 0;
    if (activeGlobal >= maxGlobal || accountCount >= maxPerAccount) {
      reply.header("retry-after", "1");
      throw new AppError(
        503,
        "SERVICE_OVERLOADED",
        "Hệ thống đang quá tải tạm thời. Vui lòng thử lại sau.",
      );
    }
    activeGlobal++;
    activeByAccount.set(userId, accountCount + 1);
    try {
      return await work();
    } finally {
      activeGlobal--;
      const remaining = (activeByAccount.get(userId) ?? 1) - 1;
      if (remaining > 0) activeByAccount.set(userId, remaining);
      else activeByAccount.delete(userId);
    }
  }

  const filters = { type: "string", maxLength: 200 };
  app.get<{ Querystring: VaultHttpQuery }>(
    "/v1/vault",
    {
      schema: {
        querystring: objectSchema(
          {
            q: { type: "string", maxLength: 160 },
            language: filters,
            level: filters,
            category: filters,
            skillTags: filters,
            qualityTier: filters,
            format: filters,
            maxReadMinutes: { type: "integer", minimum: 1, maximum: 120 },
            includeAcademicDrafts: { type: "boolean" },
            kind: { type: "string", enum: ["document", "section"] },
            page: { type: "integer", minimum: 1, maximum: 100000 },
            pageSize: { type: "integer", minimum: 1, maximum: 100 },
          },
          [],
        ),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      reply.header("cache-control", "private, no-store");
      return withVaultSlot(principal.userId, reply, async () => {
        const {
          language,
          level,
          category,
          skillTags,
          qualityTier,
          format,
          includeAcademicDrafts,
          ...query
        } = request.query;
        const csv = (value?: string) =>
          value === undefined ? undefined : value.split(",");
        return {
          data: await store.search({
            ...query,
            language: csv(language),
            level: csv(level),
            category: csv(category),
            skillTags: csv(skillTags),
            qualityTier: csv(qualityTier),
            format: csv(format),
            ...(includeAcademicDrafts !== undefined
              ? {
                  includeAcademicDrafts:
                    includeAcademicDrafts !== false &&
                    includeAcademicDrafts !== "false",
                }
              : {}),
          } as VaultQuery),
        };
      });
    },
  );
  app.get<{ Params: { id: string } }>(
    "/v1/vault/:id",
    {
      schema: {
        params: objectSchema({
          id: { type: "string", pattern: "^vault-[a-f0-9]{24}$" },
        }),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      reply.header("cache-control", "private, no-store");
      return withVaultSlot(principal.userId, reply, async () => {
        const detail = await store.resource(request.params.id);
        if (
          options.isSourceLockedForUser &&
          (await options.isSourceLockedForUser(principal.userId, detail.sourceHash))
        )
          throw new AppError(
            409,
            "MOCK_ATTEMPT_ACTIVE",
            "Không thể mở tài liệu nguồn khi đang làm bài thi thử tương ứng.",
          );
        return { data: detail };
      });
    },
  );
}
