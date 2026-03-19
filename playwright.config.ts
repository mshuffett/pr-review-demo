import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30000,
  use: {
    baseURL: "http://localhost:3456",
    screenshot: "on",
    trace: "on-first-retry",
  },
  webServer: {
    command: "pnpm next dev -p 3456",
    port: 3456,
    reuseExistingServer: false,
    timeout: 60000,
  },
});
