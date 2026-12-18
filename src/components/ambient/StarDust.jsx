import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { rgbOf, watchTheme } from "./color";

// Behind the whole page: faint specks of the site's blue drifting slowly. Deeper specks
// are smaller, dimmer and scroll by more slowly (parallax); the mouse pushes the nearby
// ones aside and joins them up with thin lines. It fades in as the hero scrolls away,
// so the hero keeps its own particles to itself.
//   still: reduced motion, one quiet frame and no movement
//   sparse: fewer specks on small or slow machines
//   interactive: a mouse is there to push them

const DENSITY = 1 / 13000; // specks per px² of screen
const MAX_SPECKS = 150;
const PUSH_RADIUS = 140; // px
const PUSH = 30; // px, how far a speck under the pointer moves aside
const LINK_RADIUS = 170; // px around the pointer where specks join up
const LINK_DIST = 95; // px between two specks for a line
const PARALLAX = 0.14; // share of the scroll a front speck follows
const TAU = Math.PI * 2;

const clamp01 = (v) => Math.min(1, Math.max(0, v));

const StarDust = ({ still = false, sparse = false, interactive = true }) => {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const pointer = { x: 0, y: 0, on: false };
    let w = 0;
    let h = 0;
    let specks = [];
    let frame = 0;
    let last = performance.now();
    let rgb = rgbOf("--accent");
    let light = document.documentElement.dataset.theme === "light";

    const seed = () => {
      const n = Math.min(MAX_SPECKS, Math.round(w * h * DENSITY * (sparse ? 0.6 : 1)));
      specks = Array.from({ length: n }, () => {
        const z = 0.3 + Math.random() * 0.7; // depth: 1 is closest
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          z,
          vx: (Math.random() - 0.5) * 7,
          vy: -1.5 - Math.random() * 3, // a slow rise
          phase: Math.random() * TAU,
          ox: 0,
          oy: 0,
        };
      });
    };

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };

    // 0 while the hero fills the screen, 1 once it has scrolled away
    const presence = () => {
      const hero = document.getElementById("home");
      if (!hero) return 1;
      const hh = hero.offsetHeight || h;
      return clamp01((window.scrollY - hh * 0.3) / (hh * 0.5));
    };

    const draw = (now, dt) => {
      ctx.clearRect(0, 0, w, h);
      const fade = presence();
      if (fade < 0.01) return;
      const scroll = window.scrollY;
      const ease = 1 - Math.exp(-dt * 7);
      const near = [];

      for (const s of specks) {
        if (!still) {
          s.x = (s.x + s.vx * s.z * dt + w) % w;
          s.y = (s.y + s.vy * s.z * dt + h) % h;
        }
        let x = s.x;
        let y = (((s.y - scroll * PARALLAX * s.z) % h) + h) % h;

        // the pointer pushes the specks around it aside; they drift back after
        let tx = 0;
        let ty = 0;
        if (pointer.on) {
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          const d = Math.hypot(dx, dy);
          if (d < PUSH_RADIUS && d > 0.5) {
            const k = (1 - d / PUSH_RADIUS) ** 2 * PUSH;
            tx = (dx / d) * k;
            ty = (dy / d) * k;
          }
        }
        s.ox += (tx - s.ox) * ease;
        s.oy += (ty - s.oy) * ease;
        x += s.ox;
        y += s.oy;

        const twinkle = still ? 0.8 : 0.62 + 0.38 * Math.sin((now / 1000) * (0.5 + s.z) + s.phase);
        const alpha = (light ? 0.42 : 0.6) * s.z * twinkle * fade;
        ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, 0.5 + s.z * 1.15, 0, TAU);
        ctx.fill();

        if (pointer.on && Math.hypot(x - pointer.x, y - pointer.y) < LINK_RADIUS) near.push([x, y]);
      }

      // a small constellation around the pointer
      ctx.lineWidth = 0.7;
      for (let i = 0; i < near.length; i += 1) {
        for (let j = i + 1; j < near.length; j += 1) {
          const d = Math.hypot(near[i][0] - near[j][0], near[i][1] - near[j][1]);
          if (d > LINK_DIST) continue;
          const mx = (near[i][0] + near[j][0]) / 2 - pointer.x;
          const my = (near[i][1] + near[j][1]) / 2 - pointer.y;
          const closeness = 1 - Math.min(1, Math.hypot(mx, my) / LINK_RADIUS);
          const alpha = (1 - d / LINK_DIST) * closeness * (light ? 0.3 : 0.38) * fade;
          ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(near[i][0], near[i][1]);
          ctx.lineTo(near[j][0], near[j][1]);
          ctx.stroke();
        }
      }
    };

    const loop = (now) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      draw(now, dt);
    };

    // still: redraw only when something changes (scroll, size, theme)
    const redraw = () => {
      if (frame) return;
      frame = requestAnimationFrame((now) => {
        frame = 0;
        draw(now, 0);
      });
    };

    const onMove = (e) => {
      if (e.pointerType !== "mouse") return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.on = true;
    };
    const onOut = (e) => {
      if (!e.relatedTarget) pointer.on = false;
    };

    resize();
    const stopTheme = watchTheme(() => {
      rgb = rgbOf("--accent");
      light = document.documentElement.dataset.theme === "light";
      if (still) redraw();
    });
    const onResize = () => {
      resize();
      if (still) redraw();
    };
    window.addEventListener("resize", onResize);
    if (still) {
      window.addEventListener("scroll", redraw, { passive: true });
      redraw();
    } else {
      if (interactive) {
        window.addEventListener("pointermove", onMove, { passive: true });
        window.addEventListener("pointerout", onOut);
      }
      frame = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(frame);
      stopTheme();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", redraw);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerout", onOut);
    };
  }, [still, sparse, interactive]);

  return createPortal(<canvas ref={ref} className="stardust" aria-hidden="true" />, document.body);
};

export default StarDust;
