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

type Catalog = {
  schemaVersion: 1;
  revision: string;
  items: (VaultResource & { searchText: string })[];
};
const normalize = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase();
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
function publicResource(item: Catalog["items"][number]): VaultResource {
  const { searchText: _searchText, ...resource } = item;
  return resource;
}

export function createVaultStore({
  root = fileURLToPath(new URL("../../data/vault/", import.meta.url)),
} = {}) {
  let pending: Promise<Catalog> | undefined;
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
        return data;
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
      const tokens = normalize(query.q?.trim() ?? "")
        .split(/\s+/u)
        .filter(Boolean);
      const data = await catalog();
      // Summary metadata only stays resident; full Markdown is read on demand.
      const matched = data.items.filter(
        (item) =>
          (!languages.length || languages.includes(item.language)) &&
          (!levels.length ||
            levels.some((level) => item.levels.includes(level))) &&
          (!categories.length || categories.includes(item.category)) &&
          skills.every((skill) => item.skillTags.includes(skill)) &&
          (!query.kind || query.kind === item.kind) &&
          tokens.every((token) => item.searchText.includes(token)),
      );
      const facets: VaultPage["facets"] = {
        languages: vaultLanguages.map((value) => ({ value, count: 0 })),
        levels: vaultLevels.map((value) => ({ value, count: 0 })),
        categories: vaultCategories.map((value) => ({ value, count: 0 })),
        skills: vaultSkills.map((value) => ({ value, count: 0 })),
      };
      for (const item of matched) {
        facets.languages.find((facet) => facet.value === item.language)!
          .count++;
        facets.categories.find((facet) => facet.value === item.category)!
          .count++;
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
        item = data.items.find((resource) => resource.id === id);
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
      return { ...publicResource(item), revision: data.revision, markdown };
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
      principalOf(request, secret);
      reply.header("cache-control", "private, no-store");
      return { data: await store.resource(request.params.id) };
    },
  );
}
