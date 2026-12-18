// Opens the achievements panel from anywhere (⌘K, the player sheet, the HUD).
export const GAME_PANEL_EVENT = "portfolio:game-panel";

export const openGamePanel = () => window.dispatchEvent(new Event(GAME_PANEL_EVENT));
