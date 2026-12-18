// Colours for the canvas layers, read from the CSS tokens so both themes stay in sync.

const hexToRgb = (hex) => {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** "r, g, b" of a CSS custom property holding a hex colour (for rgba()). */
export const rgbOf = (name, fallback = "#00bfff") => {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return hexToRgb(/^#[0-9a-f]{3,6}$/i.test(value) ? value : fallback).join(", ");
};

/** Calls `fn` whenever <html data-theme> changes. Returns the unsubscribe. */
export const watchTheme = (fn) => {
  const observer = new MutationObserver(fn);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
};
