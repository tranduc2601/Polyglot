import {
  closeSync,
  existsSync,
  openSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { allLessons } from "../apps/learning/content.js";
import { buildAudioCatalog } from "./audio-catalog.js";
import type { ContentLesson } from "../apps/learning/content.js";

const args = process.argv.slice(2);
const destination =
  args[0] && !args[0].startsWith("--")
    ? args.shift()!
    : "scripts/audio-input.json";
let retainedPath = existsSync(destination) ? destination : undefined;
let historicalPath: string | undefined;
for (let i = 0; i < args.length; i += 2) {
  if (!["--retain", "--history"].includes(args[i]!) || !args[i + 1])
    throw Error(
      "Usage: export-audio.ts [destination] [--retain catalog.json] [--history published-lessons.json]",
    );
  if (args[i] === "--retain") retainedPath = args[i + 1];
  else historicalPath = args[i + 1];
}
function readCatalog(path: string) {
  if (statSync(path).size > 32 * 1024 * 1024)
    throw Error(`Audio catalog file is too large: ${path}`);
  return JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/u, ""));
}
const retained = retainedPath ? readCatalog(retainedPath) : [];
const historical = historicalPath
  ? (readCatalog(historicalPath) as ContentLesson[])
  : [];
if (!Array.isArray(historical))
  throw Error("Historical published lessons must be an array");
const catalog = buildAudioCatalog(allLessons, retained, historical);
const temporary = `${destination}.${process.pid}.tmp`;
let descriptor: number | null = openSync(temporary, "wx");
try {
  writeFileSync(descriptor, JSON.stringify(catalog, null, 2) + "\n");
  closeSync(descriptor);
  descriptor = null;
  renameSync(temporary, destination);
} finally {
  if (descriptor !== null) closeSync(descriptor);
  if (existsSync(temporary)) unlinkSync(temporary);
}
console.log(
  `Exported ${catalog.length} audio texts to ${destination}; retained ${retained.length} source records`,
);
