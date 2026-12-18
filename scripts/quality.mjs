// Writes build/data/quality.json for the quality seal in the footer: how many end-to-end
// tests passed (from the Playwright JSON report) and the Lighthouse scores of the built
// site (desktop, and mobile with its slow-phone throttling), served the way GitHub Pages
// serves it.
//   node scripts/quality.mjs [--no-lighthouse]
// Lighthouse needs Chrome (CHROME_PATH or the default install). If it fails the seal
// just shows the test count.

import { exec } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { serve } from "./serve.mjs";

const run = promisify(exec);
const BUILD = "build";
const REPORT = "test-results/results.json";
const PORT = 4174;

const testsOf = async () => {
  if (!existsSync(REPORT)) return null;
  const { stats } = JSON.parse(await readFile(REPORT, "utf8"));
  const passed = (stats.expected ?? 0) + (stats.flaky ?? 0);
  const total = passed + (stats.unexpected ?? 0);
  return total ? { passed, total } : null;
};

const CHROMES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].filter(Boolean);

const lighthouseOf = async (formFactor) => {
  const chrome = CHROMES.find((p) => existsSync(p));
  if (!chrome) throw new Error("Chrome not found (set CHROME_PATH)");
  const server = await serve(PORT, BUILD);
  const out = join("test-results", `lighthouse-${formFactor}.json`);
  try {
    await mkdir("test-results", { recursive: true });
    const cmd = [
      "npx -y lighthouse@12",
      `http://localhost:${PORT}/`,
      formFactor === "desktop" ? "--preset=desktop" : "",
      "--output=json",
      `--output-path="${out}"`,
      "--quiet",
      '--chrome-flags="--headless=new"',
    ].join(" ");
    await run(cmd, { env: { ...process.env, CHROME_PATH: chrome }, timeout: 180_000 });
    const { categories } = JSON.parse(await readFile(out, "utf8"));
    const score = (id) => Math.round((categories[id]?.score ?? 0) * 100);
    return {
      performance: score("performance"),
      accessibility: score("accessibility"),
      bestPractices: score("best-practices"),
      seo: score("seo"),
    };
  } finally {
    server.close();
    await rm(out, { force: true });
  }
};

const main = async () => {
  if (!existsSync(join(BUILD, "index.html"))) throw new Error("build first (npm run build)");
  const tests = await testsOf();
  const file = join(BUILD, "data", "quality.json");
  const write = (data) => writeFile(file, JSON.stringify(data));
  await mkdir(join(BUILD, "data"), { recursive: true });
  // a first version without scores, so the page Lighthouse audits finds its seal file
  await write({ tests, lighthouse: null, at: new Date().toISOString() });
  let lighthouse = null;
  let lighthouseMobile = null;
  if (!process.argv.includes("--no-lighthouse")) {
    try {
      lighthouse = await lighthouseOf("desktop");
      lighthouseMobile = await lighthouseOf("mobile");
    } catch (err) {
      console.warn(`lighthouse skipped: ${err.message}`);
    }
  }
  const data = { tests, lighthouse, lighthouseMobile, at: new Date().toISOString() };
  await write(data);
  console.log("quality:", JSON.stringify(data));
};

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
