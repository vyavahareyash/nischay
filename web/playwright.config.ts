import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "tests",
  fullyParallel: true, // coach.spec.ts holds most tests; per-file parallelism left one worker idle in CI
  workers: process.env.CI ? 4 : undefined, // ubuntu-latest has 4 vCPUs; the default (half) gave 2
  reporter: [["list"], ["html", { open: "never" }]], // CI uploads playwright-report/ when tests fail
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    env: { GEMINI_API_KEY: "" }, // tests must pass without a real key
    timeout: 120_000,
  },
});
