import { defineConfig, devices } from "@playwright/test";

const FRONTEND_PORT = process.env.E2E_FRONTEND_PORT ?? "3000";
const BACKEND_PORT = process.env.E2E_BACKEND_PORT ?? "4000";
const BACKEND_URL = `http://localhost:${BACKEND_PORT}`;
const FRONTEND_URL = `http://localhost:${FRONTEND_PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: "list",
  timeout: 120_000,
  expect: { timeout: 45_000 },
  use: {
    baseURL: FRONTEND_URL,
    trace: "retain-on-failure",
    actionTimeout: 40_000,
    navigationTimeout: 90_000,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "npm --prefix ../backend run start",
      env: { PORT: BACKEND_PORT },
      url: `${BACKEND_URL}/health`,
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command: `npm run build && npm run start -- --port ${FRONTEND_PORT}`,
      env: { BACKEND_URL },
      url: FRONTEND_URL,
      reuseExistingServer: true,
      timeout: 180_000,
    },
  ],
});
