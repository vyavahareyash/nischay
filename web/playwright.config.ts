import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "tests",
  // Files run in parallel, tests within a file in order. Per-test parallelism made the Hands-free timing tests flaky on CI.
  reporter: [["list"], ["html", { open: "never" }]], // CI uploads playwright-report/ when tests fail
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    {
      name: "chromium",
      // A silent fake audio output that still keeps time, so browsers never compete for CI's (absent) sound device.
      // With per-test parallelism, a Web Audio context that never ran gave the fake mic a silent stream.
      use: { ...devices["Desktop Chrome"], launchOptions: { args: ["--disable-audio-output"] } },
    },
  ],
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
