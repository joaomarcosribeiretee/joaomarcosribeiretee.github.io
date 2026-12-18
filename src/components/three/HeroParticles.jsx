import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  NormalBlending,
  ShaderMaterial,
  Vector3,
} from "three";
import { useTheme } from "../../contexts/ThemeContext";
import { LOGO_GRADIENT, LOGO_J, LOGO_M, LOGO_VIEWBOX } from "../../lib/logoPaths";
import SafeBoundary from "./SafeBoundary";

// Hero background: the JM monogram drawn with particles. They fly in and assemble on
// mount, get pushed away by the pointer, burst on a click/tap on empty space, and drift
// apart as the hero scrolls out. Loaded lazily from Home; never on the critical path.

const COUNT = { high: 6000, low: 2400, static: 4000 };
const CAMERA_Z = 10;
const LOGO_ASPECT = LOGO_VIEWBOX.w / LOGO_VIEWBOX.h;
const INTERACTIVE = "a, button, input, textarea, select, label, [role='button']";

// J particles are dimmer than the M so the hero text on top stays readable.
const PALETTE = {
  dark: { j: "#ededef", jAlpha: 0.42, mAlpha: 0.9, opacity: 0.8, blending: AdditiveBlending },
  light: { j: "#14161a", jAlpha: 0.36, mAlpha: 0.95, opacity: 0.9, blending: NormalBlending },
};

const vertexShader = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aAlpha;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uCamZ;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * aSize * uPixelRatio * (uCamZ / -mv.z);
    vColor = aColor;
    vAlpha = aAlpha;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.1, d) * vAlpha * uOpacity;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor, a);
    #include <colorspace_fragment>
  }
`;

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

// Rasterises the monogram and picks `count` points inside it (30% on the outline, so
// the shape reads crisp). Points come back in logo units: height 1, centred on 0.
const sampleLogo = (count) => {
  const { x, y, w, h } = LOGO_VIEWBOX;
  const scale = 0.5;
  const cw = Math.round(w * scale);
  const ch = Math.round(h * scale);
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.setTransform(scale, 0, 0, scale, -x * scale, -y * scale);
  ctx.fillStyle = "#ff0000";
  ctx.fill(new Path2D(LOGO_J));
  ctx.fillStyle = "#00ff00";
  ctx.fill(new Path2D(LOGO_M));
  const { data } = ctx.getImageData(0, 0, cw, ch);

  const filled = (px, py) => px >= 0 && py >= 0 && px < cw && py < ch && data[(py * cw + px) * 4 + 3] > 127;
  const inner = [];
  const edge = [];
  for (let py = 0; py < ch; py++) {
    for (let px = 0; px < cw; px++) {
      if (!filled(px, py)) continue;
      const onEdge = !filled(px - 1, py) || !filled(px + 1, py) || !filled(px, py - 1) || !filled(px, py + 1);
      (onEdge ? edge : inner).push(py * cw + px);
    }
  }

  const { from, to } = LOGO_GRADIENT;
  const gx = to.x - from.x;
  const gy = to.y - from.y;
  const gLen2 = gx * gx + gy * gy;

  const points = new Float32Array(count * 2);
  const isM = new Uint8Array(count);
  const grad = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const pool = (Math.random() < 0.3 && edge.length) || !inner.length ? edge : inner;
    const idx = pool[(Math.random() * pool.length) | 0];
    const px = (idx % cw) + Math.random();
    const py = ((idx / cw) | 0) + Math.random();
    points[i * 2] = (px / cw - 0.5) * LOGO_ASPECT;
    points[i * 2 + 1] = 0.5 - py / ch;
    isM[i] = data[idx * 4 + 1] > data[idx * 4] ? 1 : 0;
    const sx = x + px / scale;
    const sy = y + py / scale;
    grad[i] = Math.min(1, Math.max(0, ((sx - from.x) * gx + (sy - from.y) * gy) / gLen2));
  }
  return { points, isM, grad };
};

const createSim = (count) => {
  const { points, isM, grad } = sampleLogo(count);
  const sim = {
    isM,
    grad,
    target: new Float32Array(count * 3), // logo units
    scatter: new Float32Array(count * 3), // fractions of the half-viewport
    positions: new Float32Array(count * 3), // world units
    vel: new Float32Array(count * 3),
    stiff: new Float32Array(count),
    phase: new Float32Array(count),
    sizes: new Float32Array(count),
    alphas: new Float32Array(count),
    started: false,
  };
  for (let i = 0; i < count; i++) {
    const j = i * 3;
    sim.target[j] = points[i * 2];
    sim.target[j + 1] = points[i * 2 + 1];
    sim.target[j + 2] = (Math.random() - 0.5) * 0.06;
    const angle = Math.random() * Math.PI * 2;
    const r = 0.35 + Math.random() * 0.75;
    sim.scatter[j] = Math.cos(angle) * r;
    sim.scatter[j + 1] = Math.sin(angle) * r;
    sim.scatter[j + 2] = Math.random() - 0.5;
    sim.stiff[i] = 0.018 + Math.random() * 0.03; // varied, so the swarm arrives staggered
    sim.phase[i] = Math.random() * Math.PI * 2;
    sim.sizes[i] = Math.random() < 0.03 ? 1.9 : 0.6 + Math.random() * 0.8;
  }
  return sim;
};

const Particles = ({ tier, theme, heroRef }) => {
  const count = COUNT[tier];
  const isStatic = tier === "static";
  const invalidate = useThree((s) => s.invalidate);
  const groupRef = useRef(null);
  const pointer = useRef({ x: 0, y: 0, active: false, burst: null });
  const scrollOut = useRef(0);
  const palette = useRef(PALETTE[theme]);
  const local = useMemo(() => new Vector3(), []);

  const sim = useMemo(() => createSim(count), [count]);

  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    const position = new BufferAttribute(sim.positions, 3);
    position.setUsage(DynamicDrawUsage);
    g.setAttribute("position", position);
    g.setAttribute("aColor", new BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute("aSize", new BufferAttribute(sim.sizes, 1));
    g.setAttribute("aAlpha", new BufferAttribute(sim.alphas, 1));
    return g;
  }, [sim, count]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uSize: { value: tier === "low" ? 1.9 : 2.4 },
          uPixelRatio: { value: 1 },
          uCamZ: { value: CAMERA_Z },
          uOpacity: { value: 1 },
        },
      }),
    [tier]
  );

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  // Theme: J follows the text colour, M keeps the brand gradient.
  useEffect(() => {
    const p = PALETTE[theme];
    palette.current = p;
    const j = new Color(p.j);
    const from = new Color(LOGO_GRADIENT.from.color);
    const to = new Color(LOGO_GRADIENT.to.color);
    const c = new Color();
    const colors = geometry.getAttribute("aColor");
    for (let i = 0; i < count; i++) {
      if (sim.isM[i]) {
        c.copy(from).lerp(to, sim.grad[i]);
        sim.alphas[i] = p.mAlpha;
      } else {
        c.copy(j);
        sim.alphas[i] = p.jAlpha;
      }
      colors.setXYZ(i, c.r, c.g, c.b);
    }
    colors.needsUpdate = true;
    geometry.getAttribute("aAlpha").needsUpdate = true;
    material.blending = p.blending;
    material.uniforms.uOpacity.value = p.opacity;
    material.needsUpdate = true;
    invalidate();
  }, [theme, geometry, material, sim, count, invalidate]);

  useEffect(() => {
    const hero = heroRef.current;
    if (isStatic || !hero) return undefined;

    const toNdc = (e) => {
      const r = hero.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: 1 - ((e.clientY - r.top) / r.height) * 2 };
    };
    const onMove = (e) => {
      const p = toNdc(e);
      pointer.current.x = p.x;
      pointer.current.y = p.y;
      pointer.current.active = true;
    };
    const onLeave = () => {
      pointer.current.active = false;
    };
    const onDown = (e) => {
      if (e.target.closest(INTERACTIVE)) return;
      pointer.current.burst = toNdc(e);
    };
    const onScroll = () => {
      const r = hero.getBoundingClientRect();
      scrollOut.current = Math.min(1, Math.max(0, -r.top / (r.height * 0.75)));
    };

    onScroll();
    hero.addEventListener("pointermove", onMove);
    hero.addEventListener("pointerleave", onLeave);
    hero.addEventListener("pointerdown", onDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerleave", onLeave);
      hero.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll);
    };
  }, [heroRef, isStatic]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;
    const { width, height } = state.viewport;
    const logoH = Math.min(height * 0.74, (width * 0.9) / LOGO_ASPECT);
    const { target, scatter, positions: pos, vel, stiff, phase } = sim;
    const positionAttr = geometry.getAttribute("position");
    material.uniforms.uPixelRatio.value = state.gl.getPixelRatio();

    // reduced motion: the finished logo, drawn once
    if (isStatic) {
      for (let j = 0; j < count * 3; j++) pos[j] = target[j] * logoH;
      positionAttr.needsUpdate = true;
      return;
    }

    const hx = width * 0.55;
    const hy = height * 0.55;
    const hz = 6;

    // first frame: everyone starts scattered, then springs home
    if (!sim.started) {
      for (let j = 0; j < count * 3; j += 3) {
        pos[j] = scatter[j] * hx * 1.4;
        pos[j + 1] = scatter[j + 1] * hy * 1.4;
        pos[j + 2] = scatter[j + 2] * hz;
      }
      sim.started = true;
    }

    const t = state.clock.elapsedTime;
    const step = Math.min(delta * 60, 3);
    const damp = 0.9 ** step;
    const out = easeInOut(scrollOut.current);
    const keep = 1 - out;
    const ptr = pointer.current;

    // the whole mark leans toward the pointer (idle: a slow sway)
    const tiltY = ptr.active ? ptr.x * 0.3 : Math.sin(t * 0.25) * 0.12;
    const tiltX = ptr.active ? -ptr.y * 0.22 : Math.cos(t * 0.2) * 0.06;
    const ease = 1 - Math.exp(-delta * 2.5);
    group.rotation.y += (tiltY - group.rotation.y) * ease;
    group.rotation.x += (tiltX - group.rotation.x) * ease;

    // pointer and click, moved into the group's (tilted) space
    let mx = Infinity;
    let my = Infinity;
    if (ptr.active) {
      local.set((ptr.x * width) / 2, (ptr.y * height) / 2, 0);
      group.worldToLocal(local);
      mx = local.x;
      my = local.y;
    }
    let bx = 0;
    let by = 0;
    const burst = Boolean(ptr.burst);
    if (burst) {
      local.set((ptr.burst.x * width) / 2, (ptr.burst.y * height) / 2, 0);
      group.worldToLocal(local);
      bx = local.x;
      by = local.y;
      ptr.burst = null;
    }

    const radius = logoH * 0.22;
    const radius2 = radius * radius;
    const push = logoH * 0.022 * step;
    const wobble = logoH * 0.006;
    const burstReach = logoH * 0.4;
    const burstForce = logoH * 0.17;

    for (let i = 0, j = 0; i < count; i++, j += 3) {
      const s = phase[i];
      const homeX = target[j] * logoH * keep + scatter[j] * hx * out + Math.sin(t * 0.7 + s) * wobble;
      const homeY = target[j + 1] * logoH * keep + scatter[j + 1] * hy * out + Math.cos(t * 0.6 + s * 1.3) * wobble;
      const homeZ = target[j + 2] * logoH * keep + scatter[j + 2] * hz * out;

      const k = stiff[i] * step;
      vel[j] += (homeX - pos[j]) * k;
      vel[j + 1] += (homeY - pos[j + 1]) * k;
      vel[j + 2] += (homeZ - pos[j + 2]) * k;

      const dx = pos[j] - mx;
      const dy = pos[j + 1] - my;
      const d2 = dx * dx + dy * dy;
      if (d2 < radius2) {
        const d = Math.sqrt(d2) || 1e-4;
        const f = 1 - d / radius;
        const force = f * f * push;
        vel[j] += (dx / d) * force;
        vel[j + 1] += (dy / d) * force;
        vel[j + 2] += (s > Math.PI ? force : -force) * 0.5;
      }

      if (burst) {
        const ex = pos[j] - bx;
        const ey = pos[j + 1] - by;
        const ed = Math.sqrt(ex * ex + ey * ey) || 1e-4;
        const force = Math.exp(-ed / burstReach) * burstForce;
        vel[j] += (ex / ed) * force;
        vel[j + 1] += (ey / ed) * force;
        vel[j + 2] += (Math.random() - 0.5) * force * 1.5;
      }

      vel[j] *= damp;
      vel[j + 1] *= damp;
      vel[j + 2] *= damp;
      pos[j] += vel[j] * step;
      pos[j + 1] += vel[j + 1] * step;
      pos[j + 2] += vel[j + 2] * step;
    }

    positionAttr.needsUpdate = true;
    material.uniforms.uOpacity.value = palette.current.opacity * (1 - out * 0.7);
  });

  return (
    <group ref={groupRef}>
      <points geometry={geometry} material={material} frustumCulled={false} />
    </group>
  );
};

// Phones and slower machines ("low") draw at 30 fps: half the work for the same look.
const LOW_FPS = 30;
const Throttle = ({ fps }) => {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let frame = 0;
    let last = 0;
    const tick = (now) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 1000 / fps - 2) return;
      last = now;
      invalidate();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [fps, invalidate]);
  return null;
};

const HeroParticles = ({ tier, heroRef }) => {
  const { theme } = useTheme();
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);

  // stop rendering while the hero is off screen
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return undefined;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(hero);
    return () => observer.disconnect();
  }, [heroRef]);

  const low = tier === "low";
  const frameloop = tier === "static" || low ? "demand" : visible ? "always" : "never";

  return (
    <SafeBoundary>
      <div className={`home-particles ${ready ? "is-ready" : ""}`}>
        <Canvas
          frameloop={frameloop}
          dpr={tier === "high" ? [1, 2] : [1, 1.25]}
          camera={{ position: [0, 0, CAMERA_Z], fov: 35, near: 0.1, far: 60 }}
          gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
          style={{ pointerEvents: "none" }}
          fallback={null}
          onCreated={() => setReady(true)}
        >
          <Particles tier={tier} theme={theme} heroRef={heroRef} />
          {low && visible && <Throttle fps={LOW_FPS} />}
        </Canvas>
      </div>
    </SafeBoundary>
  );
};

export default HeroParticles;
