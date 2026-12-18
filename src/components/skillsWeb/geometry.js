// Web layout: an orb web on an ellipse inside the panel (the whole panel by default, or
// the `frame` the caller gives). Spokes are spaced evenly by arc length on the ellipse,
// rings sit on scaled copies of it, and each spoke runs on to be tied to the panel edge.
// Distances are CSS pixels.

export const TAU = Math.PI * 2;
export const SPOKES = 12;
export const RINGS = 5;
export const PRETENSION = 0.97; // rest length / built length: the silk starts taut

export const clamp01 = (v) => Math.min(1, Math.max(0, v));

const ellipseParams = (a, b, count, offset) => {
  const N = 720;
  const cum = [0];
  let px = a;
  let py = 0;
  for (let i = 1; i <= N; i++) {
    const t = (i / N) * TAU;
    const x = a * Math.cos(t);
    const y = b * Math.sin(t);
    cum.push(cum[i - 1] + Math.hypot(x - px, y - py));
    px = x;
    py = y;
  }
  const out = [];
  let j = 0;
  for (let s = 0; s < count; s++) {
    const target = ((s + offset) / count) * cum[N];
    while (j < N - 1 && cum[j + 1] < target) j++;
    const f = (target - cum[j]) / (cum[j + 1] - cum[j] || 1);
    out.push(((j + f) / N) * TAU);
  }
  return out;
};

/**
 * @param {number} w panel width
 * @param {number} h panel height
 * @param {Array<{primary?: boolean}>} skills primaries first
 * @param {{cx: number, cy: number, a: number, b: number}} [frame] the web's ellipse
 */
export const buildWeb = (w, h, skills, frame) => {
  const { cx, cy, a, b } = frame ?? { cx: w / 2, cy: h / 2, a: w / 2 - 10, b: h / 2 - 10 };
  const points = [];
  const add = (x, y, pinned) => points.push({ x, y, px: x, py: y, pinned }) - 1;
  const hub = add(cx, cy, false);

  const grid = ellipseParams(a, b, SPOKES, Math.random()).map((t) => {
    const ex = Math.cos(t) * a;
    const ey = Math.sin(t) * b;
    const len = Math.hypot(ex, ey) || 1;
    const dx = ex / len;
    const dy = ey / len;
    const tx = dx ? ((dx > 0 ? w - 1 : 1) - cx) / dx : Infinity;
    const ty = dy ? ((dy > 0 ? h - 1 : 1) - cy) / dy : Infinity;
    const edge = Math.min(tx, ty);
    const column = [hub];
    for (let k = 1; k <= RINGS; k++) {
      const f = (k / (RINGS + 0.7)) * (1 + (Math.random() - 0.5) * 0.05);
      column.push(add(cx + ex * f, cy + ey * f, false));
    }
    column.push(add(cx + dx * edge, cy + dy * edge, true));
    return column;
  });

  const links = [];
  const reach = Math.max(...[[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => Math.hypot(x - cx, y - cy)));
  const link = (i, j, kind, ring, spoke) => {
    const p = points[i];
    const q = points[j];
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    links.push({
      i,
      j,
      kind,
      ring,
      spoke,
      built: len,
      rest: len * PRETENSION,
      // 0 at the hub, 1 at the frame: drives the closing shimmer
      hubDist: Math.hypot((p.x + q.x) / 2 - cx, (p.y + q.y) / 2 - cy) / reach,
      amp: 0, // vibration amplitude (px)
      phase: Math.random() * TAU,
      lastPluck: 0,
      highlight: 0,
    });
  };

  const spokeLinks = grid.map((column, s) => {
    const ids = [];
    for (let k = 0; k <= RINGS; k++) {
      ids.push(links.length);
      link(column[k], column[k + 1], "radial", k, s);
    }
    return ids;
  });
  // spiral laid ring by ring, inside out: index = (ring - 1) * SPOKES + spoke
  const spiralLinks = [];
  for (let k = 1; k <= RINGS; k++) {
    for (let s = 0; s < SPOKES; s++) {
      spiralLinks.push(links.length);
      link(grid[s][k], grid[(s + 1) % SPOKES][k], "spiral", k, s);
    }
  }

  const pointLinks = points.map(() => []);
  links.forEach((l, id) => {
    pointLinks[l.i].push(id);
    pointLinks[l.j].push(id);
  });

  // skills: 12 on ring 3 (primaries on alternate spokes), the rest on ring 5, leaving
  // the middle of the web open around the hub
  const inner = [0, 2, 4, 6, 8, 10, 1, 3, 5, 7, 9, 11];
  const outer = [...Array(SPOKES).keys()].filter((s) => s % 6 !== 5);
  const slots = [...inner.map((s) => [s, 3]), ...outer.map((s) => [s, 5])];
  const nodes = skills.slice(0, slots.length).map((skill, index) => {
    const [spoke, ring] = slots[index];
    return { point: grid[spoke][ring], ring, spoke, r: skill.primary ? 24 : 20, skill, index };
  });

  const lengths = links.map((l) => l.built);
  return {
    cx,
    cy,
    a,
    b,
    points,
    links,
    grid,
    hub,
    nodes,
    spokeLinks,
    spiralLinks,
    pointLinks,
    minLen: Math.min(...lengths),
    maxLen: Math.max(...lengths),
  };
};

// Verlet step. Silk only resists stretching: slack threads never push.
export const simulate = (web, dt, grabbed, t, w, h) => {
  const { points, links } = web;
  const g = 40 * dt * dt;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.pinned || i === grabbed.index) continue;
    const vx = (p.x - p.px) * 0.986;
    const vy = (p.y - p.py) * 0.986;
    p.px = p.x;
    p.py = p.y;
    p.x += vx + Math.sin(t * 0.8 + p.y * 0.015) * 0.012; // a faint breeze
    p.y += vy + g;
  }
  if (grabbed.index >= 0) {
    const p = points[grabbed.index];
    p.px = p.x;
    p.py = p.y;
    p.x = Math.min(w - 4, Math.max(4, grabbed.x));
    p.y = Math.min(h - 4, Math.max(4, grabbed.y));
  }
  for (let it = 0; it < 10; it++) {
    for (const l of links) {
      const p = points[l.i];
      const q = points[l.j];
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const d = Math.hypot(dx, dy) || 1e-4;
      if (d <= l.rest) continue;
      const wp = p.pinned || l.i === grabbed.index ? 0 : 1;
      const wq = q.pinned || l.j === grabbed.index ? 0 : 1;
      const sum = wp + wq;
      if (!sum) continue;
      const corr = ((d - l.rest) / d) * (l.kind === "radial" ? 0.9 : 0.6);
      p.x += dx * corr * (wp / sum);
      p.y += dy * corr * (wp / sum);
      q.x -= dx * corr * (wq / sum);
      q.y -= dy * corr * (wq / sum);
    }
  }
};

// Where the segment (x0,y0)->(x1,y1) crosses each thread: [{ id, v }] with v the
// position along the thread (0 at its first point).
export const crossings = (web, x0, y0, x1, y1) => {
  const out = [];
  const rx = x1 - x0;
  const ry = y1 - y0;
  web.links.forEach((l, id) => {
    const a = web.points[l.i];
    const b = web.points[l.j];
    const sx = b.x - a.x;
    const sy = b.y - a.y;
    const den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-9) return;
    const u = ((a.x - x0) * sy - (a.y - y0) * sx) / den;
    const v = ((a.x - x0) * ry - (a.y - y0) * rx) / den;
    if (u >= 0 && u <= 1 && v >= 0 && v <= 1) out.push({ id, v });
  });
  return out;
};

export const tension = (web, l) => {
  const a = web.points[l.i];
  const b = web.points[l.j];
  return clamp01((Math.hypot(b.x - a.x, b.y - a.y) / l.built - 1) / 0.3);
};
