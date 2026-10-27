import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [react()],
  server: {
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
  build: { outDir: "../../dist/web", emptyOutDir: true },
});
