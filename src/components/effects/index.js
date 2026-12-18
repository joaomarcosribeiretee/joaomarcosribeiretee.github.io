// Screen effects a character can trigger (see `effect` in src/data/characters.js).
// An effect gets `origin` ({ x, y } in viewport pixels, the clicked button), the
// `character` config and its `accent` colour. It runs for its own duration (see
// durations.js), then About unmounts it so it can use exit animations. Keep effects
// decorative: no strobing, nothing that takes clicks, and honour prefers-reduced-motion.
//
// Each effect is its own chunk, fetched when a character is hovered or focused (and at
// the latest on click), so none of this code weighs on the first page load.
import { lazy } from "react";
import { DURATIONS } from "./durations";

const LOADERS = {
  web: () => import("./SpiderDrop"),
  kachow: () => import("./RaceCar"),
  flight: () => import("./ShieldFlight"),
  slash: () => import("./BladeCut"),
  bolt: () => import("./FlashRun"),
  stomp: () => import("./TrexStomp"),
};

const components = {};

export const hasEffect = (key) => Boolean(LOADERS[key]);
export const effectDuration = (key) => DURATIONS[key];
export const preloadEffect = (key) => LOADERS[key]?.().catch(() => {});
export const effectComponent = (key) => {
  if (!components[key]) components[key] = lazy(LOADERS[key]);
  return components[key];
};
