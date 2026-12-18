import { DUR } from "./motion";

// Smooth wheel scrolling (Lenis) for mouse and trackpad users who don't ask for reduced
// motion. Touch keeps the browser's own scrolling, and never downloads Lenis. Nested
// scroll areas (the project modal, the command palette list) scroll natively, and while
// something locks the page with body { overflow: hidden } (modal, menu, palette) the
// smooth scroller stops as well. Recruiter mode turns it off (setSmoothScroll(false)).

let lenis = null;
let observer = null;
let starting = false;
let enabled = true;

export const startSmoothScroll = () => {
  if (!enabled || lenis || starting || typeof window === "undefined") return;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!fine || reduced) return;

  starting = true;
  import("lenis")
    .then(({ default: Lenis }) => {
      starting = false;
      if (!enabled) return; // turned off while the chunk loaded
      lenis = new Lenis({ autoRaf: true, lerp: 0.12, allowNestedScroll: true });
      const sync = () => {
        if (!lenis) return;
        if (document.body.style.overflow === "hidden") lenis.stop();
        else lenis.start();
      };
      sync();
      observer = new MutationObserver(sync);
      observer.observe(document.body, { attributes: true, attributeFilter: ["style"] });
    })
    .catch(() => {
      starting = false;
      // offline or blocked chunk: native scrolling it is
    });
};

/** Turns smooth scrolling on (when the device suits it) or off for good. */
export const setSmoothScroll = (value) => {
  enabled = value;
  if (value) {
    startSmoothScroll();
    return;
  }
  observer?.disconnect();
  observer = null;
  lenis?.destroy();
  lenis = null;
};

/**
 * Scrolls an element to the top of the page (honouring its scroll-margin-top), or to
 * the middle of the screen with `center`.
 */
export const smoothScrollTo = (el, { center = false } = {}) => {
  if (!el) return;
  if (lenis) {
    const offset = center ? -(window.innerHeight - el.getBoundingClientRect().height) / 2 : 0;
    lenis.scrollTo(el, { duration: DUR.scroll, force: true, offset });
  } else {
    el.scrollIntoView({ behavior: enabled ? "smooth" : "auto", block: center ? "center" : "start" });
  }
};
