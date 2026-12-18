import { DUR } from "./motion";

// Smooth wheel scrolling (Lenis) for mouse and trackpad users who don't ask for reduced
// motion. Touch keeps the browser's own scrolling, and never downloads Lenis. Nested
// scroll areas (the project modal, the command palette list) scroll natively, and while
// something locks the page with body { overflow: hidden } (modal, menu, palette) the
// smooth scroller stops as well.

let lenis = null;
let starting = false;

export const startSmoothScroll = () => {
  if (lenis || starting || typeof window === "undefined") return;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!fine || reduced) return;

  starting = true;
  import("lenis")
    .then(({ default: Lenis }) => {
      lenis = new Lenis({ autoRaf: true, lerp: 0.12, allowNestedScroll: true });
      const sync = () => (document.body.style.overflow === "hidden" ? lenis.stop() : lenis.start());
      sync();
      new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ["style"] });
    })
    .catch(() => {
      // offline or blocked chunk: native scrolling it is
    });
};

/** Scrolls an element to the top of the page (honouring its scroll-margin-top). */
export const smoothScrollTo = (el) => {
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { duration: DUR.scroll, force: true });
  else el.scrollIntoView({ behavior: "smooth", block: "start" });
};
