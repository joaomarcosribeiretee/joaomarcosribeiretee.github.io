import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { rgbOf, watchTheme } from "./color";

// The light version of the star dust, for phones and tablets: the same faint specks,
// but each depth layer is painted once into an image and then only moved (parallax on
// scroll) and faded (twinkle) with transform and opacity, which the compositor handles
// without repainting anything. No animation loop: a scroll handler writes 4 styles.

const LAYERS = [
  // depth, specks per 10k px², radius, alpha, parallax share of the scroll
  { z: 0.35, density: 0.32, r: 0.7, alpha: 0.38, parallax: 0.05 },
  { z: 0.65, density: 0.22, r: 1.0, alpha: 0.5, parallax: 0.1 },
  { z: 1, density: 0.12, r: 1.4, alpha: 0.62, parallax: 0.16 },
];

const clamp01 = (v) => Math.min(1, Math.max(0, v));

// one tile of a layer, the size of the screen, as an object URL
const paintTile = (layer, w, h, rgb, light) =>
  new Promise((resolve) => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    const n = Math.round(((w * h) / 10000) * layer.density);
    const alpha = layer.alpha * (light ? 0.75 : 1);
    for (let i = 0; i < n; i += 1) {
      ctx.fillStyle = `rgba(${rgb}, ${(alpha * (0.6 + Math.random() * 0.4)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, layer.r * (0.7 + Math.random() * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    canvas.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : null));
  });

const StarField = () => {
  const ref = useRef(null);

  useEffect(() => {
    const root = ref.current;
    const layers = [...root.children];
    let urls = [];
    let frame = 0;
    let travel = 0; // px the tile height, so the parallax wraps seamlessly
    let heroHeight = 0;
    let generation = 0;

    // read here, not on every scroll frame
    const measure = () => {
      heroHeight = document.getElementById("home")?.offsetHeight || 0;
    };

    const paint = async () => {
      const run = (generation += 1);
      const w = window.innerWidth;
      // tall enough for the browser bars coming and going
      const h = Math.max(window.innerHeight, window.screen?.height || 0);
      const rgb = rgbOf("--accent");
      const light = document.documentElement.dataset.theme === "light";
      const next = await Promise.all(LAYERS.map((l) => paintTile(l, w, h, rgb, light)));
      if (run !== generation) {
        next.forEach((u) => u && URL.revokeObjectURL(u));
        return;
      }
      urls.forEach((u) => u && URL.revokeObjectURL(u));
      urls = next;
      travel = h;
      layers.forEach((el, i) => {
        el.style.backgroundImage = next[i] ? `url(${next[i]})` : "none";
        el.style.backgroundSize = `${w}px ${h}px`;
        el.style.height = `calc(100% + ${h}px)`;
      });
      measure();
      update();
    };

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const hh = heroHeight;
      root.style.opacity = hh ? clamp01((y - hh * 0.3) / (hh * 0.5)).toFixed(3) : "1";
      layers.forEach((el, i) => {
        const shift = travel ? (y * LAYERS[i].parallax) % travel : 0;
        el.style.transform = `translate3d(0, ${-shift.toFixed(1)}px, 0)`;
      });
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    let width = window.innerWidth;
    const onResize = () => {
      // phones resize on every browser-bar change: repaint only when the width changes
      measure();
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      paint();
    };

    paint();
    const stopTheme = watchTheme(paint);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      generation += 1;
      cancelAnimationFrame(frame);
      stopTheme();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      urls.forEach((u) => u && URL.revokeObjectURL(u));
    };
  }, []);

  return createPortal(
    <div ref={ref} className="starfield" aria-hidden="true">
      {LAYERS.map((_, i) => (
        <span key={i} className={`starfield-layer starfield-layer--${i}`} />
      ))}
    </div>,
    document.body
  );
};

export default StarField;
