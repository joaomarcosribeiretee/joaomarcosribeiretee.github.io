// URL of a file in /public. Vite serves them from the site's base path (`base` in
// vite.config.js), so code never hardcodes where the site lives.
const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export const asset = (path) => `${BASE}${path.startsWith("/") ? path : `/${path}`}`;
