import { execFile } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The data files the footer seal and the GitHub activity read (/data/*.json) are written
// at deploy into build/data (scripts/github-snapshot.mjs, scripts/quality.mjs), so a plain
// `npm start` or `npm run preview` wouldn't have them. Both serve them from build/data when
// there, else the GitHub snapshot is taken once into node_modules/.cache, so the activity
// block shows while developing.
const devData = () => {
  const CACHE = "node_modules/.cache/portfolio";
  let snapshot = null;
  const takeSnapshot = () =>
    (snapshot ??= new Promise((done) => execFile(process.execPath, ["scripts/github-snapshot.mjs", CACHE], () => done())));
  const serveData = async (req, res, next) => {
    const name = /^\/data\/(github|quality)\.json(?:\?|$)/.exec(req.url ?? "")?.[1];
    if (!name) return next();
    const where = () => [join("build", "data", `${name}.json`), join(CACHE, "data", `${name}.json`)].find(existsSync);
    if (!where() && name === "github") await takeSnapshot();
    const file = where();
    if (!file) return next();
    res.setHeader("Content-Type", "application/json");
    res.end(readFileSync(file));
  };
  return {
    name: "dev-data",
    configureServer(server) {
      server.middlewares.use(serveData);
    },
    configurePreviewServer(server) {
      server.middlewares.use(serveData);
    },
  };
};

// The site is served from the root of joaomarcosribeiretee.github.io (GitHub Pages).
// Files in /public keep their paths; code reaches them through asset() in src/lib/asset.js,
// so changing `base` here is all a move to a sub-path would take.
export default defineConfig({
  base: "/",
  plugins: [react(), devData()],
  server: { port: 3000, open: true },
  preview: { port: 3000 },
  build: {
    // `npm run deploy` publishes this folder with gh-pages
    outDir: "build",
    // three.js is one big lazy chunk (the hero particles), loaded after first paint
    chunkSizeWarningLimit: 1000,
  },
});
