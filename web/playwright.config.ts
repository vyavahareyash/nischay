import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "tests",
  fullyParallel: true, // coach.spec.ts holds most tests; per-file parallelism left one worker idle in CI
  // CI's 4 vCPUs can't run 4 browsers and the dev server: wall-clock voice and Hands-free checks timed out
  workers: process.env.CI ? 2 : 4,
  expect: { timeout: 10_000 }, // under parallel load the dev server can take over 5 s to compile and show Monaco
  reporter: [["list"], ["html", { open: "never" }]], // CI uploads playwright-report/ when tests fail
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    // No real keys, so no test can spend money: next.config.ts loads the repo's .env but never overrides a var already set.
    // Without these, un-mocked /api/speak calls billed Sarvam on every local run (CI has no .env).
    env: { GEMINI_API_KEY: "", SARVAM_API_KEY: "" },
    timeout: 120_000,
  },
});
