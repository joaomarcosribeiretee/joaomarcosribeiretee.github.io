// Short vibrations for the moments that matter on a touch screen (a squashed bug, an
// achievement, a piano key). Android only in practice: iOS Safari has no Vibration API.
// Never before the visitor has touched the page (browsers block it and complain) and
// never with reduced motion.

const can = () => {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return false;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return false;
  const mq = (q) => window.matchMedia(q).matches;
  return mq("(pointer: coarse)") && !mq("(prefers-reduced-motion: reduce)");
};

export const HAPTIC = {
  tap: 6,
  squash: 14,
  achievement: [10, 40, 12],
  level: [14, 50, 14, 50, 24],
  restored: [20, 60, 20, 60, 40],
};

export const buzz = (pattern) => {
  try {
    if (can()) navigator.vibrate(pattern);
  } catch {
    // not allowed here: silence is fine
  }
};
