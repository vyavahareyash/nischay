import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "tests",
  fullyParallel: true, // coach.spec.ts holds most tests; per-file parallelism left one worker idle in CI
  // One worker runs the @audio tests in order while the other runs everything else.
  // More workers can't finish sooner: the one-at-a-time @audio tests take the longest.
  workers: 2,
  reporter: [["list"], ["html", { open: "never" }]], // CI uploads playwright-report/ when tests fail
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    // Real mic audio (silence detection, voice timing): two at once on CI failed 4–16 of them, one at a time never did.
    // Listed first so it starts at once on one worker; after the others it would run alone and gain nothing.
    { name: "audio", use: { ...devices["Desktop Chrome"] }, grep: /@audio/, fullyParallel: false },
    { name: "chromium", use: { ...devices["Desktop Chrome"] }, grepInvert: /@audio/ },
  ],
  webServer: {
    command: `npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    env: { GEMINI_API_KEY: "" }, // tests must pass without a real key
    timeout: 120_000,
  },
});
