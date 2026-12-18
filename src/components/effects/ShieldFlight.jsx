import React, { useMemo } from "react";
import { motion, useReducedMotion, useTransform } from "framer-motion";
import { EASE_OUT } from "../../lib/motion";
import FxLayer from "./FxLayer";
import { clamp, count, deg, iconMask, lerp, n, quad, rand, track, viewport } from "./helpers";
import { useProgress } from "./useProgress";

// Superman: the shield lifts off the clicked icon, swoops into the middle of the screen,
// flies a full loop and shoots off the top-right corner. A red cape trail follows it,
// with a sonic boom where it leaves the loop and speed lines on the way out.

const SIZE = 96; // px
const LIFT = 0.25; // s on the icon before it flies
const FLY = 1.6; // s along the path
const ACCEL = 1.35; // distance = time^ACCEL: it speeds up as it goes
const TRAILS = [
  { cls: "fx-cape fx-cape--glow", tail: 0.2 },
  { cls: "fx-cape", tail: 0.14 },
  { cls: "fx-cape fx-cape--core", tail: 0.06 },
];

const ShieldFlight = ({ origin, character }) => {
  const reduce = useReducedMotion();

  const scene = useMemo(() => {
    const { w, h } = viewport();
    const r = clamp(Math.min(w, h) * 0.17, 100, 170);
    const cx = w * 0.5;
    const cy = h * 0.4;
    const bottom = [cx, cy + r];
    // in: arrive at the loop's bottom heading right, whichever side the icon is on
    const control = [Math.min(lerp(origin.x, cx, 0.55), cx - r * 1.5), cy + r];
    const into = quad([origin.x, origin.y], control, bottom, 28);
    // the loop: up the right side, over the top, down the left, back to the bottom
    const loop = Array.from({ length: 61 }, (_, i) => {
      const a = ((90 - (i / 60) * 360) * Math.PI) / 180;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    });
    const out = quad(bottom, [cx + w * 0.32, cy + r], [w + SIZE * 2, -SIZE * 2], 28);
    const path = track([...into, ...loop.slice(1), ...out.slice(1)]);
    const loopEnd = (track(into).total + Math.PI * 2 * r) / path.total;
    // speed lines along the way out
    const outTrack = track(out);
    const speed = Array.from({ length: count(9) }, () => {
      const s = rand(0.15, 0.7);
      const { x, y, angle } = outTrack.at(s);
      const off = rand(-70, 70);
      const x0 = x - Math.sin(angle) * off;
      const y0 = y + Math.cos(angle) * off;
      const l = rand(90, 200);
      return {
        d: `M${n(x0 - Math.cos(angle) * l)} ${n(y0 - Math.sin(angle) * l)}L${n(x0)} ${n(y0)}`,
        at: LIFT + FLY * ((loopEnd + s * (1 - loopEnd)) ** (1 / ACCEL)),
      };
    });
    return { w, h, cx, cy, r, bottom, path, speed, boomAt: LIFT + FLY * loopEnd ** (1 / ACCEL) };
  }, [origin]);
  const { w, h, path } = scene;

  const p = useProgress(FLY, { delay: LIFT });
  const s = useTransform(p, (v) => v ** ACCEL);
  const x = useTransform(s, (v) => path.at(v).x - SIZE / 2);
  const y = useTransform(s, (v) => path.at(v).y - SIZE / 2);
  // head first: the shield's top points where it flies (blended in as it takes off)
  const rotate = useTransform(s, (v) => (deg(path.at(v).angle) + 90) * clamp(v / 0.05, 0, 1));
  const scale = useTransform(s, [0, 0.2, 0.7, 1], [0.6, 1, 1.15, 0.8]);
  const mask = iconMask(character.icon);

  if (reduce) {
    return (
      <FxLayer>
        <div className="fx-sprite fx-shield-glow" style={{ width: SIZE, height: SIZE, left: scene.cx - SIZE / 2, top: scene.cy - SIZE / 2 }}>
          <div className="fx-shield" style={mask} />
        </div>
      </FxLayer>
    );
  }

  return (
    <FxLayer>
      <svg className="fx-full" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
        <motion.g initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.35, delay: LIFT + FLY }}>
          {TRAILS.map((trail) => (
            <Trail key={trail.cls} d={path.d} s={s} {...trail} />
          ))}
        </motion.g>

        {/* lift-off ring on the icon */}
        <motion.circle
          className="fx-ring"
          cx={origin.x}
          cy={origin.y}
          initial={{ r: 10, opacity: 0 }}
          animate={{ r: 70, opacity: [0, 0.9, 0] }}
          transition={{ duration: 0.5, ease: EASE_OUT }}
        />

        {/* sonic boom where it leaves the loop */}
        {[0, 0.12].map((extra) => (
          <motion.circle
            key={extra}
            className="fx-ring"
            cx={scene.bottom[0]}
            cy={scene.bottom[1]}
            initial={{ r: 12, opacity: 0 }}
            animate={{ r: scene.r * 1.6, opacity: [0, 0.9, 0] }}
            transition={{ duration: 0.7, delay: scene.boomAt + extra, ease: EASE_OUT }}
          />
        ))}

        {scene.speed.map((l, i) => (
          <motion.path
            key={i}
            className="fx-streak"
            d={l.d}
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: [0, 1, 1], opacity: [0, 0.8, 0] }}
            transition={{ duration: 0.45, delay: l.at, ease: "easeOut" }}
          />
        ))}
      </svg>

      <motion.div className="fx-sprite" style={{ width: SIZE, height: SIZE, x, y, rotate, scale }}>
        <motion.div
          className="fx-shield-glow"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 420, damping: 18 }}
        >
          <div className="fx-shield" style={mask} />
        </motion.div>
      </motion.div>
    </FxLayer>
  );
};

// A comet tail behind the shield: the stretch of the path from `tail` behind it up to it.
const Trail = ({ cls, d, s, tail }) => {
  const pathOffset = useTransform(s, (v) => Math.max(0, v - tail));
  const pathLength = useTransform(s, (v) => Math.min(v, tail));
  const opacity = useTransform(s, [0, 0.02], [0, 1]);
  return <motion.path className={cls} d={d} style={{ pathOffset, pathLength, opacity }} />;
};

export default ShieldFlight;
