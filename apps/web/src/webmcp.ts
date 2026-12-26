export interface WebMcpTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: { readOnlyHint?: boolean };
  execute: (input: Record<string, unknown>) => Promise<unknown>;
}

interface ModelContextLike {
  registerTool?: (tool: WebMcpTool) => void;
  unregisterTool?: (name: string) => void;
  provideContext?: (context: { tools: WebMcpTool[] }) => void;
}

const ALLOWED_PUBLIC_ROUTES = new Set([
  "home",
  "courses",
  "workshop",
  "library",
  "mock-exams",
  "legal/privacy",
  "legal/terms",
  "legal/cookies",
  "legal/credits",
  "auth/login",
  "auth/register",
]);

function readModelContext(nav: unknown): ModelContextLike | null {
  if (!nav || typeof nav !== "object") return null;
  const ctx = (nav as { modelContext?: unknown }).modelContext;
  if (!ctx || typeof ctx !== "object") return null;
  return ctx as ModelContextLike;
}

function defaultNavigate(hash: string): void {
  if (typeof window !== "undefined") {
    window.location.hash = hash;
  }
}

export function buildPolyglotWebMcpTools(options: {
  navigate?: (hash: string) => void;
  fetcher?: typeof fetch;
} = {}): WebMcpTool[] {
  const navigate = options.navigate ?? defaultNavigate;
  const fetcher =
    options.fetcher ?? (typeof fetch === "function" ? fetch.bind(globalThis) : undefined);

  return [
    {
      name: "get_platform_info",
      description: "Read supported UI locales, public navigation routes, and LLM discovery URLs.",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true },
      execute: async () => ({
        name: "Polyglot Platform",
        locales: ["vi", "en", "zh"],
        publicRoutes: Array.from(ALLOWED_PUBLIC_ROUTES),
        llmsUrl: "/llms.txt",
        llmsFullUrl: "/llms-full.txt",
        currentRoute:
          typeof window !== "undefined" ? window.location.hash || "#home" : "#home",
      }),
    },
    {
      name: "navigate_public_route",
      description: "Navigate the single-page app to an allowed public hash route.",
      inputSchema: {
        type: "object",
        required: ["route"],
        properties: {
          route: {
            type: "string",
            enum: Array.from(ALLOWED_PUBLIC_ROUTES),
          },
        },
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true },
      execute: async (input) => {
        const raw = typeof input.route === "string" ? input.route.trim() : "";
        const normalized = raw.replace(/^#\/?/, "").replace(/^\/+/, "");
        if (!ALLOWED_PUBLIC_ROUTES.has(normalized)) {
          throw new Error(`Disallowed route: ${normalized || "(empty)"}`);
        }
        const hash = `#${normalized}`;
        navigate(hash);
        return { navigated: true, hash };
      },
    },
    {
      name: "search_public_courses",
      description: "List or filter public language courses from /api/v1/courses.",
      inputSchema: {
        type: "object",
        properties: {
          query: { type: "string" },
          language: { type: "string" },
        },
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true },
      execute: async (input) => {
        if (!fetcher) {
          throw new Error("Fetch API is unavailable.");
        }
        const res = await fetcher("/api/v1/courses", {
          method: "GET",
          credentials: "same-origin",
        });
        if (!res.ok) {
          throw new Error(`Course lookup failed with status ${res.status}.`);
        }
        const payload = (await res.json()) as {
          data?: Array<{
            id?: string;
            title?: string;
            language?: string;
            level?: string;
          }>;
        };
        const items = Array.isArray(payload.data) ? payload.data : [];
        const query =
          typeof input.query === "string" ? input.query.trim().toLowerCase() : "";
        const language =
          typeof input.language === "string"
            ? input.language.trim().toLowerCase()
            : "";
        const filtered = items
          .filter((item) => {
            const title = String(item.title ?? "").toLowerCase();
            const lang = String(item.language ?? "").toLowerCase();
            const id = String(item.id ?? "").toLowerCase();
            const matchQuery = !query || title.includes(query) || id.includes(query);
            const matchLang = !language || lang === language;
            return matchQuery && matchLang;
          })
          .slice(0, 20)
          .map((item) => ({
            id: item.id ?? "",
            title: item.title ?? "",
            language: item.language ?? "",
            level: item.level ?? "",
          }));
        return { count: filtered.length, courses: filtered };
      },
    },
  ];
}

export function registerPolyglotWebMcp(
  nav: unknown = typeof navigator !== "undefined" ? navigator : undefined,
  options: {
    navigate?: (hash: string) => void;
    fetcher?: typeof fetch;
  } = {},
): () => void {
  const ctx = readModelContext(nav);
  if (!ctx) return () => {};
  const tools = buildPolyglotWebMcpTools(options);
  const registeredNames: string[] = [];

  if (typeof ctx.registerTool === "function") {
    for (const tool of tools) {
      try {
        ctx.registerTool(tool);
        registeredNames.push(tool.name);
      } catch {
      }
    }
    return () => {
      if (typeof ctx.unregisterTool !== "function") return;
      for (const name of registeredNames) {
        try {
          ctx.unregisterTool(name);
        } catch {
        }
      }
    };
  }

  if (typeof ctx.provideContext === "function") {
    try {
      ctx.provideContext({ tools });
    } catch {
    }
  }
  return () => {};
}
