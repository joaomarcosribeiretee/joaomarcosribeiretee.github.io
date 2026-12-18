import React, { useMemo } from "react";
import { motion, useReducedMotion, useTransform } from "framer-motion";
import { EASE_OUT } from "../../lib/motion";
import FxLayer from "./FxLayer";
import { TAU, count, deg, iconMask, jitter, lerp, n, rand, track, viewport, zigzag } from "./helpers";
import { useProgress } from "./useProgress";

// The Flash: static crackles on the clicked icon, then the bolt runs across the screen
// three times (left, right, then up and out), weaving as it goes. Each run leaves a
// lightning trail that crackles behind it and dies out; after-images chase the bolt.
// Bolts are drawn and fade: nothing blinks, so there is no strobing.

const SIZE = 70; // px
const RUN = 0.46; // s for the bolt to cross the screen
const TAIL = 0.42; // share of the run the lightning trail stretches over
const GHOSTS = [0.035, 0.07, 0.105]; // after-images, behind by this share of the run
const PASSES = [
  { at: 0.2, y: 0.34, dir: 1, amp: 0.05, waves: 1.5 },
  { at: 0.82, y: 0.64, dir: -1, amp: 0.06, waves: 2 },
  { at: 1.44, y: 0.6, dir: 1, amp: 0.04, waves: 1, rise: -0.75 },
];
const LAYERS = ["fx-bolt fx-bolt--glow", "fx-bolt", "fx-bolt fx-bolt--core"];

const makePass = (pass, w, h) => {
  const phase = rand(0, TAU);
  const pts = Array.from({ length: 61 }, (_, i) => {
    const k = i / 60;
    const x = pass.dir > 0 ? lerp(-SIZE * 2, w + SIZE * 2, k) : lerp(w + SIZE * 2, -SIZE * 2, k);
    const y = h * (pass.y + (pass.rise ?? 0) * k) + h * pass.amp * Math.sin(k * pass.waves * TAU + phase);
    return [x, y];
  });
  const lane = track(pts);
  const bolt = track(jitter(pts, 12));
  // forks off the bolt, each lit when the runner passes it
  const forks = Array.from({ length: count(5) }, () => {
    const s = rand(0.12, 0.88);
    const { x, y, angle } = bolt.at(s);
    const side = Math.random() < 0.5 ? -1 : 1;
    const a = angle + Math.PI + side * rand(0.5, 1.1);
    const l = rand(40, 90);
    return { d: zigzag([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], 4, 7).d, at: pass.at + s * RUN };
  });
  const streaks = Array.from({ length: count(5) }, () => ({ y: rand(0.08, 0.92) * h, len: rand(140, 320), delay: rand(0, 0.2) }));
  return { ...pass, lane, bolt, forks, streaks };
};

const FlashRun = ({ origin, character }) => {
  const reduce = useReducedMotion();
  const scene = useMemo(() => {
    const { w, h } = viewport();
    const crackles = Array.from({ length: count(8) }, (_, i) => {
      const a = (i / 8) * TAU + rand(-0.3, 0.3);
      const r0 = rand(16, 24);
      const r1 = r0 + rand(22, 46);
      return {
        d: zigzag([origin.x + Math.cos(a) * r0, origin.y + Math.sin(a) * r0], [origin.x + Math.cos(a) * r1, origin.y + Math.sin(a) * r1], 4, 6).d,
        delay: (i % 2) * 0.08,
      };
    });
    return { w, h, crackles, passes: PASSES.map((p) => makePass(p, w, h)) };
  }, [origin]);
  const { w, h } = scene;
  const mask = iconMask(character.icon);

  if (reduce) {
    return (
      <FxLayer>
        <div className="fx-sprite fx-runner" style={{ width: SIZE, height: SIZE, left: w / 2 - SIZE / 2, top: h / 2 - SIZE / 2 }}>
          <div className="fx-glyph" style={mask} />
        </div>
      </FxLayer>
    );
  }

  return (
    <FxLayer>
      <svg className="fx-full" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
        {scene.crackles.map((c, i) => (
          <motion.path
            key={i}
            className="fx-bolt fx-bolt--thin"
            d={c.d}
            initial={{ pathLength: 0, opacity: 1 }}
            animate={{ pathLength: [0, 1, 1], opacity: [1, 1, 0] }}
            transition={{ duration: 0.4, delay: c.delay, times: [0, 0.4, 1], ease: "easeOut" }}
          />
        ))}
        {scene.passes.map((pass, i) => (
          <PassTrail key={i} pass={pass} w={w} />
        ))}
      </svg>

      <motion.span
        className="fx-charge"
        style={{ left: origin.x, top: origin.y }}
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: [0.3, 1.4, 2.2], opacity: [0, 0.8, 0] }}
        transition={{ duration: 0.5, ease: EASE_OUT }}
      />

      {scene.passes.map((pass, i) => (
        <Runner key={i} pass={pass} mask={mask} />
      ))}
    </FxLayer>
  );
};

// how far along its run a pass is: 0..1 + TAIL, so the trail keeps fading out after the
// bolt has left the screen
const usePassProgress = (pass) => {
  const p = useProgress(RUN * (1 + TAIL), { delay: pass.at });
  return useTransform(p, (v) => v * (1 + TAIL));
};

const PassTrail = ({ pass, w }) => {
  const q = usePassProgress(pass);
  const pathOffset = useTransform(q, (v) => Math.min(1, Math.max(0, v - TAIL)));
  const pathLength = useTransform(q, (v) => Math.min(v, 1) - Math.min(1, Math.max(0, v - TAIL)));
  const opacity = useTransform(q, [0, 0.01, 1, 1 + TAIL], [0, 1, 1, 0.2]);
  return (
    <g>
      {pass.streaks.map((s, i) => (
        <motion.path
          key={`s${i}`}
          className="fx-streak"
          d={`M0 ${n(s.y)}H${n(s.len)}`}
          initial={{ x: pass.dir > 0 ? -s.len : w, opacity: 0 }}
          animate={{ x: pass.dir > 0 ? w : -s.len, opacity: [0, 0.7, 0] }}
          transition={{ duration: 0.5, delay: pass.at + s.delay, ease: "easeIn" }}
        />
      ))}
      {LAYERS.map((cls) => (
        <motion.path key={cls} className={cls} d={pass.bolt.d} style={{ pathOffset, pathLength, opacity }} />
      ))}
      {pass.forks.map((f, i) => (
        <motion.path
          key={`f${i}`}
          className="fx-bolt fx-bolt--thin"
          d={f.d}
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: [0, 1, 1], opacity: [1, 1, 0] }}
          transition={{ duration: 0.45, delay: f.at, times: [0, 0.35, 1], ease: "easeOut" }}
        />
      ))}
    </g>
  );
};

// the bolt itself, leaning into its run, and its after-images
const Runner = ({ pass, mask }) => {
  const q = usePassProgress(pass);
  return [0, ...GHOSTS].map((lag, i) => <RunnerSprite key={lag} q={q} lag={lag} pass={pass} mask={mask} ghost={i} />);
};

const RunnerSprite = ({ q, lag, pass, mask, ghost }) => {
  const s = useTransform(q, (v) => v - lag);
  const x = useTransform(s, (v) => pass.lane.at(v).x - SIZE / 2);
  const y = useTransform(s, (v) => pass.lane.at(v).y - SIZE / 2);
  // leans forward, plus half the slope of the lane (whichever way it runs)
  const rotate = useTransform(s, (v) => deg(Math.atan(Math.tan(pass.lane.at(v).angle))) * 0.5 + pass.dir * 18);
  const opacity = useTransform(s, [-0.001, 0, 1, 1.001], [0, 1, 1, 0]);
  return (
    <motion.div
      className={`fx-sprite fx-runner ${ghost ? "fx-runner--ghost" : ""}`}
      style={{ width: SIZE, height: SIZE, x, y, rotate, opacity, "--ghost": 1 - ghost * 0.26 }}
    >
      <div className="fx-glyph" style={mask} />
    </motion.div>
  );
};

export default FlashRun;
