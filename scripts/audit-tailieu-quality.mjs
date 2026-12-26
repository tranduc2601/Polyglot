import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_TAILIEU_DIR = path.resolve(
  __dirname,
  "..",
  "..",
  "..",
  "TaiLieu",
);
export const DEFAULT_MANIFEST_PATH = path.resolve(
  __dirname,
  "..",
  "..",
  "..",
  "agent-bridge",
  "locked-manifest.txt",
);
export const DEFAULT_REPORT_PATH = path.resolve(
  __dirname,
  "..",
  "..",
  "..",
  "polyglot-workspace",
  "reports",
  "tailieu-quality-audit.json",
);

const WIN_PATH_RE = /[A-Za-z]:\\/;
const VI_DIACRITIC_RE =
  /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/gi;

export function hasVietnameseGloss(content) {
  const bodyWithoutBoilerplate = content
    .replace(/^\*\*Target Standards:\*\*.*$/gim, "")
    .replace(/^\*\*Provenance:\*\*.*$/gim, "");
  const matches = bodyWithoutBoilerplate.match(VI_DIACRITIC_RE);
  return (matches?.length ?? 0) >= 8;
}

export function loadLockedPaths(manifestPath = DEFAULT_MANIFEST_PATH) {
  const locked = new Set();
  if (!existsSync(manifestPath)) return locked;
  const raw = readFileSync(manifestPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const match = line.match(/^[0-9a-f]{64}\s+(.+)$/i);
    if (!match) continue;
    locked.add(path.resolve(match[1].trim()).toLowerCase());
  }
  return locked;
}

export function isLockedPath(targetPath, lockedSet) {
  const resolved = path.resolve(targetPath).toLowerCase();
  if (lockedSet.has(resolved)) return true;
  if (/^testbank-.*\.md$/i.test(path.basename(targetPath))) return true;
  return false;
}

function walkMarkdownFiles(dir) {
  if (!existsSync(dir)) return [];
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkMarkdownFiles(full));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) {
      results.push(full);
    }
  }
  return results.sort();
}

export function validateGradedReaderStructure(content) {
  const issues = [];
  if (!/^#\s+.+/m.test(content)) issues.push("missing_h1_title");
  if (!hasVietnameseGloss(content)) issues.push("missing_vi_gloss");
  const hasReading = /^##\s+(?:1\.|.*?(?:Bài đọc|Reading|Passage))/im.test(content);
  const hasVocab = /^##\s+(?:2\.|.*?(?:Từ vựng|Vocabulary|Lexicon))/im.test(content);
  const hasGrammar = /^##\s+(?:3\.|.*?(?:Ngữ pháp|Grammar|Structure))/im.test(content);
  const hasComprehension = /^##\s+(?:4\.|.*?(?:Đọc hiểu|Comprehension|Questions|Check))/im.test(
    content,
  );
  const hasPractice = /^##\s+(?:5\.|.*?(?:Thực hành|Practice|Prompt))/im.test(content);
  if (!hasReading) issues.push("missing_part_1_passage");
  if (!hasVocab) issues.push("missing_part_2_vocabulary");
  if (!hasGrammar) issues.push("missing_part_3_grammar");
  if (!hasComprehension) issues.push("missing_part_4_comprehension");
  if (!hasPractice) issues.push("missing_part_5_practice");
  return issues;
}

export function auditTailieuQuality(options = {}) {
  const tailieuDir = path.resolve(options.tailieuDir ?? DEFAULT_TAILIEU_DIR);
  const manifestPath = path.resolve(
    options.manifestPath ?? DEFAULT_MANIFEST_PATH,
  );
  const lockedSet = loadLockedPaths(manifestPath);
  const files = walkMarkdownFiles(tailieuDir);

  const lockedFiles = [];
  const nonLockedFiles = [];
  const nonLockedWinPathLeaks = [];
  const lockedWinPathCount = { count: 0 };
  const h1GroupsNonLocked = new Map();
  const nonLockedMissingViGloss = [];
  const unwantedRootMetaFiles = [];
  const gradedReaders = [];
  const gradedReaderFailures = [];

  for (const filePath of files) {
    const rel = path.relative(tailieuDir, filePath).replace(/\\/g, "/");
    const locked = isLockedPath(filePath, lockedSet);
    const content = readFileSync(filePath, "utf8");

    if (locked) {
      lockedFiles.push(rel);
      if (WIN_PATH_RE.test(content)) lockedWinPathCount.count += 1;
      continue;
    }

    nonLockedFiles.push(rel);

    if (rel === "content-research-progress.md") {
      unwantedRootMetaFiles.push(rel);
    }

    if (WIN_PATH_RE.test(content)) {
      nonLockedWinPathLeaks.push(rel);
    }

    const h1Match = content.match(/^#\s+(.+)$/m);
    if (h1Match) {
      const h1 = h1Match[1].trim();
      const group = h1GroupsNonLocked.get(h1) ?? [];
      group.push(rel);
      h1GroupsNonLocked.set(h1, group);
    }

    const base = path.basename(filePath).toLowerCase();
    if (
      base !== "readme.md" &&
      rel !== "content-research-progress.md" &&
      base !== "00-index.md" &&
      !/(?:^|\/)staging\//.test(rel) &&
      !hasVietnameseGloss(content)
    ) {
      nonLockedMissingViGloss.push(rel);
    }

    if (/(?:^|\/)graded-readers\//.test(rel) && base !== "readme.md" && base !== "00-index.md") {
      const issues = validateGradedReaderStructure(content);
      gradedReaders.push({ path: rel, valid: issues.length === 0, issues });
      if (issues.length > 0) {
        gradedReaderFailures.push({ path: rel, issues });
      }
    }
  }

  const nonLockedDuplicateH1s = [];
  for (const [title, group] of h1GroupsNonLocked.entries()) {
    if (group.length > 1) {
      nonLockedDuplicateH1s.push({ title, files: group });
    }
  }

  const report = {
    scannedAt: new Date().toISOString(),
    tailieuDir: "[tailieu-root]",
    totalMarkdownFiles: files.length,
    lockedMarkdownFiles: lockedFiles.length,
    nonLockedMarkdownFiles: nonLockedFiles.length,
    lockedWinPathFilesSkipped: lockedWinPathCount.count,
    nonLockedWinPathLeaks,
    nonLockedDuplicateH1s,
    nonLockedMissingViGloss,
    unwantedRootMetaFiles,
    gradedReaderCount: gradedReaders.length,
    gradedReaderValidCount: gradedReaders.filter((r) => r.valid).length,
    gradedReaderFailures,
  };

  if (options.writeReportPath) {
    mkdirSync(path.dirname(options.writeReportPath), { recursive: true });
    writeFileSync(options.writeReportPath, JSON.stringify(report, null, 2), "utf8");
  }

  return report;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  const report = auditTailieuQuality({
    writeReportPath: DEFAULT_REPORT_PATH,
  });
  console.log(JSON.stringify(report, null, 2));
}
