import { useSyncExternalStore } from "react";

// Recruiter mode: a calm, fast read of the portfolio. A summary card opens the page and
// effects, sounds, the bug hunt and smooth scrolling are off. Turned on from ⌘K, the hero
// link, or straight from a link with ?recrutador (or ?recruiter), e.g. in job applications.
// It lasts for the browser session; <html data-recruiter="true"> lets CSS calm down too.

const KEY = "portfolio-recruiter";
const PARAMS = ["recrutador", "recruiter"];

const fromUrl = () => {
  try {
    const query = new URLSearchParams(window.location.search);
    return PARAMS.some((p) => query.has(p));
  } catch {
    return false;
  }
};

const fromSession = () => {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

let on = typeof window !== "undefined" && (fromUrl() || fromSession());
const listeners = new Set();

const apply = () => {
  if (on) document.documentElement.dataset.recruiter = "true";
  else delete document.documentElement.dataset.recruiter;
};
if (typeof window !== "undefined") {
  apply();
  if (on) {
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {
      // only this page load, then
    }
  }
}

export const isRecruiter = () => on;

export const setRecruiter = (value) => {
  if (value === on) return;
  on = value;
  try {
    if (on) sessionStorage.setItem(KEY, "1");
    else sessionStorage.removeItem(KEY);
  } catch {
    // not remembered
  }
  // leaving: drop ?recrutador so a reload doesn't turn it back on
  if (!on && fromUrl()) {
    const url = new URL(window.location.href);
    PARAMS.forEach((p) => url.searchParams.delete(p));
    window.history.replaceState(null, "", url);
  }
  apply();
  listeners.forEach((l) => l());
};

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export const useRecruiter = () => useSyncExternalStore(subscribe, isRecruiter, () => false);
