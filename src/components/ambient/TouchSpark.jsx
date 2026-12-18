import { useEffect } from "react";

// The touch screen's answer to the comet behind the mouse: a tap leaves a small ring and
// a few specks of the site's blue that fly out and fade. Only real taps (a short touch
// that didn't move), never the start of a scroll. CSS animates transform and opacity;
// each spark removes itself.

const TAP_MS = 350;
const TAP_MOVE = 10; // px
const SPECKS = 6;
const MAX_LIVE = 3;

const TouchSpark = () => {
  useEffect(() => {
    const touches = new Map();
    const live = [];

    const spark = (x, y) => {
      if (live.length >= MAX_LIVE) live.shift().remove();
      const el = document.createElement("div");
      el.className = "touch-spark";
      el.setAttribute("aria-hidden", "true");
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      const ring = document.createElement("span");
      ring.className = "touch-spark-ring";
      el.appendChild(ring);
      const turn = Math.random() * Math.PI * 2;
      for (let i = 0; i < SPECKS; i += 1) {
        const a = turn + (i / SPECKS) * Math.PI * 2;
        const d = 22 + Math.random() * 14;
        const speck = document.createElement("span");
        speck.className = "touch-spark-speck";
        speck.style.setProperty("--dx", `${(Math.cos(a) * d).toFixed(1)}px`);
        speck.style.setProperty("--dy", `${(Math.sin(a) * d).toFixed(1)}px`);
        el.appendChild(speck);
      }
      document.body.appendChild(el);
      live.push(el);
      el.addEventListener(
        "animationend",
        () => {
          el.remove();
          const i = live.indexOf(el);
          if (i >= 0) live.splice(i, 1);
        },
        { once: true }
      );
    };

    const onDown = (e) => {
      if (e.pointerType !== "touch") return;
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() });
    };
    const onUp = (e) => {
      const start = touches.get(e.pointerId);
      touches.delete(e.pointerId);
      if (!start) return;
      const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      if (moved < TAP_MOVE && performance.now() - start.t < TAP_MS) spark(e.clientX, e.clientY);
    };
    const onCancel = (e) => touches.delete(e.pointerId);

    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onCancel, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      live.forEach((el) => el.remove());
    };
  }, []);

  return null;
};

export default TouchSpark;
