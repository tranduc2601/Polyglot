export interface PinyinCandidate {
  text: string;
  pinyin: string;
  consumed: number;
  score: number;
}

interface Entry {
  text: string;
  pinyin: string;
  sylCount: number;
  sylMeta: number;
  sylExtra: Uint8Array | null;
  cost: number;
  dupText: boolean;
}

interface ReadingScratch {
  letters: string;
  letterLen: number;
  rawEnds: Uint8Array;
  boundaries: Uint8Array;
  numberedTones: Uint8Array;
  markedTones: Uint8Array;
  hasConstraints: boolean;
}

const ACCENT_MAP = new Map<number, number>([
  [0x0101, (97 << 4) | 1], [0x0100, (97 << 4) | 1],
  [0x00e1, (97 << 4) | 2], [0x00c1, (97 << 4) | 2],
  [0x01ce, (97 << 4) | 3], [0x01cd, (97 << 4) | 3],
  [0x00e0, (97 << 4) | 4], [0x00c0, (97 << 4) | 4],
  [0x0113, (101 << 4) | 1], [0x0112, (101 << 4) | 1],
  [0x00e9, (101 << 4) | 2], [0x00c9, (101 << 4) | 2],
  [0x011b, (101 << 4) | 3], [0x011a, (101 << 4) | 3],
  [0x00e8, (101 << 4) | 4], [0x00c8, (101 << 4) | 4],
  [0x012b, (105 << 4) | 1], [0x012a, (105 << 4) | 1],
  [0x00ed, (105 << 4) | 2], [0x00cd, (105 << 4) | 2],
  [0x01d0, (105 << 4) | 3], [0x01cf, (105 << 4) | 3],
  [0x00ec, (105 << 4) | 4], [0x00cc, (105 << 4) | 4],
  [0x014d, (111 << 4) | 1], [0x014c, (111 << 4) | 1],
  [0x00f3, (111 << 4) | 2], [0x00d3, (111 << 4) | 2],
  [0x01d2, (111 << 4) | 3], [0x01d1, (111 << 4) | 3],
  [0x00f2, (111 << 4) | 4], [0x00d2, (111 << 4) | 4],
  [0x016b, (117 << 4) | 1], [0x016a, (117 << 4) | 1],
  [0x00fa, (117 << 4) | 2], [0x00da, (117 << 4) | 2],
  [0x01d4, (117 << 4) | 3], [0x01d3, (117 << 4) | 3],
  [0x00f9, (117 << 4) | 4], [0x00d9, (117 << 4) | 4],
  [0x01d6, (118 << 4) | 1], [0x01d5, (118 << 4) | 1],
  [0x01d8, (118 << 4) | 2], [0x01d7, (118 << 4) | 2],
  [0x01da, (118 << 4) | 3], [0x01d9, (118 << 4) | 3],
  [0x01dc, (118 << 4) | 4], [0x01db, (118 << 4) | 4],
]);

const letterCodesScratch = new Uint8Array(128);

function parseReading(input: string, scratch: ReadingScratch): boolean {
  const inputLen = input.length;
  if (!inputLen || inputLen > 128) return false;
  const rawEnds = scratch.rawEnds;
  const boundaries = scratch.boundaries;
  const numberedTones = scratch.numberedTones;
  const markedTones = scratch.markedTones;
  boundaries.fill(0, 0, inputLen + 1);
  numberedTones.fill(0, 0, inputLen + 1);
  markedTones.fill(0, 0, inputLen + 1);
  rawEnds[0] = 0;

  let outLen = 0;
  let hasConstraints = false;

  for (let i = 0; i < inputLen; i++) {
    const code = input.charCodeAt(i);
    if (code >= 97 && code <= 122) {
      letterCodesScratch[outLen++] = code;
    } else if (code >= 65 && code <= 90) {
      letterCodesScratch[outLen++] = code + 32;
    } else if (code >= 49 && code <= 53 && outLen > 0) {
      if (numberedTones[outLen] !== 0) return false;
      numberedTones[outLen] = code - 48;
      boundaries[outLen] = 1;
      hasConstraints = true;
    } else if (code === 32 || code === 39 || code === 8217 || code === 9 || code === 10 || code === 13 || code === 160) {
      boundaries[outLen] = 1;
      hasConstraints = true;
    } else if (code === 58 && outLen > 0 && letterCodesScratch[outLen - 1] === 117) {
      letterCodesScratch[outLen - 1] = 118;
    } else if (code === 252 || code === 220) {
      letterCodesScratch[outLen++] = 118;
    } else {
      const accentPacked = ACCENT_MAP.get(code);
      if (accentPacked !== undefined) {
        markedTones[outLen] = accentPacked & 15;
        letterCodesScratch[outLen++] = accentPacked >> 4;
        hasConstraints = true;
      } else {
        return false;
      }
    }
    rawEnds[outLen] = i + 1;
  }

  if (outLen === 0) return false;
  let letters = "";
  for (let i = 0; i < outLen; i++) {
    letters += String.fromCharCode(letterCodesScratch[i]!);
  }
  scratch.letters = letters;
  scratch.letterLen = outLen;
  scratch.hasConstraints = hasConstraints;
  return true;
}

function matchesConstraints(entry: Entry, start: number, parsed: ReadingScratch): boolean {
  const boundaries = parsed.boundaries;
  const numberedTones = parsed.numberedTones;
  const markedTones = parsed.markedTones;
  const count = entry.sylCount;
  const extra = entry.sylExtra;
  let offset = start;
  if (!extra) {
    let meta = entry.sylMeta;
    for (let i = 0; i < count; i++) {
      const sylLen = meta & 7;
      const tone = (meta >> 3) & 7;
      meta >>= 6;
      const end = offset + sylLen;
      for (let pos = offset + 1; pos < end; pos++) {
        if (boundaries[pos] !== 0) return false;
      }
      const numbered = numberedTones[end]!;
      if (numbered !== 0 && numbered !== tone) return false;
      for (let pos = offset; pos < end; pos++) {
        const marked = markedTones[pos]!;
        if (marked !== 0 && marked !== tone) return false;
      }
      offset = end;
    }
    return true;
  }
  for (let i = 0; i < count; i++) {
    const sylLen = extra[i * 2]!;
    const tone = extra[i * 2 + 1]!;
    const end = offset + sylLen;
    for (let pos = offset + 1; pos < end; pos++) {
      if (boundaries[pos] !== 0) return false;
    }
    const numbered = numberedTones[end]!;
    if (numbered !== 0 && numbered !== tone) return false;
    for (let pos = offset; pos < end; pos++) {
      const marked = markedTones[pos]!;
      if (marked !== 0 && marked !== tone) return false;
    }
    offset = end;
  }
  return true;
}

interface Bucket {
  sorted: boolean;
  entries: Entry[];
}

const sylLenScratch = new Uint8Array(32);
const sylToneScratch = new Uint8Array(32);

function parsePinyinSlice(
  dictionary: string,
  start: number,
  end: number,
): { key: string; sylCount: number; sylMeta: number; sylExtra: Uint8Array | null } | null {
  const len = end - start;
  if (len <= 0) return null;
  let s = start;
  let sylCount = 0;
  let key = "";
  let firstSylEnd = 0;
  let overflow = false;

  while (s < end) {
    const sylStart = s;
    while (s < end) {
      const code = dictionary.charCodeAt(s);
      if (code < 97 || code > 122) break;
      s++;
    }
    const sylLen = s - sylStart;
    if (sylLen === 0 || s >= end) return null;
    const toneCode = dictionary.charCodeAt(s);
    if (toneCode < 49 || toneCode > 53) return null;
    if (sylCount >= 32) return null;
    if (sylCount === 0) {
      firstSylEnd = s;
    } else {
      if (sylCount === 1) key = dictionary.slice(start, firstSylEnd);
      key += dictionary.slice(sylStart, s);
    }
    sylLenScratch[sylCount] = sylLen;
    sylToneScratch[sylCount] = toneCode - 48;
    if (sylLen > 7 || sylCount >= 5) overflow = true;
    sylCount++;
    s++;
    if (s === end) break;
    if (dictionary.charCodeAt(s) !== 32) return null;
    s++;
    if (s >= end) return null;
  }

  if (sylCount === 1) key = dictionary.slice(start, firstSylEnd);

  let sylMeta = 0;
  let sylExtra: Uint8Array | null = null;
  if (!overflow) {
    for (let i = 0; i < sylCount; i++) {
      sylMeta |= ((sylLenScratch[i]! & 7) | ((sylToneScratch[i]! & 7) << 3)) << (i * 6);
    }
  } else {
    sylExtra = new Uint8Array(sylCount * 2);
    for (let i = 0; i < sylCount; i++) {
      sylExtra[i * 2] = sylLenScratch[i]!;
      sylExtra[i * 2 + 1] = sylToneScratch[i]!;
    }
  }
  return { key, sylCount, sylMeta, sylExtra };
}

export function createPinyinEngine(dictionary: string) {
  const index = new Map<string, Bucket>();
  const maxLenByPrefix2 = new Uint8Array(676);
  let hasChar1Mask = 0;
  const len = dictionary.length;

  const allEntries: Entry[] = [];
  let rawFreqs = new Float64Array(4096);
  let rawTotal = 0;
  let size = 0;
  let pos = 0;

  while (pos < len) {
    let nl = dictionary.indexOf("\n", pos);
    if (nl === -1) nl = len;
    const lineEnd = nl > pos && dictionary.charCodeAt(nl - 1) === 13 ? nl - 1 : nl;
    const t1 = dictionary.indexOf("\t", pos);
    if (t1 > pos && t1 < lineEnd) {
      const t2 = dictionary.indexOf("\t", t1 + 1);
      if (t2 > t1 + 1 && t2 <= lineEnd) {
        const t3 = dictionary.indexOf("\t", t2 + 1);
        const freqEnd = t3 !== -1 && t3 < lineEnd ? t3 : lineEnd;
        const freqNum = Number(dictionary.slice(t2 + 1, freqEnd));
        if (freqNum) rawTotal += freqNum;

        const parsedField = parsePinyinSlice(dictionary, pos, t1);
        if (parsedField) {
          const text = dictionary.slice(t1 + 1, t2);
          if (text) {
            const pinyin = dictionary.slice(pos, t1);
            const entry: Entry = {
              text,
              pinyin,
              sylCount: parsedField.sylCount,
              sylMeta: parsedField.sylMeta,
              sylExtra: parsedField.sylExtra,
              cost: 0,
              dupText: false,
            };
            if (size >= rawFreqs.length) {
              const grown = new Float64Array(rawFreqs.length * 2);
              grown.set(rawFreqs);
              rawFreqs = grown;
            }
            rawFreqs[size] = freqNum || 1;
            allEntries.push(entry);

            const key = parsedField.key;
            const bucket = index.get(key);
            if (!bucket) {
              index.set(key, { sorted: true, entries: [entry] });
            } else {
              bucket.entries.push(entry);
              bucket.sorted = false;
            }
            const c0 = key.charCodeAt(0) - 97;
            if (c0 >= 0 && c0 < 26) {
              if (key.length === 1) {
                hasChar1Mask |= 1 << c0;
              } else {
                const c1 = key.charCodeAt(1) - 97;
                if (c1 >= 0 && c1 < 26) {
                  const p2 = c0 * 26 + c1;
                  const cappedLen = key.length > 255 ? 255 : key.length;
                  if (cappedLen > maxLenByPrefix2[p2]!) {
                    maxLenByPrefix2[p2] = cappedLen;
                  }
                }
              }
            }
            size++;
          }
        }
      }
    }
    pos = nl + 1;
  }

  const total = rawTotal || 1;
  for (let i = 0; i < size; i++) {
    const f = rawFreqs[i]!;
    allEntries[i]!.cost = Math.log(total / (f > 1 ? f : 1));
  }

  const ensureBucketSorted = (bucket: Bucket): Entry[] => {
    if (!bucket.sorted) {
      const entries = bucket.entries;
      entries.sort(
        (a, b) => a.cost - b.cost || (a.text < b.text ? -1 : a.text > b.text ? 1 : 0),
      );
      const seenTexts = new Set<string>();
      for (let i = 0; i < entries.length; i++) {
        const e = entries[i]!;
        if (seenTexts.has(e.text)) {
          e.dupText = true;
        } else {
          seenTexts.add(e.text);
        }
      }
      bucket.sorted = true;
    }
    return bucket.entries;
  };

  const readingScratch: ReadingScratch = {
    letters: "",
    letterLen: 0,
    rawEnds: new Uint8Array(129),
    boundaries: new Uint8Array(129),
    numberedTones: new Uint8Array(129),
    markedTones: new Uint8Array(129),
    hasConstraints: false,
  };

  const sort = (items: PinyinCandidate[]) =>
    items.sort(
      (a, b) =>
        a.score - b.score || (a.text < b.text ? -1 : a.text > b.text ? 1 : 0),
    );
  const unique = (items: PinyinCandidate[], limit: number) => {
    if (items.length <= 1) return items;
    sort(items);
    const seen = new Set<string>();
    const out: PinyinCandidate[] = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i]!;
      if (seen.has(item.text)) continue;
      seen.add(item.text);
      out.push(item);
      if (out.length >= limit) break;
    }
    return out;
  };
  const candidates = (input: string, requestedLimit = 9): PinyinCandidate[] => {
    if (!parseReading(input, readingScratch)) return [];
    const limit = Math.max(1, Math.min(512, requestedLimit));
    const beam = Math.max(12, Math.min(32, limit));
    const entryCap = limit > beam ? limit : beam;
    const letters = readingScratch.letters;
    const letterLen = readingScratch.letterLen;
    const rawEnds = readingScratch.rawEnds;
    const hasConstraints = readingScratch.hasConstraints;

    const paths: (PinyinCandidate[] | undefined)[] = new Array(letterLen + 1);
    paths[0] = [{ text: "", pinyin: "", score: 0, consumed: 0 }];
    let farthest = 0;

    for (let start = 0; start < letterLen; start++) {
      let startPaths = paths[start];
      if (!startPaths || !startPaths.length) continue;
      const c0 = letters.charCodeAt(start) - 97;
      if (c0 < 0 || c0 >= 26) continue;
      const char1Len = (hasChar1Mask & (1 << c0)) !== 0 ? 1 : 0;
      let localMaxLen = char1Len;
      if (start + 1 < letterLen) {
        const c1 = letters.charCodeAt(start + 1) - 97;
        if (c1 >= 0 && c1 < 26) {
          const p2Len = maxLenByPrefix2[c0 * 26 + c1]!;
          if (p2Len > localMaxLen) localMaxLen = p2Len;
        }
      }
      if (localMaxLen === 0) continue;
      if (startPaths.length > 1) {
        startPaths = unique(startPaths, beam);
        paths[start] = startPaths;
      }
      const prefixCount = startPaths.length;
      const endBound = start + localMaxLen < letterLen ? start + localMaxLen : letterLen;

      for (let end = start; end < endBound; end++) {
        const bucket = index.get(letters.slice(start, end + 1));
        if (!bucket) continue;
        const entries = ensureBucketSorted(bucket);
        let target = paths[end + 1];
        const consumed = rawEnds[end + 1]!;
        let accepted = 0;
        const entryLen = entries.length;

        if (!hasConstraints) {
          for (let ei = 0; ei < entryLen; ei++) {
            const entry = entries[ei]!;
            if (entry.dupText) continue;
            if (!target) {
              target = [];
              paths[end + 1] = target;
            }
            for (let pi = 0; pi < prefixCount; pi++) {
              const prefix = startPaths[pi]!;
              target.push({
                text: prefix.text + entry.text,
                pinyin: prefix.pinyin
                  ? prefix.pinyin + " " + entry.pinyin
                  : entry.pinyin,
                score: prefix.score + entry.cost,
                consumed,
              });
            }
            if (end + 1 > farthest) farthest = end + 1;
            accepted++;
            if (accepted >= entryCap) break;
          }
        } else {
          for (let ei = 0; ei < entryLen; ei++) {
            const entry = entries[ei]!;
            if (!matchesConstraints(entry, start, readingScratch)) continue;
            if (!target) {
              target = [];
              paths[end + 1] = target;
            }
            for (let pi = 0; pi < prefixCount; pi++) {
              const prefix = startPaths[pi]!;
              target.push({
                text: prefix.text + entry.text,
                pinyin: prefix.pinyin
                  ? prefix.pinyin + " " + entry.pinyin
                  : entry.pinyin,
                score: prefix.score + entry.cost,
                consumed,
              });
            }
            if (end + 1 > farthest) farthest = end + 1;
            accepted++;
            if (accepted >= entryCap) break;
          }
        }
        if (target && target.length > beam * 8) {
          paths[end + 1] = unique(target, beam);
        }
      }
    }
    const finalBucket = farthest ? paths[farthest] : undefined;
    return finalBucket ? unique(finalBucket, limit) : [];
  };
  return { size, candidates };
}
export type PinyinEngine = ReturnType<typeof createPinyinEngine>;
