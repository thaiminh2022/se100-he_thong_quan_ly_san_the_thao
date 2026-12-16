import fs from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const envLocalPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envLocalPath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(envLocalPath);
}

// Chạy trên máy: `npm run e2e` (tự bật `npm run dev`).
// Chạy trên URL demo: PLAYWRIGHT_BASE_URL=https://... npm run e2e
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    channel: process.env.PW_CHANNEL ?? (process.env.CI ? undefined : "chrome"),
    trace: "on-first-retry",
    timezoneId: "Asia/Ho_Chi_Minh",
    locale: "vi-VN",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "npm run dev",
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
