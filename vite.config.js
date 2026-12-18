import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The site is served from the root of joaomarcosribeiretee.github.io (GitHub Pages).
// Files in /public keep their paths; code reaches them through asset() in src/lib/asset.js,
// so changing `base` here is all a move to a sub-path would take.
export default defineConfig({
  base: "/",
  plugins: [react()],
  server: { port: 3000, open: true },
  preview: { port: 3000 },
  build: {
    // `npm run deploy` publishes this folder with gh-pages
    outDir: "build",
    // three.js is one big lazy chunk (the hero particles), loaded after first paint
    chunkSizeWarningLimit: 1000,
  },
});
