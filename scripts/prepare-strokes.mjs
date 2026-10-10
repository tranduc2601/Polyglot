import {
  readdir,
  readFile,
  mkdir,
  writeFile,
  copyFile,
} from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { createHash } from "node:crypto";

const root = fileURLToPath(new URL("../", import.meta.url));
const args = process.argv.slice(2);
const argument = (name, fallback) => {
  const index = args.indexOf(name);
  if (index < 0) return fallback;
  if (!args[index + 1]) throw new Error(`Missing value for ${name}`);
  return path.resolve(args[index + 1]);
};
const source = argument(
  "--source",
  path.join(root, "node_modules/hanzi-writer-data"),
);
const output = argument("--output", path.join(root, "apps/web/public/strokes"));
const metadata = JSON.parse(
  await readFile(path.join(source, "package.json"), "utf8"),
);
if (!/^\d+\.\d+\.\d+$/.test(metadata.version))
  throw new Error("Invalid stroke data version");
const version = `v${metadata.version}`;
const shards = new Map();
const characters = [];
for (const name of (await readdir(source)).sort()) {
  const character = name.slice(0, -5);
  if (!name.endsWith(".json") || !/^\p{Script=Han}$/u.test(character)) continue;
  const data = JSON.parse(await readFile(path.join(source, name), "utf8"));
  if (
    !Array.isArray(data.strokes) ||
    !data.strokes.length ||
    !Array.isArray(data.medians) ||
    data.strokes.length !== data.medians.length ||
    !data.strokes.every(
      (stroke) => typeof stroke === "string" && stroke.startsWith("M"),
    ) ||
    !data.medians.every(
      (stroke) =>
        Array.isArray(stroke) &&
        stroke.length >= 2 &&
        stroke.every(
          (point) =>
            Array.isArray(point) &&
            point.length === 2 &&
            point.every(Number.isFinite),
        ),
    )
  ) {
    throw new Error(`Invalid stroke data for ${character}`);
  }
  const shard = Math.floor(character.codePointAt(0) / 256).toString(16);
  if (!shards.has(shard)) shards.set(shard, {});
  shards.get(shard)[character] = data;
  characters.push(character);
}
if (!characters.length) throw new Error("No character stroke data found");
const license = await readFile(path.join(source, "ARPHICPL.TXT"), "utf8");
const directory = path.join(output, version);
await mkdir(directory, { recursive: true });
const checksums = {};
for (const [shard, data] of shards) {
  const json = JSON.stringify(data);
  await writeFile(path.join(directory, `${shard}.json`), json);
  checksums[shard] = createHash("sha256").update(json).digest("hex");
}
await writeFile(
  path.join(directory, "manifest.json"),
  JSON.stringify({
    version: metadata.version,
    characterCount: characters.length,
    characters,
    shards: checksums,
    source: "https://github.com/chanind/hanzi-writer-data",
    license: "Arphic Public License",
  }),
);
await writeFile(path.join(output, "ARPHICPL.TXT"), license);
if (!args.includes("--source"))
  await copyFile(
    path.join(root, "node_modules/hanzi-writer/LICENSE"),
    path.join(output, "HANZI-WRITER-MIT.txt"),
  );
await writeFile(
  path.join(output, "ATTRIBUTION.md"),
  `# Chinese handwriting data\n\nStroke outlines and ordered medians: hanzi-writer-data ${metadata.version}, by David Chanin, derived from Make Me a Hanzi and Arphic Technology fonts. Copyright (C) 1999 Arphic Technology Co., Ltd. The data remains licensed under the Arphic Public License; see ARPHICPL.TXT. Unicode sharding changes packaging only; all per-character stroke paths and medians are preserved.\n\nAnimation and practice engine: Hanzi Writer by David Chanin, MIT; see HANZI-WRITER-MIT.txt.\n\nSources: https://github.com/chanind/hanzi-writer-data, https://github.com/skishore/makemeahanzi, https://github.com/chanind/hanzi-writer.\n`,
);
console.log(
  `Prepared ${characters.length} Chinese characters in ${shards.size} local shards (${version}).`,
);
