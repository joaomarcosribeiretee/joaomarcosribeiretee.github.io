import { defineConfig, devices } from "@playwright/test";

// End-to-end tests against the production build, served like GitHub Pages serves it
// (scripts/serve.mjs: real 404 page for unknown paths). Run `npm run build` first.
// Locally and in CI they run on Playwright's own Chromium (`npx playwright install
// chromium` once): the reference screenshots then come from the same browser everywhere,
// and an update or a crash of the installed Chrome can't break the suite.

const PORT = 4173;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["json", { outputFile: "test-results/results.json" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // calmer and deterministic: no smooth scroll, no intro motion
    reducedMotion: "reduce",
    trace: "retain-on-failure",
  },
  // reference screenshots: one set per OS (fonts render differently), next to the specs
  snapshotPathTemplate: "{testDir}/__screenshots__/{platform}/{projectName}/{arg}{ext}",
  projects: [
    {
      name: "desktop",
      testIgnore: [/mobile\.spec/, /visual/],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "mobile",
      testMatch: /(?<!visual-)mobile\.spec/,
      use: { ...devices["Pixel 7"] },
    },
    {
      name: "visual",
      testMatch: /visual\.spec/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "visual-mobile",
      testMatch: /visual-mobile\.spec/,
      use: { ...devices["Pixel 7"] },
    },
  ],
  webServer: {
    command: `node scripts/serve.mjs ${PORT} build`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
