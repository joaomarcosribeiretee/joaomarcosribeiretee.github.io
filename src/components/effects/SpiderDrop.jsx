import React, { useEffect, useMemo } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { EASE_OUT } from "../../lib/motion";
import FxLayer from "./FxLayer";
import { clamp, iconMask, n, viewport } from "./helpers";

// Spider-Man: a spider drops from the top of the screen on its thread, right above the
// clicked icon. It bounces on the line, swings, then climbs back up and out of sight.
// A small web up at the top edge shows where the thread hangs from.

const SIZE = 84; // px
const AT = { swing: 0.3, climb: 1.85 }; // s
const SWING = [0, 16, -11, 7, -3, 0]; // degrees, a push that dies out
const CLIMB = 0.42; // s

// a little web where the thread is tied: spokes fanning down from the top edge, two
// sagging rings across them
const topWeb = (x) => {
  const spokes = [20, 48, 74, 90, 106, 132, 160].map((a) => (a * Math.PI) / 180);
  const pt = (a, r) => [x + Math.cos(a) * r, Math.sin(a) * r];
  const lines = spokes.map((a) => {
    const [ex, ey] = pt(a, 54);
    return `M${n(x)} 0L${n(ex)} ${n(ey)}`;
  });
  const rings = [20, 38].map((r) => {
    let d = "";
    spokes.forEach((a, i) => {
      const [px, py] = pt(a, r);
      if (!i) {
        d += `M${n(px)} ${n(py)}`;
        return;
      }
      const [cx, cy] = pt((a + spokes[i - 1]) / 2, r * 0.8);
      d += `Q${n(cx)} ${n(cy)} ${n(px)} ${n(py)}`;
    });
    return d;
  });
  return [...lines, ...rings];
};

const SpiderDrop = ({ origin, character }) => {
  const reduce = useReducedMotion();
  const scene = useMemo(() => {
    const { w, h } = viewport();
    const x = clamp(origin.x, SIZE, w - SIZE);
    return { w, h, x, rest: clamp(h * 0.42, 140, h - SIZE * 2), web: topWeb(x) };
  }, [origin]);
  const { w, h, x: ax, rest } = scene;

  const drop = useMotionValue(reduce ? rest : -SIZE); // thread length, px
  const swing = useMotionValue(0); // degrees off vertical

  useEffect(() => {
    if (reduce) return undefined;
    const running = [
      // a bungee drop: overshoots, bounces on the line and settles
      animate(drop, rest, { type: "spring", stiffness: 150, damping: 10, velocity: 900 }),
      animate(swing, SWING, { duration: AT.climb - AT.swing, delay: AT.swing, ease: "easeInOut" }),
    ];
    const timer = setTimeout(() => {
      running.push(animate(drop, -SIZE * 2, { duration: CLIMB, ease: [0.55, 0, 0.9, 0.45] }));
    }, AT.climb * 1000);
    return () => {
      clearTimeout(timer);
      running.forEach((c) => c.stop());
    };
  }, [drop, swing, rest, reduce]);

  // where the thread ends: the spider's back
  const endX = useTransform([drop, swing], ([d, a]) => ax + Math.sin((a * Math.PI) / 180) * Math.max(d, 0));
  const endY = useTransform([drop, swing], ([d, a]) => Math.cos((a * Math.PI) / 180) * d);
  const spiderX = useTransform(endX, (v) => v - SIZE / 2);
  const spiderY = useTransform(endY, (v) => v - SIZE * 0.08);
  const rotate = useTransform(swing, (a) => -a);

  return (
    <FxLayer>
      <svg className="fx-full" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
        <g className="fx-webtop">
          {scene.web.map((d, i) => (
            <motion.path
              key={i}
              d={d}
              initial={reduce ? false : { pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.35, delay: (i % 7) * 0.02, ease: EASE_OUT }}
            />
          ))}
        </g>
        <motion.line className="fx-thread fx-thread--halo" x1={ax} y1={-4} x2={endX} y2={endY} />
        <motion.line className="fx-thread" x1={ax} y1={-4} x2={endX} y2={endY} />
      </svg>

      <motion.div
        className="fx-sprite fx-spider"
        style={{ width: SIZE, height: SIZE, x: spiderX, y: spiderY, rotate, transformOrigin: "50% 8%" }}
      >
        <span className="fx-spider-glow" />
        <div className="fx-glyph fx-glyph--edge" style={iconMask(character.icon)} />
        <div className="fx-glyph" style={iconMask(character.icon)} />
      </motion.div>
    </FxLayer>
  );
};

export default SpiderDrop;
