import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { readFile, writeFile } from "node:fs/promises";
import { lessons } from "../apps/learning/content.js";

function toned(value: string) {
  return value
    .toLowerCase()
    .split(/\s+/)
    .map((part) => {
      const tone = Number(part.at(-1));
      let letters = part
        .replace(/[1-5]$/, "")
        .replaceAll("u:", "ü")
        .replaceAll("v", "ü");
      if (tone < 1 || tone > 4) return letters;
      let position = letters.indexOf("a");
      if (position < 0) position = letters.indexOf("e");
      if (position < 0 && letters.includes("ou"))
        position = letters.indexOf("o");
      if (position < 0)
        position = Math.max(
          ...[...letters].map((letter, i) =>
            /[aeiouü]/.test(letter) ? i : -1,
          ),
        );
      const table: Record<string, string> = {
        a: "āáǎà",
        e: "ēéěè",
        i: "īíǐì",
        o: "ōóǒò",
        u: "ūúǔù",
        ü: "ǖǘǚǜ",
      };
      if (position >= 0 && table[letters[position]!])
        letters =
          letters.slice(0, position) +
          table[letters[position]!]![tone - 1] +
          letters.slice(position + 1);
      return letters;
    })
    .join(" ");
}
type Reading = { pinyin: string; meaning: string };
const root = new URL("../", import.meta.url);
const cedict = await readFile(new URL("data/pinyin/cedict.txt.gz", root));
const source = gunzipSync(cedict, {
  maxOutputLength: 64 * 1024 * 1024,
}).toString("utf8");
const manifestBytes = await readFile(
  new URL("apps/web/public/strokes/v2.0.1/manifest.json", root),
);
const manifest = JSON.parse(manifestBytes.toString("utf8")) as {
  version: string;
  shards: Record<string, string>;
};
const terms = new Set(
  lessons.flatMap((lesson) =>
    lesson.audioLocale.startsWith("zh")
      ? lesson.vocabulary.map((word) => word.term)
      : [],
  ),
);
try {
  const vault = JSON.parse(
    await readFile(new URL("data/vault/lessons.json", root), "utf8"),
  ) as { lessons: { audioLocale: string; vocabulary: { term: string }[] }[] };
  for (const lesson of vault.lessons)
    if (lesson.audioLocale.startsWith("zh"))
      for (const word of lesson.vocabulary) terms.add(word.term);
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
}
const characters: Record<
  string,
  {
    readings: Reading[];
    strokeCount: number | null;
    strokeData?: { version: string; shard: string; sha256: string };
  }
> = {};
const words: Record<string, string[][]> = {};
for (const line of source.split(/\r?\n/)) {
  const match = /^(\S+) (\S+) \[([^\]]+)\] \/(.+)\/$/.exec(line);
  if (!match) continue;
  const [, traditional, simplified, numbered, gloss] = match as unknown as [
    string,
    string,
    string,
    string,
    string,
  ];
  if (!/^[a-zü:]+[1-5](?: [a-zü:]+[1-5])*$/i.test(numbered)) continue;
  const pinyin = toned(numbered);
  for (const word of new Set([simplified, traditional])) {
    if (terms.has(word)) (words[word] ??= []).push(pinyin.split(" "));
    if (!/^\p{Script=Han}$/u.test(word)) continue;
    const entry = (characters[word] ??= { readings: [], strokeCount: null });
    const meaning = gloss.split("/").filter(Boolean).join("; ");
    if (
      !entry.readings.some(
        (reading) => reading.pinyin === pinyin && reading.meaning === meaning,
      )
    )
      entry.readings.push({ pinyin, meaning });
  }
}
for (const [shard, checksum] of Object.entries(manifest.shards)) {
  const bytes = await readFile(
    new URL(`apps/web/public/strokes/v2.0.1/${shard}.json`, root),
  );
  if (createHash("sha256").update(bytes).digest("hex") !== checksum)
    throw Error(`Stroke shard checksum mismatch: ${shard}`);
  const data = JSON.parse(bytes.toString("utf8")) as Record<
    string,
    { strokes: string[]; medians: unknown[] }
  >;
  for (const [character, glyph] of Object.entries(data)) {
    const entry = characters[character];
    if (!entry) continue;
    if (
      !Array.isArray(glyph.strokes) ||
      !glyph.strokes.length ||
      glyph.strokes.length !== glyph.medians.length
    )
      throw Error(`Invalid strokes: ${character}`);
    entry.strokeCount = glyph.strokes.length;
    entry.strokeData = { version: manifest.version, shard, sha256: checksum };
  }
}
for (const entry of Object.values(characters))
  entry.readings.sort(
    (a, b) =>
      Number(/surname|variant of|old variant/i.test(a.meaning)) -
      Number(/surname|variant of|old variant/i.test(b.meaning)),
  );
const sourceRevision = createHash("sha256")
  .update(cedict)
  .update(manifestBytes)
  .digest("hex");
if (Object.keys(characters).length < 1000 || !Object.keys(words).length)
  throw Error("Incomplete character dictionary; refusing to replace the index");
const index = {
  schemaVersion: 1,
  sourceRevision,
  sources: [
    {
      name: "CC-CEDICT",
      url: "https://www.mdbg.net/chinese/dictionary?page=cc-cedict",
      license: "CC-BY-SA-4.0",
      sha256: createHash("sha256").update(cedict).digest("hex"),
    },
    {
      name: "hanzi-writer-data",
      version: manifest.version,
      url: "https://github.com/chanind/hanzi-writer-data",
      license: "Arphic Public License",
      sha256: createHash("sha256").update(manifestBytes).digest("hex"),
    },
  ],
  characters,
  words,
};
await writeFile(
  new URL("apps/learning/writing-character-index.json", root),
  `${JSON.stringify(index)}\n`,
  "utf8",
);
console.log(
  JSON.stringify(
    {
      characters: Object.keys(characters).length,
      wordContexts: Object.keys(words).length,
      sourceRevision,
      bytes: Buffer.byteLength(JSON.stringify(index)),
      licenseHeaders: source
        .split("\n")
        .filter((line) => /^#.*(?:license|CC-BY|Creative Commons)/i.test(line))
        .slice(0, 5),
    },
    null,
    2,
  ),
);
