import fs from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const envLocalPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envLocalPath)) {
  const raw = fs.readFileSync(envLocalPath, "utf8").replace(/^\uFEFF/, "");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed
      .slice(eqIndex + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

// Chạy trên máy: `npm run e2e` (tự bật `npm run dev`), gồm cả safe + local-destructive.
// Chạy an toàn trên URL demo: `PLAYWRIGHT_BASE_URL=https://... npm run e2e:safe`
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";
const isLocalSupabase = /^https?:\/\/(127\.0\.0\.1|localhost):54321/.test(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
);
const runLocalDestructive = isLocalSupabase && !process.env.PLAYWRIGHT_BASE_URL;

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
    // Nhóm an toàn (không ghi phá dữ liệu): chạy được trên cả local và URL demo deployed.
    {
      name: "desktop",
      grepInvert: /@local-destructive/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "mobile",
      grepInvert: /@local-destructive/,
      use: { ...devices["Pixel 7"] },
    },
    // Nhóm tích hợp ghi dữ liệu: chỉ chạy trên Supabase local sau khi nhóm an toàn (gồm T16) hoàn tất.
    ...(runLocalDestructive
      ? [
          {
            name: "desktop-local",
            grep: /@local-destructive/,
            dependencies: ["desktop", "mobile"],
            use: { ...devices["Desktop Chrome"] },
          },
          {
            name: "mobile-local",
            grep: /@local-destructive/,
            dependencies: ["desktop", "mobile"],
            use: { ...devices["Pixel 7"] },
          },
        ]
      : []),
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
