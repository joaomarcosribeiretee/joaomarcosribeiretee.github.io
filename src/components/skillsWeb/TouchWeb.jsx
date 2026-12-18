import React, { useEffect, useMemo, useRef, useState } from "react";
import { FiVolume2, FiVolumeX } from "react-icons/fi";
import { track } from "../../game/store";
import { HAPTIC, buzz } from "../../lib/haptics";
import { DUR, EASE_OUT } from "../../lib/motion";
import { TAU, buildWeb, crossings } from "./geometry";
import { WEB_SKILLS } from "./skills";
import * as sfx from "./audio";

// The skills web for touch screens (and narrow windows): the same orb web as the
// desktop toy, without its physics. It is drawn once as SVG with the technologies on
// its knots. Tapping a knot plucks it and names the skill; a finger swiped sideways
// across the web strums every thread it crosses (vertical swipes still scroll the page).
// A plucked thread vibrates for a moment: the only thing that runs per frame, and only
// while something rings. Decorative: the skills grid below stays the accessible source.

const SIZE = 360; // viewBox units, about CSS pixels on a phone
const FRAME = { cx: SIZE / 2, cy: SIZE / 2, a: SIZE / 2 - 16, b: SIZE / 2 - 16 };
const DECAY = 0.32; // seconds for a vibration to fall to ~37%
const WOBBLE_HZ = 9; // slow enough to read at 60 fps
const TAP_MOVE = 10; // px a tap may wander
const TAP_MS = 400;
const NODE_REACH = 30; // a tap this close to a knot plucks it
const THREAD_REACH = 14; // else the nearest thread this close
const RETRIGGER_MS = 110; // a thread strummed again sooner stays quiet
const LABEL_MS = 1400;
const EASE = `cubic-bezier(${EASE_OUT.join(",")})`;

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// distance from p to the segment ab
const toSegment = (p, a, b) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
};

const TouchWeb = ({ labels }) => {
  const web = useMemo(() => buildWeb(SIZE, SIZE, WEB_SKILLS, FRAME), []);
  // per thread: ends, middle, unit normal, straight path, entrance delay
  const threads = useMemo(() => {
    const spokeOrder = new Map();
    web.spokeLinks.forEach((ids, s) => ids.forEach((id) => spokeOrder.set(id, s)));
    const spiralOrder = new Map(web.spiralLinks.map((id, i) => [id, i]));
    return web.links.map((l, id) => {
      const a = web.points[l.i];
      const b = web.points[l.j];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const r = (v) => Math.round(v * 10) / 10;
      return {
        id,
        a,
        b,
        mx: (a.x + b.x) / 2,
        my: (a.y + b.y) / 2,
        nx: -(b.y - a.y) / len,
        ny: (b.x - a.x) / len,
        straight: `M${r(a.x)} ${r(a.y)}L${r(b.x)} ${r(b.y)}`,
        spiral: l.kind === "spiral",
        // spokes shoot out first, then the spiral is laid from the hub outwards
        delay: l.kind === "spiral" ? 520 + spiralOrder.get(id) * 7 : spokeOrder.get(id) * 36,
        freq: sfx.noteForLength(l.built, web.minLen, web.maxLen),
        pan: Math.max(-0.7, Math.min(0.7, ((a.x + b.x) / 2 - FRAME.cx) / FRAME.cx)),
      };
    });
  }, [web]);

  const stageRef = useRef(null);
  const labelRef = useRef(null);
  const labelTimer = useRef(0);
  const paths = useRef([]);
  const nodes = useRef([]);
  const ringing = useRef(new Map()); // thread id -> { amp, t0, phase }
  const lastPluck = useRef(new Map()); // thread id -> time
  const frame = useRef(0);
  const timers = useRef(new Set());
  const pointer = useRef(null);
  const lastBuzz = useRef(0);
  const [spun, setSpun] = useState(false);
  const [sound, setSoundState] = useState(sfx.soundOn);

  const later = (fn, ms) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
  };

  // spin the web the first time it is well in view
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSpun(true);
        observer.disconnect();
      },
      { threshold: 0.35 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      clearTimeout(labelTimer.current);
      timers.current.forEach(clearTimeout);
    },
    []
  );

  // vibrating threads: a bent path whose middle swings and settles
  const tick = (now) => {
    for (const [id, v] of ringing.current) {
      const el = paths.current[id];
      const t = (now - v.t0) / 1000;
      const env = v.amp * Math.exp(-t / DECAY);
      if (!el || env < 0.25) {
        el?.setAttribute("d", threads[id].straight);
        el?.classList.remove("is-lit");
        ringing.current.delete(id);
        continue;
      }
      const th = threads[id];
      const bend = 2 * env * Math.sin(TAU * WOBBLE_HZ * t + v.phase);
      const r = (n) => Math.round(n * 10) / 10;
      el.setAttribute("d", `M${r(th.a.x)} ${r(th.a.y)}Q${r(th.mx + th.nx * bend)} ${r(th.my + th.ny * bend)} ${r(th.b.x)} ${r(th.b.y)}`);
    }
    frame.current = ringing.current.size ? requestAnimationFrame(tick) : 0;
  };

  const pluck = (id, { strength = 0.6, voiced = true } = {}) => {
    const now = performance.now();
    if (now - (lastPluck.current.get(id) ?? -Infinity) < RETRIGGER_MS) return;
    lastPluck.current.set(id, now);
    const el = paths.current[id];
    if (!el) return;
    el.classList.add("is-lit");
    if (voiced) {
      sfx.pluck({ freq: threads[id].freq, velocity: 0.35 + 0.45 * strength, pan: threads[id].pan });
      track("note");
    }
    if (reducedMotion()) {
      later(() => el.classList.remove("is-lit"), 420);
      return;
    }
    ringing.current.set(id, { amp: 2 + 4 * strength, t0: now, phase: Math.random() * TAU });
    if (!frame.current) frame.current = requestAnimationFrame(tick);
  };

  const showLabel = (node) => {
    const label = labelRef.current;
    if (!label) return;
    const p = web.points[node.point];
    label.textContent = node.skill.label;
    label.style.left = `${Math.max(14, Math.min(86, (p.x / SIZE) * 100))}%`;
    label.style.top = `${(p.y / SIZE) * 100}%`;
    label.classList.add("is-shown");
    clearTimeout(labelTimer.current);
    labelTimer.current = setTimeout(() => label.classList.remove("is-shown"), LABEL_MS);
  };

  const pluckNode = (node) => {
    const ids = web.pointLinks[node.point];
    // the knot's shortest thread sings, the others only shiver
    const voiced = ids.reduce((best, id) => (web.links[id].built < web.links[best].built ? id : best), ids[0]);
    ids.forEach((id) => pluck(id, { strength: id === voiced ? 0.8 : 0.4, voiced: id === voiced }));
    showLabel(node);
    buzz(HAPTIC.tap);
    const el = nodes.current[node.index];
    if (el && !reducedMotion()) {
      el.animate([{ scale: 1.3 }, { scale: 1 }], { duration: DUR.reveal * 1000, easing: EASE });
    }
  };

  const local = (e) => {
    const r = stageRef.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * SIZE, y: ((e.clientY - r.top) / r.height) * SIZE };
  };

  const tapAt = (p) => {
    let best = null;
    let bestD = NODE_REACH;
    for (const node of web.nodes) {
      const q = web.points[node.point];
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < bestD) {
        best = node;
        bestD = d;
      }
    }
    if (best) {
      pluckNode(best);
      return;
    }
    let thread = -1;
    let threadD = THREAD_REACH;
    threads.forEach((th) => {
      const d = toSegment(p, th.a, th.b);
      if (d < threadD) {
        thread = th.id;
        threadD = d;
      }
    });
    if (thread >= 0) {
      pluck(thread, { strength: 0.7 });
      buzz(HAPTIC.tap);
    }
  };

  const onPointerDown = (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const p = local(e);
    pointer.current = { id: e.pointerId, start: p, last: p, t0: performance.now(), moved: 0 };
  };

  const onPointerMove = (e) => {
    const down = pointer.current;
    if (!down || down.id !== e.pointerId) return;
    const p = local(e);
    const step = Math.hypot(p.x - down.last.x, p.y - down.last.y);
    down.moved = Math.max(down.moved, Math.hypot(p.x - down.start.x, p.y - down.start.y));
    if (down.moved > TAP_MOVE && step > 0) {
      const hits = crossings(web, down.last.x, down.last.y, p.x, p.y);
      const strength = Math.min(1, 0.35 + step / 40);
      hits.forEach(({ id }) => pluck(id, { strength }));
      const now = performance.now();
      if (hits.length && now - lastBuzz.current > 70) {
        lastBuzz.current = now;
        buzz(HAPTIC.tap);
      }
    }
    down.last = p;
  };

  const onPointerUp = (e) => {
    const down = pointer.current;
    pointer.current = null;
    if (!down || down.id !== e.pointerId) return;
    if (down.moved <= TAP_MOVE && performance.now() - down.t0 < TAP_MS) tapAt(local(e));
  };

  // turning the sound on strums the inner ring once, so it is heard right away
  const toggleSound = () => {
    const next = !sound;
    sfx.setSound(next);
    setSoundState(next);
    if (!next) return;
    sfx.resume().then(() => {
      const ring = web.spiralLinks.slice(2 * web.grid.length, 3 * web.grid.length);
      ring.forEach((id, i) => later(() => pluck(id, { strength: 0.5 }), i * 55));
    });
  };

  return (
    <>
      <div
        ref={stageRef}
        className={`touch-web-stage ${spun ? "is-spun" : ""}`}
        aria-hidden="true"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (pointer.current = null)}
      >
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} focusable="false">
          {threads.map((th) => (
            <path
              key={th.id}
              ref={(el) => (paths.current[th.id] = el)}
              className={`touch-web-thread ${th.spiral ? "is-spiral" : ""}`}
              d={th.straight}
              pathLength="1"
              style={{ "--d": `${th.delay}ms` }}
            />
          ))}
        </svg>
        {web.nodes.map((node) => {
          const p = web.points[node.point];
          const Icon = node.skill.icon;
          return (
            <span
              key={node.skill.id}
              ref={(el) => (nodes.current[node.index] = el)}
              className={`touch-web-node ${node.skill.primary ? "is-primary" : ""}`}
              style={{
                left: `${(p.x / SIZE) * 100}%`,
                top: `${(p.y / SIZE) * 100}%`,
                "--d": `${900 + node.index * 28}ms`,
              }}
            >
              <Icon />
            </span>
          );
        })}
        <span ref={labelRef} className="touch-web-label" />
      </div>
      <button
        type="button"
        className={`touch-web-sound ${sound ? "is-on" : ""}`}
        aria-pressed={sound}
        aria-label={labels.soundLabel}
        title={labels.soundLabel}
        onClick={toggleSound}
      >
        {sound ? <FiVolume2 aria-hidden="true" /> : <FiVolumeX aria-hidden="true" />}
      </button>
    </>
  );
};

export default TouchWeb;
