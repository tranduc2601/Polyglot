import { createHash } from "node:crypto";
import {
  readdir,
  readFile,
  mkdir,
  writeFile,
  rename,
  lstat,
} from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parsePackagedUnits } from "./compile-vault-lessons.mjs";

export const languages = ["en", "zh", "vi", "trilingual"];
export const levels = [
  "A1-A2",
  "B1-B2",
  "C1-C2",
  "HSK1-3",
  "HSK4-6",
  "HSK7-9",
  "VSTEP1-6",
];
export const categories = [
  "core-communication",
  "business-finance-law",
  "tech-ai-semiconductor",
  "quantum-deep-science",
  "idioms-hanviet-culture",
  "exam-testbank",
];
export const skills = [
  "reading",
  "listening",
  "writing",
  "speaking",
  "vocabulary",
  "grammar",
];
const hash = (text) => createHash("sha256").update(text).digest("hex");
const clean = (text) =>
  text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]*>/g, "")
    .replace(/[*`]/g, "")
    .trim();
export const searchText = (text) =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase();

export function classifyResource(path, title, body) {
  const local = searchText(`${title}\n${body.slice(0, 900)}`);
  const context = searchText(`${path}\n${title}`);
  const explicit = /\bunit\s+(en|zh|vi)-/i.exec(title)?.[1]?.toLowerCase();
  const language =
    explicit ??
    (/trilingual|tam ngu/.test(context) || (/tieng anh/.test(local) && /tieng trung/.test(local)) || ["EN", "ZH", "VN"].every(label => new RegExp(`\\b${label}\\s*:`, "iu").test(body))
      ? "trilingual"
      : /english|tieng anh|(?:^|[-/])en[-/]/.test(context)
        ? "en"
        : /chinese|tieng trung|hsk|(?:^|[-/])zh[-/]/.test(context)
          ? "zh"
          : /vietnamese|tieng viet|vstep/.test(context)
            ? "vi"
            : "trilingual");
  const foundLevels = new Set();
  for (const match of local.matchAll(/\b([abc][12])\b/g))
    foundLevels.add(
      `${match[1][0].toUpperCase()}1-${match[1][0].toUpperCase()}2`,
    );
  for (const match of local.matchAll(
    /hsk\s*[-:]?\s*([1-9])(?:\s*[-–—]\s*([1-9]))?/g,
  )) {
    for (let n = +match[1]; n <= +(match[2] ?? match[1]); n++)
      foundLevels.add(n <= 3 ? "HSK1-3" : n <= 6 ? "HSK4-6" : "HSK7-9");
  }
  const unitZh = /\bunit\s+zh-(0?[1-9])-/i.exec(title);
  if (unitZh)
    foundLevels.add(
      +unitZh[1] <= 3 ? "HSK1-3" : +unitZh[1] <= 6 ? "HSK4-6" : "HSK7-9",
    );
  if (/vstep/.test(`${context} ${local}`)) foundLevels.add("VSTEP1-6");
  const topic = searchText(`${path} ${title}`);
  const category =
    /exam|testbank|test.bank|ielts|cpe|vstep|de thi|thi chuan|simulations|viva voce/.test(
      topic,
    )
      ? "exam-testbank"
      : /quantum|luong tu|cosmo|astro|space|universe|vu tru|biomed|y sinh|energy|nang luong|paleo|paleoclimat|climate|holocene|pleistocene|quaternary|glaci|8\.2-?ka|agassiz|oceanograph|atmospher|teleconnection|meltwater|neolithic|anatolia|ecolog|geoarchaeolog|homo|archae|isotope|tectonic|sediment|qubit|topolog|superconduc|photonic|plasmon|graphene|perovskite|spintronic|neuromorphic|spin|dna|crispr|oncology|cardio|virolog|immunolog|geolog|physics|vat ly|dirac|semimetal|chiral|cdw|tas2|charge density|mott|hydrodynamic|fermion|kinetics|dong hoc|aerodynamic|aviation|aerospace|condensed matter|battery|lithium|photovoltaic|propulsion|orbital|satellite/.test(
            topic,
          )
        ? "quantum-deep-science"
        : /tech|ai\b|artificial|semiconductor|ban dan|data.science|6g|comput|robot|cyber|khoa hoc du lieu|transistor|lithography|materials corpus|software|cryptograph|compiler|distributed|kubernetes|silicon|wafer|asic|fpga|gpu|tensor/.test(
              topic,
            )
          ? "tech-ai-semiconductor"
          : /business|finance|law|logistics|kinh te|tai chinh|luat|trade|supply.chain|doanh nghiep|thuong mai|macroeconom|monetary|central bank|fiscal|antitrust|arbitration|treaty|jurisdiction|bankruptcy|derivatives|valuation|tariff|maritime/.test(
                topic,
              )
            ? "business-finance-law"
            : /idiom|han.viet|culture|reader|truyen|thanh ngu|van hoa|poet|literature/.test(
                  topic,
                )
              ? "idioms-hanviet-culture"
              : "core-communication";
  const inferredLevel = foundLevels.size === 0;
  if (inferredLevel) {
    const advancedDomain =
      category === "quantum-deep-science" ||
      category === "tech-ai-semiconductor" ||
      category === "business-finance-law" ||
      category === "exam-testbank";
    if (
      advancedDomain ||
      /viva voce|chuyen gia|expert|theoretical|monograph|luan an|nguyen ly|dong hoc|kinetics|dirac|semimetal|quantum|chiral|holocene|paleoclimat|oceanograph|neolithic|advanced|chuyen sau|hoc thuat/.test(
        topic,
      )
    ) {
      foundLevels.add(
        language === "zh"
          ? "HSK7-9"
          : language === "vi"
            ? "VSTEP1-6"
            : "C1-C2",
      );
    } else if (
      /\b(?:a1|a2|beginner|basics|greetings|foundation)\b|so cap|nhap mon|co ban|chao hoi|hang ngay|nen tang/.test(
        topic,
      )
    ) {
      foundLevels.add(
        language === "zh"
          ? "HSK1-3"
          : language === "vi"
            ? "VSTEP1-6"
            : "A1-A2",
      );
    } else {
      foundLevels.add(
        language === "zh"
          ? "HSK4-6"
          : language === "vi"
            ? "VSTEP1-6"
            : "B1-B2",
      );
    }
  }
  const all = searchText(`${title} ${body}`);
  const skillTags = skills.filter((skill) =>
    ({
      reading: /reading|doc hieu|bai doc|reader|阅读/,
      listening: /listening|nghe|听力|audio/,
      writing: /writing|viet|handwriting|typing|书写|写作/,
      speaking: /speaking|noi|pronunciation|phat am|口语/,
      vocabulary: /vocabulary|tu vung|lexis|词汇/,
      grammar: /grammar|ngu phap|语法/,
    })[skill].test(all),
  );
  if (!skillTags.length) skillTags.push("reading");
  return {
    language,
    level: [...foundLevels][0],
    levels: levels.filter((level) => foundLevels.has(level)),
    inferredLevel,
    category,
    skillTags,
  };
}

async function markdownPaths(root, directory = root, warnings = []) {
  const result = [];
  for (const entry of (await readdir(directory, { withFileTypes: true })).sort(
    (a, b) => a.name.localeCompare(b.name, "en"),
  )) {
    const path = join(directory, entry.name);
    if (entry.isSymbolicLink()) {
      warnings.push(
        `Skipped symlink: ${relative(root, path).replaceAll("\\", "/")}`,
      );
      continue;
    }
    if (entry.isDirectory())
      result.push(...(await markdownPaths(root, path, warnings)));
    else if (entry.isFile() && /\.md$/i.test(entry.name)) result.push(path);
  }
  return result;
}

export async function buildVault({ sourceRoot, outputRoot } = {}) {
  sourceRoot = resolve(
    sourceRoot ?? fileURLToPath(new URL("../../../TaiLieu/", import.meta.url)),
  );
  if ((await lstat(sourceRoot)).isSymbolicLink())
    throw Error("Source root must not be a symlink");
  if (
    outputRoot &&
    (!relative(sourceRoot, resolve(outputRoot)).startsWith("..") ||
      resolve(outputRoot) === sourceRoot)
  )
    throw Error("Output must be outside the read-only source");
  const warnings = [],
    sources = [],
    items = [],
    lessons = [];
  if (outputRoot)
    await mkdir(join(resolve(outputRoot), "documents"), { recursive: true });
  for (const path of await markdownPaths(sourceRoot, sourceRoot, warnings)) {
    const bytes = await readFile(path);
    const sourcePath = relative(sourceRoot, path).replaceAll("\\", "/");
    const sha256 = hash(bytes),
      sourceId = `doc-${hash(sourcePath).slice(0, 24)}`;
    const markdown = bytes
      .toString("utf8")
      .replace(/^\uFEFF/, "")
      .replace(/\r\n?/g, "\n")
      .replace(/\[([^\]]+)\]\((?:file:\/\/\/|[A-Za-z]:[\\/])[^)]*\)/g, "$1")
      .replace(/<a\s+[^>]*>\s*<\/a>/gi, "");
    const lines = markdown.split("\n");
    const title = clean(
      lines.find((line) => /^#\s+/.test(line))?.replace(/^#\s+/, "") ??
        sourcePath.replace(/\.md$/i, ""),
    );
    sources.push({
      id: sourceId,
      path: sourcePath,
      sha256,
      bytes: bytes.length,
    });
    if (outputRoot) {
      try {
        await writeFile(
          join(resolve(outputRoot), "documents", `${sha256}.md`),
          markdown,
          { encoding: "utf8", flag: "wx" },
        );
      } catch (error) {
        if (error.code !== "EEXIST") throw error;
      }
    }
    if (
      /(?:^|\/)master-packaged-(english-units|chinese-units|units-expansion-pack|practical-cycle-(?:2[789]|30)|practical-cycle-foundations)\.md$/.test(
        sourcePath,
      )
    ) {
      const compiled = parsePackagedUnits(markdown, sourcePath, sha256);
      lessons.push(...compiled);
      const units = [...markdown.matchAll(/^## UNIT\s+([^:]+):/gm)].map(
        (match) => match[1],
      );
      const omitted = units.filter(
        (unit) =>
          !compiled.some((lesson) => lesson.vaultSource.originalUnit === unit),
      );
      if (omitted.length)
        warnings.push(
          `Not runnable (missing passage/vocabulary or course mapping): ${sourcePath}: ${omitted.join(", ")}`,
        );
    }
    const headings = [{ start: 0, title, depth: 1 }];
    let fenced = false;
    lines.forEach((line, start) => {
      if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
      if (fenced) return;
      const match = /^(#{2})\s+(.+)/.exec(line);
      if (match && !/muc luc|table of contents/i.test(searchText(match[2])))
        headings.push({
          start,
          title: clean(match[2]),
          depth: match[1].length,
        });
    });
    const occurrence = new Map();
    for (let i = 0; i < headings.length; i++) {
      const heading = headings[i];
      const end =
        headings.slice(i + 1).find((next) => next.depth <= heading.depth)
          ?.start ?? lines.length;
      const body = lines.slice(heading.start, end).join("\n").trim();
      if (body.length < 40 && heading.depth !== 1) continue;
      const ordinal = (occurrence.get(heading.title) ?? 0) + 1;
      occurrence.set(heading.title, ordinal);
      items.push({
        id: `vault-${hash(`${sourcePath}\n${heading.title}\n${ordinal}`).slice(0, 24)}`,
        title: heading.title,
        kind: heading.depth === 1 ? "document" : "section",
        ...classifyResource(sourcePath, heading.title, body),
        sourceId,
        sourcePath,
        sourceHash: sha256,
        startLine: heading.start + 1,
        endLine: end,
        excerpt: clean(body.replace(/^#{1,6} .+$/gm, ""))
          .replace(/\s+/g, " ")
          .slice(0, 360),
        searchText: searchText(
          `${sourcePath} ${heading.title} ${clean(body).slice(0, 1200)}`,
        ),
      });
    }
  }
  const revision = hash(JSON.stringify({ sources, items, lessons, warnings }));
  const catalog = {
    schemaVersion: 1,
    revision,
    taxonomy: { languages, levels, categories, skills },
    sources,
    items,
    warnings,
  };
  if (outputRoot) {
    outputRoot = resolve(outputRoot);
    const lessonTarget = join(outputRoot, "lessons.json");
    await writeFile(
      `${lessonTarget}.${process.pid}.tmp`,
      `${JSON.stringify({ schemaVersion: 1, revision, lessons })}\n`,
      "utf8",
    );
    await rename(`${lessonTarget}.${process.pid}.tmp`, lessonTarget);
    const target = join(outputRoot, "catalog.json");
    const temporary = `${target}.${process.pid}.tmp`;
    await writeFile(temporary, `${JSON.stringify(catalog)}\n`, "utf8");
    await rename(temporary, target);
  }
  return catalog;
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  const catalog = await buildVault({
    sourceRoot: process.argv[2],
    outputRoot:
      process.argv[3] ??
      fileURLToPath(new URL("../data/vault/", import.meta.url)),
  });
  console.log(
    JSON.stringify(
      {
        revision: catalog.revision,
        sources: catalog.sources.length,
        resources: catalog.items.length,
        warnings: catalog.warnings,
        categories: Object.fromEntries(
          categories.map((category) => [
            category,
            catalog.items.filter((item) => item.category === category).length,
          ]),
        ),
      },
      null,
      2,
    ),
  );
}
