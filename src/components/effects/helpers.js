// Shared bits for the character effects.
import { asset } from "../../lib/asset";
import { getPerfTier } from "../../lib/perfTier";

export const TAU = Math.PI * 2;

export const rand = (min, max) => min + Math.random() * (max - min);
export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
// one decimal is plenty for SVG path data
export const n = (v) => Math.round(v * 10) / 10;

export const viewport = () => ({ w: window.innerWidth, h: window.innerHeight });

// particle counts scale down on touch and low-end devices
export const count = (high) => (getPerfTier() === "high" ? high : Math.max(1, Math.round(high * 0.55)));

// a jagged line from a to b: `steps` kinks, each up to `amp` px off the straight line.
// Returns the path and its points (for branching).
export const zigzag = ([ax, ay], [bx, by], steps, amp) => {
  const len = Math.hypot(bx - ax, by - ay) || 1;
  const nx = -(by - ay) / len;
  const ny = (bx - ax) / len;
  const pts = [[ax, ay]];
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps + rand(-0.3, 0.3) / steps;
    const off = rand(-amp, amp);
    pts.push([ax + (bx - ax) * t + nx * off, ay + (by - ay) * t + ny * off]);
  }
  pts.push([bx, by]);
  return { d: `M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}`, pts };
};

// a four-point star, unit size (scale it with the viewBox)
export const SPARKLE = "M0 -1L0.22 -0.22L1 0L0.22 0.22L0 1L-0.22 0.22L-1 0L-0.22 -0.22Z";

export const lerp = (a, b, k) => a + (b - a) * k;
export const easeOutCubic = (k) => 1 - (1 - k) ** 3;
export const easeInCubic = (k) => k ** 3;

// A path given as points, walked by distance: at(s) is the point a share s (0..1) of the
// way along, with the heading there (radians). framer's pathLength/pathOffset measure the
// same way, so a trail drawn with them stays glued to whatever rides at(s).
export const track = (points) => {
  const lens = [0];
  for (let i = 1; i < points.length; i += 1) {
    lens.push(lens[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  const total = lens[lens.length - 1] || 1;
  const at = (s) => {
    const target = clamp(s, 0, 1) * total;
    let i = 1;
    while (i < lens.length - 1 && lens[i] < target) i += 1;
    const k = (target - lens[i - 1]) / (lens[i] - lens[i - 1] || 1);
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    return { x: lerp(ax, bx, k), y: lerp(ay, by, k), angle: Math.atan2(by - ay, bx - ax) };
  };
  return { d: `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}`, at, total, points };
};

// points along a quadratic Bézier
export const quad = (a, c, b, steps = 32) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const u = 1 - t;
    return [0, 1].map((k) => u * u * a[k] + 2 * u * t * c[k] + t * t * b[k]);
  });

// the same points pushed sideways at random (a jagged copy, for lightning)
export const jitter = (points, amp) =>
  points.map(([x, y], i) => {
    if (i === 0 || i === points.length - 1) return [x, y];
    const [px, py] = points[i - 1];
    const [nx, ny] = points[i + 1];
    const len = Math.hypot(nx - px, ny - py) || 1;
    const off = rand(-amp, amp);
    return [x + (-(ny - py) / len) * off, y + ((nx - px) / len) * off];
  });

// CSS mask style that paints a character's icon file as a silhouette
export const iconMask = (icon) => {
  const url = `url("${asset(icon)}")`;
  return { WebkitMaskImage: url, maskImage: url };
};

export const deg = (rad) => (rad * 180) / Math.PI;
