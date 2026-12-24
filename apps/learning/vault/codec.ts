import {
  vaultLanguages,
  vaultLevels,
  vaultCategories,
  vaultQualityTiers,
  type VaultLevel,
  type VaultPage,
  type VaultResource,
} from "../../../packages/contracts/vault.js";

export const INDEX_CACHE_FORMAT = 4;
export const INDEX_CACHE_FILE = ".vault-index-v2.json";
export const MAX_INDEX_CACHE_FILE_BYTES = 64 * 1024 * 1024;
export const MAX_INDEX_CACHE_INFLATED_BYTES = 128 * 1024 * 1024;
export const MAX_INDEX_CACHE_SECTIONS = 16;
export const VAULT_ID_RE = /^vault-[a-f0-9]{24}$/;
export const VAULT_SOURCE_HASH_RE = /^[a-f0-9]{64}$/;

export type VaultSkill = VaultResource["skillTags"][number];

export type CompactItemTuple = [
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

export type CompactItemsBlock = {
  sources: [string, string, string][];
  levelSets: VaultLevel[][];
  skillSets: VaultSkill[][];
  rows: CompactItemTuple[];
};

export type DiskIndexEnvelope = {
  formatVersion: number;
  catalogSize: number;
  catalogMtimeMs: number;
  schemaVersion: 1;
  revision: string;
  defaultFacets: VaultPage["facets"];
  payloadEncoding: "deflate-bin-v4";
  payload: string;
};

export function encodeDeltaVarints(offsets: Int32Array, pool: Int32Array): Buffer {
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

export function decodeDeltaVarints(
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

export function packItemsCompact(items: readonly VaultResource[]): CompactItemsBlock {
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

export function unpackItemsCompact(block: CompactItemsBlock): VaultResource[] {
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

export function packBinarySections(sections: readonly Buffer[]): Buffer {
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

export function unpackBinarySections(buf: Buffer): Buffer[] {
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
