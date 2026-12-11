import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_TESTBANK_ROOT = path.resolve(
  __dirname,
  "..",
  "data",
  "testbank",
);
export const DEFAULT_ERRATA_OUTPUT = path.resolve(
  __dirname,
  "..",
  "data",
  "testbank-errata",
  "overlay.json",
);

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

function fallbackRationaleNote(form) {
  if (typeof form.solutionMarkdown === "string" && form.solutionMarkdown.trim().length > 0) {
    return "Đáp án và phân tích chi tiết được tổng hợp trong phần Lời giải tham khảo cuối bài sau khi nộp bài.";
  }
  return "Câu hỏi đối chiếu trực tiếp từ ngữ liệu gốc trong bài thi thử.";
}

export async function buildTestbankErrata(options = {}) {
  const testbankRoot = path.resolve(
    options.testbankRoot ?? DEFAULT_TESTBANK_ROOT,
  );
  const outputPath =
    options.outputPath === null
      ? null
      : path.resolve(options.outputPath ?? DEFAULT_ERRATA_OUTPUT);

  const indexRaw = await readFile(path.join(testbankRoot, "index.json"), "utf8");
  const index = JSON.parse(indexRaw);
  const entries = {};
  let partialSuppressedForms = 0;
  let missingKeyForms = 0;
  let missingRationaleForms = 0;
  let incompleteItemForms = 0;

  for (const summary of index.forms ?? []) {
    const issueCodes = [...new Set((summary.issues ?? []).map((i) => i.code))];
    const isPartial =
      summary.status === "partial" ||
      issueCodes.includes("NO_COMPLETE_OBJECTIVE_ITEMS");
    const hasMissingKey = issueCodes.includes("MISSING_KEY");
    const hasMissingRationale = issueCodes.includes("RATIONALE_NOT_AUTHORED");
    const hasIncomplete = issueCodes.includes("INCOMPLETE_ITEM");

    if (isPartial) partialSuppressedForms += 1;
    if (hasMissingKey) missingKeyForms += 1;
    if (hasMissingRationale) missingRationaleForms += 1;
    if (hasIncomplete) incompleteItemForms += 1;

    if (
      !isPartial &&
      !hasMissingKey &&
      !hasMissingRationale &&
      !hasIncomplete
    ) {
      continue;
    }

    const questionPatches = {};
    if (hasMissingRationale && !isPartial) {
      const formPath = path.join(
        testbankRoot,
        "forms",
        `${summary.id}.${summary.revision}.json`,
      );
      const rawBytes = await readFile(formPath);
      if (sha256(rawBytes) !== summary.contentSha256) {
        throw new Error(`TESTBANK_FORM_HASH_MISMATCH: ${summary.id}`);
      }
      const form = JSON.parse(rawBytes.toString("utf8"));
      const note = fallbackRationaleNote(form);
      for (const question of form.questions ?? []) {
        if (!question.rationale || !String(question.rationale).trim()) {
          questionPatches[question.id] = { rationale: note };
        }
      }
    }

    entries[summary.id] = {
      formId: summary.id,
      sourceHash: summary.sourceHash,
      formRevision: summary.revision,
      suppressByDefault: isPartial,
      issueCodes,
      notes: isPartial
        ? "Đề chưa đủ câu trắc nghiệm hoàn chỉnh để chấm điểm tự động (ẩn khỏi danh sách mặc định)."
        : hasMissingKey
          ? "Các mục thiếu đáp án được giữ ở nhóm tự luyện không tính điểm trắc nghiệm."
          : "Bổ sung ghi chú hướng dẫn giải thích sau khi nộp bài.",
      ...(Object.keys(questionPatches).length > 0 ? { questionPatches } : {}),
    };
  }

  const overlay = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    sourceRevision: index.revision,
    stats: {
      totalForms: (index.forms ?? []).length,
      annotatedForms: Object.keys(entries).length,
      partialSuppressedForms,
      missingKeyForms,
      missingRationaleForms,
      incompleteItemForms,
    },
    entries,
  };

  if (outputPath) {
    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeFile(outputPath, `${JSON.stringify(overlay, null, 2)}\n`, "utf8");
  }

  return overlay;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  const overlay = await buildTestbankErrata();
  console.log(JSON.stringify(overlay.stats, null, 2));
}
