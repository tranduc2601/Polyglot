import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { SECURITY_HEADERS } from "../../packages/runtime/security-headers.js";
const inlineScripts = [...readFileSync(new URL("./index.html", import.meta.url), "utf8").matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)]
  .map(match => match[1]!).filter(script => script.trim());
const previewHeaders = {
  ...SECURITY_HEADERS,
  "content-security-policy": SECURITY_HEADERS["content-security-policy"].replace("script-src 'self'", `script-src 'self' ${inlineScripts.map(script => `'sha256-${createHash("sha256").update(script).digest("base64")}'`).join(" ")}`),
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
  build: { outDir: "../../dist/web", emptyOutDir: true },
});
