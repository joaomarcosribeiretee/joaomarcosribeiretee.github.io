// Bug hunt + achievements: what can be unlocked and what it is worth.
// Titles and descriptions live in src/translations (game.achievements / game.bugs).
//
// The hunt is opt-in: bugs only show up after the visitor accepts the invitation (or
// starts it from ⌘K / the achievements panel). Achievements are counted quietly from
// the first visit, so whoever starts the hunt already has a few.

import {
  FiBookOpen,
  FiCommand,
  FiCompass,
  FiFolder,
  FiGlobe,
  FiLayers,
  FiMoon,
  FiSend,
  FiZap,
} from "react-icons/fi";
import { TbBug, TbBugOff, TbDeviceGamepad2, TbMusic, TbPiano, TbShirt, TbSparkles } from "react-icons/tb";

/** @typedef {{ id: string, xp: number, Icon: import("react-icons").IconType, secret?: boolean }} Achievement */

/** @type {Achievement[]} */
export const ACHIEVEMENTS = [
  { id: "explorer", xp: 40, Icon: FiCompass }, // every section seen
  { id: "summoner", xp: 50, Icon: TbSparkles }, // every character summoned
  { id: "stylist", xp: 15, Icon: TbShirt }, // outfit switched on the player sheet
  { id: "composer", xp: 30, Icon: TbPiano }, // 20 notes on the web
  { id: "maestro", xp: 50, Icon: TbMusic }, // a theme played to the end
  { id: "curious", xp: 20, Icon: FiFolder }, // 3 project cases opened
  { id: "marathon", xp: 50, Icon: FiLayers }, // every project case opened
  { id: "reader", xp: 20, Icon: FiBookOpen }, // a case read to the end
  { id: "bilingual", xp: 15, Icon: FiGlobe }, // language switched
  { id: "twoSides", xp: 15, Icon: FiMoon }, // theme switched
  { id: "shortcut", xp: 15, Icon: FiCommand }, // ⌘K / Ctrl+K pressed
  { id: "messenger", xp: 60, Icon: FiSend }, // contact form sent
  { id: "firstBug", xp: 20, Icon: TbBug }, // first bug squashed
  { id: "hunter", xp: 100, Icon: TbBugOff }, // every bug squashed
  { id: "speedrun", xp: 80, Icon: FiZap }, // every bug within SPEEDRUN_MS of starting
  { id: "konami", xp: 50, Icon: TbDeviceGamepad2, secret: true }, // ↑↑↓↓←→←→BA
];

// Where each bug lives (the components render them; see src/game/Bug.jsx).
// `section` is the id of the section to point at in hints.
export const BUGS = [
  { id: "logo", section: "home" },
  { id: "typo", section: "home" },
  { id: "clock", section: "about" },
  { id: "nan", section: "about" },
  { id: "undefined", section: "skills" },
  { id: "flip", section: "projects" },
  { id: "dot", section: "experience" },
  { id: "lorem", section: "contact" },
  { id: "year", section: "contact" },
  { id: "crawler", section: null }, // walks across the screen now and then
];

export const BUG_XP = 30;
export const SPEEDRUN_MS = 3 * 60 * 1000;

// Hints grow while the visitor is stuck: time since the hunt started or the last bug was
// fixed. Level 1 adds a clue to each missing bug, level 2 can point right at it.
export const HINT_STEPS = [40 * 1000, 100 * 1000];
// The secret achievement's hints, by time since the hunt first started: a nudge, the
// start of the code, then all of it. Finishing the hunt gives the first one at once.
export const SECRET_HINT_STEPS = [2 * 60 * 1000, 5 * 60 * 1000, 9 * 60 * 1000];

const stepsPassed = (steps, elapsed) => steps.filter((ms) => elapsed >= ms).length;

/** 0..2: how much help the missing bugs get right now. */
export const hintLevelOf = (state, now = Date.now()) =>
  state.hunt.active ? stepsPassed(HINT_STEPS, now - (state.hunt.lastProgress || now)) : 0;

/** 0..3: how much of the secret has been given away (0 once found, or before any hunt). */
export const secretHintLevelOf = (state, now = Date.now()) => {
  if (state.unlocked.konami || !state.hunt.startedAt) return 0;
  const level = stepsPassed(SECRET_HINT_STEPS, now - state.hunt.startedAt);
  return state.unlocked.hunter ? Math.max(1, level) : level;
};

// Career-themed levels (names in translations: game.levels[i]), by total XP.
export const LEVELS = [0, 120, 300, 520, 760];

export const MAX_XP = ACHIEVEMENTS.reduce((sum, a) => sum + a.xp, 0) + BUGS.length * BUG_XP;

export const xpOf = (state) =>
  ACHIEVEMENTS.reduce((sum, a) => sum + (state.unlocked[a.id] ? a.xp : 0), 0) +
  Object.keys(state.bugs).length * BUG_XP;

export const levelOf = (xp) => {
  let level = 0;
  LEVELS.forEach((min, i) => {
    if (xp >= min) level = i;
  });
  return level;
};

/** Progress inside the current level, 0..1 (1 at the last level). */
export const levelProgress = (xp) => {
  const level = levelOf(xp);
  const next = LEVELS[level + 1];
  if (next === undefined) return 1;
  return (xp - LEVELS[level]) / (next - LEVELS[level]);
};
