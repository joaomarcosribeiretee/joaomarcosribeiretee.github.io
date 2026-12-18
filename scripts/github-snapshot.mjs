// Takes a snapshot of the public GitHub contribution calendar at deploy time and writes
// it to build/data/github.json, read by the activity module in Experience.
//   node scripts/github-snapshot.mjs [outDir]
// Only public, unauthenticated pages are read. The username comes from the "homepage"
// in package.json. On any failure it writes nothing and exits 0: the module then hides.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const HEADERS = { "User-Agent": "portfolio-build", Accept: "text/html,application/json" };

const userOf = async () => {
  const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  const host = new URL(pkg.homepage).hostname; // <user>.github.io
  return host.split(".")[0];
};

const text = async (url) => {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`${url} → ${res.status}`);
  return res.text();
};

const attr = (tag, name) => tag.match(new RegExp(`${name}="([^"]*)"`))?.[1];

export const parseCalendar = (html) => {
  // tooltips hold the counts: "No contributions on …" / "3 contributions on …"
  const tips = new Map();
  for (const [, id, label] of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    tips.set(id, /^(\d+)/.exec(label.trim().replace(/,/g, ""))?.[1] ?? "0");
  }
  const days = [];
  for (const [tag] of html.matchAll(/<td[^>]*\bdata-date="[^"]+"[^>]*>/g)) {
    const date = attr(tag, "data-date");
    const level = Number(attr(tag, "data-level") ?? 0);
    days.push({ date, level: Math.min(4, Math.max(0, level)), count: Number(tips.get(attr(tag, "id")) ?? 0) });
  }
  // the table is laid out by weekday rows; put the days back in date order
  days.sort((a, b) => a.date.localeCompare(b.date));
  const total = Number(/([\d,]+)\s+contributions?\s+in the last year/.exec(html)?.[1]?.replace(/,/g, "") ?? NaN);
  return { days, total: Number.isFinite(total) ? total : days.reduce((s, d) => s + d.count, 0) };
};

const main = async () => {
  const outDir = process.argv[2] ?? "build";
  const user = await userOf();
  const { days, total } = parseCalendar(await text(`https://github.com/users/${user}/contributions`));
  if (days.length < 300) throw new Error(`calendar looks wrong (${days.length} days)`);

  let publicRepos = null;
  try {
    publicRepos = JSON.parse(await text(`https://api.github.com/users/${user}`)).public_repos ?? null;
  } catch {
    // rate limited: the repo count is optional
  }

  const data = {
    user,
    url: `https://github.com/${user}`,
    total,
    start: days[0].date,
    counts: days.map((d) => d.count),
    levels: days.map((d) => d.level).join(""),
    publicRepos,
    at: new Date().toISOString(),
  };
  const dir = join(outDir, "data");
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "github.json"), JSON.stringify(data));
  console.log(`github snapshot: ${days.length} days, ${total} contributions → ${join(dir, "github.json")}`);
};

main().catch((err) => {
  console.warn(`github snapshot skipped: ${err.message}`);
});
