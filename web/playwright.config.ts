import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const CI = !!process.env.CI;

export default defineConfig({
  testDir: "tests",
  // Files run in parallel, tests within a file in order. Per-test parallelism made the Hands-free timing tests flaky on CI.
  // CI: a slow moment on a shared runner gets two more tries; local runs keep none, so a real timing bug still shows.
  retries: CI ? 2 : 0,
  // @timing: real-audio Hands-free tests that depend on millisecond timing. A busy CI runner fails them at random,
  // so they run locally only (npm test), not as a merge gate.
  grepInvert: CI ? /@timing/ : undefined,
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
    // CI: a production build, so no page waits on dev mode's compile-on-first-visit (it made the editor tests flaky).
    // next start warns that output is standalone, and serves fine. Local: dev, quick to start.
    command: CI ? `npx next build && npx next start -p ${PORT}` : `npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    // No real keys, so no test can spend money: next.config.ts loads the repo's .env but never overrides a var already set.
    // Without these, un-mocked /api/speak calls billed Sarvam on every local run (CI has no .env).
    env: { GEMINI_API_KEY: "", SARVAM_API_KEY: "", LLM_API_KEY: "", MONGODB_URI: "" },
    timeout: 240_000, // CI builds first
  },
});
