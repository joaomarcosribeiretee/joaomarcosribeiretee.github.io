import { TAU, SPOKES, RINGS, clamp01, buildWeb, simulate, crossings, tension } from "./geometry";
import * as sfx from "./audio";

// The skills web, drawn on a 2D canvas (framework-free; SkillsWeb.jsx mounts it).
//
// Look: silk threads with a blurred glow pass (bloom), light pulses that travel the
// threads and branch at each knot, threads that vibrate like strings when strummed,
// twinkling dew, drifting motes, glass-bead nodes. On first view the web is spun:
// spokes shoot out like comets, a point of light lays the spiral, the nodes pop in,
// and a shimmer runs from the hub to the frame. Then a small spider lowers itself.
//
// Play: crossing a thread with the cursor plucks it (a note: short threads ring high);
// hovering a node lights its threads; any knot or node can be grabbed and pulled, and
// stretched silk glows; letting go twangs it. Clicking empty space fires a web line
// (with a comic "VAI TEIA!!" burst) from a nearby knot; it sticks and pulls the web.
//
// Harp: the 12 spokes are the 12 notes of the octave (C at the top, clockwise). note()
// plucks a spoke: it rings, lights up (red for melody, blue for accompaniment) and
// sends a beam from the hub to the frame.
//
// The spider: it senses the cursor (tingling lines) and escapes by shooting a line to
// the top and swinging away on it.

const BUILD_MS = 3400;
const SHOT_MS = 140;
const MAX_SHOTS = 10;
const SPIRAL_START = 0.26;
const SPIRAL_SPAN = 0.52;
const SHIMMER_START = 0.8;
const POP = 0.05;
const GLOW_SCALE = 0.5;
const SEGMENTS = SPOKES * RINGS;

const PALETTES = {
  dark: {
    silk: "rgba(205, 228, 255, 0.42)",
    silkStrong: "rgba(225, 242, 255, 0.9)",
    accent: "0, 191, 255",
    glow: 0.16,
    composite: "lighter",
    node: ["#2a2a33", "#111116"],
    rim: "rgba(255, 255, 255, 0.16)",
    shine: "rgba(255, 255, 255, 0.2)",
    text: "#ededef",
    label: "rgba(9, 9, 11, 0.92)",
    labelLine: "rgba(255, 255, 255, 0.16)",
    core: "#ffffff",
    spider: "#e6edf6",
    spiderHead: "#3d6bff",
    mote: "190, 225, 255",
    hero: "255, 64, 84",
    sense: "255, 255, 255",
  },
  light: {
    silk: "rgba(40, 60, 90, 0.36)",
    silkStrong: "rgba(20, 40, 70, 0.85)",
    accent: "0, 115, 154",
    glow: 0.12,
    composite: "source-over",
    node: ["#ffffff", "#e9eef3"],
    rim: "rgba(20, 24, 32, 0.16)",
    shine: "rgba(255, 255, 255, 0.9)",
    text: "#14161a",
    label: "rgba(255, 255, 255, 0.96)",
    labelLine: "rgba(20, 24, 32, 0.16)",
    core: "#00739a",
    spider: "#1b2230",
    spiderHead: "#1d47d1",
    mote: "0, 115, 154",
    hero: "214, 36, 56",
    sense: "20, 24, 32",
  },
};

const INK = "#0b0b0f";

const rgba = (rgb, a) => `rgba(${rgb}, ${Math.max(0, Math.min(1, a))})`;
const easeOutBack = (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;
const easeOut = (t) => 1 - (1 - t) ** 3;

export const createScene = ({
  wrap,
  canvas,
  skills,
  getTheme,
  getImages,
  getShooter,
  getShotText,
  getFrame, // (w, h) => { cx, cy, a, b }: where the web sits in the panel (default: all of it)
  reduced,
  onSoundAuto,
  onNote, // (m, lead): a note sounded, timed to the sound (the piano lights its key)
  onPlay, // the visitor played a note by hand (a strummed string or a released knot)
}) => {
  const ctx = canvas.getContext("2d");
  const glow = document.createElement("canvas");
  const gctx = glow.getContext("2d");
  ctx.filter = "blur(1px)";
  const canBlur = ctx.filter === "blur(1px)";
  ctx.filter = "none";
  const css = getComputedStyle(wrap);
  const font = css.getPropertyValue("--font-body").trim() || "sans-serif";
  const display = css.getPropertyValue("--font-display").trim() || font;

  let w = 0;
  let h = 0;
  let web = null;
  let pal = PALETTES[getTheme()];
  let frame = 0;
  let started = reduced;
  let buildStart = 0;
  let lastP = 0;
  let last = performance.now();
  let hover = -1;
  let dirty = true;
  let nextIdlePulse = 0;
  let shotCount = 0;
  const played = new Set();
  const pulses = [];
  const motes = [];
  const flights = []; // web lines in the air
  const splats = []; // where they landed
  const floaters = []; // THWIP! bursts and note names
  const timers = new Set();
  const pointer = { x: 0, y: 0, t: 0, active: false };
  const grabbed = { index: -1, x: 0, y: 0 };
  // hangs from (ax, 0) on a line of length L at angle theta (a pendulum)
  const spider = { ax: 0, L: 0, theta: 0, omega: 0, rope: 1, sense: 0, lastFlee: 0 };

  const later = (fn, ms) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };

  // ---------- setup ----------

  const prepareLinks = () => {
    web.links.forEach((l) => {
      l.freq = 30 + 2600 / l.built; // visual vibration speed: short threads shiver faster
      l.tint = null;
    });
    // the spoke pointing closest to straight up plays C
    const hub = web.points[web.hub];
    let best = Infinity;
    web.grid.forEach((column, s) => {
      const tip = web.points[column[RINGS + 1]];
      const a = Math.atan2(tip.y - hub.y, tip.x - hub.x);
      const d = Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2)));
      if (d < best) {
        best = d;
        web.topSpoke = s;
      }
    });
    web.nodes.forEach((n) => {
      n.flash = 0;
      n.flashTint = "accent";
    });
    flights.length = 0;
    splats.length = 0;
    floaters.length = 0;
    shotCount = 0;
  };

  const resetSpider = () => {
    const ax = Math.min(w - 40, web.cx + web.a * 0.82);
    Object.assign(spider, { ax, L: reduced ? h * 0.3 : 0, theta: 0, omega: 0, rope: 1, sense: 0, moving: false });
  };

  // a new web in the current frame; its centre goes to CSS (--web-x/--web-y) for the backdrop
  const spin = () => {
    web = buildWeb(w, h, skills, getFrame?.(w, h));
    wrap.style.setProperty("--web-x", `${Math.round(web.cx)}px`);
    wrap.style.setProperty("--web-y", `${Math.round(web.cy)}px`);
    prepareLinks();
  };

  const tintOf = (key) => (key === "hero" ? pal.hero : pal.accent);

  const layout = () => {
    const rect = wrap.getBoundingClientRect();
    w = rect.width;
    h = rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    glow.width = Math.max(1, Math.round(w * GLOW_SCALE));
    glow.height = Math.max(1, Math.round(h * GLOW_SCALE));
    gctx.setTransform(GLOW_SCALE, 0, 0, GLOW_SCALE, 0, 0);
    spin();
    resetSpider();
    motes.length = 0;
    for (let i = 0; i < 46; i++) {
      motes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.5 + Math.random() * 1.2,
        vy: 5 + Math.random() * 10,
        phase: Math.random() * TAU,
      });
    }
    pulses.length = 0;
    dirty = true;
  };

  // ---------- build timeline ----------

  const progress = (now) => (reduced ? 1 : started ? clamp01((now - buildStart) / BUILD_MS) : 0);
  const spokeFrac = (p, s) => clamp01((p - s * 0.016) / 0.08);
  const spiralHead = (p) => ((p - SPIRAL_START) / SPIRAL_SPAN) * SEGMENTS;
  const linkFrac = (p, l) => {
    if (l.kind === "shot") return 1; // added only once it has landed
    return l.kind === "radial"
      ? clamp01(spokeFrac(p, l.spoke) * (RINGS + 1) - l.ring)
      : clamp01(spiralHead(p) - ((l.ring - 1) * SPOKES + l.spoke));
  };
  const nodeTime = (n) => SPIRAL_START + (((n.ring - 1) * SPOKES + n.spoke) / SEGMENTS) * SPIRAL_SPAN;

  const panAt = (x) => ((x / w) * 2 - 1) * 0.7;

  const once = (key, fn) => {
    if (played.has(key)) return;
    played.add(key);
    fn();
  };

  // sounds of the web being spun (only if sound is on and allowed)
  const buildSounds = (p) => {
    if (reduced || p <= lastP) return;
    const W = web; // stable reference for the callbacks below
    // three web-shooter shots launch the spokes: thwip, thwip, thwip
    for (let s = 0; s < SPOKES; s += 4) {
      if (spokeFrac(p, s) > 0) {
        once(`spoke${s}`, () => {
          const tip = W.points[W.grid[s][RINGS + 1]];
          sfx.webShot({ style: getShooter(), velocity: 0.5, pan: panAt(tip.x) });
        });
      }
    }
    const head = Math.floor(spiralHead(p));
    for (let g = 0; g <= Math.min(head, SEGMENTS - 1); g += 2) {
      once(`seg${g}`, () => {
        const idx = 5 + Math.floor((g / SEGMENTS) * 10) + ((g / 2) % 2);
        const pt = W.points[W.links[W.spiralLinks[g]].i];
        sfx.pluck({ freq: sfx.SCALE[Math.min(idx, sfx.SCALE.length - 1)], velocity: 0.22, pan: panAt(pt.x) });
      });
    }
    web.nodes.forEach((n) => {
      if (n.skill.primary && p >= nodeTime(n)) {
        once(`node${n.index}`, () =>
          sfx.chime({ freq: sfx.SCALE[10 + (n.index % 5)] * 2, velocity: 0.22, pan: panAt(web.points[n.point].x) })
        );
      }
    });
    if (p >= SHIMMER_START) {
      once("shimmer", () => [880, 1318.5, 1760].forEach((freq, i) => sfx.chime({ freq, velocity: 0.28 - i * 0.05 })));
    }
  };

  // ---------- pulses ----------

  // extra: { beam, ring, speed } makes a pulse run straight along one spoke
  const spawn = (id, t, dir, energy, tint = "accent", extra = null) => {
    if (pulses.length > 160) return;
    pulses.push({ id, t, dir, energy, speed: 200 + Math.random() * 120, tint, ...extra });
  };

  const emitFrom = (point, energy) => {
    web.pointLinks[point].forEach((id) => {
      const l = web.links[id];
      if (l.j === point && web.points[l.i].pinned) return;
      const dir = l.i === point ? 1 : -1;
      spawn(id, dir > 0 ? 0 : 1, dir, energy);
    });
  };

  const stepPulses = (dt, p) => {
    const W = web;
    for (let k = pulses.length - 1; k >= 0; k--) {
      const pu = pulses[k];
      const l = W.links[pu.id];
      const a = W.points[l.i];
      const b = W.points[l.j];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      pu.t += (pu.dir * pu.speed * dt) / len;
      if (pu.t >= 0 && pu.t <= 1) continue;
      pulses.splice(k, 1);
      if (pu.beam !== undefined) {
        const next = pu.ring + 1;
        if (next <= RINGS) {
          spawn(W.spokeLinks[pu.beam][next], 0, 1, pu.energy * 0.96, pu.tint, { beam: pu.beam, ring: next, speed: pu.speed });
        }
        continue;
      }
      const end = pu.dir > 0 ? l.j : l.i;
      const energy = pu.energy * 0.8;
      if (energy < 0.16 || W.points[end].pinned) continue;
      const from = pu.id;
      const options = W.pointLinks[end].filter((id) => id !== from && linkFrac(p, W.links[id]) >= 1);
      const branches = Math.random() < 0.3 ? 2 : 1;
      for (let n = 0; n < branches && options.length; n++) {
        const id = options.splice((Math.random() * options.length) | 0, 1)[0];
        const dir = W.links[id].i === end ? 1 : -1;
        spawn(id, dir > 0 ? 0 : 1, dir, energy, pu.tint);
      }
    }
  };

  // ---------- geometry along a thread ----------

  // point at s (0..1) along a thread, with the spiral bow and the string vibration
  const pointOn = (l, s, time) => {
    const a = web.points[l.i];
    const b = web.points[l.j];
    let x;
    let y;
    if (l.kind === "spiral") {
      const H = web.points[web.hub];
      const qx = (a.x + b.x) / 2 + (H.x - (a.x + b.x) / 2) * 0.07;
      const qy = (a.y + b.y) / 2 + (H.y - (a.y + b.y) / 2) * 0.07;
      const u = 1 - s;
      x = u * u * a.x + 2 * u * s * qx + s * s * b.x;
      y = u * u * a.y + 2 * u * s * qy + s * s * b.y;
    } else {
      x = a.x + (b.x - a.x) * s;
      y = a.y + (b.y - a.y) * s;
    }
    if (l.amp > 0.2) {
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const off = l.amp * Math.sin(Math.PI * s) * Math.sin(time * l.freq + l.phase);
      x += (-(b.y - a.y) / len) * off;
      y += ((b.x - a.x) / len) * off;
    }
    return [x, y];
  };

  const trace = (c, l, frac, time) => {
    const steps = l.amp > 0.2 || l.kind === "spiral" ? 10 : 1;
    const [x0, y0] = pointOn(l, 0, time);
    c.moveTo(x0, y0);
    for (let i = 1; i <= steps; i++) {
      const [x, y] = pointOn(l, (i / steps) * frac, time);
      c.lineTo(x, y);
    }
  };

  // ---------- drawing ----------

  // a small red-and-blue spider (head up, hanging along its line)
  const drawSpider = (x, y, angle, time, moving) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = pal.spider;
    ctx.lineWidth = 1.2;
    ctx.lineCap = "round";
    [-1.0, -0.35, 0.3, 0.95].forEach((base, i) => {
      [-1, 1].forEach((side) => {
        const a = base + Math.sin(time * (moving ? 16 : 2.2) + i * 1.7 + (side > 0 ? 0 : 1.3)) * (moving ? 0.25 : 0.07);
        ctx.beginPath();
        ctx.moveTo(side * 2, -1);
        ctx.quadraticCurveTo(side * (2 + Math.cos(a) * 7), -5 + Math.sin(a) * 7, side * (2 + Math.cos(a) * 13), 1 + Math.sin(a) * 13);
        ctx.stroke();
      });
    });
    ctx.fillStyle = pal.spiderHead;
    ctx.beginPath();
    ctx.ellipse(0, -2.5, 3.4, 3.2, 0, 0, TAU);
    ctx.fill();
    const belly = ctx.createRadialGradient(-1.5, 3, 0.5, 0, 5, 6);
    belly.addColorStop(0, rgba(pal.hero, 1));
    belly.addColorStop(1, "rgba(120, 10, 24, 1)");
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(0, 5, 4.8, 6, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = pal.spiderHead; // a blue stripe down the back
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, 0.5);
    ctx.lineTo(0, 9.5);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = rgba(pal.accent, 1);
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(-1.3, -3.6, 0.95, 0, TAU);
    ctx.arc(1.3, -3.6, 0.95, 0, TAU);
    ctx.fill();
    ctx.restore();
  };

  // the tingle: wavy lines flickering around the spider's head
  const drawSense = (x, y, angle, amount, time) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = rgba(pal.sense, amount * 0.85);
    ctx.lineWidth = 1.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const flicker = Math.floor(time * 14);
    [-160, -125, -90, -55, -20].forEach((deg, i) => {
      const a = (deg * Math.PI) / 180;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const r0 = 13 + ((flicker + i) % 3);
      ctx.beginPath();
      for (let k = 0; k <= 4; k++) {
        const r = r0 + k * 2.4;
        const off = (k % 2 ? 1.8 : -1.8) * (i % 2 ? 1 : -1);
        const px = cos * r - sin * off;
        const py = -3 + sin * r + cos * off;
        if (k) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.stroke();
    });
    ctx.restore();
  };

  // a web splat where a shot landed: short strands, two sagging rings and a blob
  const drawSplat = (s, now) => {
    const age = (now - s.born) / 1000;
    const grow = easeOutBack(Math.min(1, age / 0.14));
    const alpha = s.persistent ? 1 : 1 - clamp01((age - 1.2) / 0.6);
    if (alpha <= 0) return;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = pal.silkStrong;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    const n = s.len.length;
    s.len.forEach((len, k) => {
      const a = (k / n) * TAU;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * len * grow, Math.sin(a) * len * grow);
    });
    [0.45, 0.8].forEach((f) => {
      s.len.forEach((len, k) => {
        const a0 = (k / n) * TAU;
        const a1 = ((k + 1) / n) * TAU;
        const r0 = len * f * grow;
        const r1 = s.len[(k + 1) % n] * f * grow;
        const am = (a0 + a1) / 2;
        const rm = ((r0 + r1) / 2) * 0.78;
        ctx.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0);
        ctx.quadraticCurveTo(Math.cos(am) * rm, Math.sin(am) * rm, Math.cos(a1) * r1, Math.sin(a1) * r1);
      });
    });
    ctx.stroke();
    ctx.fillStyle = pal.silkStrong;
    ctx.beginPath();
    ctx.arc(0, 0, 2.4 * grow, 0, TAU);
    ctx.fill();
    ctx.restore();
  };

  // comic burst ("VAI TEIA!!" / "THWIP!"), and small note names that float up from the spokes
  const drawFloater = (f, now) => {
    const age = (now - f.born) / (f.kind === "thwip" ? 850 : 900);
    if (age >= 1) return;
    ctx.save();
    if (f.kind === "thwip") {
      ctx.font = `italic 700 17px ${display}`;
      const tw = ctx.measureText(f.text).width;
      // the burst stretches to fit the words, and stays inside the panel
      const sx = Math.max(1.45, (tw / 2 + 9) / 19);
      const sy = 1 + (sx - 1.45) * 0.18;
      const half = 32 * sx;
      const s = age < 0.22 ? easeOutBack(age / 0.22) : 1;
      ctx.globalAlpha = age < 0.7 ? 1 : 1 - (age - 0.7) / 0.3;
      ctx.translate(Math.min(w - half - 4, Math.max(half + 4, f.x)), Math.max(36, f.y - age * 14));
      ctx.rotate(-0.12);
      ctx.scale(Math.max(0.01, s), Math.max(0.01, s));
      ctx.beginPath();
      for (let k = 0; k < 28; k++) {
        const a = (k / 28) * TAU;
        const r = k % 2 ? 19 : 29 + ((k * 7) % 5);
        const px = Math.cos(a) * r * sx;
        const py = Math.sin(a) * r * sy;
        if (k) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, 0, 1);
      ctx.fillStyle = rgba(pal.hero, 1);
      ctx.fillText(f.text, 0, 1);
    } else {
      ctx.globalAlpha = 1 - age;
      ctx.font = `700 11px ${font}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = rgba(tintOf(f.tint), 1);
      ctx.fillText(f.text, f.x, f.y - age * 16);
    }
    ctx.restore();
  };

  // a line on its way out of the shooter (or fading, if it did not stick)
  const flightHead = (f, now) => {
    const from = web.points[f.from];
    const k = easeOut(clamp01((now - f.born) / SHOT_MS));
    return { from, x: from.x + (f.x - from.x) * k, y: from.y + (f.y - from.y) * k };
  };

  const drawNode = (n, p, now, isHover) => {
    const since = p - nodeTime(n);
    const local = reduced ? 1 : clamp01(since / POP);
    if (local <= 0) return;
    const images = getImages();
    const pt = web.points[n.point];
    const primary = Boolean(n.skill.primary);
    const r = Math.max(0.5, n.r * easeOutBack(local) * (isHover ? 1.14 : 1));

    // ripple as it pops in
    const rp = reduced ? 1 : clamp01(since / (POP * 5));
    if (rp < 1) {
      ctx.strokeStyle = rgba(pal.accent, (1 - rp) * 0.7);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, n.r + rp * 30, 0, TAU);
      ctx.stroke();
    }
    // a ring that rings out when its spoke's note plays
    if (n.flash > 0.02) {
      ctx.strokeStyle = rgba(tintOf(n.flashTint), n.flash * 0.9);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, n.r + 3 + (1 - n.flash) * 12, 0, TAU);
      ctx.stroke();
    }

    // glass bead
    const body = ctx.createRadialGradient(pt.x - r * 0.35, pt.y - r * 0.45, r * 0.1, pt.x, pt.y, r);
    body.addColorStop(0, pal.node[0]);
    body.addColorStop(1, pal.node[1]);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, TAU);
    ctx.fill();
    ctx.lineWidth = primary || isHover ? 1.6 : 1;
    ctx.strokeStyle = primary || isHover ? rgba(pal.accent, 0.95) : pal.rim;
    ctx.stroke();
    if (r > 8) {
      ctx.strokeStyle = pal.shine;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r - 3.5, Math.PI * 1.08, Math.PI * 1.42);
      ctx.stroke();
    }

    const img = images[n.index];
    if (img?.complete && img.naturalWidth) {
      const s = r * 1.02;
      ctx.drawImage(img, pt.x - s / 2, pt.y - s / 2, s, s);
    }

    if (!isHover) return;
    ctx.save();
    ctx.setLineDash([3, 5]);
    ctx.lineDashOffset = -now / 40;
    ctx.strokeStyle = rgba(pal.accent, 0.85);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r + 6, 0, TAU);
    ctx.stroke();
    ctx.restore();

    ctx.font = `700 12px ${font}`;
    const label = n.skill.label;
    const tw = ctx.measureText(label).width;
    const bw = tw + 20;
    // below, above, right, left: first spot that stays inside and clears the other beads
    const spots = [
      [pt.x - bw / 2, pt.y + r + 10],
      [pt.x - bw / 2, pt.y - r - 34],
      [pt.x + r + 12, pt.y - 12],
      [pt.x - r - 12 - bw, pt.y - 12],
    ];
    const clash = ([x, y]) =>
      x < 4 || y < 4 || x + bw > w - 4 || y + 24 > h - 4 ||
      web.nodes.some((o) => {
        if (o === n) return false;
        const q = web.points[o.point];
        const cx = Math.max(x, Math.min(q.x, x + bw));
        const cy = Math.max(y, Math.min(q.y, y + 24));
        return Math.hypot(q.x - cx, q.y - cy) < o.r + 2;
      });
    const [lx, ly] = spots.find((s) => !clash(s)) ?? spots[0];
    ctx.fillStyle = pal.label;
    ctx.strokeStyle = pal.labelLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(lx, ly, bw, 24, 12);
    else ctx.rect(lx, ly, bw, 24);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal.text;
    ctx.textBaseline = "middle";
    ctx.fillText(label, lx + 10, ly + 12);
  };

  const draw = (now, p) => {
    const time = now / 1000;
    const { links, points, nodes } = web;
    const hub = points[web.hub];
    const dark = pal.composite === "lighter";
    const shimmerFront = ((p - SHIMMER_START) / (1 - SHIMMER_START)) * 1.15;

    // per-thread state for this frame
    const state = links.map((l) => {
      const frac = linkFrac(p, l);
      let boost = l.highlight;
      if (p > SHIMMER_START && p < 1) boost += Math.exp(-(((l.hubDist - shimmerFront) / 0.07) ** 2));
      const ten = frac >= 1 ? tension(web, l) : 0;
      return { frac, boost: Math.min(1.4, boost + ten), ten };
    });

    // ---- glow pass (half resolution, blurred onto the main canvas) ----
    gctx.clearRect(0, 0, w, h);
    gctx.lineCap = "round";
    gctx.strokeStyle = rgba(pal.accent, pal.glow);
    gctx.lineWidth = 3;
    gctx.beginPath();
    links.forEach((l, i) => state[i].frac > 0 && trace(gctx, l, state[i].frac, time));
    gctx.stroke();
    links.forEach((l, i) => {
      const { frac, boost } = state[i];
      if (frac <= 0 || boost < 0.05) return;
      gctx.strokeStyle = rgba(tintOf(l.tint), 0.2 + boost * 0.6);
      gctx.lineWidth = 3 + boost * 5;
      gctx.beginPath();
      trace(gctx, l, frac, time);
      gctx.stroke();
    });
    // build comets: the growing tip of each thread
    if (!reduced && p < SHIMMER_START) {
      links.forEach((l, i) => {
        const { frac } = state[i];
        if (frac <= 0 || frac >= 1) return;
        const [x, y] = pointOn(l, frac, time);
        gctx.fillStyle = rgba(pal.accent, 0.9);
        gctx.beginPath();
        gctx.arc(x, y, 9, 0, TAU);
        gctx.fill();
      });
    }
    // hub
    if (p > 0) {
      gctx.fillStyle = rgba(pal.accent, 0.35 + 0.15 * Math.sin(time * 2));
      gctx.beginPath();
      gctx.arc(hub.x, hub.y, 16, 0, TAU);
      gctx.fill();
    }
    pulses.forEach((pu) => {
      const [x, y] = pointOn(links[pu.id], pu.t, time);
      gctx.fillStyle = rgba(tintOf(pu.tint), pu.energy * 0.9);
      gctx.beginPath();
      gctx.arc(x, y, pu.beam !== undefined ? 8 : 6, 0, TAU);
      gctx.fill();
    });
    nodes.forEach((n) => {
      if (p < nodeTime(n)) return;
      const pt = points[n.point];
      const strength = n.index === hover ? 0.6 : n.skill.primary ? 0.32 : 0.1;
      gctx.fillStyle = rgba(pal.accent, strength);
      gctx.beginPath();
      gctx.arc(pt.x, pt.y, n.r + 12, 0, TAU);
      gctx.fill();
      if (n.flash > 0.02) {
        gctx.fillStyle = rgba(tintOf(n.flashTint), n.flash * 0.7);
        gctx.beginPath();
        gctx.arc(pt.x, pt.y, n.r + 16, 0, TAU);
        gctx.fill();
      }
    });
    // web shots: the line in flight and a glow where it landed
    flights.forEach((f) => {
      const { from, x, y } = flightHead(f, now);
      const fade = f.fadeFrom ? 1 - clamp01((now - f.fadeFrom) / 450) : 1;
      gctx.strokeStyle = rgba(pal.accent, 0.55 * fade);
      gctx.lineWidth = 4;
      gctx.beginPath();
      gctx.moveTo(from.x, from.y);
      gctx.lineTo(x, y);
      gctx.stroke();
    });
    splats.forEach((s) => {
      const age = (now - s.born) / 1000;
      const a = s.persistent ? 0.22 + 0.5 * Math.exp(-age * 3) : 0.7 * Math.exp(-age * 2);
      gctx.fillStyle = rgba(pal.accent, a);
      gctx.beginPath();
      gctx.arc(s.x, s.y, 14, 0, TAU);
      gctx.fill();
    });
    if (!reduced) {
      motes.forEach((m) => {
        gctx.fillStyle = rgba(pal.mote, 0.25 + 0.2 * Math.sin(time * 1.3 + m.phase));
        gctx.beginPath();
        gctx.arc(m.x, m.y, m.r * 3, 0, TAU);
        gctx.fill();
      });
    }

    // ---- main canvas ----
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.globalCompositeOperation = pal.composite;
    if (canBlur) ctx.filter = "blur(5px)";
    ctx.drawImage(glow, 0, 0, w, h);
    ctx.restore();
    ctx.lineCap = "round";

    // silk cores: calm threads batched by kind, lit ones one by one
    ["radial", "spiral", "shot"].forEach((kind) => {
      ctx.strokeStyle = kind === "shot" ? pal.silkStrong : pal.silk;
      ctx.lineWidth = kind === "radial" ? 1 : kind === "shot" ? 1.1 : 0.75;
      ctx.beginPath();
      links.forEach((l, i) => {
        if (l.kind === kind && state[i].frac > 0 && state[i].boost < 0.05) trace(ctx, l, state[i].frac, time);
      });
      ctx.stroke();
    });
    links.forEach((l, i) => {
      const { frac, boost } = state[i];
      if (frac <= 0 || boost < 0.05) return;
      ctx.strokeStyle = pal.silkStrong;
      ctx.lineWidth = (l.kind === "radial" ? 1 : 0.8) + boost * 0.6;
      ctx.beginPath();
      trace(ctx, l, frac, time);
      ctx.stroke();
      ctx.strokeStyle = rgba(tintOf(l.tint), boost * 0.8);
      ctx.stroke();
    });

    // web shots in flight, and the splats they leave
    flights.forEach((f) => {
      const { from, x, y } = flightHead(f, now);
      const fade = f.fadeFrom ? 1 - clamp01((now - f.fadeFrom) / 450) : 1;
      ctx.strokeStyle = pal.silkStrong;
      ctx.globalAlpha = fade;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(x, y);
      ctx.stroke();
      if (!f.fadeFrom) {
        ctx.fillStyle = pal.core;
        ctx.beginPath();
        ctx.arc(x, y, 2.4, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    });
    splats.forEach((s) => drawSplat(s, now));

    // dew on alternate spiral rings
    links.forEach((l, i) => {
      if (l.kind !== "spiral" || l.ring % 2 === 0 || state[i].frac < 1) return;
      const [x, y] = pointOn(l, 0.5, time);
      const tw = 0.5 + 0.5 * Math.sin(time * 1.7 + l.spoke * 2.1 + l.ring * 1.3);
      ctx.fillStyle = dark ? `rgba(255, 255, 255, ${0.35 + tw * 0.5})` : rgba(pal.accent, 0.35 + tw * 0.5);
      ctx.beginPath();
      ctx.arc(x, y, 1.3, 0, TAU);
      ctx.fill();
      if (!reduced && tw > 0.985) {
        // a glint
        const s = 7 * (tw - 0.985) * 66;
        ctx.strokeStyle = dark ? "rgba(255, 255, 255, 0.85)" : rgba(pal.accent, 0.8);
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(x - s, y);
        ctx.lineTo(x + s, y);
        ctx.moveTo(x, y - s);
        ctx.lineTo(x, y + s);
        ctx.stroke();
      }
    });

    if (!reduced) {
      ctx.fillStyle = rgba(pal.mote, 0.6);
      motes.forEach((m) => {
        ctx.globalAlpha = 0.3 + 0.35 * Math.sin(time * 1.3 + m.phase);
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, TAU);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    // pulse heads with short tails
    ctx.save();
    ctx.globalCompositeOperation = dark ? "lighter" : "source-over";
    pulses.forEach((pu) => {
      const l = links[pu.id];
      const [x, y] = pointOn(l, pu.t, time);
      const len = l.built || 1;
      const tail = Math.min(1, 26 / len);
      const [tx, ty] = pointOn(l, Math.max(0, Math.min(1, pu.t - pu.dir * tail)), time);
      const grad = ctx.createLinearGradient(tx, ty, x, y);
      const tint = tintOf(pu.tint);
      grad.addColorStop(0, rgba(tint, 0));
      grad.addColorStop(1, rgba(tint, pu.energy));
      ctx.strokeStyle = grad;
      ctx.lineWidth = pu.beam !== undefined ? 2.2 : 1.6;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.fillStyle = pal.core;
      ctx.globalAlpha = Math.min(1, pu.energy + 0.2);
      ctx.beginPath();
      ctx.arc(x, y, 1.7, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    });
    // comet cores while spinning
    if (!reduced && p < SHIMMER_START) {
      links.forEach((l, i) => {
        const { frac } = state[i];
        if (frac <= 0 || frac >= 1) return;
        const [x, y] = pointOn(l, frac, time);
        ctx.fillStyle = pal.core;
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, TAU);
        ctx.fill();
      });
    }
    ctx.restore();

    if (p > 0) {
      ctx.fillStyle = pal.core;
      ctx.beginPath();
      ctx.arc(hub.x, hub.y, 2.4, 0, TAU);
      ctx.fill();
    }

    nodes.forEach((n) => n.index !== hover && drawNode(n, p, now, false));
    if (hover >= 0) drawNode(nodes[hover], p, now, true);

    // the spider, hanging from its line
    if (p >= 1) {
      const { x, y } = spiderPos();
      const angle = -spider.theta; // head toward the anchor
      const topX = x + 6 * Math.sin(angle);
      const topY = y - 6 * Math.cos(angle);
      // a fresh line grows from the spider up to the frame
      ctx.strokeStyle = pal.silkStrong;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.lineTo(topX + (spider.ax - topX) * spider.rope, topY * (1 - spider.rope));
      ctx.stroke();
      if (spider.sense > 0.04) drawSense(x, y, angle, spider.sense, time);
      drawSpider(x, y, angle, time, Math.abs(spider.omega) > 0.4 || spider.moving);
    }

    floaters.forEach((f) => drawFloater(f, now));
  };

  // ---------- the spider ----------

  const spiderPos = () => ({
    x: spider.ax + spider.L * Math.sin(spider.theta),
    y: spider.L * Math.cos(spider.theta),
  });

  // Senses the cursor, then shoots a line to the top (away from it) and swings there.
  const updateSpider = (dt, now, time) => {
    const pos = spiderPos();
    const d = pointer.active ? Math.hypot(pointer.x - pos.x, pointer.y - pos.y) : Infinity;
    spider.sense += ((d < 170 ? 1 : 0) - spider.sense) * Math.min(1, dt * 8);

    if (d < 100 && now - spider.lastFlee > 900) {
      spider.lastFlee = now;
      const reach = 150 + Math.random() * 90;
      let dir = Math.sign(pos.x - pointer.x) || 1;
      if (pos.x + dir * reach < 40 || pos.x + dir * reach > w - 40) dir = -dir;
      const ax = Math.min(w - 40, Math.max(40, pos.x + dir * reach));
      const dx = pos.x - ax;
      const dy = Math.max(12, pos.y);
      Object.assign(spider, { ax, theta: Math.atan2(dx, dy), L: Math.hypot(dx, dy), omega: 0, rope: 0 });
      sfx.webShot({ style: getShooter(), velocity: 0.55, pan: panAt(pos.x) });
      later(() => sfx.zip({ velocity: 0.35, pan: panAt(ax) }), 110);
    }

    spider.rope = Math.min(1, spider.rope + dt / 0.1);
    const rest = h * 0.3 + Math.sin(time * 0.4) * 18;
    const target = d < 150 ? 76 : rest; // reel up while the cursor is close (stays below the buttons)
    const prevL = spider.L;
    spider.L += (target - spider.L) * Math.min(1, dt * (target < spider.L ? 2.4 : 0.9));
    spider.moving = Math.abs(spider.L - prevL) > dt * 20;
    // pendulum, gently damped
    spider.omega += (-(900 / Math.max(30, spider.L)) * Math.sin(spider.theta) - 1.1 * spider.omega) * dt;
    spider.theta += spider.omega * dt;
  };

  // ---------- web shooter ----------

  // the line leaves from the closest knot that is far enough away to read as a shot
  const shoot = (x, y, now) => {
    let from = -1;
    let best = Infinity;
    web.points.forEach((pt, i) => {
      if (pt.pinned) return;
      const d = Math.hypot(pt.x - x, pt.y - y);
      if (d >= 70 && d < best) {
        best = d;
        from = i;
      }
    });
    if (from < 0) return;
    const persistent = shotCount < MAX_SHOTS;
    if (persistent) shotCount++;
    flights.push({ from, x, y, born: now, persistent, fadeFrom: 0 });
    sfx.webShot({ style: getShooter(), velocity: 0.85, pan: panAt(x) });
  };

  // the line lands: splat, THWIP!, and (if it sticks) a new taut thread pulling the web
  const land = (f, now) => {
    sfx.webImpact({ velocity: 0.6, pan: panAt(f.x) });
    splats.push({
      x: f.x,
      y: f.y,
      born: now,
      persistent: f.persistent,
      rot: Math.random() * TAU,
      len: Array.from({ length: 7 }, () => 8 + Math.random() * 6),
    });
    floaters.push({ kind: "thwip", text: getShotText?.() || "THWIP!", x: f.x, y: f.y - 30, born: now });
    if (!f.persistent) {
      f.fadeFrom = now;
      return;
    }
    const anchor = web.points.push({ x: f.x, y: f.y, px: f.x, py: f.y, pinned: true }) - 1;
    web.pointLinks.push([]);
    const a = web.points[f.from];
    const len = Math.hypot(f.x - a.x, f.y - a.y) || 1;
    const id =
      web.links.push({
        i: f.from,
        j: anchor,
        kind: "shot",
        ring: 0,
        spoke: -1,
        built: len,
        rest: len * 0.88, // shorter than the gap: it tugs the web toward the wall
        hubDist: 1,
        amp: 7,
        phase: Math.random() * TAU,
        lastPluck: now,
        highlight: 1,
        tint: "hero",
        freq: 30 + 2600 / len,
      }) - 1;
    web.pointLinks[f.from].push(id);
    web.pointLinks[anchor].push(id);
    spawn(id, 1, -1, 1, "hero");
    emitFrom(f.from, 0.8);
  };

  // ---------- harp ----------

  const spokeFor = (m) => (web.topSpoke + (((m % 12) + 12) % 12)) % SPOKES;

  /**
   * Pluck the spoke for MIDI note m.
   * opts: velocity, when (audio clock, to schedule the sound), delay (ms until the
   * light show, to match `when`), lead (red melody vs blue accompaniment), label.
   */
  const note = (m, { velocity = 0.7, when = 0, delay = 0, lead = true, label = "" } = {}) => {
    const tip = web.points[web.grid[spokeFor(m)][RINGS]];
    sfx.pluck({ freq: sfx.mtof(m), velocity, pan: panAt(tip.x), when });
    const show = () => {
      onNote?.(m, lead);
      if (reduced) return;
      const s = spokeFor(m); // the web may have been re-spun meanwhile
      const tint = lead ? "hero" : "accent";
      web.spokeLinks[s].forEach((id) => {
        const l = web.links[id];
        l.highlight = Math.max(l.highlight, Math.min(1, 0.45 + velocity * 0.6));
        l.tint = tint;
        l.amp = Math.max(l.amp, 2 + velocity * 5);
      });
      spawn(web.spokeLinks[s][0], 0, 1, 1, tint, { beam: s, ring: 0, speed: 620 });
      web.nodes.forEach((n) => {
        if (n.spoke !== s) return;
        n.flash = 1;
        n.flashTint = tint;
      });
      if (label) {
        const end = web.points[web.grid[s][RINGS]];
        floaters.push({ kind: "note", text: label, x: end.x, y: end.y - 16, born: performance.now(), tint });
      }
    };
    if (delay > 4) later(show, delay);
    else show();
  };

  // ---------- loop ----------

  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    const nextPal = PALETTES[getTheme()];
    if (nextPal !== pal) {
      pal = nextPal;
      dirty = true;
    }
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    const p = progress(now);

    if (reduced) {
      if (!dirty) return;
      draw(now, p);
      dirty = false;
      return;
    }

    if (started) simulate(web, dt, grabbed, now / 1000, w, h);
    buildSounds(p);
    lastP = p;

    // threads ring down; hover keeps its node's threads lit
    web.links.forEach((l) => {
      l.amp *= Math.exp(-dt * 3.2);
      l.highlight = Math.max(0, l.highlight - dt * 2);
      if (!l.highlight) l.tint = null;
    });
    if (hover >= 0) {
      web.pointLinks[web.nodes[hover].point].forEach((id) => {
        web.links[id].highlight = 1;
        web.links[id].tint = null;
      });
    }
    web.nodes.forEach((n) => {
      n.flash = Math.max(0, n.flash - dt * 2.2);
    });

    // web shots land; finished effects are dropped
    flights.forEach((f) => {
      if (!f.landed && now - f.born >= SHOT_MS) {
        f.landed = true;
        land(f, now);
      }
    });
    for (let k = flights.length - 1; k >= 0; k--) {
      const f = flights[k];
      if (f.landed && (f.persistent || now - f.fadeFrom > 450)) flights.splice(k, 1);
    }
    for (let k = splats.length - 1; k >= 0; k--) {
      if (!splats[k].persistent && now - splats[k].born > 1800) splats.splice(k, 1);
    }
    for (let k = floaters.length - 1; k >= 0; k--) {
      if (now - floaters[k].born > 900) floaters.splice(k, 1);
    }
    if (p >= 1) updateSpider(dt, now, now / 1000);

    if (p >= 1 && now > nextIdlePulse) {
      nextIdlePulse = now + 900 + Math.random() * 700;
      const s = (Math.random() * SPOKES) | 0;
      spawn(web.spokeLinks[s][0], 0, 1, 1);
    }
    stepPulses(dt, p);
    motes.forEach((m) => {
      m.y -= m.vy * dt;
      m.x += Math.sin(now / 1500 + m.phase) * 0.1;
      if (m.y < -4) {
        m.y = h + 4;
        m.x = Math.random() * w;
      }
    });

    draw(now, p);
  };

  const start = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  // ---------- input ----------

  const local = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const hitNode = (x, y) => {
    let best = -1;
    let bestD = Infinity;
    web.nodes.forEach((n) => {
      const pt = web.points[n.point];
      const d = Math.hypot(pt.x - x, pt.y - y);
      if (d < n.r + 6 && d < bestD) {
        best = n.index;
        bestD = d;
      }
    });
    return best;
  };

  const hitKnot = (x, y) => {
    let best = -1;
    let bestD = 14;
    web.points.forEach((pt, i) => {
      if (pt.pinned) return;
      const d = Math.hypot(pt.x - x, pt.y - y);
      if (d < bestD) {
        best = i;
        bestD = d;
      }
    });
    return best;
  };

  const pluck = (id, v, speed, x, now) => {
    const l = web.links[id];
    if (now - l.lastPluck < 90) return;
    l.lastPluck = now;
    const vel = clamp01(speed / 1400);
    if (!reduced) {
      l.amp = Math.min(10, 2.5 + vel * 9);
      spawn(id, v, 1, 0.5 + vel * 0.4);
      spawn(id, v, -1, 0.5 + vel * 0.4);
    }
    sfx.pluck({ freq: sfx.noteForLength(l.built, web.minLen, web.maxLen), velocity: 0.35 + vel * 0.65, pan: panAt(x) });
    onPlay?.();
  };

  const updateCursor = () => {
    if (reduced) canvas.style.cursor = "";
    else if (grabbed.index >= 0) canvas.style.cursor = "grabbing";
    else if (hover >= 0) canvas.style.cursor = "grab";
    else canvas.style.cursor = progress(performance.now()) >= 1 ? "crosshair" : "";
  };

  const onMove = (e) => {
    const now = performance.now();
    const { x, y } = local(e);
    const p = progress(now);
    if (pointer.active && grabbed.index < 0 && p > 0) {
      const dist = Math.hypot(x - pointer.x, y - pointer.y);
      const speed = (dist / Math.max(1, now - pointer.t)) * 1000;
      if (dist > 0.5) {
        crossings(web, pointer.x, pointer.y, x, y)
          .filter(({ id }) => linkFrac(p, web.links[id]) >= 1)
          .slice(0, 3)
          .forEach(({ id, v }) => pluck(id, v, speed, x, now));
      }
    }
    pointer.x = x;
    pointer.y = y;
    pointer.t = now;
    pointer.active = true;

    if (grabbed.index >= 0) {
      grabbed.x = x;
      grabbed.y = y;
    } else {
      const next = hitNode(x, y);
      if (next >= 0 && next !== hover && p >= nodeTime(web.nodes[next])) {
        const n = web.nodes[next];
        if (!reduced) emitFrom(n.point, 0.9);
        sfx.chime({ freq: sfx.SCALE[10 + (n.index % 6)] * 2, velocity: 0.3, pan: panAt(x) });
      }
      hover = next;
    }
    dirty = true;
    updateCursor();
  };

  const onDown = (e) => {
    sfx.unlock();
    if (sfx.soundPref() === null) {
      sfx.setSound(true);
      onSoundAuto(true);
    }
    const now = performance.now();
    if (reduced || progress(now) < 1) return;
    const { x, y } = local(e);
    const node = hitNode(x, y);
    const index = node >= 0 ? web.nodes[node].point : hitKnot(x, y);
    if (index < 0) {
      shoot(x, y, now); // nothing to grab: fire a web line there
      return;
    }
    grabbed.index = index;
    grabbed.x = x;
    grabbed.y = y;
    canvas.setPointerCapture(e.pointerId);
    sfx.thwip({ velocity: 0.6, pan: panAt(x) });
    updateCursor();
  };

  const onUp = () => {
    if (grabbed.index < 0) return;
    const point = grabbed.index;
    const around = web.pointLinks[point].map((id) => web.links[id]);
    const ten = Math.max(0, ...around.map((l) => tension(web, l)));
    grabbed.index = -1;
    around.forEach((l) => {
      l.amp = 5 + ten * 6;
    });
    emitFrom(point, 1);
    sfx.pluck({ freq: sfx.SCALE[Math.round((1 - ten) * 4)], velocity: 0.45 + ten * 0.55, pan: panAt(web.points[point].x) });
    if (ten > 0.5) sfx.pluck({ freq: sfx.SCALE[Math.round((1 - ten) * 4) + 5], velocity: 0.3, pan: panAt(web.points[point].x) });
    onPlay?.();
    updateCursor();
  };

  const onLeave = () => {
    pointer.active = false;
    hover = -1;
    dirty = true;
    updateCursor();
  };

  // ---------- lifecycle ----------

  layout();
  const resize = new ResizeObserver(() => {
    const rect = wrap.getBoundingClientRect();
    if (Math.abs(rect.width - w) > 1 || Math.abs(rect.height - h) > 1) layout();
  });
  resize.observe(wrap);

  const seen = new IntersectionObserver(
    ([entry]) => {
      if (!started && entry.intersectionRatio >= 0.35) {
        started = true;
        buildStart = performance.now();
      }
      if (entry.isIntersecting) start();
      else stop();
    },
    { threshold: [0, 0.35] }
  );
  seen.observe(wrap);

  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("pointerleave", onLeave);

  return {
    respin() {
      spin();
      pulses.length = 0;
      played.clear();
      started = true;
      buildStart = performance.now();
      lastP = 0;
      resetSpider();
      grabbed.index = -1;
      dirty = true;
    },
    redraw() {
      dirty = true;
    },
    note,
    destroy() {
      stop();
      timers.forEach(clearTimeout);
      timers.clear();
      resize.disconnect();
      seen.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
    },
  };
};
