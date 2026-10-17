import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  outputDir: ".data/test-results/app",
  timeout: 40000,
  expect: { timeout: 10000 },
  fullyParallel: false,
  workers: process.env.CI ? 1 : 2,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:5173",
    trace: "retain-on-failure",
    launchOptions: {
      executablePath: process.env.E2E_BROWSER_PATH,
      args: process.env.E2E_SOFTWARE_RENDERING === "1" ? ["--disable-gpu"] : [],
    },
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run dev -- --postgres",
        url: "http://localhost:5173",
        reuseExistingServer: !process.env.CI,
        timeout: 90000,
      },
  reporter: [["list"], ["html", { open: "never" }]],
});
