import {
  vaultLanguages,
  vaultLevels,
  vaultCategories,
  vaultSkills,
  vaultQualityTiers,
  type VaultCategory,
  type VaultFormat,
  type VaultLevel,
  type VaultPage,
  type VaultQualityTier,
  type VaultResource,
} from "../../../packages/contracts/vault.js";
import {
  classifyVaultFormat,
  estimateVaultReadMinutes,
} from "../../../packages/contracts/vault-reader.js";
import {
  expandMultilingualQuery,
  latinSingularVariants,
  normalizeSearchText,
  stripPinyinToken,
  type ExpandedMultilingualQuery,
  type NormalizedGroup,
} from "../../../packages/contracts/multilingual-search.js";

const PACKED_SCORE_OFFSET = 1_000_000_000;
const PACKED_IDX_STRIDE = 1_048_576;

const LANG_BIT = new Map(vaultLanguages.map((v, i) => [v, 1 << i] as const));
const CAT_BIT = new Map(vaultCategories.map((v, i) => [v, 1 << i] as const));
const LEVEL_BIT = new Map(vaultLevels.map((v, i) => [v, 1 << i] as const));
const SKILL_BIT = new Map(vaultSkills.map((v, i) => [v, 1 << i] as const));
const TIER_BIT = new Map(vaultQualityTiers.map((v, i) => [v, 1 << i] as const));
const ACADEMIC_DRAFT_BIT = TIER_BIT.get("ai-academic-draft") ?? 0;

const HAN_CHECK_RE = /[\u3007\u3400-\u9FFF\uF900-\uFAFF\uD840-\uD8BF]/;
const HAN_CHAR_RE = /\p{Script=Han}/u;

const LANG_WORDS_MAP: Record<VaultResource["language"], readonly string[]> = {
  en: ["english"],
  zh: ["chinese", "mandarin"],
  vi: ["vietnamese"],
  trilingual: ["trilingual", "english", "chinese", "vietnamese"],
};

export type CachedSearchResult = {
  indices: Int32Array;
  facets: VaultPage["facets"];
};

export type CompiledQueryToken = {
  tok: string;
  isHan: boolean;
  stripped: string | null;
  singulars: string[];
  allowSub: boolean;
};

export type TrigramVocabIndex = {
  idByGram: Map<string, number>;
  offsets: Int32Array;
  pool: Int32Array;
};

export type IndexedCatalog = {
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
  vocabKeys: string[];
  tokenIdByKey: Map<string, number>;
  tokenOffsets: Int32Array;
  tokenPool: Int32Array;
  cjkKeys: string[];
  cjkIdByChar: Map<string, number>;
  cjkOffsets: Int32Array;
  cjkPool: Int32Array;
  trigramIndex: TrigramVocabIndex | null;
  groupFieldMaskCache: Map<NormalizedGroup, Uint8Array>;
  searchCache: Map<string, CachedSearchResult>;
  defaultFacets: VaultPage["facets"];
  scratchStamp: Uint32Array;
  scratchGen: number;
  scratchUnionStamp: Uint32Array;
  scratchUnionGen: number;
  scratchStrictCount: Uint16Array;
  scratchCandList: Int32Array;
  scratchStrictPacked: Float64Array;
  scratchFallbackPacked: Float64Array;
  scratchExactBits: Uint32Array;
  scratchAnyBits: Uint32Array;
  scratchGroupBits: number[];
};

export function buildNormTagsInterned(items: readonly VaultResource[]): string[] {
  const n = items.length;
  const out = new Array<string>(n);
  const intern = new Map<string, string>();
  for (let i = 0; i < n; i++) {
    const r = items[i]!;
    const key = `${r.language}|${r.category}|${r.levels.join(",")}|${r.skillTags.join(",")}`;
    let val = intern.get(key);
    if (val === undefined) {
      val = [
        r.language,
        ...(LANG_WORDS_MAP[r.language] ?? LANG_WORDS_MAP.trilingual),
        r.category,
        ...r.levels,
        ...r.skillTags,
      ]
        .map(normalizeSearchText)
        .filter(Boolean)
        .join(" ");
      intern.set(key, val);
    }
    out[i] = val;
  }
  return out;
}

export function buildFlatPostingsFromMap(
  map: Map<string, number[]>,
  sortKeys: boolean,
): {
  keys: string[];
  idByKey: Map<string, number>;
  offsets: Int32Array;
  pool: Int32Array;
} {
  const keys = Array.from(map.keys());
  if (sortKeys) keys.sort();
  const count = keys.length;
  const idByKey = new Map<string, number>();
  let total = 0;
  for (let i = 0; i < count; i++) {
    const k = keys[i]!;
    idByKey.set(k, i);
    total += map.get(k)!.length;
  }
  const offsets = new Int32Array(count + 1);
  const pool = new Int32Array(total);
  let cursor = 0;
  for (let i = 0; i < count; i++) {
    offsets[i] = cursor;
    const list = map.get(keys[i]!)!;
    for (let j = 0; j < list.length; j++) {
      pool[cursor++] = list[j]!;
    }
  }
  offsets[count] = cursor;
  return { keys, idByKey, offsets, pool };
}

function lowerBoundStrings(arr: readonly string[], target: string): number {
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (arr[mid]! < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function ensureTrigramIndex(data: IndexedCatalog): TrigramVocabIndex {
  if (data.trigramIndex) return data.trigramIndex;
  const gramLists = new Map<string, number[]>();
  const vocab = data.vocabKeys;
  for (let tid = 0; tid < vocab.length; tid++) {
    const key = vocab[tid]!;
    const kLen = key.length;
    if (kLen < 3) continue;
    for (let p = 0; p <= kLen - 3; p++) {
      const gram = key.slice(p, p + 3);
      let list = gramLists.get(gram);
      if (!list) {
        gramLists.set(gram, [tid]);
      } else if (list[list.length - 1] !== tid) {
        list.push(tid);
      }
    }
  }
  const built = buildFlatPostingsFromMap(gramLists, false);
  data.trigramIndex = {
    idByGram: built.idByKey,
    offsets: built.offsets,
    pool: built.pool,
  };
  return data.trigramIndex;
}

function findVocabIdsContaining(data: IndexedCatalog, tok: string): number[] {
  const tri = ensureTrigramIndex(data);
  const tLen = tok.length;
  const spans: { start: number; end: number; len: number }[] = [];
  const seenGrams = new Set<string>();
  for (let p = 0; p <= tLen - 3; p++) {
    const g = tok.slice(p, p + 3);
    if (seenGrams.has(g)) continue;
    seenGrams.add(g);
    const gid = tri.idByGram.get(g);
    if (gid === undefined) return [];
    const start = tri.offsets[gid]!;
    const end = tri.offsets[gid + 1]!;
    spans.push({ start, end, len: end - start });
  }
  if (spans.length === 0) return [];
  spans.sort((a, b) => a.len - b.len);
  const first = spans[0]!;
  let acc = new Array<number>(first.len);
  for (let i = 0; i < first.len; i++) acc[i] = tri.pool[first.start + i]!;

  const maxIntersect = Math.min(spans.length, 6);
  for (let s = 1; s < maxIntersect && acc.length > 0; s++) {
    const sp = spans[s]!;
    const next: number[] = [];
    let i = 0;
    let j = sp.start;
    while (i < acc.length && j < sp.end) {
      const a = acc[i]!;
      const b = tri.pool[j]!;
      if (a === b) {
        next.push(a);
        i++;
        j++;
      } else if (a < b) {
        i++;
      } else {
        j++;
      }
    }
    acc = next;
  }

  const out: number[] = [];
  for (let i = 0; i < acc.length; i++) {
    const tid = acc[i]!;
    if (data.vocabKeys[tid]!.includes(tok)) out.push(tid);
  }
  return out;
}

export function buildFacetBitArrays(items: readonly VaultResource[]) {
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

export function indexFieldTokensAndHanzi(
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

function intersectPoolSpans(
  pool: Int32Array,
  spans: readonly { start: number; end: number }[],
): number[] {
  if (spans.length === 0) return [];
  if (spans.length === 1) {
    const s = spans[0]!;
    const out = new Array<number>(s.end - s.start);
    for (let i = s.start, k = 0; i < s.end; i++, k++) out[k] = pool[i]!;
    return out;
  }
  const ordered = [...spans].sort((a, b) => (a.end - a.start) - (b.end - b.start));
  const first = ordered[0]!;
  if (first.end <= first.start) return [];
  let acc = new Array<number>(first.end - first.start);
  for (let i = first.start, k = 0; i < first.end; i++, k++) acc[k] = pool[i]!;
  for (let s = 1; s < ordered.length && acc.length > 0; s++) {
    const sp = ordered[s]!;
    const merged: number[] = [];
    let i = 0;
    let j = sp.start;
    while (i < acc.length && j < sp.end) {
      const aVal = acc[i]!;
      const bVal = pool[j]!;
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
    acc = merged;
  }
  return acc;
}

function markPoolSpan(mask: Uint8Array, pool: Int32Array, start: number, end: number) {
  for (let i = start; i < end; i++) {
    mask[pool[i]!] = 1;
  }
}

function markArray(mask: Uint8Array, list: readonly number[]) {
  for (let i = 0; i < list.length; i++) {
    mask[list[i]!] = 1;
  }
}

function markTokenKey(data: IndexedCatalog, mask: Uint8Array, key: string) {
  const tid = data.tokenIdByKey.get(key);
  if (tid === undefined) return;
  markPoolSpan(mask, data.tokenPool, data.tokenOffsets[tid]!, data.tokenOffsets[tid + 1]!);
}

function extractHanChars(term: string): string[] {
  const seen = new Set<string>();
  for (const ch of term) {
    if (HAN_CHAR_RE.test(ch)) seen.add(ch);
  }
  return [...seen];
}

function hasWholePhrase(field: string, phrase: string): boolean {
  const fLen = field.length;
  const pLen = phrase.length;
  if (pLen === 0 || pLen > fLen) return false;
  let pos = field.indexOf(phrase, 0);
  while (pos !== -1) {
    const leftOk = pos === 0 || field.charCodeAt(pos - 1) === 32;
    const rightPos = pos + pLen;
    const rightOk = rightPos === fLen || field.charCodeAt(rightPos) === 32;
    if (leftOk && rightOk) return true;
    pos = field.indexOf(phrase, pos + 1);
  }
  return false;
}

function hasPrefixWord(field: string, prefix: string): boolean {
  const fLen = field.length;
  const pLen = prefix.length;
  if (pLen === 0 || pLen > fLen) return false;
  let pos = field.indexOf(prefix, 0);
  while (pos !== -1) {
    if (pos === 0 || field.charCodeAt(pos - 1) === 32) return true;
    pos = field.indexOf(prefix, pos + 1);
  }
  return false;
}

type CompiledGroup = {
  shortLatin: string[];
  longPrefix: string[];
  multiWordLatin: string[];
  cjkTerms: string[];
};

const compiledGroupCache = new WeakMap<NormalizedGroup, CompiledGroup>();

function getCompiledGroup(group: NormalizedGroup): CompiledGroup {
  let cg = compiledGroupCache.get(group);
  if (cg) return cg;
  const shortLatin = new Array<string>(group.paddedShortLatin.length);
  for (let i = 0; i < group.paddedShortLatin.length; i++) {
    shortLatin[i] = group.paddedShortLatin[i]!.slice(1, -1);
  }
  const longPrefix = new Array<string>(group.longPrefixLatin.length);
  for (let i = 0; i < group.longPrefixLatin.length; i++) {
    longPrefix[i] = group.longPrefixLatin[i]!.slice(1);
  }
  cg = {
    shortLatin,
    longPrefix,
    multiWordLatin: group.multiWordLatin,
    cjkTerms: group.cjkTerms,
  };
  compiledGroupCache.set(group, cg);
  return cg;
}

function fieldHasGroupZeroAlloc(normField: string, cg: CompiledGroup): boolean {
  if (!normField) return false;
  const sl = cg.shortLatin;
  for (let i = 0; i < sl.length; i++) {
    if (hasWholePhrase(normField, sl[i]!)) return true;
  }
  const lp = cg.longPrefix;
  for (let i = 0; i < lp.length; i++) {
    if (hasPrefixWord(normField, lp[i]!)) return true;
  }
  const mw = cg.multiWordLatin;
  for (let i = 0; i < mw.length; i++) {
    if (hasWholePhrase(normField, mw[i]!)) return true;
  }
  const cjk = cg.cjkTerms;
  for (let i = 0; i < cjk.length; i++) {
    if (normField.includes(cjk[i]!)) return true;
  }
  return false;
}

function fieldHasCompiledToken(
  normField: string,
  ct: CompiledQueryToken,
  canHaveExact: boolean,
): 0 | 1 | 2 {
  if (!normField) return 0;
  if (ct.isHan) {
    return normField.includes(ct.tok) ? 2 : 0;
  }
  if (canHaveExact) {
    if (hasWholePhrase(normField, ct.tok)) return 2;
    if (ct.stripped !== null && hasWholePhrase(normField, ct.stripped)) return 2;
    const singulars = ct.singulars;
    for (let i = 0; i < singulars.length; i++) {
      if (hasWholePhrase(normField, singulars[i]!)) return 2;
    }
  }
  if (ct.allowSub) {
    if (normField.includes(ct.tok)) return 1;
    const singulars = ct.singulars;
    for (let i = 0; i < singulars.length; i++) {
      const v = singulars[i]!;
      if (v.length >= 3 && hasPrefixWord(normField, v)) return 1;
    }
  }
  return 0;
}

function compileQueryTokens(literalTokens: readonly string[]): CompiledQueryToken[] {
  const out = new Array<CompiledQueryToken>(literalTokens.length);
  for (let i = 0; i < literalTokens.length; i++) {
    const tok = literalTokens[i]!;
    const isHan = HAN_CHAR_RE.test(tok);
    if (isHan) {
      out[i] = { tok, isHan: true, stripped: null, singulars: [], allowSub: false };
    } else {
      const s = stripPinyinToken(tok);
      out[i] = {
        tok,
        isHan: false,
        stripped: s !== tok ? s : null,
        singulars: latinSingularVariants(tok),
        allowSub: tok.length >= 3,
      };
    }
  }
  return out;
}

function getGroupFieldMask(
  data: IndexedCatalog,
  group: NormalizedGroup,
): Uint8Array {
  const cached = data.groupFieldMaskCache.get(group);
  if (cached) return cached;

  const n = data.items.length;
  const candMask = new Uint8Array(n);

  for (const term of group.singleLatinSet) {
    markTokenKey(data, candMask, term);
    if (term.length >= 5) {
      let lo = lowerBoundStrings(data.vocabKeys, term);
      while (lo < data.vocabKeys.length && data.vocabKeys[lo]!.startsWith(term)) {
        markPoolSpan(candMask, data.tokenPool, data.tokenOffsets[lo]!, data.tokenOffsets[lo + 1]!);
        lo++;
      }
    }
  }

  for (const phrase of group.multiWordLatin) {
    const words = phrase.split(" ").filter(Boolean);
    if (words.length > 0) {
      const spans: { start: number; end: number }[] = [];
      let missingWord = false;
      for (let i = 0; i < words.length; i++) {
        const tid = data.tokenIdByKey.get(words[i]!);
        if (tid === undefined) {
          missingWord = true;
          break;
        }
        spans.push({ start: data.tokenOffsets[tid]!, end: data.tokenOffsets[tid + 1]! });
      }
      if (!missingWord) markArray(candMask, intersectPoolSpans(data.tokenPool, spans));
    }
  }

  for (const cjk of group.cjkTerms) {
    const hanChars = extractHanChars(cjk);
    if (hanChars.length > 0) {
      const spans: { start: number; end: number }[] = [];
      let missingChar = false;
      for (let i = 0; i < hanChars.length; i++) {
        const cid = data.cjkIdByChar.get(hanChars[i]!);
        if (cid === undefined) {
          missingChar = true;
          break;
        }
        spans.push({ start: data.cjkOffsets[cid]!, end: data.cjkOffsets[cid + 1]! });
      }
      if (!missingChar) markArray(candMask, intersectPoolSpans(data.cjkPool, spans));
    }
  }

  const cg = getCompiledGroup(group);
  const fieldMask = new Uint8Array(n);
  for (let idx = 0; idx < n; idx++) {
    if (candMask[idx] !== 1) continue;
    const pNorm = data.normPrimary[idx]!;
    const tNorm = data.normTags[idx]!;
    const sNorm = data.normSecondary[idx]!;
    let bits = 0;
    if (pNorm && fieldHasGroupZeroAlloc(pNorm, cg)) bits |= 1;
    if (tNorm && fieldHasGroupZeroAlloc(tNorm, cg)) bits |= 2;
    if (sNorm && fieldHasGroupZeroAlloc(sNorm, cg)) bits |= 4;
    fieldMask[idx] = bits;
  }
  data.groupFieldMaskCache.set(group, fieldMask);
  return fieldMask;
}

function collectCandidates(
  data: IndexedCatalog,
  expanded: ExpandedMultilingualQuery,
  compiledTokens: readonly CompiledQueryToken[],
): {
  candCount: number;
  groupMasks: Uint8Array[];
  allTokensStrictTarget: number;
  exactTokenBits: Uint32Array;
  anyTokenBits: Uint32Array;
} {
  const tokLen = compiledTokens.length;
  const groupMasks = expanded.matchedGroups.map((g) => getGroupFieldMask(data, g));
  const grpLen = groupMasks.length;

  data.scratchUnionGen = (data.scratchUnionGen + 1) >>> 0;
  if (data.scratchUnionGen === 0) {
    data.scratchUnionStamp.fill(0);
    data.scratchUnionGen = 1;
  }
  const unionGen = data.scratchUnionGen;
  const unionStamp = data.scratchUnionStamp;
  const strictCount = data.scratchStrictCount;
  const candList = data.scratchCandList;
  let candCount = 0;

  const exactTokenBits = data.scratchExactBits;
  const anyTokenBits = data.scratchAnyBits;

  const touchTokenDoc = (docIdx: number, tokGen: number, tokBit: number, isExact: boolean) => {
    if (unionStamp[docIdx] !== unionGen) {
      unionStamp[docIdx] = unionGen;
      strictCount[docIdx] = 1;
      anyTokenBits[docIdx] = tokBit;
      exactTokenBits[docIdx] = isExact ? tokBit : 0;
      candList[candCount++] = docIdx;
      data.scratchStamp[docIdx] = tokGen;
      return;
    }
    if (tokBit !== 0) {
      anyTokenBits[docIdx] = anyTokenBits[docIdx]! | tokBit;
      if (isExact) exactTokenBits[docIdx] = exactTokenBits[docIdx]! | tokBit;
    }
    if (data.scratchStamp[docIdx] === tokGen) return;
    data.scratchStamp[docIdx] = tokGen;
    strictCount[docIdx] = strictCount[docIdx]! + 1;
  };

  const touchPoolSpan = (
    pool: Int32Array,
    start: number,
    end: number,
    tokGen: number,
    tokBit: number,
    isExact: boolean,
  ) => {
    for (let i = start; i < end; i++) {
      touchTokenDoc(pool[i]!, tokGen, tokBit, isExact);
    }
  };

  for (let t = 0; t < tokLen; t++) {
    const ct = compiledTokens[t]!;
    const tokBit = t < 31 ? 1 << t : 0;
    data.scratchGen = (data.scratchGen + 1) >>> 0;
    if (data.scratchGen === 0) {
      data.scratchStamp.fill(0);
      data.scratchGen = 1;
    }
    const tokGen = data.scratchGen;

    if (ct.isHan) {
      const hanChars = extractHanChars(ct.tok);
      if (hanChars.length > 0) {
        const spans: { start: number; end: number }[] = [];
        let missingChar = false;
        for (let i = 0; i < hanChars.length; i++) {
          const cid = data.cjkIdByChar.get(hanChars[i]!);
          if (cid === undefined) {
            missingChar = true;
            break;
          }
          spans.push({ start: data.cjkOffsets[cid]!, end: data.cjkOffsets[cid + 1]! });
        }
        if (!missingChar) {
          const docs = intersectPoolSpans(data.cjkPool, spans);
          for (let i = 0; i < docs.length; i++) touchTokenDoc(docs[i]!, tokGen, tokBit, true);
        }
      }
      continue;
    }

    const exactTid = data.tokenIdByKey.get(ct.tok);
    if (exactTid !== undefined) {
      touchPoolSpan(
        data.tokenPool,
        data.tokenOffsets[exactTid]!,
        data.tokenOffsets[exactTid + 1]!,
        tokGen,
        tokBit,
        true,
      );
    }
    if (ct.stripped !== null) {
      const strippedTid = data.tokenIdByKey.get(ct.stripped);
      if (strippedTid !== undefined) {
        touchPoolSpan(
          data.tokenPool,
          data.tokenOffsets[strippedTid]!,
          data.tokenOffsets[strippedTid + 1]!,
          tokGen,
          tokBit,
          true,
        );
      }
    }
    for (let i = 0; i < ct.singulars.length; i++) {
      const v = ct.singulars[i]!;
      const vTid = data.tokenIdByKey.get(v);
      if (vTid !== undefined) {
        touchPoolSpan(
          data.tokenPool,
          data.tokenOffsets[vTid]!,
          data.tokenOffsets[vTid + 1]!,
          tokGen,
          tokBit,
          true,
        );
      }
      if (ct.allowSub && v.length >= 3) {
        let lo = lowerBoundStrings(data.vocabKeys, v);
        while (lo < data.vocabKeys.length && data.vocabKeys[lo]!.startsWith(v)) {
          touchPoolSpan(
            data.tokenPool,
            data.tokenOffsets[lo]!,
            data.tokenOffsets[lo + 1]!,
            tokGen,
            tokBit,
            false,
          );
          lo++;
        }
      }
    }
    if (ct.allowSub) {
      const matchedTids = findVocabIdsContaining(data, ct.tok);
      for (let i = 0; i < matchedTids.length; i++) {
        const tid = matchedTids[i]!;
        touchPoolSpan(
          data.tokenPool,
          data.tokenOffsets[tid]!,
          data.tokenOffsets[tid + 1]!,
          tokGen,
          tokBit,
          false,
        );
      }
    }
  }

  if (grpLen > 0) {
    const n = data.items.length;
    for (let g = 0; g < grpLen; g++) {
      const gm = groupMasks[g]!;
      for (let idx = 0; idx < n; idx++) {
        if (gm[idx] !== 0 && unionStamp[idx] !== unionGen) {
          unionStamp[idx] = unionGen;
          strictCount[idx] = 0;
          anyTokenBits[idx] = 0;
          exactTokenBits[idx] = 0;
          candList[candCount++] = idx;
        }
      }
    }
  }

  return {
    candCount,
    groupMasks,
    allTokensStrictTarget: tokLen,
    exactTokenBits,
    anyTokenBits,
  };
}

export function computeVaultFacetsFromBits(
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

export function makeIndexedCatalog(
  schemaVersion: 1,
  revision: string,
  items: VaultResource[],
  normPrimary: string[],
  normSecondary: string[],
  normTags: string[],
  vocabKeys: string[],
  tokenIdByKey: Map<string, number>,
  tokenOffsets: Int32Array,
  tokenPool: Int32Array,
  cjkKeys: string[],
  cjkIdByChar: Map<string, number>,
  cjkOffsets: Int32Array,
  cjkPool: Int32Array,
  defaultFacets: VaultPage["facets"],
): IndexedCatalog {
  const n = items.length;
  const byId = new Map<string, VaultResource>();
  for (let i = 0; i < n; i++) {
    const it = items[i]!;
    byId.set(it.id, it);
  }
  const bits = buildFacetBitArrays(items);
  return {
    schemaVersion,
    revision,
    items,
    byId,
    normPrimary,
    normSecondary,
    normTags,
    ...bits,
    vocabKeys,
    tokenIdByKey,
    tokenOffsets,
    tokenPool,
    cjkKeys,
    cjkIdByChar,
    cjkOffsets,
    cjkPool,
    trigramIndex: null,
    groupFieldMaskCache: new Map<NormalizedGroup, Uint8Array>(),
    searchCache: new Map<string, CachedSearchResult>(),
    defaultFacets,
    scratchStamp: new Uint32Array(n),
    scratchGen: 0,
    scratchUnionStamp: new Uint32Array(n),
    scratchUnionGen: 0,
    scratchStrictCount: new Uint16Array(n),
    scratchCandList: new Int32Array(n),
    scratchStrictPacked: new Float64Array(n),
    scratchFallbackPacked: new Float64Array(n),
    scratchExactBits: new Uint32Array(n),
    scratchAnyBits: new Uint32Array(n),
    scratchGroupBits: [],
  };
}

export function executeVaultSearch(
  data: IndexedCatalog,
  params: {
    rawQ: string;
    languages: readonly VaultResource["language"][];
    levels: readonly VaultLevel[];
    categories: readonly VaultCategory[];
    skills: readonly VaultResource["skillTags"][number][];
    qualityTiers: readonly VaultQualityTier[];
    formats: readonly VaultFormat[];
    maxReadMinutes: number | undefined;
    includeAcademicDrafts: boolean;
    kind: "document" | "section" | undefined;
  },
): CachedSearchResult {
  const {
    rawQ,
    languages,
    levels,
    categories,
    skills,
    qualityTiers,
    formats,
    maxReadMinutes,
    includeAcademicDrafts,
    kind,
  } = params;
  const expanded = rawQ ? expandMultilingualQuery(rawQ) : null;
  const langMask = selectionsMask(languages, LANG_BIT);
  const levelMask = selectionsMask(levels, LEVEL_BIT);
  const catMask = selectionsMask(categories, CAT_BIT);
  const skillMask = selectionsMask(skills, SKILL_BIT);
  const tierMask = selectionsMask(qualityTiers, TIER_BIT);
  const disallowAcademic = !includeAcademicDrafts;
  const kindFilter = kind === "document" ? 0 : kind === "section" ? 1 : -1;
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
    const compiledTokens = compileQueryTokens(expanded.literalTokens);
    const {
      candCount,
      groupMasks,
      allTokensStrictTarget,
      exactTokenBits,
      anyTokenBits,
    } = collectCandidates(data, expanded, compiledTokens);
    const tokLen = compiledTokens.length;
    const allTokensExactMask = tokLen > 0 && tokLen <= 31 ? (1 << tokLen) - 1 : 0;
    const grpLen = groupMasks.length;
    const normQuery = expanded.normalizedQuery;
    const normPrimary = data.normPrimary;
    const normSecondary = data.normSecondary;
    const normTags = data.normTags;
    const candList = data.scratchCandList;
    const strictCountArr = data.scratchStrictCount;
    const strictPacked = data.scratchStrictPacked;
    const fallbackPacked = data.scratchFallbackPacked;
    const stride = nTotal < PACKED_IDX_STRIDE ? PACKED_IDX_STRIDE : nTotal + 1;
    let strictLen = 0;
    let fallbackLen = 0;

    const scoreDocInline = (idx: number): number => {
      const pNorm = normPrimary[idx]!;
      const sNorm = normSecondary[idx]!;
      const tNorm = normTags[idx]!;
      const eBits = exactTokenBits[idx]!;
      const aBits = anyTokenBits[idx]!;
      let score = 0;
      const canExactPhrase =
        allTokensExactMask === 0 || (eBits & allTokensExactMask) === allTokensExactMask;
      if (canExactPhrase) {
        if (hasWholePhrase(pNorm, normQuery)) {
          score += 120;
        } else if (hasWholePhrase(sNorm, normQuery) || hasWholePhrase(tNorm, normQuery)) {
          score += 60;
        }
      }
      let literalMatched = 0;
      for (let t = 0; t < tokLen; t++) {
        const bit = t < 31 ? 1 << t : 0;
        if (bit !== 0 && (aBits & bit) === 0) continue;
        const ct = compiledTokens[t]!;
        const canExact = bit === 0 || (eBits & bit) !== 0;
        const pHit = fieldHasCompiledToken(pNorm, ct, canExact);
        const tHit = fieldHasCompiledToken(tNorm, ct, canExact);
        const sHit = fieldHasCompiledToken(sNorm, ct, canExact);
        if (pHit === 2) score += 26;
        else if (pHit === 1) score += 14;
        if (tHit === 2) score += 16;
        else if (tHit === 1) score += 8;
        if (sHit === 2) score += 12;
        else if (sHit === 1) score += 6;
        if ((pHit | tHit | sHit) !== 0) literalMatched++;
      }
      let matchedGroups = 0;
      for (let g = 0; g < grpLen; g++) {
        const bits = groupMasks[g]![idx]!;
        if (bits !== 0) {
          if ((bits & 1) !== 0) score += 42;
          if ((bits & 2) !== 0) score += 26;
          if ((bits & 4) !== 0) score += 20;
          matchedGroups++;
        }
      }
      const isStrict =
        (tokLen > 0 && literalMatched === tokLen) ||
        (grpLen > 0 && matchedGroups === grpLen);
      if (isStrict && score > 0) {
        return -(score + 50);
      }
      return score;
    };

    for (let c = 0; c < candCount; c++) {
      const idx = candList[c]!;
      if (!matchesIdx(idx)) continue;
      let mayBeStrict = allTokensStrictTarget > 0 && strictCountArr[idx] === allTokensStrictTarget;
      if (!mayBeStrict && grpLen > 0) {
        mayBeStrict = true;
        for (let g = 0; g < grpLen; g++) {
          if (groupMasks[g]![idx] === 0) {
            mayBeStrict = false;
            break;
          }
        }
      }
      if (!mayBeStrict) continue;
      const res = scoreDocInline(idx);
      if (res < 0) {
        const sc = -res;
        strictPacked[strictLen++] = (PACKED_SCORE_OFFSET - sc) * stride + idx;
      } else if (res > 0) {
        fallbackPacked[fallbackLen++] = (PACKED_SCORE_OFFSET - res) * stride + idx;
      }
    }

    if (strictLen === 0) {
      for (let c = 0; c < candCount; c++) {
        const idx = candList[c]!;
        if (!matchesIdx(idx)) continue;
        let mayBeStrict = allTokensStrictTarget > 0 && strictCountArr[idx] === allTokensStrictTarget;
        if (!mayBeStrict && grpLen > 0) {
          mayBeStrict = true;
          for (let g = 0; g < grpLen; g++) {
            if (groupMasks[g]![idx] === 0) {
              mayBeStrict = false;
              break;
            }
          }
        }
        if (mayBeStrict) continue;
        const res = scoreDocInline(idx);
        if (res > 0) {
          fallbackPacked[fallbackLen++] = (PACKED_SCORE_OFFSET - res) * stride + idx;
        }
      }
    }

    const outLen = strictLen > 0 ? strictLen : fallbackLen;
    const poolView = (strictLen > 0 ? strictPacked : fallbackPacked).subarray(0, outLen);
    poolView.sort();
    resultIndices = new Int32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      resultIndices[i] = poolView[i]! % stride;
    }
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
  return { indices: resultIndices, facets };
}
