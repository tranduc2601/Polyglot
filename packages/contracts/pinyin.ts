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

/** A dictionary-only IME: ranking never sees lessons, prompts, or correct answers. */
export function createPinyinEngine(dictionary: string) {
  const index = new Map<string, Entry[]>();
  let maxLength = 0;
  const rows = dictionary.split(/\r?\n/).map((line) => line.split("\t"));
  const total = rows.reduce((sum, row) => sum + (Number(row[2]) || 0), 0) || 1;
  let size = 0;
  for (const [pinyin, text, frequency] of rows) {
    if (!pinyin || !text || !/^[a-z]+[1-5](?: [a-z]+[1-5])*$/.test(pinyin))
      continue;
    const parts = pinyin.split(" ");
    const entry: Entry = {
      text,
      pinyin,
      syllables: parts.map((part) => part.slice(0, -1)),
      tones: parts.map((part) => Number(part.at(-1))),
      cost: Math.log(total / Math.max(1, Number(frequency) || 1)),
    };
    const key = entry.syllables.join("");
    const entries = index.get(key) ?? [];
    entries.push(entry);
    index.set(key, entries);
    maxLength = Math.max(maxLength, key.length);
    size++;
  }
  const sort = (items: PinyinCandidate[]) =>
    items.sort(
      (a, b) =>
        a.score - b.score || (a.text < b.text ? -1 : a.text > b.text ? 1 : 0),
    );
  const unique = (items: PinyinCandidate[], limit: number) => {
    const seen = new Set<string>();
    return sort(items)
      .filter((item) => !seen.has(item.text) && !!seen.add(item.text))
      .slice(0, limit);
  };
  const candidates = (input: string, requestedLimit = 9): PinyinCandidate[] => {
    const parsed = reading(input);
    if (!parsed) return [];
    const limit = Math.max(1, Math.min(512, requestedLimit));
    const beam = Math.max(12, Math.min(32, limit));
    const paths: PinyinCandidate[][] = Array.from(
      { length: parsed.letters.length + 1 },
      () => [],
    );
    paths[0]!.push({ text: "", pinyin: "", score: 0, consumed: 0 });
    let farthest = 0;
    for (let start = 0; start < parsed.letters.length; start++) {
      if (!paths[start]!.length) continue;
      paths[start] = unique(paths[start]!, beam);
      for (
        let end = start;
        end < Math.min(parsed.letters.length, start + maxLength);
        end++
      ) {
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
