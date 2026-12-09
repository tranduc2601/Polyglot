export interface PinyinCandidate {
  text: string;
  pinyin: string;
  consumed: number;
  score: number;
}

interface Entry {
  text: string;
  pinyin: string;
  syllables: string[];
  tones: number[];
  cost: number;
}
interface Reading {
  letters: string;
  rawEnds: number[];
  boundaries: Set<number>;
  numberedTones: Map<number, number>;
  markedTones: Map<number, number>;
}
const accents = "āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ";
const vowels = "aeiouv";

function reading(input: string): Reading | null {
  if (!input || input.length > 128) return null;
  const result: Reading = {
    letters: "",
    rawEnds: [0],
    boundaries: new Set(),
    numberedTones: new Map(),
    markedTones: new Map(),
  };
  for (let i = 0; i < input.length; i++) {
    const char = input[i]!.toLowerCase();
    const accent = accents.indexOf(char);
    if (accent >= 0) {
      result.markedTones.set(result.letters.length, (accent % 4) + 1);
      result.letters += vowels[Math.floor(accent / 4)]!;
    } else if (/[a-zü]/.test(char)) {
      result.letters += char === "ü" ? "v" : char;
    } else if (char === ":" && result.letters.endsWith("u")) {
      result.letters = result.letters.slice(0, -1) + "v";
    } else if (/[1-5]/.test(char) && result.letters.length) {
      if (result.numberedTones.has(result.letters.length)) return null;
      result.numberedTones.set(result.letters.length, Number(char));
      result.boundaries.add(result.letters.length);
    } else if (/[\s'’]/.test(char)) {
      result.boundaries.add(result.letters.length);
    } else return null;
    result.rawEnds[result.letters.length] = i + 1;
  }
  return result.letters ? result : null;
}

function matches(entry: Entry, start: number, parsed: Reading) {
  let offset = start;
  for (let i = 0; i < entry.syllables.length; i++) {
    const end = offset + entry.syllables[i]!.length;
    const tone = entry.tones[i]!;
    for (let pos = offset + 1; pos < end; pos++)
      if (parsed.boundaries.has(pos)) return false;
    const numbered = parsed.numberedTones.get(end);
    if (numbered !== undefined && numbered !== tone) return false;
    for (let pos = offset; pos < end; pos++) {
      const marked = parsed.markedTones.get(pos);
      if (marked !== undefined && marked !== tone) return false;
    }
    offset = end;
  }
  return true;
}

function parsePinyinField(
  pinyin: string,
): { key: string; syllables: string[]; tones: number[] } | null {
  const len = pinyin.length;
  if (!len) return null;
  const syllables: string[] = [];
  const tones: number[] = [];
  let s = 0;
  while (s < len) {
    const sylStart = s;
    while (s < len) {
      const code = pinyin.charCodeAt(s);
      if (code < 97 || code > 122) break;
      s++;
    }
    if (s === sylStart || s >= len) return null;
    const toneCode = pinyin.charCodeAt(s);
    if (toneCode < 49 || toneCode > 53) return null;
    syllables.push(pinyin.slice(sylStart, s));
    tones.push(toneCode - 48);
    s++;
    if (s === len) break;
    if (pinyin.charCodeAt(s) !== 32) return null;
    s++;
    if (s >= len) return null;
  }
  const key = syllables.length === 1 ? syllables[0]! : syllables.join("");
  return { key, syllables, tones };
}

/** A dictionary-only IME: ranking never sees lessons, prompts, or correct answers. */
export function createPinyinEngine(dictionary: string) {
  const index = new Map<string, Entry[]>();
  const maxLenByPrefix2 = new Map<number, number>();
  const hasChar1Key = new Set<number>();
  const len = dictionary.length;

  let rawTotal = 0;
  let pos = 0;
  while (pos < len) {
    let nl = dictionary.indexOf("\n", pos);
    if (nl === -1) nl = len;
    const lineEnd = nl > pos && dictionary.charCodeAt(nl - 1) === 13 ? nl - 1 : nl;
    const t1 = dictionary.indexOf("\t", pos);
    if (t1 !== -1 && t1 < lineEnd) {
      const t2 = dictionary.indexOf("\t", t1 + 1);
      if (t2 !== -1 && t2 < lineEnd) {
        const t3 = dictionary.indexOf("\t", t2 + 1);
        const freqEnd = t3 !== -1 && t3 < lineEnd ? t3 : lineEnd;
        const f = Number(dictionary.slice(t2 + 1, freqEnd));
        if (f) rawTotal += f;
      }
    }
    pos = nl + 1;
  }
  const total = rawTotal || 1;

  let size = 0;
  pos = 0;
  while (pos < len) {
    let nl = dictionary.indexOf("\n", pos);
    if (nl === -1) nl = len;
    const lineEnd = nl > pos && dictionary.charCodeAt(nl - 1) === 13 ? nl - 1 : nl;
    const t1 = dictionary.indexOf("\t", pos);
    if (t1 > pos && t1 < lineEnd) {
      const t2 = dictionary.indexOf("\t", t1 + 1);
      if (t2 > t1 + 1 && t2 <= lineEnd) {
        const pinyin = dictionary.slice(pos, t1);
        const parsedField = parsePinyinField(pinyin);
        if (parsedField) {
          const text = dictionary.slice(t1 + 1, t2);
          if (text) {
            const t3 = dictionary.indexOf("\t", t2 + 1);
            const freqEnd = t3 !== -1 && t3 < lineEnd ? t3 : lineEnd;
            const freqNum = Number(dictionary.slice(t2 + 1, freqEnd));
            const entry: Entry = {
              text,
              pinyin,
              syllables: parsedField.syllables,
              tones: parsedField.tones,
              cost: Math.log(total / Math.max(1, freqNum || 1)),
            };
            const key = parsedField.key;
            let entries = index.get(key);
            if (!entries) {
              entries = [entry];
              index.set(key, entries);
            } else {
              entries.push(entry);
            }
            const c0 = key.charCodeAt(0);
            if (key.length === 1) {
              hasChar1Key.add(c0);
            } else {
              const p2 = (c0 << 8) | key.charCodeAt(1);
              if (key.length > (maxLenByPrefix2.get(p2) ?? 0)) {
                maxLenByPrefix2.set(p2, key.length);
              }
            }
            size++;
          }
        }
      }
    }
    pos = nl + 1;
  }

  const sort = (items: PinyinCandidate[]) =>
    items.sort(
      (a, b) =>
        a.score - b.score || (a.text < b.text ? -1 : a.text > b.text ? 1 : 0),
    );
  const unique = (items: PinyinCandidate[], limit: number) => {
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
    const parsed = reading(input);
    if (!parsed) return [];
    const limit = Math.max(1, Math.min(512, requestedLimit));
    const beam = Math.max(12, Math.min(32, limit));
    const letterLen = parsed.letters.length;
    const paths: PinyinCandidate[][] = Array.from(
      { length: letterLen + 1 },
      () => [],
    );
    paths[0]!.push({ text: "", pinyin: "", score: 0, consumed: 0 });
    let farthest = 0;
    for (let start = 0; start < letterLen; start++) {
      if (!paths[start]!.length) continue;
      const c0 = parsed.letters.charCodeAt(start);
      const localMaxLen =
        start + 1 < letterLen
          ? Math.max(
              hasChar1Key.has(c0) ? 1 : 0,
              maxLenByPrefix2.get((c0 << 8) | parsed.letters.charCodeAt(start + 1)) ?? 0,
            )
          : hasChar1Key.has(c0)
            ? 1
            : 0;
      if (localMaxLen === 0) continue;
      paths[start] = unique(paths[start]!, beam);
      const endBound = Math.min(letterLen, start + localMaxLen);
      for (let end = start; end < endBound; end++) {
        const entries = index.get(parsed.letters.slice(start, end + 1));
        if (!entries) continue;
        for (const entry of entries) {
          if (!matches(entry, start, parsed)) continue;
          for (const prefix of paths[start]!)
            paths[end + 1]!.push({
              text: prefix.text + entry.text,
              pinyin: prefix.pinyin
                ? prefix.pinyin + " " + entry.pinyin
                : entry.pinyin,
              score: prefix.score + entry.cost,
              consumed: parsed.rawEnds[end + 1]!,
            });
          farthest = Math.max(farthest, end + 1);
        }
        if (paths[end + 1]!.length > beam * 8)
          paths[end + 1] = unique(paths[end + 1]!, beam);
      }
    }
    return farthest ? unique(paths[farthest]!, limit) : [];
  };
  return { size, candidates };
}
export type PinyinEngine = ReturnType<typeof createPinyinEngine>;
