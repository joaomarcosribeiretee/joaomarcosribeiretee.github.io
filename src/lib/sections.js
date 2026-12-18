import { useSyncExternalStore } from "react";

// The sections below the hero mount a moment after it (App.jsx), so the first paint
// only has to render the hero. Code that looks the sections up when it mounts (the
// header's active-section spy, the social rail) waits for this signal.

let ready = false;
const listeners = new Set();

const markReady = () => {
  if (ready) return;
  ready = true;
  listeners.forEach((l) => l());
};

/**
 * Signals "ready" once an element with each of `ids` is in the page (a section's chunk
 * may still be downloading when it is first rendered). Returns a cancel.
 */
export const markSectionsReadyWhenPresent = (ids) => {
  const present = () => ids.every((id) => document.getElementById(id));
  if (present()) {
    markReady();
    return () => {};
  }
  const observer = new MutationObserver(() => {
    if (!present()) return;
    observer.disconnect();
    markReady();
  });
  observer.observe(document.body, { childList: true, subtree: true });
  return () => observer.disconnect();
};

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export const useSectionsReady = () => useSyncExternalStore(subscribe, () => ready, () => false);

/** Runs `fn` once every section is in the page (right away if they already are). */
export const whenSectionsReady = (fn) => {
  if (ready) {
    fn();
    return;
  }
  const once = () => {
    listeners.delete(once);
    // a frame later, so the newly mounted sections have been laid out
    requestAnimationFrame(fn);
  };
  listeners.add(once);
};
