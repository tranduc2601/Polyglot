import { existsSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { createHash } from "node:crypto";
import {
  validMockAdaptive,
  type CompiledTestbankForm,
} from "./mock-adaptive.js";
import { AppError } from "../../packages/runtime/security.js";
import { BoundedLruCache } from "../../packages/runtime/runtime-safety.js";
import type {
  MockExamSummary,
  MockExamQuery,
  MockExamPage,
} from "../../packages/contracts/testbank.js";

export type { CompiledTestbankForm } from "./mock-adaptive.js";
type Entry = Omit<MockExamSummary, "warningCodes"> & {
  contentSha256: string;
  issues: { code: string }[];
  searchKey?: string;
};
type Catalog = {
  schemaVersion: 1;
  revision: string;
  sources: { sourcePath: string }[];
  forms: Entry[];
};
type IndexedCatalog = Catalog & {
  byId: Map<string, Entry>;
};
const unavailable = () =>
  new AppError(503, "MOCK_EXAM_UNAVAILABLE", "Ngân hàng đề chưa sẵn sàng.");
const missing = () =>
  new AppError(404, "MOCK_EXAM_NOT_FOUND", "Không tìm thấy đề thi.");
const fold = (value: string) =>
  value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase();
export function mockExamSummary(
  form: CompiledTestbankForm | Entry,
): MockExamSummary {
  return {
    ...(form.adaptive?{adaptive:structuredClone(form.adaptive)}:{}),
    id: form.id,
    revision: form.revision,
    title: form.title,
    language: form.language,
    level: form.level,
    status: form.status,
    durationSeconds: form.durationSeconds,
    timingBasis: form.timingBasis,
    sourcePath: form.sourcePath,
    sourceHash: form.sourceHash,
    sourceStartLine: form.sourceStartLine,
    sourceEndLine: form.sourceEndLine,
    questionCount:
      "questions" in form ? form.questions.length : form.questionCount,
    subjectiveTaskCount:
      "subjectiveTasks" in form
        ? form.subjectiveTasks.length
        : form.subjectiveTaskCount,
    ...("declaredQuestionCount" in form
      ? { declaredQuestionCount: form.declaredQuestionCount }
      : {}),
    passageKinds:
      "passages" in form
        ? [...new Set(form.passages.map((passage) => passage.kind))]
        : form.passageKinds,
    warningCodes: [
      ...new Set(
        (Array.isArray(form.issues) ? form.issues : []).map(
          (issue) => issue.code,
        ),
      ),
    ],
    provenance: form.provenance,
  };
}
export interface TestbankErrataEntry {
  formId: string;
  sourceHash: string;
  formRevision?: string;
  suppressByDefault?: boolean;
  issueCodes?: string[];
  notes?: string;
  questionPatches?: Record<string, { rationale?: string }>;
}

export interface TestbankErrataOverlay {
  schemaVersion: number;
  entries: Record<string, TestbankErrataEntry>;
}

export function applyTestbankErrata(
  form: CompiledTestbankForm,
  overlay: TestbankErrataOverlay | null | undefined,
): CompiledTestbankForm {
  if (!overlay?.entries) return form;
  const entry = overlay.entries[form.id];
  if (!entry || entry.sourceHash !== form.sourceHash) return form;
  if (!entry.questionPatches || !Object.keys(entry.questionPatches).length) {
    return form;
  }
  let changed = false;
  const questions = form.questions.map((question) => {
    const patch = entry.questionPatches?.[question.id];
    if (!patch || !patch.rationale) return question;
    if (question.rationale && question.rationale.trim().length > 0) {
      return question;
    }
    changed = true;
    return { ...question, rationale: patch.rationale };
  });
  return changed ? { ...form, questions } : form;
}

export function resolveDefaultTestbankRoot(
  moduleUrl: string | URL = import.meta.url,
  cwd = process.cwd(),
): string {
  const candidates = [
    fileURLToPath(new URL("../../data/testbank/", moduleUrl)),
    fileURLToPath(new URL("../../../data/testbank/", moduleUrl)),
    join(cwd, "data", "testbank"),
  ];
  for (const candidate of candidates) {
    if (existsSync(join(candidate, "index.json"))) return candidate;
  }
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return candidates[0]!;
}

export function resolveDefaultTestbankErrataPath(
  moduleUrl: string | URL = import.meta.url,
  cwd = process.cwd(),
): string {
  const candidates = [
    fileURLToPath(new URL("../../data/testbank-errata/overlay.json", moduleUrl)),
    fileURLToPath(new URL("../../../data/testbank-errata/overlay.json", moduleUrl)),
    join(cwd, "data", "testbank-errata", "overlay.json"),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return candidates[0]!;
}

export function createTestbankStore({
  root = resolveDefaultTestbankRoot(),
  errataPath = resolveDefaultTestbankErrataPath(),
}: { root?: string; errataPath?: string | null } = {}) {
  let pending: Promise<IndexedCatalog> | undefined;
  let pendingErrata: Promise<TestbankErrataOverlay | null> | undefined;
  let lastErrataSig: string | undefined;

  const formCache = new BoundedLruCache<string, CompiledTestbankForm>({
    maxEntries: 48,
  });

  async function errata(): Promise<TestbankErrataOverlay | null> {
    if (!errataPath) return null;
    try {
      const info = await stat(errataPath);
      const sig = `${info.mtimeMs}:${info.size}`;
      if (sig !== lastErrataSig) {
        lastErrataSig = sig;
        pendingErrata = undefined;
      }
    } catch {
      lastErrataSig = undefined;
      pendingErrata = undefined;
      return null;
    }
    pendingErrata ??= readFile(errataPath, "utf8")
      .then((text) => {
        const parsed = JSON.parse(text) as TestbankErrataOverlay;
        if (
          !parsed ||
          parsed.schemaVersion !== 1 ||
          !parsed.entries ||
          typeof parsed.entries !== "object"
        ) {
          return null;
        }
        return parsed;
      })
      .catch(() => {
        pendingErrata = undefined;
        return null;
      });
    return pendingErrata;
  }
  async function catalog() {
    pending ??= readFile(join(root, "index.json"), "utf8")
      .then((text) => {
        const value = JSON.parse(text) as Catalog;
        if (
          value.schemaVersion !== 1 ||
          !/^[a-f0-9]{64}$/.test(value.revision) ||
          !Array.isArray(value.forms) ||
          !Array.isArray(value.sources) ||
          value.forms.some(
            (form) =>
              !/^testbank-[a-f0-9]{24}$/.test(form.id) ||
              !/^[a-f0-9]{64}$/.test(form.revision) ||
              !Number.isSafeInteger(form.questionCount) ||
              "questions" in form,
          )
        )
          throw unavailable();
        for (const form of value.forms) {
          form.searchKey = fold(form.title + " " + form.sourcePath.replaceAll("-", " "));
        }
        return {
          ...value,
          byId: new Map(value.forms.map((form) => [form.id, form])),
        };
      })
      .catch(() => {
        pending = undefined;
        throw unavailable();
      });
    return pending;
  }
  return {
    async search(query: MockExamQuery = {}): Promise<MockExamPage> {
      const page = query.page ?? 1,
        pageSize = query.pageSize ?? 20;
      if (
        !Number.isSafeInteger(page) ||
        page < 1 ||
        page > 100000 ||
        !Number.isSafeInteger(pageSize) ||
        pageSize < 1 ||
        pageSize > 50 ||
        (query.q?.length ?? 0) > 160 ||
        (query.sourcePath?.length ?? 0) > 240 ||
        (query.language &&
          !["en", "zh", "vi", "trilingual"].includes(query.language))
      )
        throw new AppError(400, "INVALID_INPUT", "Bộ lọc không hợp lệ.");
      const data = await catalog(),
        overlay = await errata(),
        includePartial = query.includePartial === true,
        terms = fold(query.q ?? "")
          .split(/\s+/)
          .filter(Boolean);
      const isSuppressedPartial = (form: Entry) => {
        const entry = overlay?.entries?.[form.id];
        const overlaySuppress =
          entry &&
          entry.sourceHash === form.sourceHash &&
          entry.suppressByDefault === true;
        return (
          overlaySuppress ||
          form.status === "partial" ||
          form.issues.some((issue) => issue.code === "NO_COMPLETE_OBJECTIVE_ITEMS")
        );
      };
      const all = data.forms.filter(
        (form) =>
          (includePartial || !isSuppressedPartial(form)) &&
          (!query.sourcePath || form.sourcePath === query.sourcePath) &&
          (!query.language || form.language === query.language) &&
          terms.every((term) => form.searchKey!.includes(term)),
      );
      return {
        revision: data.revision,
        items: all
          .slice((page - 1) * pageSize, page * pageSize)
          .map(mockExamSummary),
        total: all.length,
        page,
        pageSize,
        hasNextPage: page * pageSize < all.length,
        sourceCount: data.sources.length,
      };
    },
    async summary(id: string) {
      const item = (await catalog()).byId.get(id);
      if (!item) throw missing();
      return mockExamSummary(item);
    },
    async get(id: string, revision: string): Promise<CompiledTestbankForm> {
      const item = (await catalog()).byId.get(id);
      if (!item) throw missing();
      if (item.revision !== revision)
        throw new AppError(409, "MOCK_EXAM_STALE", "Đề đã được cập nhật.");
      const cacheKey = `${item.id}:${item.revision}`;
      let form = formCache.get(cacheKey);
      if (form) {
        return applyTestbankErrata(form, await errata());
      }
      try {
        const path = join(root, "forms", `${item.id}.${item.revision}.json`),
          info = await stat(path);
        if (!info.isFile() || info.size > 2 * 1024 * 1024) throw unavailable();
        const bytes = await readFile(path);
        if (
          createHash("sha256").update(bytes).digest("hex") !==
          item.contentSha256
        )
          throw unavailable();
        form = JSON.parse(bytes.toString("utf8")) as CompiledTestbankForm;
        if (
          form.id !== item.id ||
          !validMockAdaptive(form) ||
          form.revision !== revision ||
          form.questions.length > 256 ||
          form.subjectiveTasks.length > 128 ||
          form.questions.some(
            (question) =>
              !question.options.some(
                (option) => option.id === question.correctOption,
              ),
          )
        )
          throw unavailable();
        formCache.set(cacheKey, form);
        return applyTestbankErrata(form, await errata());
      } catch (error) {
        if (error instanceof AppError) throw error;
        throw unavailable();
      }
    },
    formCacheStats() {
      return formCache.stats();
    },
  };
}
