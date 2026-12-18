import React, { useEffect, useLayoutEffect, useRef } from "react";

// A title that "decodes" into place: when it first scrolls into view (and again when the
// language changes while it is on screen) every letter cycles through random glyphs and
// settles, left to right. Screen readers get the plain text. Each glyph is drawn over its
// own letter (CSS ::after), so the title never reflows. Off with reduced motion.

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=/<>?";
const STEP_MS = 50; // how often the glyphs change
const LEAD_MS = 180; // before the first letter settles
const SETTLE_MS = 560; // from the first letter settling to the last

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const randomGlyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];

const inView = (el) => {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < window.innerHeight;
};

const ScrambleText = ({ text }) => {
  const ref = useRef(null);
  const seen = useRef(false);

  // letters wait as glyphs (still, behind the section's fade-in) until the scramble runs
  useLayoutEffect(() => {
    if (!ref.current || reduced() || (seen.current && !inView(ref.current))) return;
    ref.current.querySelectorAll(".scramble-char").forEach((c) => {
      c.dataset.glyph = randomGlyph();
      c.classList.add("is-scrambling");
    });
  }, [text]);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return undefined;
    const chars = [...el.querySelectorAll(".scramble-char")];
    let frame = 0;

    const run = () => {
      const start = performance.now();
      let changed = 0;
      const step = (now) => {
        const elapsed = now - start;
        const swap = now - changed >= STEP_MS;
        if (swap) changed = now;
        let pending = 0;
        chars.forEach((c, i) => {
          const settleAt = LEAD_MS + (chars.length > 1 ? (i / (chars.length - 1)) * SETTLE_MS : 0);
          if (elapsed >= settleAt) {
            c.classList.remove("is-scrambling");
            return;
          }
          pending += 1;
          if (swap) c.dataset.glyph = randomGlyph();
        });
        frame = pending ? requestAnimationFrame(step) : 0;
      };
      frame = requestAnimationFrame(step);
    };

    if (seen.current) {
      // language switch: replay only if the title is on screen
      if (inView(el)) run();
      return () => cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.current = true;
        observer.disconnect();
        run();
      },
      { rootMargin: "0px 0px -10% 0px" }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [text]);

  return (
    <>
      <span className="sr-only">{text}</span>
      <span ref={ref} className="scramble" aria-hidden="true">
        {[...text].map((c, i) =>
          c === " " ? (
            " "
          ) : (
            // eslint-disable-next-line react/no-array-index-key
            <span key={`${i}${c}`} className="scramble-char">
              {c}
            </span>
          )
        )}
      </span>
    </>
  );
};

export default ScrambleText;
