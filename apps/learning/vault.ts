import { existsSync } from "node:fs";
import { readFile, rename, stat, writeFile } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync, inflateSync } from "node:zlib";
import type { FastifyInstance } from "fastify";
import { objectSchema, principalOf } from "../../packages/runtime/http.js";
import { AppError } from "../../packages/runtime/security.js";
import {
  vaultLanguages,
  vaultLevels,
  vaultCategories,
  vaultSkills,
  vaultQualityTiers,
  vaultFormats,
  type VaultQuery,
  type VaultResource,
  type VaultCategory,
  type VaultPage,
  type VaultResourceDetail,
} from "../../packages/contracts/vault.js";
import { normalizeSearchText } from "../../packages/contracts/multilingual-search.js";
import {
  INDEX_CACHE_FORMAT,
  INDEX_CACHE_FILE,
  MAX_INDEX_CACHE_FILE_BYTES,
  MAX_INDEX_CACHE_INFLATED_BYTES,
  VAULT_ID_RE,
  VAULT_SOURCE_HASH_RE,
  decodeDeltaVarints,
  encodeDeltaVarints,
  packBinarySections,
  packItemsCompact,
  unpackBinarySections,
  unpackItemsCompact,
  type CompactItemsBlock,
  type DiskIndexEnvelope,
} from "./vault/codec.js";
import {
  categoryPriority,
  isExcludedVaultItem,
  normalizeVaultCatalogItem,
  resolveRegexCategory,
  sanitizeVaultExcerpt,
  sanitizeVaultMarkdown,
  sliceLineRange,
} from "./vault/sanitizer.js";
import {
  buildFacetBitArrays,
  buildFlatPostingsFromMap,
  buildNormTagsInterned,
  computeVaultFacetsFromBits,
  executeVaultSearch,
  indexFieldTokensAndHanzi,
  makeIndexedCatalog,
  type IndexedCatalog,
} from "./vault/search.js";

export { sanitizeVaultExcerpt, sanitizeVaultMarkdown };

const DETAIL_CACHE_MAX_ENTRIES = 32;
const DETAIL_CACHE_MAX_BYTES = 8 * 1024 * 1024;

type Catalog = {
  schemaVersion: 1;
  revision: string;
  items: (VaultResource & { searchText: string })[];
};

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

function publicResource(item: VaultResource): VaultResource {
  return item;
}

export function isInternalCorpusEnabled(
  envValue = process.env.POLYGLOT_INTERNAL_CORPUS_ENABLED,
): boolean {
  const normalized = envValue?.trim().toLowerCase();
  return normalized !== "0" && normalized !== "false";
}

export function resolveDefaultVaultDir(
  moduleUrl: string | URL = import.meta.url,
  cwd = process.cwd(),
  envDir = process.env.POLYGLOT_VAULT_DIR,
): string {
  const configured = envDir?.trim();
  if (configured) return configured;
  const candidates = [
    fileURLToPath(new URL("../../data/vault/", moduleUrl)),
    fileURLToPath(new URL("../../../data/vault/", moduleUrl)),
    join(cwd, "data", "vault"),
  ];
  for (const candidate of candidates) {
    if (existsSync(join(candidate, "catalog.json"))) return candidate;
  }
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return candidates[0]!;
}

export function createVaultStore({
  root: initialRoot,
  enabled,
}: {
  root?: string;
  enabled?: boolean;
} = {}) {
  const isEnabled = () => enabled ?? isInternalCorpusEnabled();
  let resolvedRoot = initialRoot;
  const getRoot = () => (resolvedRoot ??= resolveDefaultVaultDir());
  let pending: Promise<IndexedCatalog> | undefined;
  const markdownCache = new Map<string, { value: string; bytes: number }>();
  let markdownCacheBytes = 0;

  async function catalog() {
    if (!isEnabled()) throw unavailable();
    pending ??= (async (): Promise<IndexedCatalog> => {
      const activeRoot = getRoot();
      const catPath = join(activeRoot, "catalog.json");
      const cachePath = join(activeRoot, INDEX_CACHE_FILE);
      const useDiskCache = process.env.POLYGLOT_VAULT_INDEX_CACHE !== "0";
      const catStat = await stat(catPath);
      const catalogMtimeMs = Math.trunc(catStat.mtimeMs);

      if (useDiskCache) {
        try {
          const cacheStat = await stat(cachePath);
          if (!cacheStat.isFile() || cacheStat.size > MAX_INDEX_CACHE_FILE_BYTES) {
            throw new Error("Cache file exceeds size limit");
          }
          const cachedRaw = await readFile(cachePath, "utf8");
          const env = JSON.parse(cachedRaw) as Partial<DiskIndexEnvelope>;
          if (
            env.formatVersion === INDEX_CACHE_FORMAT &&
            env.catalogSize === catStat.size &&
            env.catalogMtimeMs === catalogMtimeMs &&
            env.schemaVersion === 1 &&
            typeof env.revision === "string" &&
            /^[a-f0-9]{64}$/.test(env.revision) &&
            env.payloadEncoding === "deflate-bin-v4" &&
            typeof env.payload === "string" &&
            env.defaultFacets
          ) {
            const maxInflatedBytes = Math.min(
              MAX_INDEX_CACHE_INFLATED_BYTES,
              Math.max(4 * 1024 * 1024, catStat.size * 4),
            );
            const inflated = inflateSync(Buffer.from(env.payload, "base64"), {
              maxOutputLength: maxInflatedBytes,
            });
            const sections = unpackBinarySections(inflated);
            if (sections.length === 7) {
              const itemsBlock = JSON.parse(
                sections[0]!.toString("utf8"),
              ) as CompactItemsBlock;
              const items = unpackItemsCompact(itemsBlock);
              const normPrimary =
                items.length > 0 ? sections[1]!.toString("utf8").split("\n") : [];
              const normSecondary =
                items.length > 0 ? sections[2]!.toString("utf8").split("\n") : [];
              const vocabStr = sections[3]!.toString("utf8");
              const vocabKeys = vocabStr.length > 0 ? vocabStr.split("\n") : [];
              const tokenDecoded = decodeDeltaVarints(sections[4]!, items.length);
              const cjkStr = sections[5]!.toString("utf8");
              const cjkKeys = cjkStr.length > 0 ? cjkStr.split("\n") : [];
              const cjkDecoded = decodeDeltaVarints(sections[6]!, items.length);
              if (
                items.length === normPrimary.length &&
                items.length === normSecondary.length &&
                vocabKeys.length === tokenDecoded.offsets.length - 1 &&
                cjkKeys.length === cjkDecoded.offsets.length - 1
              ) {
                const tokenIdByKey = new Map<string, number>();
                for (let i = 0; i < vocabKeys.length; i++) {
                  tokenIdByKey.set(vocabKeys[i]!, i);
                }
                const cjkIdByChar = new Map<string, number>();
                for (let i = 0; i < cjkKeys.length; i++) {
                  cjkIdByChar.set(cjkKeys[i]!, i);
                }
                const normTags = buildNormTagsInterned(items);
                return makeIndexedCatalog(
                  1,
                  env.revision,
                  items,
                  normPrimary,
                  normSecondary,
                  normTags,
                  vocabKeys,
                  tokenIdByKey,
                  tokenDecoded.offsets,
                  tokenDecoded.pool,
                  cjkKeys,
                  cjkIdByChar,
                  cjkDecoded.offsets,
                  cjkDecoded.pool,
                  env.defaultFacets,
                );
              }
            }
          }
        } catch (err) {
          const code = (err as NodeJS.ErrnoException)?.code ?? null;
          if (code !== "ENOENT") {
            console.warn(
              JSON.stringify({
                level: "warn",
                event: "vault_cache_read_failed",
                errorName: err instanceof Error ? err.name : "UnknownError",
                code,
              }),
            );
          }
        }
      }

      const text = await readFile(catPath, "utf8");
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

      const items: VaultResource[] = [];
      const normPrimary: string[] = [];
      const normSecondary: string[] = [];
      const tokenDocs = new Map<string, number[]>();
      const cjkCharDocs = new Map<string, number[]>();

      const nItems = data.items.length;
      const normTopics = new Array<string | undefined>(nItems);
      const pass1Cats = new Array<VaultCategory | undefined>(nItems);
      const sourceCategory = new Map<string, VaultCategory>();
      const sourceAdvanced = new Set<string>();
      for (let i = 0; i < nItems; i++) {
        const rawItem = data.items[i]!;
        if (isExcludedVaultItem(rawItem)) continue;
        const isDiracSemimetal = /dirac|semimetal/i.test(`${rawItem.sourcePath} ${rawItem.title}`);
        const normTopic =
          rawItem.category === "core-communication" || rawItem.inferredLevel || isDiracSemimetal
            ? normalizeSearchText(`${rawItem.sourcePath} ${rawItem.title}`)
            : "";
        normTopics[i] = normTopic;
        const resolvedCat = resolveRegexCategory(rawItem, normTopic);
        pass1Cats[i] = resolvedCat;
        if (resolvedCat !== "core-communication") {
          const existing = sourceCategory.get(rawItem.sourceId);
          if (!existing || categoryPriority(resolvedCat) > categoryPriority(existing)) {
            sourceCategory.set(rawItem.sourceId, resolvedCat);
          }
        }
        if (!rawItem.inferredLevel && (rawItem.level === "C1-C2" || rawItem.level === "HSK7-9")) {
          sourceAdvanced.add(rawItem.sourceId);
        }
      }

      for (let i = 0; i < nItems; i++) {
        const normTopic = normTopics[i];
        if (normTopic === undefined) continue;
        const rawItem = data.items[i]!;

        const { searchText, ...rawResource } = rawItem;
        const resource = normalizeVaultCatalogItem(
          rawResource,
          normTopic,
          pass1Cats[i]!,
          sourceCategory.get(rawResource.sourceId),
          sourceAdvanced.has(rawResource.sourceId),
        );
        const docIdx = items.length;
        const pNorm = normalizeSearchText(resource.title);
        const sNorm = normalizeSearchText(searchText);

        items.push(resource);
        normPrimary.push(pNorm);
        normSecondary.push(sNorm);

        indexFieldTokensAndHanzi(pNorm, docIdx, tokenDocs, cjkCharDocs);
        indexFieldTokensAndHanzi(sNorm, docIdx, tokenDocs, cjkCharDocs);
      }

      const normTags = buildNormTagsInterned(items);
      for (let docIdx = 0; docIdx < normTags.length; docIdx++) {
        indexFieldTokensAndHanzi(normTags[docIdx]!, docIdx, tokenDocs, cjkCharDocs);
      }

      const flatTokens = buildFlatPostingsFromMap(tokenDocs, true);
      const flatCjk = buildFlatPostingsFromMap(cjkCharDocs, false);
      const bits = buildFacetBitArrays(items);
      const defaultFacets = computeVaultFacetsFromBits(
        bits.langBits,
        bits.catBits,
        bits.levelBits,
        bits.skillBits,
      );

      if (useDiskCache && items.length >= 200) {
        const rawBinary = packBinarySections([
          Buffer.from(JSON.stringify(packItemsCompact(items)), "utf8"),
          Buffer.from(normPrimary.join("\n"), "utf8"),
          Buffer.from(normSecondary.join("\n"), "utf8"),
          Buffer.from(flatTokens.keys.join("\n"), "utf8"),
          encodeDeltaVarints(flatTokens.offsets, flatTokens.pool),
          Buffer.from(flatCjk.keys.join("\n"), "utf8"),
          encodeDeltaVarints(flatCjk.offsets, flatCjk.pool),
        ]);
        const compressed = deflateSync(rawBinary, { level: 1 });
        const envelope: DiskIndexEnvelope = {
          formatVersion: INDEX_CACHE_FORMAT,
          catalogSize: catStat.size,
          catalogMtimeMs,
          schemaVersion: 1,
          revision: data.revision,
          defaultFacets,
          payloadEncoding: "deflate-bin-v4",
          payload: compressed.toString("base64"),
        };
        const tmpPath = `${cachePath}.tmp.${process.pid}`;
        try {
          await writeFile(tmpPath, JSON.stringify(envelope), "utf8");
          await rename(tmpPath, cachePath);
        } catch (err) {
          console.warn(
            JSON.stringify({
              level: "warn",
              event: "vault_cache_write_failed",
              errorName: err instanceof Error ? err.name : "UnknownError",
              code: (err as NodeJS.ErrnoException)?.code ?? null,
            }),
          );
        }
      }

      return makeIndexedCatalog(
        data.schemaVersion,
        data.revision,
        items,
        normPrimary,
        normSecondary,
        normTags,
        flatTokens.keys,
        flatTokens.idByKey,
        flatTokens.offsets,
        flatTokens.pool,
        flatCjk.keys,
        flatCjk.idByKey,
        flatCjk.offsets,
        flatCjk.pool,
        defaultFacets,
      );
    })().catch(() => {
      pending = undefined;
      throw unavailable();
    });
    return pending;
  }

  return {
    async search(query: VaultQuery = {}): Promise<VaultPage> {
      if (!isEnabled()) throw unavailable();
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
      const qualityTiers = selections(query.qualityTier, vaultQualityTiers);
      const formats = selections(query.format, vaultFormats);
      const maxReadMinutes =
        typeof query.maxReadMinutes === "number" && Number.isFinite(query.maxReadMinutes)
          ? bounded(query.maxReadMinutes, 120, 120)
          : undefined;
      const includeAcademicDrafts = query.includeAcademicDrafts !== false;
      const rawQ = query.q?.trim() ?? "";
      const data = await catalog();

      const cacheKey = JSON.stringify([
        rawQ,
        languages,
        levels,
        categories,
        skills,
        qualityTiers,
        includeAcademicDrafts,
        query.kind ?? "",
        formats,
        maxReadMinutes ?? null,
      ]);
      let cached = data.searchCache.get(cacheKey);
      if (cached) {
        data.searchCache.delete(cacheKey);
        data.searchCache.set(cacheKey, cached);
      } else {
        cached = executeVaultSearch(data, {
          rawQ,
          languages,
          levels,
          categories,
          skills,
          qualityTiers,
          formats,
          maxReadMinutes,
          includeAcademicDrafts,
          kind: query.kind,
        });
        if (data.searchCache.size >= 256) {
          const oldest = data.searchCache.keys().next().value;
          if (oldest !== undefined) data.searchCache.delete(oldest);
        }
        data.searchCache.set(cacheKey, cached);
      }

      const start = (page - 1) * pageSize;
      const end = Math.min(start + pageSize, cached.indices.length);
      const pageItems: VaultResource[] = [];
      for (let i = start; i < end; i++) {
        pageItems.push(publicResource(data.items[cached.indices[i]!]!));
      }
      return {
        revision: data.revision,
        items: pageItems,
        total: cached.indices.length,
        page,
        pageSize,
        pageCount: Math.ceil(cached.indices.length / pageSize),
        hasNextPage: page * pageSize < cached.indices.length,
        facets: cached.facets,
      };
    },
    async resource(id: string): Promise<VaultResourceDetail> {
      if (!isEnabled()) throw unavailable();
      if (!VAULT_ID_RE.test(id)) throw missing();
      const data = await catalog(),
        item = data.byId.get(id);
      if (!item) throw missing();
      if (!VAULT_SOURCE_HASH_RE.test(item.sourceHash)) throw unavailable();
      const root = getRoot();
      const docsRoot = resolve(root, "documents");
      const docPath = resolve(docsRoot, `${item.sourceHash}.md`);
      if (!docPath.startsWith(docsRoot + sep)) throw unavailable();
      let mtimeMs: number;
      try {
        const docStat = await stat(docPath);
        mtimeMs = Math.trunc(docStat.mtimeMs);
      } catch {
        throw unavailable();
      }
      const cacheKey = `${id}:${item.sourceHash}:${mtimeMs}:${item.startLine}:${item.endLine}:${item.category}`;
      const hit = markdownCache.get(cacheKey);
      let sanitized: string;
      if (hit !== undefined) {
        markdownCache.delete(cacheKey);
        markdownCache.set(cacheKey, hit);
        sanitized = hit.value;
      } else {
        let markdown: string;
        try {
          const rawFile = await readFile(docPath, "utf8");
          markdown = sliceLineRange(rawFile, item.startLine, item.endLine);
        } catch {
          throw unavailable();
        }
        sanitized = sanitizeVaultMarkdown(markdown, item.category);
        const entryBytes = sanitized.length * 2;
        if (entryBytes <= DETAIL_CACHE_MAX_BYTES) {
          while (
            markdownCache.size >= DETAIL_CACHE_MAX_ENTRIES ||
            markdownCacheBytes + entryBytes > DETAIL_CACHE_MAX_BYTES
          ) {
            const oldestKey = markdownCache.keys().next().value;
            if (oldestKey === undefined) break;
            const oldest = markdownCache.get(oldestKey);
            markdownCache.delete(oldestKey);
            if (oldest) markdownCacheBytes = Math.max(0, markdownCacheBytes - oldest.bytes);
          }
          markdownCache.set(cacheKey, { value: sanitized, bytes: entryBytes });
          markdownCacheBytes += entryBytes;
        }
      }
      return {
        ...publicResource(item),
        revision: data.revision,
        markdown: sanitized,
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
  qualityTier?: string;
  format?: string;
  maxReadMinutes?: number;
  includeAcademicDrafts?: boolean | string;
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
    concurrency?: { maxGlobal?: number; maxPerAccount?: number };
    enabled?: boolean;
  } = {},
) {
  const isEnabled = () => options.enabled ?? isInternalCorpusEnabled();
  const maxGlobal = Math.max(1, Math.trunc(options.concurrency?.maxGlobal ?? 8));
  const maxPerAccount = Math.max(
    1,
    Math.trunc(options.concurrency?.maxPerAccount ?? 3),
  );
  let activeGlobal = 0;
  const activeByAccount = new Map<string, number>();

  async function withVaultSlot<T>(
    userId: string,
    reply: { header(name: string, value: string): unknown },
    work: () => Promise<T>,
  ): Promise<T> {
    const accountCount = activeByAccount.get(userId) ?? 0;
    if (activeGlobal >= maxGlobal || accountCount >= maxPerAccount) {
      reply.header("retry-after", "1");
      throw new AppError(
        503,
        "SERVICE_OVERLOADED",
        "Hệ thống đang quá tải tạm thời. Vui lòng thử lại sau.",
      );
    }
    activeGlobal++;
    activeByAccount.set(userId, accountCount + 1);
    try {
      return await work();
    } finally {
      activeGlobal--;
      const remaining = (activeByAccount.get(userId) ?? 1) - 1;
      if (remaining > 0) activeByAccount.set(userId, remaining);
      else activeByAccount.delete(userId);
    }
  }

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
            qualityTier: filters,
            format: filters,
            maxReadMinutes: { type: "integer", minimum: 1, maximum: 120 },
            includeAcademicDrafts: { type: "boolean" },
            kind: { type: "string", enum: ["document", "section"] },
            page: { type: "integer", minimum: 1, maximum: 100000 },
            pageSize: { type: "integer", minimum: 1, maximum: 100 },
          },
          [],
        ),
      },
    },
    async (request, reply) => {
      const principal = principalOf(request, secret);
      reply.header("cache-control", "private, no-store");
      if (!isEnabled()) throw unavailable();
      return withVaultSlot(principal.userId, reply, async () => {
        const {
          language,
          level,
          category,
          skillTags,
          qualityTier,
          format,
          includeAcademicDrafts,
          ...query
        } = request.query;
        const csv = (value?: string) =>
          value === undefined ? undefined : value.split(",");
        return {
          data: await store.search({
            ...query,
            language: csv(language),
            level: csv(level),
            category: csv(category),
            skillTags: csv(skillTags),
            qualityTier: csv(qualityTier),
            format: csv(format),
            ...(includeAcademicDrafts !== undefined
              ? {
                  includeAcademicDrafts:
                    includeAcademicDrafts !== false &&
                    includeAcademicDrafts !== "false",
                }
              : {}),
          } as VaultQuery),
        };
      });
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
      if (!isEnabled()) throw unavailable();
      return withVaultSlot(principal.userId, reply, async () => {
        const detail = await store.resource(request.params.id);
        if (
          options.isSourceLockedForUser &&
          (await options.isSourceLockedForUser(principal.userId, detail.sourceHash))
        )
          throw new AppError(
            409,
            "MOCK_ATTEMPT_ACTIVE",
            "Không thể mở tài liệu nguồn khi đang làm bài thi thử tương ứng.",
          );
        return { data: detail };
      });
    },
  );
}
