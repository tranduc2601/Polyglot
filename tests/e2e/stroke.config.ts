import { defineConfig } from "@playwright/test";
import { fileURLToPath } from "node:url";

export default defineConfig({
  testDir: ".",
  outputDir: fileURLToPath(
    new URL("../../.data/test-results/stroke", import.meta.url),
  ),
  testMatch: "stroke-core.spec.ts",
  workers: 1,
  timeout: 30000,
  use: {
    baseURL: "http://127.0.0.1:5195",
    launchOptions: {
      executablePath: process.env.E2E_BROWSER_PATH,
      args: process.env.E2E_SOFTWARE_RENDERING === "1" ? ["--disable-gpu"] : [],
    },
  },
  webServer: {
    command:
      "node node_modules/vite/bin/vite.js --config apps/web/vite.config.ts --host 127.0.0.1 --port 5195 --strictPort",
    cwd: fileURLToPath(new URL("../..", import.meta.url)),
    url: "http://127.0.0.1:5195",
    reuseExistingServer: false,
  },
  reporter: [["list"]],
});
