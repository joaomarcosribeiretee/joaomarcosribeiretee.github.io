import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { rgbOf, watchTheme } from "./color";

// A soft comet tail behind the (native) mouse cursor: a ribbon in the site's blue that
// thins and fades towards its end. Each point lives LIFE_MS, so when the mouse stops
// the tail shrinks back into the cursor and the loop goes idle. Mouse only.

const LIFE_MS = 300;
const MAX_POINTS = 64;
const WIDTH = 6; // px at the head
const GLOW = 3.4; // the halo pass, as a multiple of the core width

const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

const CursorComet = () => {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    let points = [];
    let frame = 0;
    let w = 0;
    let h = 0;
    let rgb = rgbOf("--accent");
    let light = document.documentElement.dataset.theme === "light";

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    // one curved piece of the ribbon, drawn as two passes: a wide faint halo, a thin core
    const piece = (from, ctrl, to, life) => {
      const width = WIDTH * life;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, to.x, to.y);
      ctx.lineWidth = width * GLOW;
      ctx.strokeStyle = `rgba(${rgb}, ${(life * (light ? 0.12 : 0.18)).toFixed(3)})`;
      ctx.stroke();
      ctx.lineWidth = width;
      ctx.strokeStyle = `rgba(${rgb}, ${(life * (light ? 0.75 : 0.85)).toFixed(3)})`;
      ctx.stroke();
    };

    const draw = (now) => {
      ctx.clearRect(0, 0, w, h);
      const n = points.length;
      const life = (p) => Math.max(0, 1 - (now - p.t) / LIFE_MS);
      // smooth curve: from midpoint to midpoint, bending through each recorded point
      for (let i = 1; i < n; i += 1) {
        const from = i === 1 ? points[0] : mid(points[i - 2], points[i - 1]);
        const to = i === n - 1 ? points[i] : mid(points[i - 1], points[i]);
        piece(from, points[i - 1], to, life(points[i]));
      }
    };

    const tick = (now) => {
      frame = 0;
      while (points.length && now - points[0].t > LIFE_MS) points.shift();
      if (points.length < 2) {
        ctx.clearRect(0, 0, w, h);
        return; // idle until the mouse moves again
      }
      draw(now);
      frame = requestAnimationFrame(tick);
    };

    const onMove = (e) => {
      if (e.pointerType !== "mouse") return;
      const now = performance.now();
      const events = e.getCoalescedEvents?.() ?? [];
      (events.length ? events : [e]).forEach((ev) => points.push({ x: ev.clientX, y: ev.clientY, t: now }));
      if (points.length > MAX_POINTS) points = points.slice(-MAX_POINTS);
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onOut = (e) => {
      if (!e.relatedTarget) points = [];
    };

    resize();
    const stopTheme = watchTheme(() => {
      rgb = rgbOf("--accent");
      light = document.documentElement.dataset.theme === "light";
    });
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerout", onOut);
    return () => {
      cancelAnimationFrame(frame);
      stopTheme();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerout", onOut);
    };
  }, []);

  return createPortal(<canvas ref={ref} className="cursor-comet" aria-hidden="true" />, document.body);
};

export default CursorComet;
