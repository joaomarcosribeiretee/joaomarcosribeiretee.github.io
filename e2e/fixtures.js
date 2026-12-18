import { test as base, expect } from "@playwright/test";

// Shared setup for every test:
// - skips the intro and starts in Portuguese, dark theme (unless a test already chose)
// - never reaches EmailJS (no real email is ever sent) or the live GitHub API
// - serves fixed data files, so the footer seal and the GitHub map are predictable
// - collects page errors and console errors in `errors`

export const QUALITY = {
  tests: { passed: 30, total: 30 },
  lighthouse: { performance: 81, accessibility: 100, bestPractices: 100, seo: 100 },
  lighthouseMobile: { performance: 68, accessibility: 100, bestPractices: 100, seo: 100 },
  at: "2026-12-18T12:00:00.000Z",
};

const DAYS = 371;
export const GITHUB = {
  user: "joaomarcosribeiretee",
  url: "https://github.com/joaomarcosribeiretee",
  total: 120,
  start: "2025-12-14",
  // a quiet year with a few busy days, and a 3-day streak at the end
  counts: Array.from({ length: DAYS }, (_, i) => (i >= DAYS - 3 ? 2 : i % 9 === 0 ? 3 : 0)),
  levels: Array.from({ length: DAYS }, (_, i) => (i >= DAYS - 3 ? 2 : i % 9 === 0 ? 3 : 0)).join(""),
  publicRepos: 23,
  at: "2026-12-18T12:00:00.000Z",
};

// the visual tests freeze the page clock at NOW, so "yesterday" stays "yesterday"
export const NOW = new Date("2026-12-18T15:00:00Z");
const PUSH_EVENTS = [
  { type: "PushEvent", repo: { name: "joaomarcosribeiretee/portfolio" }, created_at: "2026-12-17T15:00:00Z" },
];

// known noise: a three.js deprecation notice, and requests the tests block on purpose
const IGNORED = [/THREE\.Clock/, /ERR_FAILED/, /ERR_BLOCKED/];

// Scrolls the whole page down in half-screen steps, so every block that fades in on
// view has played (the visual tests screenshot blocks taller than the screen).
export const scrollThrough = (page) =>
  page.evaluate(async () => {
    const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) {
      window.scrollTo(0, y);
      await frames();
    }
  });

export const test = base.extend({
  errors: async ({ page }, use) => {
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error" && !IGNORED.some((re) => re.test(msg.text()))) errors.push(msg.text());
    });
    await use(errors);
  },

  page: async ({ page }, use) => {
    await page.addInitScript(() => {
      sessionStorage.setItem("portfolio-intro-seen", "1");
      if (!localStorage.getItem("portfolio-language")) localStorage.setItem("portfolio-language", "pt");
      if (!localStorage.getItem("portfolio-theme")) localStorage.setItem("portfolio-theme", "dark");
    });
    await page.route("**/api.emailjs.com/**", (route) => route.abort("blockedbyclient"));
    await page.route("https://api.github.com/**", (route) => route.fulfill({ json: PUSH_EVENTS }));
    await page.route("**/data/quality.json", (route) => route.fulfill({ json: QUALITY }));
    await page.route("**/data/github.json", (route) => route.fulfill({ json: GITHUB }));
    await use(page);
  },
});

export { expect };
