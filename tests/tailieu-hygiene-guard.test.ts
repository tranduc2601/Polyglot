import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { auditTailieuQuality, loadLockedPaths } from "../scripts/audit-tailieu-quality.mjs";
import {
  assertMutableTailieuPath,
  cleanTailieuNonLocked,
} from "../scripts/clean-tailieu-nonlocked.mjs";

function sha256(content: string): string {
  return createHash("sha256").update(content, "utf8").digest("hex");
}

test("tailieu cleaner strictly refuses locked files, honors dry-run, and cleans non-locked hygiene defects", () => {
  const root = mkdtempSync(join(tmpdir(), "tailieu-hygiene-"));
  try {
    const tailieuDir = join(root, "TaiLieu");
    const archiveDir = join(root, "archive");
    const manifestPath = join(root, "locked-manifest.txt");
    mkdirSync(tailieuDir, { recursive: true });

    const lockedFile = join(tailieuDir, "testbank-locked-sample-20-tests.md");
    const lockedOriginal = "# Locked Exam\nSource: D:\\secret\\path\\raw.md\n";
    writeFileSync(lockedFile, lockedOriginal, "utf8");

    const nonLockedWin = join(tailieuDir, "study-note-winpath.md");
    writeFileSync(
      nonLockedWin,
      "# Sample Topic\n\nTham khảo từ D:\\Desktop\\t-i-2\\raw.md và C:\\Users\\demo\\doc.md.\n",
      "utf8",
    );

    const dupOne = join(tailieuDir, "corpus-vol1.md");
    const dupTwo = join(tailieuDir, "corpus-vol1-archive.md");
    writeFileSync(dupOne, "# Shared Corpus Header\n\nNội dung tiếng Việt đầy đủ.\n", "utf8");
    writeFileSync(dupTwo, "# Shared Corpus Header\n\nNội dung bản lưu trữ tiếng Việt.\n", "utf8");

    const noViFile = join(tailieuDir, "english-only-note.md");
    writeFileSync(
      noViFile,
      "# English Idioms Note\n\nPractice idioms in daily dialogue carefully.\n",
      "utf8",
    );

    const progressFile = join(tailieuDir, "content-research-progress.md");
    writeFileSync(progressFile, "# Research Progress\n\nDraft tracker.\n", "utf8");

    writeFileSync(manifestPath, `${sha256(lockedOriginal)}  ${lockedFile}\n`, "utf8");

    const lockedSet = loadLockedPaths(manifestPath);
    assert.throws(
      () => assertMutableTailieuPath(lockedFile, lockedSet),
      /LOCKED_FILE_MUTATION_FORBIDDEN/,
    );

    // Dry-run leaves disk untouched
    const drySummary = cleanTailieuNonLocked({
      tailieuDir,
      manifestPath,
      archiveDir,
      apply: false,
    });
    assert.equal(drySummary.applied, false);
    assert.ok(drySummary.plannedEdits.length >= 3);
    assert.equal(readFileSync(lockedFile, "utf8"), lockedOriginal);
    assert.ok(readFileSync(nonLockedWin, "utf8").includes("D:\\Desktop"));
    assert.equal(existsSync(progressFile), true);

    // Apply edits non-locked files only
    const applySummary = cleanTailieuNonLocked({
      tailieuDir,
      manifestPath,
      archiveDir,
      apply: true,
    });
    assert.equal(applySummary.applied, true);
    assert.equal(readFileSync(lockedFile, "utf8"), lockedOriginal);
    assert.equal(readFileSync(nonLockedWin, "utf8").includes(":\\"), false);
    assert.ok(readFileSync(nonLockedWin, "utf8").includes("[polyglot-source]"));

    const h1A = readFileSync(dupOne, "utf8").match(/^#\s+(.+)$/m)?.[1];
    const h1B = readFileSync(dupTwo, "utf8").match(/^#\s+(.+)$/m)?.[1];
    assert.notEqual(h1A, h1B);

    assert.equal(existsSync(progressFile), false);
    assert.equal(existsSync(join(archiveDir, "content-research-progress.md")), true);

    const postAudit = auditTailieuQuality({ tailieuDir, manifestPath });
    assert.equal(postAudit.nonLockedWinPathLeaks.length, 0);
    assert.equal(postAudit.nonLockedDuplicateH1s.length, 0);
    assert.equal(postAudit.nonLockedMissingViGloss.length, 0);
    assert.equal(postAudit.unwantedRootMetaFiles.length, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
