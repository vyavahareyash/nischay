import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "tests",
  fullyParallel: true, // coach.spec.ts holds most tests; per-file parallelism left one worker idle in CI
  workers: 2, // more starve the real-audio tests (silence detection, voice timing) of CPU and they flake: 4 failed on 4-vCPU CI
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
