import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { FastifyInstance } from "fastify";
import { objectSchema, principalOf } from "../../packages/runtime/http.js";
import { AppError } from "../../packages/runtime/security.js";
import {
  vaultLanguages,
  vaultLevels,
  vaultCategories,
  vaultSkills,
  type VaultQuery,
  type VaultResource,
  type VaultPage,
  type VaultResourceDetail,
} from "../../packages/contracts/vault.js";
import {
  expandMultilingualQuery,
  normalizeSearchText,
  scoreMultilingualMatch,
} from "../../packages/contracts/multilingual-search.js";

type Catalog = {
  schemaVersion: 1;
  revision: string;
  items: (VaultResource & { searchText: string })[];
};
type IndexedCatalog = Catalog & {
  byId: Map<string, Catalog["items"][number]>;
  normPrimary: WeakMap<Catalog["items"][number], string>;
  normSecondary: WeakMap<Catalog["items"][number], string>;
  normTags: WeakMap<Catalog["items"][number], string>;
};

const ANSWER_KEY_HEADING =
  /^(?:section\s*\d*\s*[:\-–.]?\s*|phần\s*\d*\s*[:\-–.]?\s*)?(?:answer\s*key|answers?\s*(?:&|and)?\s*explanations?|đáp\s*án(?:\s*và\s*giải\s*thích)?|giải\s*thích\s*đáp\s*án|bài\s*mẫu|model\s*(?:defense|answer|solution)|sample\s*(?:answer|response)|scoring\s*(?:rubric|key)|rubric|transcript\s*&\s*key)\b/i;

export function sanitizeVaultMarkdown(
  markdown: string,
  category: string,
): string {
  const scrubbedPaths = markdown.replace(
    /[A-Za-z]:\\(?:[^\s`"'<>|)\]]+)/g,
    "[redacted-path]",
  );
  if (category !== "exam-testbank") return scrubbedPaths;

  const lines = scrubbedPaths.split(/\r?\n/);
  const filtered: string[] = [];
  let skipHeadingLevel = 0;
  let inCodeFence = false;
  for (const line of lines) {
    if (/^\s*```/.test(line)) inCodeFence = !inCodeFence;
    if (!inCodeFence) {
      const heading = /^(#{1,6})\s+(.+?)\s*$/.exec(line);
      if (heading) {
        const level = heading[1]!.length;
        const headingText = heading[2]!.replace(/[*_`]/g, "").trim();
        if (skipHeadingLevel > 0 && level <= skipHeadingLevel) {
          skipHeadingLevel = 0;
        }
        if (skipHeadingLevel === 0 && ANSWER_KEY_HEADING.test(headingText)) {
          skipHeadingLevel = level;
          continue;
        }
      }
    }
    if (skipHeadingLevel > 0) continue;
    filtered.push(line);
  }
  return filtered
    .join("\n")
    .replace(
      /^[\s>*-]*\*{0,2}(?:correct\s*answer|answer\s*key|key|đáp\s*án\s*(?:đúng)?)\*{0,2}\s*[:：].*$/gim,
      "[Redacted Answer Key]",
    )
    .replace(/\s*[([]\s*(?:ĐÚNG|CORRECT(?:\s+ANSWER)?)\s*[)\]]/gi, "")
    .trim();
}
const invalid = () =>
  new AppError(400, "INVALID_INPUT", "Bộ lọc kho học liệu không hợp lệ.");
const unavailable = () =>
  new AppError(503, "VAULT_UNAVAILABLE", "Kho học liệu chưa sẵn sàng.");
const missing = () =>
  new AppError(404, "VAULT_RESOURCE_NOT_FOUND", "Không tìm thấy học liệu.");
function bounded(value: number | undefined, fallback: number, max: number) {
  const result = value ?? fallback;
  if (!Number.isSafeInteger(result) || result < 1 || result > max)
    throw invalid();
  return result;
}
function selections<T extends string>(
  value: T[] | undefined,
  allowed: readonly T[],
): T[] {
  if (value === undefined) return [];
  if (
    !Array.isArray(value) ||
    value.length > allowed.length ||
    value.some((item) => !allowed.includes(item))
  )
    throw invalid();
  return [...new Set(value)];
}
const EXCLUDED_VAULT_FILE_RE =
  /(?:^|\/)(?:content-research-progress\.md|[^/]*progress[^/]*\.md|readme[^/]*\.md|_meta[^/]*\.md)$/iu;
const INTERNAL_TRACKER_RE =
  /(?:PERPETUAL\s+GOAL\s+ACTIVE|Chế\s*độ\s*vận\s*hành:\s*\/goal)/iu;

export function isExcludedVaultItem(item: {
  sourcePath: string;
  title: string;
  excerpt: string;
}): boolean {
  const pathNorm = item.sourcePath.replaceAll("\\", "/").trim();
  if (EXCLUDED_VAULT_FILE_RE.test(pathNorm)) return true;
  if (
    INTERNAL_TRACKER_RE.test(item.title) ||
    INTERNAL_TRACKER_RE.test(item.excerpt)
  )
    return true;
  return false;
}

export function sanitizeVaultExcerpt(raw: string): string {
  if (!raw) return "";
  let text = raw
    .replace(/[A-Za-z]:\\(?:[^\s`"'<>|)\]]+)/g, "")
    .replace(/TaiLieu\/[^\s|]+/gi, "")
    .replace(/^---\s*/g, "")
    .replace(/\s+---\s+/g, " ")
    .replace(
      /(?:^|\s)[-•*]?\s*THÔNG\s+TIN\s+(?:ĐỊNH\s+DANH\s+VĂN\s+BẢN|CHUYÊN\s+KHẢO|TẬP\s+NGỮ\s+LIỆU)\s*(?:\([^)]*(?:METADATA|VOLUME|CORPUS)[^)]*\))?/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*Bản\s+Quyền\s*&\s*Định\s+Danh\s+Tài\s+Liệu\s*(?:\([^)]*Metadata[^)]*\))?/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*(?:Dải\s+chỉ\s+mục\s+bài\s+học|Unit\s+Index\s+Range|Total\s+Academic\s+(?:Units|Learning\s+Units)\s+in\s+Volume)\s*(?:\([^)]*\))?\s*:\s*(?:UNIT\s*\d+(?:\s+(?:đến|to|-|–)\s+UNIT\s*\d+)?|\d+)?/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*(?:Document\s+ID|Monograph\s+ID|Dossier\s+ID|Corpus\s+Suite\s+ID|Corpus\s+Identifier|Tập\s+phân\s+loại|Tập\s+hồ\s+sơ(?:\s+lưu\s+trữ)?|Lưu\s+trữ|Mã\s+tài\s+liệu|Mã\s+chuyên\s+khảo|Mã\s+tập\s+ngữ\s+liệu|Mã\s+hồ\s+sơ(?:\s+lưu\s+trữ)?)\s*(?:\([^)]*\))?\s*:[ \t]*(?:(?:Dossier\s*\d+|Cycle\s*\d+|\d+\s*\/\s*\d+|(?!(?:Dải|Unit|Lĩnh|Subject|Chủ|Phân|Chuyên|Tiêu|Cấp|Hậu|Trilingual|Nhãn|Ghi|Số|Chu|Mã|Tập|Dossier\s+(?:ID|Number|Sequence)|Document\s+ID|Corpus\s+(?:Suite|Identifier)|PROVENANCE|Total\s+Academic)\b)[A-Za-z0-9._/-]+)(?:\s+of\s+\d+\s*(?:\([^)]*\))?)?)?/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*(?:Dossier\s+Number|Dossier\s+Sequence(?:\s+Number)?|Số\s+thứ\s+tự\s+(?:dossier|hồ\s+sơ))\s*(?:\([^)]*\))?\s*:\s*\d+(?:\s*\/\s*\d+)?/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*(?:Chu\s+kỳ\s+(?:nghiên\s+cứu|sản\s+xuất|thực\s+thi)|Cycle\s+Milestone)\s*(?:\([^)]*\))?\s*:\s*(?:Cycle\s*)?\d+\b/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*(?:Nhãn\s+xuất\s+xứ(?:\s+bắt\s+buộc)?|Ghi\s+chú\s+nguồn\s+gốc\s+xuất\s+xứ|Provenance)\s*(?:\([^)]*\))?\s*:\s*/gi,
      " ",
    )
    .replace(/>\s*\[!IMPORTANT\]\s*(?:>\s*)?/gi, " ")
    .replace(/PROVENANCE\s+NOTICE\s*:\s*AI-SYNTHESIZED(?:\s*\/\s*DO\s+AI\s+TẠO)?/gi, " ")
    .replace(/\[(?:▶\s*)?PERPETUAL\s+GOAL[^\]]*\]/gi, "")
    .replace(/\[PROVENANCE:[^\]]*\]/gi, "");
  // Strip Markdown pipe table header separators and pipes
  text = text
    .replace(/\|(?:\s*:?-{2,}:?\s*\|)+/g, " ")
    .replace(/\|+/g, " ")
    .replace(/(?:^|\s)[-*]\s+(?=[A-ZÀ-Ỹa-zà-ỹ0-9])/g, " ");
  // Strip raw LaTeX/TeX delimiters and commands
  text = text
    .replace(/\$\$([^$]+)\$\$/g, "$1")
    .replace(/\$([^$\n]+)\$/g, "$1")
    .replace(/\\(?:text|mathrm|mathbf|mathit|mathcal|operatorname)\{([^}]*)\}/g, "$1")
    .replace(/\bext\{([^}]*)\}/g, "$1")
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, "$1/$2")
    .replace(/[_^]\{([^}]*)\}/g, "$1")
    .replace(/\\([A-Za-z]+)/g, "$1")
    .replace(/[{}]/g, "");
  return text
    .replace(/\s+/g, " ")
    .replace(/^[\s\-–—/|]+|[\s\-–—/|]+$/g, "")
    .trim();
}

function publicResource(item: Catalog["items"][number]): VaultResource {
  const { searchText: _searchText, ...resource } = item;
  return {
    ...resource,
    excerpt: sanitizeVaultExcerpt(resource.excerpt),
  };
}

export function createVaultStore({
  root = fileURLToPath(new URL("../../data/vault/", import.meta.url)),
} = {}) {
  let pending: Promise<IndexedCatalog> | undefined;
  async function catalog() {
    pending ??= readFile(join(root, "catalog.json"), "utf8")
      .then((text) => {
        const data = JSON.parse(text) as Catalog;
        if (
          data.schemaVersion !== 1 ||
          !/^[a-f0-9]{64}$/.test(data.revision) ||
          !Array.isArray(data.items) ||
          data.items.some(
            (item) =>
              !/^vault-[a-f0-9]{24}$/.test(item.id) ||
              !/^[a-f0-9]{64}$/.test(item.sourceHash) ||
              typeof item.searchText !== "string" ||
              !Array.isArray(item.levels) ||
              !Array.isArray(item.skillTags),
          )
        )
          throw unavailable();
        const cleanItems = data.items.filter((item) => !isExcludedVaultItem(item));
        const normPrimary = new WeakMap<Catalog["items"][number], string>();
        const normSecondary = new WeakMap<Catalog["items"][number], string>();
        const normTags = new WeakMap<Catalog["items"][number], string>();
        for (const item of cleanItems) {
          normPrimary.set(item, normalizeSearchText(item.title));
          normSecondary.set(item, normalizeSearchText(item.searchText));
          const langWords =
            item.language === "en"
              ? ["english"]
              : item.language === "zh"
                ? ["chinese", "mandarin"]
                : item.language === "vi"
                  ? ["vietnamese"]
                  : ["trilingual", "english", "chinese", "vietnamese"];
          normTags.set(
            item,
            [
              item.language,
              ...langWords,
              item.category,
              ...item.levels,
              ...item.skillTags,
            ]
              .map(normalizeSearchText)
              .filter(Boolean)
              .join(" "),
          );
        }
        return {
          ...data,
          items: cleanItems,
          byId: new Map(cleanItems.map((item) => [item.id, item])),
          normPrimary,
          normSecondary,
          normTags,
        };
      })
      .catch(() => {
        pending = undefined;
        throw unavailable();
      });
    return pending;
  }
  return {
    async search(query: VaultQuery = {}): Promise<VaultPage> {
      const page = bounded(query.page, 1, 100000),
        pageSize = bounded(query.pageSize, 20, 100);
      if (
        query.q !== undefined &&
        (typeof query.q !== "string" || query.q.length > 160)
      )
        throw invalid();
      if (
        query.kind !== undefined &&
        !["document", "section"].includes(query.kind)
      )
        throw invalid();
      const languages = selections(query.language, vaultLanguages),
        levels = selections(query.level, vaultLevels);
      const categories = selections(query.category, vaultCategories),
        skills = selections(query.skillTags, vaultSkills);
      const rawQ = query.q?.trim() ?? "";
      const expanded = rawQ ? expandMultilingualQuery(rawQ) : null;
      const data = await catalog();
      // Summary metadata only stays resident; full Markdown is read on demand.
      const facetFiltered = data.items.filter(
        (item) =>
          (!languages.length || languages.includes(item.language)) &&
          (!levels.length ||
            levels.some((level) => item.levels.includes(level))) &&
          (!categories.length || categories.includes(item.category)) &&
          skills.every((skill) => item.skillTags.includes(skill)) &&
          (!query.kind || query.kind === item.kind),
      );
      let matched: Catalog["items"];
      if (!expanded || !expanded.normalizedQuery) {
        matched = facetFiltered;
      } else {
        const scored = facetFiltered
          .map((item, idx) => {
            const m = scoreMultilingualMatch(
              expanded,
              {
                primary: data.normPrimary.get(item) ?? "",
                secondary: data.normSecondary.get(item) ?? "",
                tags: [data.normTags.get(item) ?? ""],
              },
              true,
            );
            return { item, idx, ...m };
          })
          .filter((entry) => entry.score > 0);
        const strictHits = scored.filter((entry) => entry.strictMatch);
        const pool = strictHits.length > 0 ? strictHits : scored;
        matched = pool
          .sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score;
            return a.idx - b.idx;
          })
          .map((entry) => entry.item);
      }
      const facets: VaultPage["facets"] = {
        languages: vaultLanguages.map((value) => ({ value, count: 0 })),
        levels: vaultLevels.map((value) => ({ value, count: 0 })),
        categories: vaultCategories.map((value) => ({ value, count: 0 })),
        skills: vaultSkills.map((value) => ({ value, count: 0 })),
      };
      for (const item of matched) {
        const langFacet = facets.languages.find((facet) => facet.value === item.language);
        if (langFacet) langFacet.count++;
        const catFacet = facets.categories.find((facet) => facet.value === item.category);
        if (catFacet) catFacet.count++;
        for (const facet of facets.levels)
          if (item.levels.includes(facet.value)) facet.count++;
        for (const facet of facets.skills)
          if (item.skillTags.includes(facet.value)) facet.count++;
      }
      return {
        revision: data.revision,
        items: matched
          .slice((page - 1) * pageSize, page * pageSize)
          .map(publicResource),
        total: matched.length,
        page,
        pageSize,
        pageCount: Math.ceil(matched.length / pageSize),
        hasNextPage: page * pageSize < matched.length,
        facets,
      };
    },
    async resource(id: string): Promise<VaultResourceDetail> {
      if (!/^vault-[a-f0-9]{24}$/.test(id)) throw missing();
      const data = await catalog(),
        item = data.byId.get(id);
      if (!item) throw missing();
      let markdown: string;
      try {
        markdown = (
          await readFile(
            join(root, "documents", `${item.sourceHash}.md`),
            "utf8",
          )
        )
          .split("\n")
          .slice(item.startLine - 1, item.endLine)
          .join("\n")
          .trim();
      } catch {
        throw unavailable();
      }
      return {
        ...publicResource(item),
        revision: data.revision,
        markdown: sanitizeVaultMarkdown(markdown, item.category),
      };
    },
  };
}

type VaultHttpQuery = {
  q?: string;
  language?: string;
  level?: string;
  category?: string;
  skillTags?: string;
  kind?: "document" | "section";
  page?: number;
  pageSize?: number;
};
export function registerVaultRoutes(
  app: FastifyInstance,
  secret: string,
  store = createVaultStore(),
  options: {
    isSourceLockedForUser?: (userId: string, sourceHash: string) => Promise<boolean>;
  } = {},
) {
  const filters = { type: "string", maxLength: 200 };
  app.get<{ Querystring: VaultHttpQuery }>(
    "/v1/vault",
    {
      schema: {
        querystring: objectSchema(
          {
            q: { type: "string", maxLength: 160 },
            language: filters,
            level: filters,
            category: filters,
            skillTags: filters,
            kind: { type: "string", enum: ["document", "section"] },
            page: { type: "integer", minimum: 1, maximum: 100000 },
            pageSize: { type: "integer", minimum: 1, maximum: 100 },
          },
          [],
        ),
      },
    },
    async (request, reply) => {
      principalOf(request, secret);
      reply.header("cache-control", "private, no-store");
      const { language, level, category, skillTags, ...query } = request.query;
      const csv = (value?: string) =>
        value === undefined ? undefined : value.split(",");
      return {
        data: await store.search({
          ...query,
          language: csv(language),
          level: csv(level),
          category: csv(category),
          skillTags: csv(skillTags),
        } as VaultQuery),
      };
    },
  );
  app.get<{ Params: { id: string } }>(
    "/v1/vault/:id",
    {
      schema: {
        params: objectSchema({
          id: { type: "string", pattern: "^vault-[a-f0-9]{24}$" },
        }),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      reply.header("cache-control", "private, no-store");
      const detail = await store.resource(request.params.id);
      if (
        detail.category === "exam-testbank" &&
        options.isSourceLockedForUser &&
        (await options.isSourceLockedForUser(principal.userId, detail.sourceHash))
      )
        throw new AppError(
          409,
          "MOCK_ATTEMPT_ACTIVE",
          "Không thể mở tài liệu nguồn khi đang làm bài thi thử tương ứng.",
        );
      return { data: detail };
    },
  );
}
