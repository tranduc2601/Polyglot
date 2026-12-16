import type { Database } from "../../packages/runtime/database.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import { randomUUID } from "node:crypto";
import { FOUNDATION_STUDY_NOTES } from "../../packages/contracts/starter-snippets.js";
import { safeFetch } from "../../packages/runtime/ssrf.js";

const WIKI_ALLOWED_HOSTS = new Set([
  "en.wikipedia.org",
  "zh.wikipedia.org",
  "vi.wikipedia.org",
]);
type Resource = {
  id: string;
  title: string;
  language: string;
  source: string;
  url: string;
  license: string;
  content?: string;
};
const local: Resource[] = (["en", "zh"] as const).map((language) => ({
  id: `local-${language}-foundation`,
  title:
    language === "en"
      ? "Everyday English — study notes"
      : "中文基础 — 学习笔记",
  language,
  source: "Project-authored starter notes",
  url: "",
  license: "Project-authored material; internal study use",
  content: FOUNDATION_STUDY_NOTES[language],
}));
const WIKI_CACHE_TTL_MS = 5 * 60_000;
const WIKI_CACHE_MAX = 256;
const WIKI_RATE_WINDOW_MS = 60_000;
const MAX_SAVED_RESOURCES = 100;

type WikiPayload = {
  query?: {
    search?: { pageid: number; title: string }[];
    pages?: {
      pageid: number;
      title: string;
      extract?: string;
      fullurl?: string;
    }[];
  };
};

const wikiCache = new Map<string, { at: number; data: WikiPayload }>();
const wikiUserRates = new Map<string, number[]>();
const wikiGlobalHits: number[] = [];

function checkWikiQuota(userId?: string) {
  const now = Date.now();
  while (wikiGlobalHits.length && wikiGlobalHits[0]! + WIKI_RATE_WINDOW_MS <= now)
    wikiGlobalHits.shift();
  if (wikiGlobalHits.length >= 60)
    throw new AppError(429, "LIBRARY_RATE_LIMITED", "Quá nhiều yêu cầu tải tài liệu.");
  if (userId) {
    const hits = (wikiUserRates.get(userId) ?? []).filter(
      (t) => t + WIKI_RATE_WINDOW_MS > now,
    );
    if (hits.length >= 15) {
      wikiUserRates.set(userId, hits);
      throw new AppError(429, "LIBRARY_RATE_LIMITED", "Quá nhiều yêu cầu tải tài liệu.");
    }
    hits.push(now);
    wikiUserRates.set(userId, hits);
    if (wikiUserRates.size > 2000) {
      for (const [k, v] of wikiUserRates) {
        if (!v.some((t) => t + WIKI_RATE_WINDOW_MS > now))
          wikiUserRates.delete(k);
      }
    }
  }
  wikiGlobalHits.push(now);
}

async function wiki(
  language: string,
  params: Record<string, string>,
  userId?: string,
): Promise<WikiPayload> {
  const url = new URL(`https://${language}.wikipedia.org/w/api.php`);
  for (const [k, v] of Object.entries({
    action: "query",
    format: "json",
    formatversion: "2",
    ...params,
  }))
    url.searchParams.set(k, v);
  const cacheKey = url.toString();
  const cached = wikiCache.get(cacheKey);
  if (cached && cached.at + WIKI_CACHE_TTL_MS > Date.now()) {
    return cached.data;
  }
  checkWikiQuota(userId);
  let data: WikiPayload;
  try {
    const response = await safeFetch(
      url,
      {
        headers: {
          "user-agent": "PolyglotStudyLocal/0.1 (educational development)",
        },
      },
      { allowedHosts: WIKI_ALLOWED_HOSTS, timeoutMs: 2500 },
    );
    if (
      !response.ok ||
      !(response.headers.get("content-type") ?? "").includes("application/json") ||
      !response.body
    ) {
      throw new AppError(
        503,
        "SEARCH_UNAVAILABLE",
        "Nguồn tài liệu đang gián đoạn.",
      );
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let bytes = 0;
    let text = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 524_288) {
        await reader.cancel().catch(() => {});
        throw new AppError(
          503,
          "SEARCH_UNAVAILABLE",
          "Nguồn tài liệu vượt giới hạn kích thước.",
        );
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    data = JSON.parse(text) as WikiPayload;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      503,
      "SEARCH_UNAVAILABLE",
      "Nguồn tài liệu đang gián đoạn.",
    );
  }
  if (wikiCache.size >= WIKI_CACHE_MAX) {
    const oldestKey = wikiCache.keys().next().value;
    if (oldestKey) wikiCache.delete(oldestKey);
  }
  wikiCache.set(cacheKey, { at: Date.now(), data });
  return data;
}
export async function createLibrary(db: Database) {
  await db.migrate(
    "library-001",
    `CREATE TABLE saved_resources(id UUID PRIMARY KEY,user_id UUID NOT NULL,resource_id TEXT NOT NULL,metadata JSONB NOT NULL,content TEXT NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),UNIQUE(user_id,resource_id));`,
  );
  await db.migrate(
    "library-indexes-v5c-001",
    "CREATE INDEX IF NOT EXISTS saved_resources_user_created_idx ON saved_resources(user_id, created_at DESC);",
  );
  return {
    async search(query: string, language: string, remote: boolean, userId?: string) {
      let resources = local
        .filter((r) => r.language === language)
        .map(({ content: _content, ...r }) => r);
      let remoteStatus = "not_requested";
      if (remote) {
        try {
          const data = await wiki(
            language,
            {
              list: "search",
              srsearch: query,
              srlimit: "8",
              srnamespace: "0",
            },
            userId,
          );
          resources.push(
            ...(data.query?.search ?? []).map((page) => ({
              id: `wiki-${language}-${page.pageid}`,
              title: page.title,
              language,
              source: "Wikipedia reference; review before study",
              url: `https://${language}.wikipedia.org/?curid=${page.pageid}`,
              license: "CC BY-SA; linked page attribution and revision apply",
            })),
          );
          remoteStatus = "ready";
        } catch (error) {
          remoteStatus =
            error instanceof AppError && error.code === "LIBRARY_RATE_LIMITED"
              ? "rate_limited"
              : "unavailable";
        }
      }
      return { resources, remoteStatus };
    },
    async save(p: Principal, resourceId: string) {
      const existingOutside = (
        await db.query<{ id: string; metadata: Resource }>(
          "SELECT id,metadata FROM saved_resources WHERE user_id=$1 AND resource_id=$2",
          [p.userId, resourceId],
        )
      ).rows[0];
      if (existingOutside) {
        return { ...existingOutside.metadata, resourceId: existingOutside.metadata.id, id: existingOutside.id };
      }
      const preCount = Number(
        (
          await db.query<{ count: string }>(
            "SELECT count(*)::text AS count FROM saved_resources WHERE user_id=$1",
            [p.userId],
          )
        ).rows[0]!.count,
      );
      if (preCount >= MAX_SAVED_RESOURCES)
        throw new AppError(
          409,
          "LIBRARY_LIMIT_REACHED",
          "Đã đạt giới hạn 100 tài liệu đã lưu.",
        );
      let resource = local.find((r) => r.id === resourceId);
      if (!resource) {
        const match = /^wiki-(en|zh)-(\d{1,12})$/.exec(resourceId);
        if (!match)
          throw new AppError(
            400,
            "RESOURCE_NOT_ALLOWED",
            "Chỉ lưu tài liệu từ nguồn tìm kiếm được hỗ trợ.",
          );
        const data = await wiki(
          match[1]!,
          {
            prop: "extracts|info",
            pageids: match[2]!,
            explaintext: "1",
            exintro: "1",
            inprop: "url",
          },
          p.userId,
        );
        const page = data.query?.pages?.[0];
        if (!page?.extract)
          throw new AppError(
            409,
            "NO_DOWNLOADABLE_TEXT",
            "Nguồn chưa có bản văn bản có thể lưu.",
          );
        resource = {
          id: resourceId,
          title: page.title,
          language: match[1]!,
          source: "Wikipedia introductory extract; not reviewed curriculum",
          url:
            page.fullurl ??
            `https://${match[1]}.wikipedia.org/?curid=${page.pageid}`,
          license: "CC BY-SA; see linked article and revision attribution",
          content: page.extract.slice(0, 100000),
        };
      }
      const { content, ...metadata } = resource;
      return db.transaction(async (tx) => {
        if (db.mode === "postgres")
          await tx.query("SELECT pg_advisory_xact_lock(hashtextextended('library:' || $1,0))", [
            p.userId,
          ]);
        const existing = (
          await tx.query<{ id: string }>(
            "SELECT id FROM saved_resources WHERE user_id=$1 AND resource_id=$2",
            [p.userId, resourceId],
          )
        ).rows[0];
        if (existing) {
          return { ...metadata, resourceId: metadata.id, id: existing.id };
        }
        const savedCount = Number(
          (
            await tx.query<{ count: string }>(
              "SELECT count(*)::text AS count FROM saved_resources WHERE user_id=$1",
              [p.userId],
            )
          ).rows[0]!.count,
        );
        if (savedCount >= MAX_SAVED_RESOURCES)
          throw new AppError(
            409,
            "LIBRARY_LIMIT_REACHED",
            "Đã đạt giới hạn 100 tài liệu đã lưu.",
          );
        const inserted = (
          await tx.query<{ id: string }>(
            "INSERT INTO saved_resources(id,user_id,resource_id,metadata,content) VALUES($1,$2,$3,$4,$5) ON CONFLICT(user_id,resource_id) DO NOTHING RETURNING id",
            [
              randomUUID(),
              p.userId,
              resourceId,
              JSON.stringify(metadata),
              `${resource.title}\nSource: ${resource.source}\nURL: ${resource.url}\nLicense: ${resource.license}\n\n${content}`,
            ],
          )
        ).rows[0];
        const rowId =
          inserted?.id ??
          (
            await tx.query<{ id: string }>(
              "SELECT id FROM saved_resources WHERE user_id=$1 AND resource_id=$2",
              [p.userId, resourceId],
            )
          ).rows[0]!.id;
        return { ...metadata, resourceId: metadata.id, id: rowId };
      });
    },
    async list(p: Principal) {
      return (
        await db.query(
          'SELECT id,metadata,created_at AS "createdAt" FROM saved_resources WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100',
          [p.userId],
        )
      ).rows;
    },
    async download(p: Principal, id: string) {
      const row = (
        await db.query<{ metadata: Resource; content: string }>(
          "SELECT metadata,content FROM saved_resources WHERE id=$1 AND user_id=$2",
          [id, p.userId],
        )
      ).rows[0];
      if (!row)
        throw new AppError(
          404,
          "RESOURCE_NOT_FOUND",
          "Không tìm thấy tài liệu.",
        );
      return { filename: `${row.metadata.id}.txt`, content: row.content };
    },
    async remove(p: Principal, id: string) {
      await db.query("DELETE FROM saved_resources WHERE id=$1 AND user_id=$2", [
        id,
        p.userId,
      ]);
      return { deleted: true };
    },
    async assistantContext(p: Principal, id: string) {
      const row = (
        await db.query<{
          metadata: Resource;
          content: string;
          created_at: Date;
          truncated: boolean;
        }>(
          "SELECT metadata,left(content,16000) AS content,created_at,length(content)>16000 AS truncated FROM saved_resources WHERE id=$1 AND user_id=$2",
          [id, p.userId],
        )
      ).rows[0];
      if (!row)
        throw new AppError(
          404,
          "RESOURCE_NOT_FOUND",
          "Saved resource not found.",
        );
      return {
        title: row.metadata.title,
        content: row.content,
        truncated: row.truncated,
        revision: `saved:${id}:${new Date(row.created_at).toISOString()}`,
      };
    },
  };
}
