import { defineConfig } from "@playwright/test";
import { fileURLToPath } from "node:url";
export default defineConfig({
  testDir: ".",
  outputDir: fileURLToPath(
    new URL("../../.data/test-results/unit", import.meta.url),
  ),
  testMatch: [
    "placement-timing.spec.ts",
    "exam-observation.spec.ts",
    "course-checkpoint-fixture.spec.ts",
    "unit-work.spec.ts",
    "private-history.spec.ts",
    "daily-study-plan.spec.ts",
    "media-native-transport.spec.ts",
    "media-preflight.spec.ts",
    "local-room-recordings.spec.ts",
    "media-native-recording.spec.ts",
  ],
  workers: 1,
  timeout: 30000,
  use: {
    baseURL: "http://127.0.0.1:5194",
    launchOptions: {
      executablePath: process.env.E2E_BROWSER_PATH,
      args: [
        "--use-fake-ui-for-media-stream",
        "--use-fake-device-for-media-stream",
        ...(process.env.E2E_SOFTWARE_RENDERING === "1"
          ? ["--disable-gpu"]
          : []),
      ],
    },
  },
  webServer: {
    command:
      "node node_modules/vite/bin/vite.js --config tests/fixtures/unit/vite.config.ts --host 127.0.0.1 --port 5194 --strictPort",
    cwd: fileURLToPath(new URL("../..", import.meta.url)),
    url: "http://127.0.0.1:5194",
    reuseExistingServer: false,
  },
  reporter: [["list"]],
});
