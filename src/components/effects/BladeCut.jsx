import React, { useEffect, useMemo } from "react";
import { motion, useReducedMotion, useTransform } from "framer-motion";
import { EASE_OUT } from "../../lib/motion";
import FxLayer from "./FxLayer";
import { SPARKLE, count, deg, lerp, n, rand, viewport } from "./helpers";
import { useProgress } from "./useProgress";

// Thorfinn: the blade glints on the clicked icon, then sweeps across the screen in one
// diagonal stroke. The cut glows white-hot, the page jolts, and the screen splits open
// along the line (a dark gap with icy edges and sparks), then seals itself back up with
// a glint running down the seam.

const BLADE = { w: 58, h: 214 }; // px; drawn vertical, tip down
const AT = { sweep: 0.18, hit: 0.52, open: 0.6, close: 1.3, sealed: 1.55, end: 1.95 }; // s
const SWEEP = AT.hit - AT.sweep;
const GAP = 22; // px, widest opening
const GHOSTS = [0, 0.07, 0.14]; // motion-blur copies, behind by this share of the sweep

const BladeCut = ({ origin }) => {
  const reduce = useReducedMotion();
  const scene = useMemo(() => {
    const { w, h } = viewport();
    const a = [w * 0.78, -BLADE.h];
    const b = [w * 0.22, h + BLADE.h];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    // sparks off the seam, on both sides, where it crosses the screen
    const sparks = Array.from({ length: count(22) }, () => {
      const along = rand(0.15, 0.85) * len;
      const side = Math.random() < 0.5 ? -1 : 1;
      const spread = rand(-0.7, 0.7);
      const dist = rand(30, 110);
      return {
        x: along,
        dx: Math.sin(spread) * dist,
        dy: side * Math.cos(spread) * dist,
        l: rand(6, 14),
        delay: AT.hit + rand(0, 0.15),
      };
    });
    return { w, h, a, len, angle, sparks };
  }, []);
  const { w, h, a, len, angle } = scene;

  // the page itself jolts when the cut lands
  useEffect(() => {
    if (reduce) return undefined;
    const timer = setTimeout(() => {
      document.querySelector("main")?.animate(
        [
          { translate: "0 0" },
          { translate: "-7px 5px" },
          { translate: "6px -4px" },
          { translate: "-3px 2px" },
          { translate: "0 0" },
        ],
        { duration: 320, easing: "ease-out" }
      );
    }, AT.hit * 1000);
    return () => clearTimeout(timer);
  }, [reduce]);

  const p = useProgress(SWEEP, { delay: AT.sweep });
  const cut = useTransform(p, (v) => (reduce ? 1 : v));
  const span = (from, to) => [from / AT.end, to / AT.end];
  const gapTimes = [0, ...span(AT.hit, AT.open), ...span(AT.close, AT.sealed), 1];

  return (
    <FxLayer>
      {!reduce && (
        <motion.div
          className="fx-flash"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.22, 0] }}
          transition={{ duration: 0.3, delay: AT.hit, ease: "easeOut" }}
        />
      )}

      <svg className="fx-full" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
        <defs>
          <linearGradient id="fx-void" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d8efff" />
            <stop offset="0.22" stopColor="#05070a" />
            <stop offset="0.78" stopColor="#05070a" />
            <stop offset="1" stopColor="#d8efff" />
          </linearGradient>
        </defs>

        {/* everything below is laid out along the cut, which runs along +x */}
        <motion.g
          transform={`translate(${n(a[0])} ${n(a[1])}) rotate(${n(deg(angle))})`}
          initial={{ opacity: 1 }}
          animate={{ opacity: [1, 1, 0] }}
          transition={{ duration: AT.end, times: [0, AT.sealed / AT.end, 1] }}
        >
          {/* the gap: a dark band that opens between the two edges, then closes */}
          {!reduce && (
            <motion.rect
              className="fx-void"
              x={0}
              width={len}
              initial={{ y: 0, height: 0 }}
              animate={{ y: [0, 0, -GAP / 2, -GAP / 2, 0, 0], height: [0, 0, GAP, GAP, 0, 0] }}
              transition={{ duration: AT.end, times: gapTimes, ease: EASE_OUT }}
            />
          )}
          {[-1, 1].map((side) => (
            <motion.g
              key={side}
              initial={{ y: 0 }}
              animate={reduce ? { y: 0 } : { y: [0, 0, (side * GAP) / 2, (side * GAP) / 2, 0, 0] }}
              transition={{ duration: AT.end, times: gapTimes, ease: EASE_OUT }}
            >
              <motion.path className="fx-cut fx-cut--glow" d={`M0 0H${n(len)}`} style={{ pathLength: cut }} />
              <motion.path className="fx-cut" d={`M0 0H${n(len)}`} style={{ pathLength: cut }} />
            </motion.g>
          ))}

          {!reduce &&
            scene.sparks.map((s, i) => (
              <motion.path
                key={i}
                className="fx-spark"
                d={`M${n(s.x)} 0l${n((s.dx / Math.hypot(s.dx, s.dy)) * s.l)} ${n((s.dy / Math.hypot(s.dx, s.dy)) * s.l)}`}
                initial={{ x: 0, y: 0, opacity: 0 }}
                animate={{ x: s.dx, y: s.dy, opacity: [0, 1, 0] }}
                transition={{ duration: 0.5, delay: s.delay, ease: EASE_OUT }}
              />
            ))}

          {/* the seal: a glint running down the seam */}
          {!reduce && (
            <motion.ellipse
              className="fx-glint"
              cy={0}
              rx={26}
              ry={3}
              initial={{ cx: 0, opacity: 0 }}
              animate={{ cx: len, opacity: [0, 1, 1, 0] }}
              transition={{ duration: 0.45, delay: AT.close + 0.05, ease: "easeInOut" }}
            />
          )}
        </motion.g>

        {/* glint on the icon before the stroke */}
        {!reduce && (
          <g transform={`translate(${n(origin.x)} ${n(origin.y)}) scale(22)`}>
            <motion.path
              className="fx-glint-star"
              d={SPARKLE}
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0] }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            />
          </g>
        )}
      </svg>

      {!reduce &&
        GHOSTS.map((lag, i) => <Blade key={lag} cut={cut} lag={lag} ghost={i} scene={scene} />)}
    </FxLayer>
  );
};

// A solid dagger, tip down (the character icon is a thin outline that vanishes at speed).
const Dagger = ({ id }) => (
  <svg viewBox="0 0 40 150" width="100%" height="100%">
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#6f7a86" />
        <stop offset="0.48" stopColor="#f4f8fb" />
        <stop offset="0.52" stopColor="#c5d0da" />
        <stop offset="1" stopColor="#5d6874" />
      </linearGradient>
    </defs>
    <circle cx="20" cy="8" r="6" style={{ fill: "#8b6b3d" }} />
    <rect x="16" y="12" width="8" height="31" rx="2" style={{ fill: "#4e331d" }} />
    <path d="M16 18L24 22M16 25L24 29M16 32L24 36" className="fx-dagger-wrap" />
    <rect x="4" y="42" width="32" height="7" rx="3" style={{ fill: "#9aa6b2" }} />
    <path d="M12 49H28L26 128L20 150L14 128Z" style={{ fill: `url(#${id})` }} />
    <path d="M20 53V124" className="fx-dagger-fuller" />
  </svg>
);

// the dagger, tip first along the cut (with motion-blur copies behind it)
const Blade = ({ cut, lag, ghost, scene }) => {
  const { a, len, angle } = scene;
  const at = useTransform(cut, (v) => v - lag);
  // its centre trails the tip (which sits on the front of the cut) by half its length
  const x = useTransform(at, (v) => lerp(a[0], a[0] + Math.cos(angle) * len, v) - Math.cos(angle) * BLADE.h * 0.5 - BLADE.w / 2);
  const y = useTransform(at, (v) => lerp(a[1], a[1] + Math.sin(angle) * len, v) - Math.sin(angle) * BLADE.h * 0.5 - BLADE.h / 2);
  const opacity = useTransform(at, [-0.001, 0, 1, 1.001], [0, 1, 1, 0]);
  return (
    <motion.div
      className={`fx-sprite fx-blade ${ghost ? "fx-blade--ghost" : ""}`}
      style={{ width: BLADE.w, height: BLADE.h, x, y, opacity, rotate: deg(angle) - 90, "--ghost": 1 - ghost * 0.35 }}
    >
      <Dagger id={`fx-steel-${ghost}`} />
    </motion.div>
  );
};

export default BladeCut;
