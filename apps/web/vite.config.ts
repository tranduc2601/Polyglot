import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { SECURITY_HEADERS } from "../../packages/runtime/security-headers.js";
const inlineScripts = [...readFileSync(new URL("./index.html", import.meta.url), "utf8").matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)]
  .filter(match => {
    const attrs = match[1] ?? "";
    if (/\bsrc\s*=/i.test(attrs)) return false;
    if (/\btype\s*=\s*["']application\/ld\+json["']/i.test(attrs)) return false;
    return match[2]!.trim().length > 0;
  })
  .map(match => match[2]!);
const scriptSrcHashes = inlineScripts.map(script => `'sha256-${createHash("sha256").update(script).digest("base64")}'`).join(" ");
const previewHeaders = {
  ...SECURITY_HEADERS,
  "content-security-policy": scriptSrcHashes
    ? SECURITY_HEADERS["content-security-policy"].replace("script-src 'self'", `script-src 'self' ${scriptSrcHashes}`)
    : SECURITY_HEADERS["content-security-policy"],
};
export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [react()],
  server: {
    headers: {
      ...SECURITY_HEADERS,
      "content-security-policy": SECURITY_HEADERS["content-security-policy"].replace("script-src 'self'", "script-src 'self' 'unsafe-inline'").replace("connect-src 'self'", "connect-src 'self' ws://localhost:* ws://127.0.0.1:*"),
    },
    port: 5173,
    strictPort: true,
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
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/three")) return "three-vendor";
          if (id.includes("node_modules/react")) return "react-vendor";
          if (id.includes("node_modules/@phosphor-icons")) return "icons-vendor";
          if (id.includes("node_modules/hanzi-writer")) return "hanzi-vendor";
          if (id.includes("node_modules/lenis")) return "lenis-vendor";
          return undefined;
        },
      },
    },
  },
});
