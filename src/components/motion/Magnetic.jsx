import { useEffect } from "react";

// Buttons marked [data-magnetic] lean a little toward the mouse while it is over them and
// ease back when it leaves. Mouse only, and off with reduced motion. The lean uses the CSS
// `translate` property, so it adds to any `transform` the element already has (framer).

const PULL = 0.3; // the element leans this share of the pointer's offset from its centre...
const PULL_MAX = 10; // ...up to this many px
const EASE = 0.2; // share of the remaining distance covered per frame

const supported = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const clamp = (v) => Math.max(-PULL_MAX, Math.min(PULL_MAX, v));

const Magnetic = () => {
  useEffect(() => {
    if (!supported()) return undefined;
    let active = null; // the element under the mouse
    let pointer = null;
    let frame = 0;
    const leans = new Map(); // element -> { x, y }

    const tick = () => {
      frame = 0;
      if (active && pointer && !leans.has(active)) leans.set(active, { x: 0, y: 0 });
      leans.forEach((lean, el) => {
        let gx = 0;
        let gy = 0;
        if (el === active) {
          // pull measured from the centre at rest, without the current lean
          const r = el.getBoundingClientRect();
          gx = clamp((pointer.x - (r.left + r.width / 2 - lean.x)) * PULL);
          gy = clamp((pointer.y - (r.top + r.height / 2 - lean.y)) * PULL);
        }
        lean.x += (gx - lean.x) * EASE;
        lean.y += (gy - lean.y) * EASE;
        if (el !== active && Math.abs(lean.x) < 0.05 && Math.abs(lean.y) < 0.05) {
          el.style.translate = "";
          leans.delete(el);
          return;
        }
        el.style.translate = `${lean.x.toFixed(2)}px ${lean.y.toFixed(2)}px`;
      });
      if (leans.size) frame = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const onMove = (e) => {
      if (e.pointerType !== "mouse") return;
      pointer = { x: e.clientX, y: e.clientY };
      const el = e.target instanceof Element ? e.target.closest("[data-magnetic]") : null;
      active = el && !el.disabled ? el : null;
      if (active || leans.size) kick();
    };
    const release = () => {
      active = null;
      kick();
    };
    const onOut = (e) => {
      if (!e.relatedTarget) release();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", release, { passive: true, capture: true });
    window.addEventListener("blur", release);
    document.addEventListener("pointerout", onOut, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", release, { capture: true });
      window.removeEventListener("blur", release);
      document.removeEventListener("pointerout", onOut);
      cancelAnimationFrame(frame);
      leans.forEach((_, el) => {
        el.style.translate = "";
      });
    };
  }, []);

  return null;
};

export default Magnetic;
