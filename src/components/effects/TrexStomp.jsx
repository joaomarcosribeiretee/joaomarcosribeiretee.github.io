import React, { useEffect, useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import FxLayer from "./FxLayer";
import { clamp, viewport } from "./helpers";

// T-rex: the ground starts to shake. Footfall by footfall a huge silhouette walks in
// along the bottom of the screen, a glass of water ripples with every step, and it stops
// to roar before slipping away. Timed to the sound (/audio/characters/trex.mp3).

const STEPS = [0.1, 0.62, 1.14, 1.62]; // s: the four footfalls in the sound
const ROAR = 1.85;
const TOTAL = 3.2;
const VB = { w: 240, h: 150 }; // the silhouette's viewBox, facing right, feet on y=150
// pivots as shares of each part's box (framer turns SVG parts around their own box)
const HIP = { originX: 0.44, originY: 0.1 }; // the leg at the hip
const NECK = { originX: 0.12, originY: 0.77 }; // the head where it meets the neck
const HINGE = { originX: 0.09, originY: 0.2 }; // the jaw

// The silhouette, drawn for this effect: body + tail, skull, jaw, arm, two legs.
const BODY =
  "M0 64C40 52 70 38 100 36C125 34 145 32 160 30L172 27L178 52C170 66 158 78 140 84C120 90 100 88 86 80C60 74 30 70 0 66Z";
const SKULL =
  "M160 31C166 14 186 8 206 12C220 14 232 18 238 26L240 36L231 37L228 41L224 37L220 41L216 38L196 42C184 46 176 50 172 55L164 46Z";
const JAW = "M196 42L200 46L204 42L208 46L212 42L216 46L220 42L236 41L233 47C220 53 205 55 192 52Z";
const ARM = "M160 60C168 61 175 65 178 71L175 72L172 69L170 73L167 72C165 68 162 66 158 65Z";
const LEG =
  "M86 52C112 46 130 62 122 86L110 118L122 140L140 144L142 149L100 149L100 144L96 121C94 105 98 97 100 90C86 84 76 70 86 52Z";

// leg swing (deg around the hip): forward is negative. Each foot plants on its footfall.
const LEG_TIMES = [0, STEPS[0], STEPS[1], STEPS[2], STEPS[3], ROAR, TOTAL].map((t) => t / TOTAL);
const FRONT = [8, -16, 14, -16, 14, 2, 2];
// the body drops onto each footfall and rises between them, then rears up to roar
const BOB_TIMES = [0, 0.1, 0.36, 0.62, 0.88, 1.14, 1.38, 1.62, ROAR, 2.72, TOTAL].map((t) => t / TOTAL);
const BOB = [-4, 6, -5, 6, -5, 6, -5, 6, -7, 0, 0];
const BACK = [4, 14, -16, 14, -16, -2, -2];

// press the page down on each footfall (the fixed header and the effect stay put)
const quake = (strength, jolts = 4, ms = 260) => {
  const main = document.querySelector("main");
  if (!main?.animate) return;
  const frames = [{ transform: "translate(0, 0)" }];
  for (let i = 0; i < jolts; i += 1) {
    const k = strength * (1 - i / jolts);
    frames.push({ transform: `translate(${(i % 2 ? -0.5 : 0.4) * k}px, ${(i % 2 ? -0.6 : 1) * k}px)` });
  }
  frames.push({ transform: "translate(0, 0)" });
  main.animate(frames, { duration: ms, easing: "ease-out" });
};

// a three-toed print, unit ~ 20 px
const Print = ({ x, y, at, flip }) => (
  <motion.g
    className="fx-trex-print"
    transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}
    initial={{ opacity: 0 }}
    animate={{ opacity: [0, 0.75, 0.75, 0] }}
    transition={{ duration: TOTAL - at, delay: at, times: [0, 0.05, 0.7, 1] }}
  >
    <ellipse cx="0" cy="0" rx="5" ry="4" />
    <ellipse cx="-7" cy="-9" rx="2.4" ry="7" transform="rotate(-28 -7 -9)" />
    <ellipse cx="0" cy="-12" rx="2.4" ry="8" />
    <ellipse cx="7" cy="-9" rx="2.4" ry="7" transform="rotate(28 7 -9)" />
  </motion.g>
);

const TrexStomp = () => {
  const reduce = useReducedMotion();

  const scene = useMemo(() => {
    const { w, h } = viewport();
    const width = clamp(w * 0.38, 280, 560);
    const scale = width / VB.w;
    const height = VB.h * scale;
    const top = h - height - 4;
    // body x at each footfall: it walks in from the left and stops near the middle
    const end = w * 0.5 - width * 0.55;
    const start = -width * 0.95;
    const stride = (end - start) / STEPS.length;
    const xs = STEPS.map((_, i) => start + stride * (i + 1));
    const x = [start, xs[0], xs[1], xs[2], xs[3], xs[3], xs[3] + stride * 0.15, xs[3] + stride * 1.4];
    const xTimes = [0, STEPS[0], STEPS[1], STEPS[2], STEPS[3], 2.72, 2.85, TOTAL].map((t) => t / TOTAL);
    // footprints: where the planted foot lands (front leg on 1st/3rd, back on 2nd/4th)
    const prints = STEPS.map((at, i) => ({ at, x: xs[i] + (i % 2 ? 128 : 136) * scale, y: h - 6, flip: false }));
    const mouth = { x: xs[3] + 240 * scale, y: top + 40 * scale };
    const glass = { x: Math.min(w - 110, w * 0.82), y: h - 14 };
    return { w, h, width, height, top, x, xTimes, prints, mouth, glass };
  }, []);

  // the ground shakes on each footfall, and again with the roar
  useEffect(() => {
    if (reduce) return undefined;
    const timers = STEPS.map((at, i) => setTimeout(() => quake(3 + i * 0.8), at * 1000));
    timers.push(setTimeout(() => quake(2.6, 10, 900), ROAR * 1000 + 80));
    return () => timers.forEach(clearTimeout);
  }, [reduce]);

  const { w, h, width, height, top, glass } = scene;

  return (
    <FxLayer>
      {/* low amber light along the ground: the scene's dusk */}
      <motion.div
        className="fx-trex-dusk"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 1, 0] }}
        transition={{ duration: TOTAL, times: [0, 0.12, 0.8, 1] }}
      />

      {!reduce && (
        <motion.div
          className="fx-trex"
          style={{ top, width, height }}
          initial={{ x: scene.x[0], opacity: 0 }}
          animate={{
            x: scene.x,
            opacity: [0, 1, 1, 1, 1, 1, 1, 0],
            y: BOB,
          }}
          transition={{
            x: { duration: TOTAL, times: scene.xTimes, ease: "easeInOut" },
            opacity: { duration: TOTAL, times: scene.xTimes },
            y: { duration: TOTAL, times: BOB_TIMES, ease: "easeInOut" },
          }}
        >
          <svg viewBox={`0 0 ${VB.w} ${VB.h}`} width="100%" height="100%">
            <motion.path
              className="fx-trex-far"
              d={LEG}
              style={HIP}
              animate={{ rotate: BACK }}
              transition={{ duration: TOTAL, times: LEG_TIMES, ease: "easeInOut" }}
            />
            <path d={BODY} />
            <path d={ARM} />
            {/* the head tips up and the jaw drops for the roar */}
            <motion.g
              style={NECK}
              animate={{ rotate: [0, 0, -9, -9, 0] }}
              transition={{ duration: TOTAL, times: [0, ROAR / TOTAL - 0.04, ROAR / TOTAL + 0.04, 0.8, 0.88] }}
            >
              <path d={SKULL} />
              <motion.path
                d={JAW}
                style={HINGE}
                animate={{ rotate: [0, 0, 20, 17, 0] }}
                transition={{ duration: TOTAL, times: [0, ROAR / TOTAL - 0.04, ROAR / TOTAL + 0.04, 0.8, 0.88] }}
              />
              <circle className="fx-trex-eye" cx="203" cy="21" r="2.6" />
            </motion.g>
            <motion.path
              d={LEG}
              style={HIP}
              animate={{ rotate: FRONT }}
              transition={{ duration: TOTAL, times: LEG_TIMES, ease: "easeInOut" }}
            />
          </svg>
        </motion.div>
      )}

      <svg className="fx-full" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
        {!reduce && scene.prints.map((p) => <Print key={p.at} {...p} />)}

        {/* the roar: sound waves out of the open jaw */}
        {!reduce &&
          [0, 0.16, 0.32].map((extra) => (
            <motion.path
              key={extra}
              className="fx-trex-wave"
              d={`M${scene.mouth.x} ${scene.mouth.y - 34}Q${scene.mouth.x + 26} ${scene.mouth.y} ${scene.mouth.x} ${scene.mouth.y + 34}`}
              initial={{ opacity: 0, x: 0, scale: 0.6 }}
              animate={{ opacity: [0, 0.9, 0], x: 130, scale: 1.8 }}
              transition={{ duration: 0.9, delay: ROAR + extra, ease: "easeOut" }}
            />
          ))}

        {/* the glass of water: rings on every footfall */}
        <motion.g
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: [0, 1, 1, 0], y: 0 }}
          transition={{ duration: TOTAL, times: [0, 0.06, 0.85, 1] }}
        >
          <path
            className="fx-glass"
            d={`M${glass.x - 26} ${glass.y - 78}L${glass.x - 20} ${glass.y}H${glass.x + 20}L${glass.x + 26} ${glass.y - 78}`}
          />
          <path
            className="fx-glass-water"
            d={`M${glass.x - 24} ${glass.y - 52}L${glass.x - 20} ${glass.y - 2}H${glass.x + 20}L${glass.x + 24} ${glass.y - 52}Z`}
          />
          {(reduce ? [STEPS[0]] : [...STEPS, ROAR]).flatMap((at) =>
            [0, 0.12].map((extra) => (
              <motion.ellipse
                key={`${at}-${extra}`}
                className="fx-glass-ring"
                cx={glass.x}
                cy={glass.y - 52}
                initial={{ rx: 2, ry: 0.8, opacity: 0 }}
                animate={{ rx: 22, ry: 4, opacity: [0, 1, 0] }}
                transition={{ duration: 0.6, delay: at + extra, ease: "easeOut" }}
              />
            ))
          )}
        </motion.g>
      </svg>
    </FxLayer>
  );
};

export default TrexStomp;
