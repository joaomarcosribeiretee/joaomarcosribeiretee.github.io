import React, { useMemo } from "react";
import { motion, useReducedMotion, useTransform } from "framer-motion";
import { useT } from "../../contexts/LanguageContext";
import { EASE_OUT } from "../../lib/motion";
import FxLayer from "./FxLayer";
import { SPARKLE, clamp, count, easeInCubic, easeOutCubic, iconMask, lerp, n, rand, viewport } from "./helpers";
import { useProgress } from "./useProgress";

// Lightning McQueen: the 95 race car (seen from above) tears in from the left, drifts to a
// stop in the middle of the screen leaving tyre marks and smoke, poses for the cameras
// ("KA-CHOW!" and flashes), then floors it and leaves off the top.

const T = { enter: 0.42, drift: 1.0, go: 1.55, gone: 2.05 }; // s
const TOTAL = T.gone;
const HEAD = -100; // degrees: where the nose points after the drift (up, a little left)

const easeOutBack = (k) => {
  const c = 1.70158;
  return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2;
};

// The car's path: { x, y } of its centre and its rotation r (degrees) at time t.
const makePose = ({ w, h, len }) => {
  const cy = h * 0.56;
  const xA = w * 0.34;
  const speed = (xA + len) / T.enter;
  // ease-out cubic starts at 3x its average speed: this keeps the entry speed continuous
  const xB = xA + (speed * (T.drift - T.enter)) / 3;
  const yB = cy + len * 0.22;
  const out = ((HEAD * Math.PI) / 180);
  const exit = (yB + len * 1.5) / -Math.sin(out);
  const pose = (t) => {
    if (t <= T.enter) return { x: lerp(-len, xA, t / T.enter), y: cy, r: 0 };
    if (t <= T.drift) {
      const k = (t - T.enter) / (T.drift - T.enter);
      const e = easeOutCubic(k);
      return { x: lerp(xA, xB, e), y: lerp(cy, yB, e), r: HEAD * easeOutBack(k) };
    }
    if (t <= T.go) return { x: xB, y: yB, r: HEAD };
    const k = clamp((t - T.go) / (T.gone - T.go), 0, 1);
    const d = easeInCubic(k) * exit;
    // the rear twitches as the tyres bite
    return { x: xB + Math.cos(out) * d, y: yB + Math.sin(out) * d, r: HEAD + Math.sin(k * Math.PI * 3) * 5 * (1 - k) };
  };
  return { pose, xB, yB };
};

// rear tyres in the car's own frame (it faces +x), as a share of its length
const REAR = [
  [-0.3, -0.22],
  [-0.3, 0.22],
];

const wheelAt = ({ x, y, r }, [lx, ly], len) => {
  const a = (r * Math.PI) / 180;
  return [x + (lx * Math.cos(a) - ly * Math.sin(a)) * len, y + (lx * Math.sin(a) + ly * Math.cos(a)) * len];
};

// tyre marks over [t0, t1]: one path per rear wheel, plus how far along they are drawn at
// each sampled time (pathLength measures distance; the car slows down while drifting)
const skids = (pose, len, t0, t1, steps = 28) => {
  const times = Array.from({ length: steps + 1 }, (_, i) => lerp(t0, t1, i / steps));
  return REAR.map((wheel) => {
    const pts = times.map((t) => wheelAt(pose(t), wheel, len));
    const dist = [0];
    for (let i = 1; i < pts.length; i += 1) dist.push(dist[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = dist[dist.length - 1] || 1;
    return {
      d: `M${pts.map(([px, py]) => `${n(px)} ${n(py)}`).join("L")}`,
      times,
      drawn: dist.map((v) => v / total),
      pts,
    };
  });
};

// the car from above, nose to the right
const Car = ({ len, decal }) => (
  <div className="fx-car-body-wrap" style={{ width: len, height: len * 0.5 }}>
    <span className="fx-car-shadow" />
    <svg viewBox="0 0 160 80" width={len} height={len * 0.5}>
      <rect className="fx-car-tyre" x="20" y="1" width="32" height="15" rx="4" />
      <rect className="fx-car-tyre" x="20" y="64" width="32" height="15" rx="4" />
      <rect className="fx-car-tyre" x="108" y="4" width="26" height="13" rx="4" />
      <rect className="fx-car-tyre" x="108" y="63" width="26" height="13" rx="4" />
      <path className="fx-car-paint" d="M14 15C14 10 18 8 25 8H116C138 8 152 18 155 32V48C152 62 138 72 116 72H25C18 72 14 70 14 65Z" />
      <path className="fx-car-shade" d="M25 66H116C134 66 147 59 152 50V52C148 64 136 72 116 72H25C19 72 15 70 14 66Z" />
      <rect className="fx-car-spoiler" x="3" y="9" width="12" height="62" rx="3" />
      <path className="fx-car-glass" d="M96 19C106 23 110 31 110 40C110 49 106 57 96 61L90 56V24Z" />
      <path className="fx-car-glass" d="M44 23L52 25V55L44 57Z" />
      <rect className="fx-car-roof" x="52" y="21" width="38" height="38" rx="7" />
      <path className="fx-car-bolt" d="M114 36L132 30L126 38L146 37L120 48L127 41Z" />
      <path className="fx-car-light" d="M147 17L155 25V30L146 25Z" />
      <path className="fx-car-light" d="M147 63L155 55V50L146 55Z" />
    </svg>
    <span className="fx-car-decal" style={decal} />
  </div>
);

const RaceCar = ({ character }) => {
  const t = useT("about");
  const reduce = useReducedMotion();
  const letters = [...t.effects.kachow];

  const scene = useMemo(() => {
    const { w, h } = viewport();
    const len = clamp(w * 0.13, 120, 190);
    const { pose, xB, yB } = makePose({ w, h, len });
    const marks = [...skids(pose, len, T.enter - 0.04, T.drift), ...skids(pose, len, T.go, T.go + 0.24, 10)];
    const drift = marks[0].pts.filter((_, i) => i % 3 === 1);
    const smoke = [
      ...drift.slice(0, count(7)).map((p, i) => ({ p, at: T.enter + (i / 9) * (T.drift - T.enter), size: rand(46, 80) })),
      ...Array.from({ length: count(4) }, () => ({ p: wheelAt(pose(T.go), REAR[Math.random() < 0.5 ? 0 : 1], len), at: T.go + rand(0, 0.12), size: rand(60, 100) })),
    ].map((s) => ({ ...s, dx: rand(-26, 26), dy: rand(-40, -10) }));
    const flashes = Array.from({ length: 5 }, (_, i) => {
      const a = (-150 + i * 75 + rand(-15, 15)) * (Math.PI / 180);
      return { x: xB + Math.cos(a) * len * 1.05, y: yB + Math.sin(a) * len * 0.8, size: rand(26, 40), at: T.drift + 0.04 + i * 0.07 };
    });
    return { w, h, len, pose, xB, yB, marks, smoke, flashes, tilts: letters.map(() => rand(-8, 8)) };
    // letters only matter for their count
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const { w, h, len, pose, xB, yB } = scene;

  const p = useProgress(TOTAL);
  const time = useTransform(p, (v) => (reduce ? T.drift : v * TOTAL));
  const carX = useTransform(time, (v) => pose(v).x - len / 2);
  const carY = useTransform(time, (v) => pose(v).y - len * 0.25);
  const carR = useTransform(time, (v) => pose(v).r);
  const decal = iconMask(character.icon);

  return (
    <FxLayer>
      <svg className="fx-full" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
        {!reduce &&
          scene.marks.map((m, i) => (
            <Skid key={i} mark={m} time={time} />
          ))}
      </svg>

      {!reduce &&
        scene.smoke.map((s, i) => (
          <motion.span
            key={i}
            className="fx-smoke"
            style={{ left: s.p[0], top: s.p[1], width: s.size, height: s.size, marginLeft: -s.size / 2, marginTop: -s.size / 2 }}
            initial={{ scale: 0.3, opacity: 0, x: 0, y: 0 }}
            animate={{ scale: [0.3, 1.3, 2], opacity: [0, 0.75, 0], x: s.dx, y: s.dy }}
            transition={{ duration: 1.1, delay: s.at, ease: "easeOut" }}
          />
        ))}

      <motion.div className="fx-sprite fx-car" style={{ x: carX, y: carY, rotate: carR, width: len, height: len * 0.5 }}>
        <motion.div
          initial={false}
          animate={reduce ? {} : { scaleX: [1, 1, 0.96, 1.02, 1], scaleY: [1, 1, 1.05, 0.98, 1] }}
          transition={{ duration: 0.45, delay: T.drift - 0.08, times: [0, 0.01, 0.35, 0.7, 1] }}
        >
          <Car len={len} decal={decal} />
        </motion.div>
      </motion.div>

      <motion.p
        className="fx-kachow-text"
        style={{ left: xB, top: yB - len * 0.95, fontSize: clamp(len * 0.32, 38, 60) }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 1, 0] }}
        transition={{ duration: T.gone + 0.1 - T.drift, delay: reduce ? 0 : T.drift, times: [0, 0.05, 0.75, 1] }}
      >
        {letters.map((c, i) => (
          <motion.span
            // eslint-disable-next-line react/no-array-index-key
            key={i}
            initial={reduce ? false : { scale: 0, y: 18, rotate: scene.tilts[i] * 3 }}
            animate={{ scale: 1, y: 0, rotate: scene.tilts[i] }}
            transition={{ type: "spring", stiffness: 560, damping: 14, delay: (reduce ? 0 : T.drift) + 0.04 + i * 0.035 }}
          >
            {c}
          </motion.span>
        ))}
      </motion.p>

      {!reduce &&
        scene.flashes.map((f, i) => (
          <motion.svg
            key={i}
            className="fx-sparkle fx-sparkle--flash"
            viewBox="-1.2 -1.2 2.4 2.4"
            style={{ left: f.x, top: f.y, width: f.size, height: f.size, marginLeft: -f.size / 2, marginTop: -f.size / 2 }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0, 1.4, 0.6], opacity: [0, 1, 0], rotate: [0, 30] }}
            transition={{ duration: 0.4, delay: f.at, ease: EASE_OUT }}
          >
            <path d={SPARKLE} />
          </motion.svg>
        ))}
    </FxLayer>
  );
};

// a tyre mark drawn behind its wheel, fading out at the end
const Skid = ({ mark, time }) => {
  const pathLength = useTransform(time, mark.times, mark.drawn);
  const opacity = useTransform(time, [mark.times[0], mark.times[0] + 0.01, TOTAL - 0.25, TOTAL], [0, 1, 1, 0]);
  return <motion.path className="fx-skid" d={mark.d} style={{ pathLength, opacity }} />;
};

export default RaceCar;
