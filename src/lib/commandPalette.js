// Opens the ⌘K command palette (src/components/CommandPalette.jsx) from anywhere.
export const PALETTE_EVENT = "portfolio:command-palette";

export const openCommandPalette = () => window.dispatchEvent(new Event(PALETTE_EVENT));

export const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
