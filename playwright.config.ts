import { defineConfig, devices } from "@playwright/test";

const port = process.env.E2E_STRIPE_MODE === "hosted" ? 3000 : 3100;
const baseURL = "http://127.0.0.1:" + port;
export default defineConfig({
  testDir: "./e2e",
  use: { baseURL, trace: "retain-on-failure", colorScheme: "light" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 5"] } },
  ],
  webServer: {
    command: `pnpm ${process.env.E2E_PRODUCTION ? "start" : "dev"} --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    timeout: 120000,
    reuseExistingServer: !process.env.CI && !process.env.E2E_STRIPE_MODE,
  },
});
