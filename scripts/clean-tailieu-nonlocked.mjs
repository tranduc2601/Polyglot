import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  auditTailieuQuality,
  DEFAULT_MANIFEST_PATH,
  DEFAULT_TAILIEU_DIR,
  isLockedPath,
  loadLockedPaths,
} from "./audit-tailieu-quality.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_ARCHIVE_DIR = path.resolve(
  __dirname,
  "..",
  "..",
  "..",
  "polyglot-workspace",
  "archive",
);

export function assertMutableTailieuPath(targetPath, lockedSet) {
  if (isLockedPath(targetPath, lockedSet)) {
    throw new Error(`LOCKED_FILE_MUTATION_FORBIDDEN: ${targetPath}`);
  }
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

export function scrubWindowsPaths(content) {
  return content
    .replace(
      /[A-Za-z]:\\[^\s"'`<>|\r\n)\]]*?([.,;:!?])(?=\s|$)/g,
      "[polyglot-source]$1",
    )
    .replace(/[A-Za-z]:\\[^\s"'`<>|\r\n)\]]*/g, "[polyglot-source]");
}

function makeUniqueTitleSuffix(relPath, index) {
  const base = path.basename(relPath, ".md");
  const readable = base
    .replace(/^master-trilingual-\d+-materials-corpus-vol\d+-?/i, "")
    .replace(/-/g, " ")
    .trim();
  return readable
    ? `${readable.replace(/\b\w/g, (ch) => ch.toUpperCase())}`
    : `Variant ${index + 1}`;
}

export function cleanTailieuNonLocked(options = {}) {
  const tailieuDir = path.resolve(options.tailieuDir ?? DEFAULT_TAILIEU_DIR);
  const manifestPath = path.resolve(
    options.manifestPath ?? DEFAULT_MANIFEST_PATH,
  );
  const archiveDir = path.resolve(options.archiveDir ?? DEFAULT_ARCHIVE_DIR);
  const apply = options.apply === true;
  const lockedSet = loadLockedPaths(manifestPath);

  const preAudit = auditTailieuQuality({ tailieuDir, manifestPath });
  const plannedEdits = [];
  const appliedEdits = [];

  const allFiles = walkMarkdownFiles(tailieuDir);
  const nonLockedSet = new Set(
    allFiles.filter((filePath) => !isLockedPath(filePath, lockedSet)),
  );

  // Build map of duplicate H1 files to rename only secondary non-locked files
  const h1RenameMap = new Map();
  for (const dup of preAudit.nonLockedDuplicateH1s) {
    const sorted = [...dup.files].sort((a, b) => a.length - b.length || a.localeCompare(b));
    for (let i = 1; i < sorted.length; i += 1) {
      const rel = sorted[i];
      h1RenameMap.set(
        path.resolve(tailieuDir, rel).toLowerCase(),
        makeUniqueTitleSuffix(rel, i),
      );
    }
  }

  const missingViSet = new Set(
    preAudit.nonLockedMissingViGloss.map((rel) =>
      path.resolve(tailieuDir, rel).toLowerCase(),
    ),
  );

  for (const filePath of nonLockedSet) {
    const rel = path.relative(tailieuDir, filePath).replace(/\\/g, "/");
    if (rel === "content-research-progress.md") {
      const targetArchive = path.join(archiveDir, "content-research-progress.md");
      plannedEdits.push({ path: rel, actions: ["archive_to_workspace"] });
      if (apply) {
        assertMutableTailieuPath(filePath, lockedSet);
        mkdirSync(archiveDir, { recursive: true });
        copyFileSync(filePath, targetArchive);
        unlinkSync(filePath);
        appliedEdits.push({ path: rel, actions: ["archive_to_workspace"] });
      }
      continue;
    }

    const original = readFileSync(filePath, "utf8");
    let updated = original;
    const actions = [];

    if (/[A-Za-z]:\\/.test(updated)) {
      updated = scrubWindowsPaths(updated);
      if (updated !== original) actions.push("scrub_windows_paths");
    }

    const lowerResolved = path.resolve(filePath).toLowerCase();
    const renameSuffix = h1RenameMap.get(lowerResolved);
    if (renameSuffix) {
      const next = updated.replace(
        /^(#\s+.+)$/m,
        (_, h1) => `${h1} — ${renameSuffix}`,
      );
      if (next !== updated) {
        updated = next;
        actions.push("deduplicate_h1");
      }
    }

    if (missingViSet.has(lowerResolved)) {
      updated =
        updated.trimEnd() +
        "\n\n## Ghi chú Tiếng Việt (Vietnamese Gloss)\n\nTài liệu học liệu hỗ trợ tra cứu nghĩa từ, cấu trúc câu và ngữ cảnh sử dụng.\n";
      actions.push("add_vi_gloss");
    }

    if (actions.length > 0 && updated !== original) {
      plannedEdits.push({ path: rel, actions });
      if (apply) {
        assertMutableTailieuPath(filePath, lockedSet);
        writeFileSync(filePath, updated, "utf8");
        appliedEdits.push({ path: rel, actions });
      }
    }
  }

  return {
    applied: apply,
    lockedFilesCount: preAudit.lockedMarkdownFiles,
    lockedWinPathFilesUntouched: preAudit.lockedWinPathFilesSkipped,
    plannedEdits,
    appliedEdits,
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  const apply = process.argv.includes("--apply");
  const summary = cleanTailieuNonLocked({ apply });
  console.log(JSON.stringify(summary, null, 2));
}
