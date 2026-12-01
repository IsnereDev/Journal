import { defineConfig, devices } from "@playwright/test";

const PORT = process.env.E2E_PORT ?? "3100";
const BASE_URL = `http://localhost:${PORT}`;
const AUTH_STATE = "playwright/.auth/owner.json";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: BASE_URL,
    locale: "es-ES",
    timezoneId: "America/Bogota",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "setup",
      testMatch: /owner\.setup\.ts/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "desktop",
      dependencies: ["setup"],
      testIgnore: /owner\.setup\.ts/,
      use: { ...devices["Desktop Chrome"], storageState: AUTH_STATE },
    },
    {
      name: "iphone",
      dependencies: ["setup"],
      testIgnore: /owner\.setup\.ts/,
      use: { ...devices["iPhone 14"], storageState: AUTH_STATE },
    },
  ],
  webServer: {
    command: "pnpm exec tsx scripts/e2e-server.ts",
    url: `${BASE_URL}/ingresar`,
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: "pipe",
    stderr: "pipe",
  },
});
