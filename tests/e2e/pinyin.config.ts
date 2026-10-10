import { defineConfig } from "@playwright/test";
import { fileURLToPath } from "node:url";
export default defineConfig({
  testDir: ".",
  testMatch: "pinyin-core.spec.ts",
  workers: 1,
  timeout: 30000,
  use: {
    baseURL: "http://127.0.0.1:5192",
    launchOptions: { executablePath: process.env.E2E_BROWSER_PATH },
  },
  webServer: {
    command:
      "node node_modules/vite/bin/vite.js --config tests/fixtures/pinyin/vite.config.ts --host 127.0.0.1 --port 5192 --strictPort",
    cwd: fileURLToPath(new URL("../..", import.meta.url)),
    url: "http://127.0.0.1:5192",
    reuseExistingServer: false,
  },
  reporter: [["list"]],
});
