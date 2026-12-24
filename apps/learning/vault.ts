import { existsSync } from "node:fs";
import { readFile, rename, stat, writeFile } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync, inflateSync } from "node:zlib";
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
  latinSingularVariants,
  normalizeSearchText,
  stripPinyinToken,
  type ExpandedMultilingualQuery,
  type NormalizedGroup,
} from "../../packages/contracts/multilingual-search.js";

const INDEX_CACHE_FORMAT = 4;
const INDEX_CACHE_FILE = ".vault-index-v2.json";
const MAX_INDEX_CACHE_FILE_BYTES = 64 * 1024 * 1024;
const MAX_INDEX_CACHE_INFLATED_BYTES = 128 * 1024 * 1024;
const MAX_INDEX_CACHE_SECTIONS = 16;
const DETAIL_CACHE_MAX_ENTRIES = 32;
const DETAIL_CACHE_MAX_BYTES = 8 * 1024 * 1024;
const PACKED_SCORE_OFFSET = 1_000_000_000;
const PACKED_IDX_STRIDE = 1_048_576;
const VAULT_ID_RE = /^vault-[a-f0-9]{24}$/;
const VAULT_SOURCE_HASH_RE = /^[a-f0-9]{64}$/;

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
type VaultSkill = VaultResource["skillTags"][number];
type CompactItemTuple = [
  string,
  string,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  number,
  number,
];
type CompactItemsBlock = {
  sources: [string, string, string][];
  levelSets: VaultLevel[][];
  skillSets: VaultSkill[][];
  rows: CompactItemTuple[];
};
type DiskIndexEnvelope = {
  formatVersion: number;
  catalogSize: number;
  catalogMtimeMs: number;
  schemaVersion: 1;
  revision: string;
  defaultFacets: VaultPage["facets"];
  payloadEncoding: "deflate-bin-v4";
  payload: string;
};
type CompiledQueryToken = {
  tok: string;
  isHan: boolean;
  stripped: string | null;
  singulars: string[];
  allowSub: boolean;
};
type TrigramVocabIndex = {
  idByGram: Map<string, number>;
  offsets: Int32Array;
  pool: Int32Array;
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

const LANG_WORDS_MAP: Record<VaultResource["language"], readonly string[]> = {
  en: ["english"],
  zh: ["chinese", "mandarin"],
  vi: ["vietnamese"],
  trilingual: ["trilingual", "english", "chinese", "vietnamese"],
};

function buildNormTagsInterned(items: readonly VaultResource[]): string[] {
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

function encodeDeltaVarints(offsets: Int32Array, pool: Int32Array): Buffer {
  const count = offsets.length - 1;
  const maxBytes = (count + pool.length + 2) * 5;
  const buf = Buffer.allocUnsafe(maxBytes);
  let pos = 0;
  const writeVarint = (v: number) => {
    let x = v >>> 0;
    while (x >= 0x80) {
      buf[pos++] = (x & 0x7f) | 0x80;
      x >>>= 7;
    }
    buf[pos++] = x;
  };
  writeVarint(count);
  writeVarint(pool.length);
  for (let i = 0; i < count; i++) {
    const start = offsets[i]!;
    const end = offsets[i + 1]!;
    writeVarint(end - start);
    let prev = 0;
    for (let j = start; j < end; j++) {
      const cur = pool[j]!;
      writeVarint(cur - prev);
      prev = cur;
    }
  }
  return buf.subarray(0, pos);
}

function decodeDeltaVarints(
  buf: Buffer,
  maxDocIndex?: number,
): { offsets: Int32Array; pool: Int32Array } {
  let pos = 0;
  const len = buf.length;
  const readVarint = () => {
    let result = 0;
    let shift = 0;
    while (pos < len) {
      const b = buf[pos++]!;
      if (shift === 28 && (b & 0xf0) !== 0) {
        throw new Error("Varint overflow");
      }
      result |= (b & 0x7f) << shift;
      if ((b & 0x80) === 0) return result >>> 0;
      shift += 7;
      if (shift > 28) throw new Error("Varint overflow");
    }
    throw new Error("Truncated varint stream");
  };
  const count = readVarint();
  const totalPostings = readVarint();
  const remaining = len - pos;
  if (count > remaining || totalPostings > remaining || count + totalPostings > remaining) {
    throw new Error("Invalid varint header bounds");
  }
  const offsets = new Int32Array(count + 1);
  const pool = new Int32Array(totalPostings);
  let cursor = 0;
  for (let i = 0; i < count; i++) {
    offsets[i] = cursor;
    const listLen = readVarint();
    if (listLen > totalPostings - cursor) {
      throw new Error("Posting list exceeds pool size");
    }
    let prev = 0;
    for (let j = 0; j < listLen; j++) {
      prev += readVarint();
      if (maxDocIndex !== undefined && (prev < 0 || prev >= maxDocIndex)) {
        throw new Error("Posting doc index out of bounds");
      }
      pool[cursor++] = prev;
    }
  }
  if (cursor !== totalPostings || pos !== len) {
    throw new Error("Malformed varint payload length");
  }
  offsets[count] = cursor;
  return { offsets, pool };
}

function packItemsCompact(items: readonly VaultResource[]): CompactItemsBlock {
  const sources: [string, string, string][] = [];
  const sourceIdxMap = new Map<string, number>();
  const levelSets: VaultLevel[][] = [];
  const levelSetMap = new Map<string, number>();
  const skillSets: VaultSkill[][] = [];
  const skillSetMap = new Map<string, number>();
  const rows = new Array<CompactItemTuple>(items.length);

  for (let i = 0; i < items.length; i++) {
    const it = items[i]!;
    const srcKey = `${it.sourceId}\0${it.sourcePath}\0${it.sourceHash}`;
    let sIdx = sourceIdxMap.get(srcKey);
    if (sIdx === undefined) {
      sIdx = sources.length;
      sources.push([it.sourceId, it.sourcePath, it.sourceHash]);
      sourceIdxMap.set(srcKey, sIdx);
    }
    const lvKey = it.levels.join(",");
    let lvIdx = levelSetMap.get(lvKey);
    if (lvIdx === undefined) {
      lvIdx = levelSets.length;
      levelSets.push([...it.levels]);
      levelSetMap.set(lvKey, lvIdx);
    }
    const skKey = it.skillTags.join(",");
    let skIdx = skillSetMap.get(skKey);
    if (skIdx === undefined) {
      skIdx = skillSets.length;
      skillSets.push([...it.skillTags]);
      skillSetMap.set(skKey, skIdx);
    }
    const langIdx = vaultLanguages.indexOf(it.language);
    const levelIdx = vaultLevels.indexOf(it.level);
    const catIdx = vaultCategories.indexOf(it.category);
    const tierIdx = it.qualityTier ? vaultQualityTiers.indexOf(it.qualityTier) : -1;
    rows[i] = [
      it.id.slice(6),
      it.title,
      it.kind === "section" ? 1 : 0,
      langIdx,
      levelIdx,
      lvIdx,
      it.inferredLevel ? 1 : 0,
      catIdx,
      skIdx,
      sIdx,
      it.startLine,
      it.endLine,
      it.excerpt,
      tierIdx,
      it.readingMinutes ?? 0,
    ];
  }
  return { sources, levelSets, skillSets, rows };
}

function unpackItemsCompact(block: CompactItemsBlock): VaultResource[] {
  if (
    !block ||
    !Array.isArray(block.sources) ||
    !Array.isArray(block.levelSets) ||
    !Array.isArray(block.skillSets) ||
    !Array.isArray(block.rows)
  ) {
    throw new Error("Invalid compact items block");
  }
  const { sources, levelSets, skillSets, rows } = block;
  for (let i = 0; i < sources.length; i++) {
    const src = sources[i];
    if (
      !Array.isArray(src) ||
      typeof src[0] !== "string" ||
      typeof src[1] !== "string" ||
      typeof src[2] !== "string" ||
      !VAULT_SOURCE_HASH_RE.test(src[2])
    ) {
      throw new Error("Invalid compact source entry");
    }
  }
  const items = new Array<VaultResource>(rows.length);
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!Array.isArray(r) || r.length < 15) throw new Error("Invalid compact item row");
    if (typeof r[0] !== "string" || typeof r[1] !== "string" || typeof r[12] !== "string") {
      throw new Error("Invalid compact item string field");
    }
    const id = `vault-${r[0]}`;
    if (!VAULT_ID_RE.test(id)) {
      throw new Error("Invalid compact item id");
    }
    const src = sources[r[9]!];
    const levels = levelSets[r[5]!];
    const skillTags = skillSets[r[8]!];
    const language = vaultLanguages[r[3]!];
    const level = vaultLevels[r[4]!];
    const category = vaultCategories[r[7]!];
    const tierIdx = r[13]!;
    const readingMinutes = r[14]!;
    if (!src || !levels || !skillTags || !language || !level || !category) {
      throw new Error("Out-of-bounds compact item reference");
    }
    if (tierIdx >= 0 && !vaultQualityTiers[tierIdx]) {
      throw new Error("Out-of-bounds quality tier");
    }
    items[i] = {
      id,
      title: r[1],
      kind: r[2] === 1 ? "section" : "document",
      language,
      level,
      levels,
      inferredLevel: r[6] === 1,
      category,
      skillTags,
      sourceId: src[0],
      sourcePath: src[1],
      sourceHash: src[2],
      startLine: r[10]!,
      endLine: r[11]!,
      excerpt: r[12],
      ...(tierIdx >= 0 ? { qualityTier: vaultQualityTiers[tierIdx]! } : {}),
      ...(readingMinutes > 0 ? { readingMinutes } : {}),
    };
  }
  return items;
}

function packBinarySections(sections: readonly Buffer[]): Buffer {
  let total = 4 + sections.length * 4;
  for (let i = 0; i < sections.length; i++) total += sections[i]!.length;
  const out = Buffer.allocUnsafe(total);
  let pos = 0;
  out.writeUInt32LE(sections.length, pos);
  pos += 4;
  for (let i = 0; i < sections.length; i++) {
    out.writeUInt32LE(sections[i]!.length, pos);
    pos += 4;
  }
  for (let i = 0; i < sections.length; i++) {
    const s = sections[i]!;
    s.copy(out, pos);
    pos += s.length;
  }
  return out;
}

function unpackBinarySections(buf: Buffer): Buffer[] {
  if (buf.length < 4) throw new Error("Truncated binary sections header");
  const count = buf.readUInt32LE(0);
  if (count > MAX_INDEX_CACHE_SECTIONS) throw new Error("Too many binary sections");
  const headerBytes = 4 + count * 4;
  if (headerBytes > buf.length) throw new Error("Truncated binary sections table");
  const lengths = new Array<number>(count);
  let pos = 4;
  for (let i = 0; i < count; i++) {
    lengths[i] = buf.readUInt32LE(pos);
    pos += 4;
  }
  const sections = new Array<Buffer>(count);
  for (let i = 0; i < count; i++) {
    const len = lengths[i]!;
    if (len > buf.length - pos) throw new Error("Truncated binary section payload");
    sections[i] = buf.subarray(pos, pos + len);
    pos += len;
  }
  if (pos !== buf.length) throw new Error("Trailing binary section bytes");
  return sections;
}

function buildFlatPostingsFromMap(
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

const ANSWER_KEY_HEADING =
  /^(?:(?:section|part|phần)\s*5\b|(?:fifth\s+part|第五部分)\b|(?:\d+[.):]\s*)?(?:(?:section|part|phần)\s*\d*\s*[:\-–.]?\s*)?(?:(?:comprehensive|analytical|detailed)\s+)?(?:(?:reading|listening)\s+comprehension\s+)?(?:answer\s*key|answers?\s*(?:&|and)?\s*(?:explanations?|rationales?)|bảng\s*(?:tra\s*cứu\s*)?đáp\s*án|đáp\s*án(?:\s*(?:phân\s*tích|và|giải\s*thích|\())?|giải\s*thích\s*đáp\s*án|câu\s*hỏi\s*\d+\s*:\s*đáp\s*án\s*đúng|bài\s*(?:luận|viết)\s*mẫu|bài\s*mẫu(?:\s*(?:tham\s*khảo|chuẩn))?|(?:benchmark|exemplary|candidate)\s+(?:band\s*\d+\s+)?model\s+(?:essay|defense|answer|solution)|model\s*(?:defense|answer|solution)(?:\s*response)?|sample\s*(?:high-scoring\s*)?(?:answer|response)|band\s*\d+(?:\.\d+)?\s*exemplar\s+response|phân\s*tích\s*chuyên\s*gia\s*\(model\s*answer\)|(?:band\s*\d+\s+)?(?:scoring|assessment)\s*(?:rubric|key)|tiêu\s*chí\s*chấm\s*điểm|rubric|transcript\s*&\s*key)\b|(?:.*?(?:参考答案|标准答案|答案与解析|参考范文|详尽解析答案|\((?:analytical\s+answer\s+key|mcq\s+answer\s+key|model\s+answer|benchmark\s+model\s+essay)[^)]*\))))/i;

const WINDOWS_PATH_RE = /[A-Za-z]:\\(?:[^\s`"'<>|)\]]+)/g;
const HEADING_LINE_RE = /^ {0,3}(#{1,6})\s+(.+?)\s*$/;
const HEADING_STRIP_RE = /[*_`]/g;
const INLINE_CORRECT_TAG_RE = /\s*[([]\s*(?:ĐÚNG|CORRECT(?:\s+ANSWER)?)\s*[)\]]/gi;
const EXAM_ANSWER_KEY_SINGLE_LINE_RE =
  /^[ \t>*+-]*(?:\d+[.)][ \t>*+-]+)?[*_]{0,3}(?:correct[ \t]*answer|answer[ \t]*key|answer|ans|solution|key|đáp[ \t]*án(?:[ \t]*đúng)?|lời[ \t]*giải|正确答案|标准答案|答案)[*_]{0,3}[ \t]*[:：].*$/iu;
const EXAM_ANSWER_KEY_LINE_RE =
  /^[ \t>*+-]*(?:\d+[.)][ \t>*+-]+)?[*_]{0,3}(?:correct[ \t]*answer|answer[ \t]*key|answer|ans|solution|key|đáp[ \t]*án(?:[ \t]*đúng)?|lời[ \t]*giải|正确答案|标准答案|答案)[*_]{0,3}[ \t]*[:：].*$/gimu;

type FenceLine = {
  pos: number;
  ch: number;
  len: number;
  canClose: boolean;
};

function parseFenceLine(
  text: string,
  start: number,
  end: number,
): FenceLine | null {
  let i = start;
  let spaces = 0;
  while (i < end && spaces < 3 && text.charCodeAt(i) === 32) {
    i++;
    spaces++;
  }
  if (i + 2 >= end) return null;
  const ch = text.charCodeAt(i);
  if (ch !== 96 && ch !== 126) return null;
  let count = 0;
  while (i + count < end && text.charCodeAt(i + count) === ch) count++;
  if (count < 3) return null;
  let j = i + count;
  let hasNonSpace = false;
  while (j < end) {
    const c = text.charCodeAt(j);
    if (ch === 96 && c === 96) return null;
    if (c !== 32 && c !== 9) hasNonSpace = true;
    j++;
  }
  return { pos: start, ch, len: count, canClose: !hasNonSpace };
}

function collectPairedFenceRanges(text: string): Map<number, number> | null {
  if (!text.includes("```") && !text.includes("~~~")) return null;
  const fences: FenceLine[] = [];
  let pos = 0;
  const len = text.length;
  while (pos <= len) {
    let nl = text.indexOf("\n", pos);
    if (nl === -1) nl = len;
    const f = parseFenceLine(text, pos, nl);
    if (f) fences.push(f);
    if (nl === len) break;
    pos = nl + 1;
  }
  if (fences.length < 2) return null;
  const n = fences.length;
  const maxCloseTick = new Int32Array(n + 1);
  const maxCloseTilde = new Int32Array(n + 1);
  for (let i = n - 1; i >= 0; i--) {
    const f = fences[i]!;
    maxCloseTick[i] =
      f.ch === 96 && f.canClose
        ? Math.max(f.len, maxCloseTick[i + 1]!)
        : maxCloseTick[i + 1]!;
    maxCloseTilde[i] =
      f.ch === 126 && f.canClose
        ? Math.max(f.len, maxCloseTilde[i + 1]!)
        : maxCloseTilde[i + 1]!;
  }
  const paired = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    const open = fences[i]!;
    const maxAfter =
      open.ch === 96 ? maxCloseTick[i + 1]! : maxCloseTilde[i + 1]!;
    if (maxAfter < open.len) continue;
    for (let j = i + 1; j < n; j++) {
      const cand = fences[j]!;
      if (cand.ch === open.ch && cand.canClose && cand.len >= open.len) {
        paired.set(open.pos, cand.pos);
        i = j;
        break;
      }
    }
  }
  return paired.size > 0 ? paired : null;
}

function normalizeLineNfc(line: string): string {
  for (let i = 0; i < line.length; i++) {
    if (line.charCodeAt(i) > 127) return line.normalize("NFC");
  }
  return line;
}

function couldBeAnswerKeyLine(text: string, start: number, end: number): boolean {
  let i = start;
  while (i < end) {
    const c = text.charCodeAt(i);
    if (c === 32 || c === 9 || c === 62 || c === 42 || c === 45 || c === 43 || c === 95) i++;
    else break;
  }
  if (i < end && text.charCodeAt(i) >= 48 && text.charCodeAt(i) <= 57) {
    let d = i;
    while (d < end && text.charCodeAt(d) >= 48 && text.charCodeAt(d) <= 57) d++;
    if (d < end && (text.charCodeAt(d) === 46 || text.charCodeAt(d) === 41)) {
      i = d + 1;
      while (i < end) {
        const c = text.charCodeAt(i);
        if (c === 32 || c === 9 || c === 62 || c === 42 || c === 45 || c === 43 || c === 95) i++;
        else break;
      }
    }
  }
  if (i >= end) return false;
  const c = text.charCodeAt(i);
  return (
    c === 99 ||
    c === 67 ||
    c === 97 ||
    c === 65 ||
    c === 115 ||
    c === 83 ||
    c === 107 ||
    c === 75 ||
    c === 273 ||
    c === 272 ||
    c === 108 ||
    c === 76 ||
    c === 27491 ||
    c === 26631 ||
    c === 31572
  );
}

function lineHasColon(text: string, start: number, end: number): boolean {
  for (let i = start; i < end; i++) {
    const c = text.charCodeAt(i);
    if (c === 58 || c === 65306) return true;
  }
  return false;
}

export function sanitizeVaultMarkdown(
  markdown: string,
  category: string,
): string {
  const scrubbedPaths = markdown.includes(":\\")
    ? markdown.replace(WINDOWS_PATH_RE, "[redacted-path]")
    : markdown;
  if (category !== "exam-testbank") return scrubbedPaths;

  const normalized = scrubbedPaths.includes("\r")
    ? scrubbedPaths.replace(/\r\n?/g, "\n")
    : scrubbedPaths;
  const pairedFences = collectPairedFenceRanges(normalized);
  const chunks: string[] = [];
  let chunkStart = 0;
  let skipHeadingLevel = 0;
  let activeFenceClosePos = -1;
  let pos = 0;
  const len = normalized.length;

  while (pos <= len) {
    let nl = normalized.indexOf("\n", pos);
    if (nl === -1) nl = len;
    const nextPos = nl < len ? nl + 1 : len + 1;

    if (activeFenceClosePos === -1 && pairedFences) {
      const closePos = pairedFences.get(pos);
      if (closePos !== undefined) activeFenceClosePos = closePos;
    } else if (activeFenceClosePos === pos) {
      activeFenceClosePos = -1;
    }
    const inCodeFence = activeFenceClosePos !== -1;

    let dropLine = skipHeadingLevel > 0;
    let replaceLine = false;

    if (!inCodeFence && pos < nl) {
      let hPos = pos;
      let spaces = 0;
      while (hPos < nl && spaces < 3 && normalized.charCodeAt(hPos) === 32) {
        hPos++;
        spaces++;
      }
      if (hPos < nl && normalized.charCodeAt(hPos) === 35) {
        const line = normalized.slice(pos, nl);
        const heading = HEADING_LINE_RE.exec(line);
        if (heading) {
          const level = heading[1]!.length;
          const headingText = normalizeLineNfc(
            heading[2]!.replace(HEADING_STRIP_RE, "").trim(),
          );
          if (skipHeadingLevel > 0 && level <= skipHeadingLevel) {
            skipHeadingLevel = 0;
            dropLine = false;
          }
          if (skipHeadingLevel === 0 && ANSWER_KEY_HEADING.test(headingText)) {
            skipHeadingLevel = level;
            dropLine = true;
          }
        }
      }
    }

    if (!dropLine && couldBeAnswerKeyLine(normalized, pos, nl) && lineHasColon(normalized, pos, nl)) {
      const line = normalizeLineNfc(normalized.slice(pos, nl));
      if (EXAM_ANSWER_KEY_SINGLE_LINE_RE.test(line)) {
        replaceLine = true;
      }
    }

    if (dropLine || replaceLine) {
      if (pos > chunkStart) {
        chunks.push(normalized.slice(chunkStart, pos));
      }
      if (replaceLine) {
        chunks.push(nl < len ? "[Redacted Answer Key]\n" : "[Redacted Answer Key]");
      }
      chunkStart = nextPos;
    }

    if (nl === len) break;
    pos = nl + 1;
  }

  if (chunkStart <= len) {
    chunks.push(normalized.slice(chunkStart));
  }

  let joined = chunks.length === 1 ? chunks[0]! : chunks.join("");
  if (joined.endsWith("\n") && !normalized.endsWith("\n")) {
    joined = joined.slice(0, -1);
  }
  const stripped =
    joined.includes("(") || joined.includes("[")
      ? joined.replace(INLINE_CORRECT_TAG_RE, "")
      : joined;
  return stripped.trim();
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

function isExcludedVaultItem(item: {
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
          .normalize("NFC")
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

function sliceLineRange(text: string, startLine: number, endLine: number): string {
  const targetStart = Math.max(1, startLine);
  const targetEnd = Math.max(targetStart, endLine);
  const len = text.length;
  let lineNo = 1;
  let pos = 0;
  let startOffset = -1;
  let endOffset = len;

  if (targetStart === 1) startOffset = 0;

  while (pos <= len) {
    const nl = text.indexOf("\n", pos);
    if (lineNo === targetEnd) {
      endOffset = nl === -1 ? len : nl;
      break;
    }
    if (nl === -1) break;
    pos = nl + 1;
    lineNo++;
    if (lineNo === targetStart) {
      startOffset = pos;
    }
  }

  if (startOffset === -1 || startOffset >= endOffset) return "";
  return text.slice(startOffset, endOffset).trim();
}

function makeIndexedCatalog(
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

export function isInternalCorpusEnabled(
  envValue = process.env.POLYGLOT_INTERNAL_CORPUS_ENABLED,
): boolean {
  const normalized = envValue?.trim().toLowerCase();
  return normalized !== "0" && normalized !== "false";
}

export function resolveDefaultVaultDir(
  moduleUrl: string | URL = import.meta.url,
  cwd = process.cwd(),
  envDir = process.env.POLYGLOT_VAULT_DIR,
): string {
  const configured = envDir?.trim();
  if (configured) return configured;
  const candidates = [
    fileURLToPath(new URL("../../data/vault/", moduleUrl)),
    fileURLToPath(new URL("../../../data/vault/", moduleUrl)),
    join(cwd, "data", "vault"),
  ];
  for (const candidate of candidates) {
    if (existsSync(join(candidate, "catalog.json"))) return candidate;
  }
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return candidates[0]!;
}

export function createVaultStore({
  root: initialRoot,
  enabled,
}: {
  root?: string;
  enabled?: boolean;
} = {}) {
  const isEnabled = () => enabled ?? isInternalCorpusEnabled();
  let resolvedRoot = initialRoot;
  const getRoot = () => (resolvedRoot ??= resolveDefaultVaultDir());
  let pending: Promise<IndexedCatalog> | undefined;
  const markdownCache = new Map<string, { value: string; bytes: number }>();
  let markdownCacheBytes = 0;

  async function catalog() {
    if (!isEnabled()) throw unavailable();
    pending ??= (async (): Promise<IndexedCatalog> => {
      const activeRoot = getRoot();
      const catPath = join(activeRoot, "catalog.json");
      const cachePath = join(activeRoot, INDEX_CACHE_FILE);
      const useDiskCache = process.env.POLYGLOT_VAULT_INDEX_CACHE !== "0";
      const catStat = await stat(catPath);
      const catalogMtimeMs = Math.trunc(catStat.mtimeMs);

      if (useDiskCache) {
        try {
          const cacheStat = await stat(cachePath);
          if (!cacheStat.isFile() || cacheStat.size > MAX_INDEX_CACHE_FILE_BYTES) {
            throw new Error("Cache file exceeds size limit");
          }
          const cachedRaw = await readFile(cachePath, "utf8");
          const env = JSON.parse(cachedRaw) as Partial<DiskIndexEnvelope>;
          if (
            env.formatVersion === INDEX_CACHE_FORMAT &&
            env.catalogSize === catStat.size &&
            env.catalogMtimeMs === catalogMtimeMs &&
            env.schemaVersion === 1 &&
            typeof env.revision === "string" &&
            /^[a-f0-9]{64}$/.test(env.revision) &&
            env.payloadEncoding === "deflate-bin-v4" &&
            typeof env.payload === "string" &&
            env.defaultFacets
          ) {
            const maxInflatedBytes = Math.min(
              MAX_INDEX_CACHE_INFLATED_BYTES,
              Math.max(4 * 1024 * 1024, catStat.size * 4),
            );
            const inflated = inflateSync(Buffer.from(env.payload, "base64"), {
              maxOutputLength: maxInflatedBytes,
            });
            const sections = unpackBinarySections(inflated);
            if (sections.length === 7) {
              const itemsBlock = JSON.parse(
                sections[0]!.toString("utf8"),
              ) as CompactItemsBlock;
              const items = unpackItemsCompact(itemsBlock);
              const normPrimary =
                items.length > 0 ? sections[1]!.toString("utf8").split("\n") : [];
              const normSecondary =
                items.length > 0 ? sections[2]!.toString("utf8").split("\n") : [];
              const vocabStr = sections[3]!.toString("utf8");
              const vocabKeys = vocabStr.length > 0 ? vocabStr.split("\n") : [];
              const tokenDecoded = decodeDeltaVarints(sections[4]!, items.length);
              const cjkStr = sections[5]!.toString("utf8");
              const cjkKeys = cjkStr.length > 0 ? cjkStr.split("\n") : [];
              const cjkDecoded = decodeDeltaVarints(sections[6]!, items.length);
              if (
                items.length === normPrimary.length &&
                items.length === normSecondary.length &&
                vocabKeys.length === tokenDecoded.offsets.length - 1 &&
                cjkKeys.length === cjkDecoded.offsets.length - 1
              ) {
                const tokenIdByKey = new Map<string, number>();
                for (let i = 0; i < vocabKeys.length; i++) {
                  tokenIdByKey.set(vocabKeys[i]!, i);
                }
                const cjkIdByChar = new Map<string, number>();
                for (let i = 0; i < cjkKeys.length; i++) {
                  cjkIdByChar.set(cjkKeys[i]!, i);
                }
                const normTags = buildNormTagsInterned(items);
                return makeIndexedCatalog(
                  1,
                  env.revision,
                  items,
                  normPrimary,
                  normSecondary,
                  normTags,
                  vocabKeys,
                  tokenIdByKey,
                  tokenDecoded.offsets,
                  tokenDecoded.pool,
                  cjkKeys,
                  cjkIdByChar,
                  cjkDecoded.offsets,
                  cjkDecoded.pool,
                  env.defaultFacets,
                );
              }
            }
          }
        } catch {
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
      const normPrimary: string[] = [];
      const normSecondary: string[] = [];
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

        items.push(resource);
        normPrimary.push(pNorm);
        normSecondary.push(sNorm);

        indexFieldTokensAndHanzi(pNorm, docIdx, tokenDocs, cjkCharDocs);
        indexFieldTokensAndHanzi(sNorm, docIdx, tokenDocs, cjkCharDocs);
      }

      const normTags = buildNormTagsInterned(items);
      for (let docIdx = 0; docIdx < normTags.length; docIdx++) {
        indexFieldTokensAndHanzi(normTags[docIdx]!, docIdx, tokenDocs, cjkCharDocs);
      }

      const flatTokens = buildFlatPostingsFromMap(tokenDocs, true);
      const flatCjk = buildFlatPostingsFromMap(cjkCharDocs, false);
      const bits = buildFacetBitArrays(items);
      const defaultFacets = computeVaultFacetsFromBits(
        bits.langBits,
        bits.catBits,
        bits.levelBits,
        bits.skillBits,
      );

      if (useDiskCache && items.length >= 200) {
        const rawBinary = packBinarySections([
          Buffer.from(JSON.stringify(packItemsCompact(items)), "utf8"),
          Buffer.from(normPrimary.join("\n"), "utf8"),
          Buffer.from(normSecondary.join("\n"), "utf8"),
          Buffer.from(flatTokens.keys.join("\n"), "utf8"),
          encodeDeltaVarints(flatTokens.offsets, flatTokens.pool),
          Buffer.from(flatCjk.keys.join("\n"), "utf8"),
          encodeDeltaVarints(flatCjk.offsets, flatCjk.pool),
        ]);
        const compressed = deflateSync(rawBinary, { level: 1 });
        const envelope: DiskIndexEnvelope = {
          formatVersion: INDEX_CACHE_FORMAT,
          catalogSize: catStat.size,
          catalogMtimeMs,
          schemaVersion: 1,
          revision: data.revision,
          defaultFacets,
          payloadEncoding: "deflate-bin-v4",
          payload: compressed.toString("base64"),
        };
        const tmpPath = `${cachePath}.tmp.${process.pid}`;
        try {
          await writeFile(tmpPath, JSON.stringify(envelope), "utf8");
          await rename(tmpPath, cachePath);
        } catch {
        }
      }

      return makeIndexedCatalog(
        data.schemaVersion,
        data.revision,
        items,
        normPrimary,
        normSecondary,
        normTags,
        flatTokens.keys,
        flatTokens.idByKey,
        flatTokens.offsets,
        flatTokens.pool,
        flatCjk.keys,
        flatCjk.idByKey,
        flatCjk.offsets,
        flatCjk.pool,
        defaultFacets,
      );
    })().catch(() => {
      pending = undefined;
      throw unavailable();
    });
    return pending;
  }
  return {
    async search(query: VaultQuery = {}): Promise<VaultPage> {
      if (!isEnabled()) throw unavailable();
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
          const compiledTokens = compileQueryTokens(expanded.literalTokens);
          const {
            candCount,
            groupMasks,
            allTokensStrictTarget,
            exactTokenBits,
            anyTokenBits,
          } = collectCandidates(
            data,
            expanded,
            compiledTokens,
          );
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
      if (!isEnabled()) throw unavailable();
      if (!VAULT_ID_RE.test(id)) throw missing();
      const data = await catalog(),
        item = data.byId.get(id);
      if (!item) throw missing();
      if (!VAULT_SOURCE_HASH_RE.test(item.sourceHash)) throw unavailable();
      const root = getRoot();
      const docsRoot = resolve(root, "documents");
      const docPath = resolve(docsRoot, `${item.sourceHash}.md`);
      if (!docPath.startsWith(docsRoot + sep)) throw unavailable();
      let mtimeMs: number;
      try {
        const docStat = await stat(docPath);
        mtimeMs = Math.trunc(docStat.mtimeMs);
      } catch {
        throw unavailable();
      }
      const cacheKey = `${id}:${item.sourceHash}:${mtimeMs}:${item.startLine}:${item.endLine}:${item.category}`;
      const hit = markdownCache.get(cacheKey);
      let sanitized: string;
      if (hit !== undefined) {
        markdownCache.delete(cacheKey);
        markdownCache.set(cacheKey, hit);
        sanitized = hit.value;
      } else {
        let markdown: string;
        try {
          const rawFile = await readFile(docPath, "utf8");
          markdown = sliceLineRange(rawFile, item.startLine, item.endLine);
        } catch {
          throw unavailable();
        }
        sanitized = sanitizeVaultMarkdown(markdown, item.category);
        const entryBytes = sanitized.length * 2;
        if (entryBytes <= DETAIL_CACHE_MAX_BYTES) {
          while (
            markdownCache.size >= DETAIL_CACHE_MAX_ENTRIES ||
            markdownCacheBytes + entryBytes > DETAIL_CACHE_MAX_BYTES
          ) {
            const oldestKey = markdownCache.keys().next().value;
            if (oldestKey === undefined) break;
            const oldest = markdownCache.get(oldestKey);
            markdownCache.delete(oldestKey);
            if (oldest) markdownCacheBytes = Math.max(0, markdownCacheBytes - oldest.bytes);
          }
          markdownCache.set(cacheKey, { value: sanitized, bytes: entryBytes });
          markdownCacheBytes += entryBytes;
        }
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
    enabled?: boolean;
  } = {},
) {
  const isEnabled = () => options.enabled ?? isInternalCorpusEnabled();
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
      if (!isEnabled()) throw unavailable();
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
      if (!isEnabled()) throw unavailable();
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
