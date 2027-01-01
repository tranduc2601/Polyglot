import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { cpSync, createReadStream, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import {
  buildSecurityHeaders,
  isTurnstileCspEnabled,
} from "../../packages/runtime/security-headers.js";

const PUBLIC_ROOT = fileURLToPath(new URL("./public", import.meta.url));
const DIST_WEB_ROOT = fileURLToPath(new URL("../../dist/web", import.meta.url));
const VITE_CACHE_DIR = fileURLToPath(new URL("../../node_modules/.cache/vite", import.meta.url));
const APP_VERSION = (
  JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as {
    version?: string;
  }
).version ?? "0.1.0";
const SKIP_PUBLIC_DIRS = new Set(["audio", "audio-compressed"]);
const AUDIO_MIME: Record<string, string> = {
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".opus": "audio/ogg",
  ".m4a": "audio/mp4",
  ".json": "application/json; charset=utf-8",
};

function nonBlockingEntryCss(): Plugin {
  const asyncCssScript = [
    "(()=>{",
    "let cin=false;try{const v=new URLSearchParams(location.search).get('view');cin=v==='cinematic'||(v!=='basic'&&localStorage.getItem('polyglot.presentation.active')==='cinematic');}catch{}",
    "const a=(e)=>{if(e.media!=='all')e.media='all';};",
    "document.querySelectorAll('link[data-async-css=\"1\"]').forEach((e)=>{",
    "if(e.dataset.authMode==='basic'&&cin)return;",
    "if(e.sheet){a(e);}else{e.addEventListener('load',()=>a(e),{once:true});e.addEventListener('error',()=>a(e),{once:true});}",
    "});",
    "})();",
  ].join("");
  return {
    name: "polyglot-non-blocking-entry-css",
    apply: "build",
    transformIndexHtml(html, ctx) {
      let transformed = false;
      const updated = html.replace(
        /<link\s+rel="stylesheet"\s+crossorigin\s+href="(\/assets\/index-[^"]+\.css)">/g,
        (_match, href: string) => {
          transformed = true;
          return [
            `<link rel="stylesheet" media="print" data-async-css="1" crossorigin href="${href}">`,
            `<noscript><link rel="stylesheet" crossorigin href="${href}"></noscript>`,
          ].join("\n    ");
        },
      );
      if (!transformed) return updated;
      const bundleKeys = ctx?.bundle ? Object.keys(ctx.bundle) : [];
      const authCssAsset = bundleKeys.find((key) =>
        /^assets\/auth-core-[^/]+\.css$/.test(key),
      );
      const auth2dCssAsset = bundleKeys.find((key) =>
        /^assets\/auth-2d-book-[^/]+\.css$/.test(key),
      );
      const preloadTags = [
        ...(authCssAsset
          ? [
              `<link rel="stylesheet" media="print" data-async-css="1" crossorigin href="/${authCssAsset}">`,
            ]
          : []),
        ...(auth2dCssAsset
          ? [
              `<link rel="stylesheet" media="print" data-async-css="1" data-auth-mode="basic" crossorigin href="/${auth2dCssAsset}">`,
            ]
          : []),
        `<script defer src="/assets/async-css.js"></script>`,
      ].join("\n    ");
      return updated.replace("</head>", `    ${preloadTags}\n  </head>`);
    },
    closeBundle() {
      const assetsDir = join(DIST_WEB_ROOT, "assets");
      if (!existsSync(assetsDir)) return;
      writeFileSync(join(assetsDir, "async-css.js"), asyncCssScript, "utf8");
    },
  };
}

function copyStaticPublicExceptAudio(): Plugin {
  return {
    name: "polyglot-copy-public-except-audio",
    closeBundle() {
      if (!existsSync(PUBLIC_ROOT) || !existsSync(DIST_WEB_ROOT)) return;
      for (const entry of readdirSync(PUBLIC_ROOT, { withFileTypes: true })) {
        if (SKIP_PUBLIC_DIRS.has(entry.name)) continue;
        cpSync(join(PUBLIC_ROOT, entry.name), join(DIST_WEB_ROOT, entry.name), {
          recursive: true,
          force: true,
        });
      }
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const rawPath = (req.url ?? "").split("?")[0] ?? "";
        if (!rawPath.startsWith("/audio/") && !rawPath.startsWith("/audio-compressed/")) {
          next();
          return;
        }
        const safeRel = decodeURIComponent(rawPath).replace(/^\/+/, "");
        const resolved = resolve(PUBLIC_ROOT, safeRel);
        if (!resolved.startsWith(PUBLIC_ROOT) || !existsSync(resolved) || !statSync(resolved).isFile()) {
          next();
          return;
        }
        const ext = resolved.slice(resolved.lastIndexOf(".")).toLowerCase();
        res.setHeader("content-type", AUDIO_MIME[ext] ?? "application/octet-stream");
        createReadStream(resolved).pipe(res);
      });
    },
  };
}
const inlineScripts = [...readFileSync(new URL("./index.html", import.meta.url), "utf8").matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)]
  .filter(match => {
    const attrs = match[1] ?? "";
    if (/\bsrc\s*=/i.test(attrs)) return false;
    if (/\btype\s*=\s*["']application\/ld\+json["']/i.test(attrs)) return false;
    return match[2]!.trim().length > 0;
  })
  .map(match => match[2]!);
const scriptSrcHashes = inlineScripts.map(script => `'sha256-${createHash("sha256").update(script).digest("base64")}'`).join(" ");
const runtimeSecurityHeaders = buildSecurityHeaders({
  turnstile:
    isTurnstileCspEnabled() || Boolean(process.env.VITE_TURNSTILE_SITE_KEY?.trim()),
});
const previewHeaders = {
  ...runtimeSecurityHeaders,
  "content-security-policy": scriptSrcHashes
    ? runtimeSecurityHeaders["content-security-policy"].replace("script-src 'self'", `script-src 'self' ${scriptSrcHashes}`)
    : runtimeSecurityHeaders["content-security-policy"],
};
export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  cacheDir: VITE_CACHE_DIR,
  define: {
    __POLYGLOT_VERSION__: JSON.stringify(APP_VERSION),
  },
  plugins: [react(), copyStaticPublicExceptAudio(), nonBlockingEntryCss()],
  server: {
    headers: {
      ...runtimeSecurityHeaders,
      "content-security-policy": runtimeSecurityHeaders["content-security-policy"].replace("script-src 'self'", "script-src 'self' 'unsafe-inline'").replace("connect-src 'self'", "connect-src 'self' ws://localhost:* ws://127.0.0.1:*"),
    },
    port: 5173,
    strictPort: true,
    watch: {
      ignored: ["**/public/audio/**", "**/public/audio-compressed/**"],
    },
    fs: {
      deny: [
        ".env", ".env.*", "*.{crt,pem,key,p12,pfx,cer,der}", ".npmrc", ".yarnrc.yml", "**/.git/**",
        "**/data/testbank/**", "**/.data/**", "**/backups/**", "**/.agent/**",
        "**/apps/{learning,identity,community,tutor,gateway}/**",
      ],
    },
    proxy: { "/api": { target: "http://127.0.0.1:4100", changeOrigin: false } },
  },
  preview: { headers: previewHeaders },
  build: {
    outDir: "../../dist/web",
    emptyOutDir: true,
    copyPublicDir: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, "/");
          if (normalized.includes("node_modules/three")) return "three-vendor";
          if (normalized.includes("node_modules/react")) return "react-vendor";
          if (normalized.includes("node_modules/hanzi-writer")) return "hanzi-vendor";
          if (/\/apps\/web\/src\/global-lookup-palette\.tsx$/.test(normalized)) {
            return "lookup-tools";
          }
          if (
            normalized.includes("node_modules/@phosphor-icons/") ||
            /\/apps\/web\/src\/(shell\/UnifiedTopbar|floating-dock|shell\/dock-config|toast|shell\/LightPullCord|living-flame-effect|spatial-audio|shell\/LightSunbeamOverlay|workspace-routes|app-icons|phosphor-types|i18n|errors|storage|age|seo|pwa-register|cookie-consent|global-assistant|lesson-assistant|assistant-copy|shortcuts-modal|accessible-modal|dialogue-speech|dialog-light-dismiss|math|click-to-mine|sino-vietnamese-dictionary|chinese-script-variants|use-hanzi-dictionary|morpheme-graph|multilingual-search|study\/dashboard-page|daily-study-plan|study\/shared|achievements|unit-copy|checkpoint-copy|course-progress|learner-copy|learner-level-bar)\.(ts|tsx)$/.test(
              normalized,
            )
          ) {
            return "workspace-shell";
          }
          return undefined;
        },
      },
    },
  },
});
