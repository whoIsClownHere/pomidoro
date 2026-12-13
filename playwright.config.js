import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  workers: 1,
  timeout: 25000,
  use: {
    baseURL: "http://127.0.0.1:4173",
    timezoneId: "America/Detroit",
    viewport: { width: 1440, height: 900 },
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: { command: "npm start", url: "http://127.0.0.1:4173" },
});
