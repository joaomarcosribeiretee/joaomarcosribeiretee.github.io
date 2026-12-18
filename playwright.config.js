import { defineConfig, devices } from "@playwright/test";

// End-to-end tests against the production build, served like GitHub Pages serves it
// (scripts/serve.mjs: real 404 page for unknown paths). Run `npm run build` first.
// Locally they use the installed Chrome; CI installs Playwright's Chromium.

const PORT = 4173;
const chrome = process.env.CI ? {} : { channel: "chrome" };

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
  projects: [
    {
      name: "desktop",
      testIgnore: /mobile\.spec/,
      use: { ...devices["Desktop Chrome"], ...chrome, viewport: { width: 1440, height: 900 } },
    },
    {
      name: "mobile",
      testMatch: /mobile\.spec/,
      use: { ...devices["Pixel 7"], ...chrome },
    },
  ],
  webServer: {
    command: `node scripts/serve.mjs ${PORT} build`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
