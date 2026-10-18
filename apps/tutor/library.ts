import type { Database } from "../../packages/runtime/database.js";
import { AppError, type Principal } from "../../packages/runtime/security.js";
import { randomUUID } from "node:crypto";
import { lessons } from "../learning/content.js";
type Resource = {
  id: string;
  title: string;
  language: string;
  source: string;
  url: string;
  license: string;
  content?: string;
};
const local: Resource[] = ["en", "zh"].map((language) => ({
  id: `local-${language}-foundation`,
  title:
    language === "en"
      ? "Everyday English — study notes"
      : "中文基础 — 学习笔记",
  language,
  source: "Project-authored starter notes",
  url: "",
  license: "Project-authored material; internal study use",
  content: lessons
    .filter((l) => l.audioLocale.startsWith(language))
    .map(
      (l) =>
        `${l.text}\n${l.explanation.vi}\n${l.explanation.en}\n${l.explanation.zh}`,
    )
    .join("\n\n"),
}));
async function wiki(language: string, params: Record<string, string>) {
  const url = new URL(`https://${language}.wikipedia.org/w/api.php`);
  for (const [k, v] of Object.entries({
    action: "query",
    format: "json",
    formatversion: "2",
    ...params,
  }))
    url.searchParams.set(k, v);
  const response = await fetch(url, {
    signal: AbortSignal.timeout(2500),
    redirect: "error",
    headers: {
      "user-agent": "PolyglotStudyLocal/0.1 (educational development)",
    },
  });
  if (!response.ok)
    throw new AppError(
      503,
      "SEARCH_UNAVAILABLE",
      "Nguồn tài liệu đang gián đoạn.",
    );
  return (await response.json()) as {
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
}
export async function createLibrary(db: Database) {
  await db.migrate(
    "library-001",
    `CREATE TABLE saved_resources(id UUID PRIMARY KEY,user_id UUID NOT NULL,resource_id TEXT NOT NULL,metadata JSONB NOT NULL,content TEXT NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),UNIQUE(user_id,resource_id));`,
  );
  return {
    async search(query: string, language: string, remote: boolean) {
      let resources = local
        .filter((r) => r.language === language)
        .map(({ content: _content, ...r }) => r);
      let remoteStatus = "not_requested";
      if (remote) {
        try {
          const data = await wiki(language, {
            list: "search",
            srsearch: query,
            srlimit: "8",
            srnamespace: "0",
          });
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
        } catch {
          remoteStatus = "unavailable";
        }
      }
      return { resources, remoteStatus };
    },
    async save(p: Principal, resourceId: string) {
      let resource = local.find((r) => r.id === resourceId);
      if (!resource) {
        const match = /^wiki-(en|zh)-(\d{1,12})$/.exec(resourceId);
        if (!match)
          throw new AppError(
            400,
            "RESOURCE_NOT_ALLOWED",
            "Chỉ lưu tài liệu từ nguồn tìm kiếm được hỗ trợ.",
          );
        const data = await wiki(match[1]!, {
          prop: "extracts|info",
          pageids: match[2]!,
          explaintext: "1",
          exintro: "1",
          inprop: "url",
        });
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
      const row = (
        await db.query<{ id: string }>(
          "INSERT INTO saved_resources(id,user_id,resource_id,metadata,content) VALUES($1,$2,$3,$4,$5) ON CONFLICT(user_id,resource_id) DO UPDATE SET resource_id=EXCLUDED.resource_id RETURNING id",
          [
            randomUUID(),
            p.userId,
            resourceId,
            JSON.stringify(metadata),
            `${resource.title}\nSource: ${resource.source}\nURL: ${resource.url}\nLicense: ${resource.license}\n\n${content}`,
          ],
        )
      ).rows[0]!;
      return { ...metadata, resourceId: metadata.id, id: row.id };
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
