import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:3100";
export default defineConfig({
  testDir: "./e2e",
  use: { baseURL, trace: "retain-on-failure", colorScheme: "light" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 5"] } },
  ],
  webServer: {
    command: `pnpm ${process.env.E2E_PRODUCTION ? "start" : "dev"} --hostname 127.0.0.1 --port 3100`,
    url: baseURL,
    timeout: 120000,
    reuseExistingServer: !process.env.CI,
  },
});
