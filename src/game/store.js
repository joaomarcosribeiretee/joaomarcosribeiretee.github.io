import { useSyncExternalStore } from "react";
import { CHARACTERS } from "../data/characters";
import { projects } from "../data/projects";
import { isRecruiter } from "../lib/recruiter";
import { ACHIEVEMENTS, BUGS, SPEEDRUN_MS, levelOf, xpOf } from "./data";
import { HAPTIC, buzz } from "../lib/haptics";

// Game state: achievements, squashed bugs, the hunt and the invitation to it. Lives in
// localStorage and is read by React through useGame(). Anything can report what the
// visitor did with track(); the store decides what that unlocks.
//
// Things worth telling the visitor (an achievement, a level, a squashed bug) go out as
// events to whoever listens (src/game/GameUI.jsx), or wait in a short queue until it
// loads.

const KEY = "portfolio-game";
const VISIT_GAP = 30 * 60 * 1000; // away this long, and the next page load is a new visit
const SECTIONS = 6;
const NOTES_FOR_COMPOSER = 20;
const CURIOUS_AT = 3;

const blank = () => ({
  v: 1,
  unlocked: {}, // achievement id -> timestamp
  bugs: {}, // bug id -> timestamp
  seen: { sections: [], characters: [], projects: [] },
  notes: 0,
  // lastProgress: when the hunt started or the last bug was fixed (drives the hints);
  // hintLevel: the hint level the visitor was already told about
  hunt: { active: false, startedAt: 0, finishedAt: 0, lastProgress: 0, hintLevel: 0 },
  offers: { count: 0, visit: 0, declined: false },
  visits: 0,
  lastSeen: 0,
});

const read = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.v === 1) {
      const base = blank();
      return { ...base, ...saved, seen: { ...base.seen, ...saved.seen }, hunt: { ...base.hunt, ...saved.hunt } };
    }
  } catch {
    // unreadable: start over
  }
  return blank();
};

let state = read();
const write = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // storage blocked: progress lasts until the tab closes
  }
};

// a new visit after a long enough break
const now = Date.now();
if (now - state.lastSeen > VISIT_GAP) state = { ...state, visits: state.visits + 1 };
state = { ...state, lastSeen: now };
write();
if (typeof window !== "undefined") {
  const touch = () => {
    state = { ...state, lastSeen: Date.now() };
    write();
  };
  window.addEventListener("pagehide", touch);
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && touch());
}

const listeners = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  write();
  listeners.forEach((l) => l());
};
const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const getGame = () => state;

/** The whole game state, re-rendering on change. */
export const useGame = () => useSyncExternalStore(subscribe, getGame, getGame);

// ---------- events for the UI ----------

const handlers = new Set();
let queue = [];
/**
 * Events: { type: "achievement", id } | { type: "level", level } | { type: "squash", id, x, y } |
 * { type: "hunt" } | { type: "hint", level } | { type: "restored" } (every bug fixed)
 */
const HAPTIC_OF = { squash: HAPTIC.squash, achievement: HAPTIC.achievement, level: HAPTIC.level, restored: HAPTIC.restored };
const emit = (event) => {
  if (HAPTIC_OF[event.type]) buzz(HAPTIC_OF[event.type]);
  if (handlers.size) handlers.forEach((fn) => fn(event));
  else queue = [...queue.slice(-5), event];
  listeners.forEach((l) => l());
};
export const onGameEvent = (fn) => {
  handlers.add(fn);
  const pending = queue;
  queue = [];
  pending.forEach(fn);
  return () => handlers.delete(fn);
};
/** True while events wait for the UI to load. */
export const hasQueuedEvents = () => queue.length > 0;

// ---------- achievements ----------

const isOn = () => state.hunt.active && !isRecruiter();

const unlock = (id, { force = false } = {}) => {
  if (state.unlocked[id] || !ACHIEVEMENTS.some((a) => a.id === id)) return;
  const before = levelOf(xpOf(state));
  set({ unlocked: { ...state.unlocked, [id]: Date.now() } });
  // told only while the visitor is playing; `force` for things done on purpose (Konami)
  if (!isOn() && !force) return;
  emit({ type: "achievement", id });
  const after = levelOf(xpOf(state));
  if (after > before) emit({ type: "level", level: after });
};

const addSeen = (list, value) => {
  const current = state.seen[list];
  if (current.includes(value)) return current;
  const next = [...current, value];
  set({ seen: { ...state.seen, [list]: next } });
  return next;
};

/**
 * Report something the visitor did.
 *   section <id> · character <id> · note · song · project <id> · caseEnd · language ·
 *   theme · palette · contact · skin · konami
 */
export const track = (type, value) => {
  switch (type) {
    case "section":
      if (addSeen("sections", value).length >= SECTIONS) unlock("explorer");
      break;
    case "character":
      if (addSeen("characters", value).length >= CHARACTERS.length) unlock("summoner");
      break;
    case "project": {
      const seen = addSeen("projects", value);
      if (seen.length >= CURIOUS_AT) unlock("curious");
      if (projects.every((p) => seen.includes(p.id))) unlock("marathon");
      break;
    }
    case "note":
      if (state.unlocked.composer) break;
      set({ notes: state.notes + 1 });
      if (state.notes >= NOTES_FOR_COMPOSER) unlock("composer");
      break;
    case "song":
      unlock("maestro");
      break;
    case "caseEnd":
      unlock("reader");
      break;
    case "language":
      unlock("bilingual");
      break;
    case "theme":
      unlock("twoSides");
      break;
    case "palette":
      unlock("shortcut");
      break;
    case "contact":
      unlock("messenger");
      break;
    case "skin":
      unlock("stylist");
      break;
    case "konami":
      unlock("konami", { force: true });
      break;
    default:
  }
};

// ---------- the hunt ----------

export const startHunt = () => {
  if (state.hunt.active) return;
  const now = Date.now();
  set({
    hunt: {
      ...state.hunt,
      active: true,
      // kept across pauses: the speedrun and the secret's hints count from the first start
      startedAt: state.hunt.startedAt || now,
      lastProgress: now,
      hintLevel: 0,
    },
    offers: { ...state.offers, declined: false },
  });
  emit({ type: "hunt" });
};

export const pauseHunt = () => set({ hunt: { ...state.hunt, active: false } });

/** A bug was clicked: fixed for good. `at` is where, for the splat. */
export const squash = (id, at) => {
  if (!isOn() || state.bugs[id]) return;
  const now = Date.now();
  set({ bugs: { ...state.bugs, [id]: now }, hunt: { ...state.hunt, lastProgress: now, hintLevel: 0 } });
  emit({ type: "squash", id, x: at?.x ?? 0, y: at?.y ?? 0 });
  unlock("firstBug");
  if (BUGS.every((b) => state.bugs[b.id])) {
    set({ hunt: { ...state.hunt, finishedAt: now } });
    unlock("hunter");
    if (now - state.hunt.startedAt <= SPEEDRUN_MS) unlock("speedrun");
    emit({ type: "restored" });
  }
};

/** A new hint level was reached while the visitor was stuck: remember it and say so. */
export const noteHint = (level) => {
  if (!isOn() || level <= state.hunt.hintLevel) return;
  set({ hunt: { ...state.hunt, hintLevel: level } });
  emit({ type: "hint", level });
};

/** Is this bug on screen right now? */
export const useBugActive = (id) =>
  useSyncExternalStore(subscribe, () => isOn() && !state.bugs[id], () => false);

// ---------- the invitation ----------

export const markOffered = () =>
  set({ offers: { count: state.offers.count + 1, visit: state.visits, declined: false } });
export const declineOffer = () => set({ offers: { ...state.offers, declined: true } });

export const resetGame = () => {
  state = { ...blank(), visits: state.visits, lastSeen: Date.now() };
  write();
  listeners.forEach((l) => l());
};

// re-render bugs when recruiter mode flips
export const refreshGame = () => listeners.forEach((l) => l());
