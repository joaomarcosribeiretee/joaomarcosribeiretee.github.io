// Web sounds, synthesised with Web Audio (no files): plucked silk (Karplus-Strong
// strings: strums use a pentatonic scale so they always sound musical, the keyboard and
// songs play any note), three web-shooter "thwips", an impact, glassy chimes, all
// through a generated reverb.
//
// Nothing plays until the visitor opts in: the preference starts unset, turns on the
// first time they grab the web or press the sound button, and is remembered.

const PREF_KEY = "portfolio-web-sound";
const MAX_VOICES = 64;
const BASE_NOTE = 60; // C4..B4 are synthesised; other octaves resample them (higher = shorter, like real strings)
const STRING_SECONDS = 3;

// A minor pentatonic, A2 to A5
export const SCALE = [110, 130.81, 146.83, 164.81, 196, 220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880];

export const mtof = (m) => 440 * 2 ** ((m - 69) / 12);

let ctx = null;
let dry = null;
let wet = null;
let voices = 0;
const strings = new Map(); // pitch class -> AudioBuffer
const ringing = new Map(); // MIDI note -> { src, gain } of its latest pluck
let noise = null;

const readPref = () => {
  try {
    return localStorage.getItem(PREF_KEY); // "on" | "off" | null
  } catch {
    return null;
  }
};

let pref = readPref();

export const soundPref = () => pref;
export const soundOn = () => pref === "on";

export const setSound = (on) => {
  pref = on ? "on" : "off";
  try {
    localStorage.setItem(PREF_KEY, pref);
  } catch {
    // not remembered, still works this visit
  }
  if (on) unlock();
};

const impulse = (seconds) => {
  const rate = ctx.sampleRate;
  const len = Math.floor(rate * seconds);
  const buf = ctx.createBuffer(2, len, rate);
  for (let c = 0; c < 2; c++) {
    const data = buf.getChannelData(c);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  }
  return buf;
};

// Create/resume the context. Call from a user gesture (or after one happened).
export const unlock = () => {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp);
    comp.connect(ctx.destination);
    dry = ctx.createGain();
    dry.gain.value = 0.8;
    dry.connect(master);
    const verb = ctx.createConvolver();
    verb.buffer = impulse(2.6);
    wet = ctx.createGain();
    wet.gain.value = 0.38;
    wet.connect(verb);
    verb.connect(master);
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
};

// unlock() and wait until the context is actually running (songs schedule against its clock)
export const resume = async () => {
  const c = unlock();
  if (c && c.state !== "running") await c.resume();
};

// Audio clock in seconds, or null while there is no running context.
export const clock = () => (ctx && ctx.state === "running" ? ctx.currentTime : null);

// Ready to play right now? (on, and the browser allows audio)
const ready = () => {
  if (!soundOn()) return false;
  if (!ctx && navigator.userActivation?.hasBeenActive) unlock();
  return Boolean(ctx && ctx.state === "running" && voices < MAX_VOICES);
};

const output = (pan) => {
  const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
  if (panner.pan) panner.pan.value = Math.max(-1, Math.min(1, pan));
  panner.connect(dry);
  panner.connect(wet);
  return panner;
};

const track = (node, seconds, when = ctx.currentTime) => {
  voices++;
  node.onended = () => {
    voices--;
  };
  node.start(when);
  node.stop(when + seconds);
};

const noiseBuffer = () => {
  if (!noise) {
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noise;
};

const envelope = (t, peak, attack, length) => {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  return g;
};

// filtered noise whose filter follows path [[seconds, hz], ...]
const hiss = (out, t, { type = "bandpass", q = 3, path, peak, attack = 0.005, length }) => {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer();
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(path[0][1], t);
  path.slice(1).forEach(([dt, hz]) => f.frequency.exponentialRampToValueAtTime(hz, t + dt));
  const g = envelope(t, peak, attack, length);
  src.connect(f);
  f.connect(g);
  g.connect(out);
  track(src, length + 0.02, t);
};

// an oscillator whose pitch follows path [[seconds, hz], ...]
const tone = (out, t, { type = "sine", path, peak, attack = 0.003, length }) => {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(path[0][1], t);
  path.slice(1).forEach(([dt, hz]) => osc.frequency.exponentialRampToValueAtTime(hz, t + dt));
  const g = envelope(t, peak, attack, length);
  osc.connect(g);
  g.connect(out);
  track(osc, length + 0.02, t);
};

// Karplus-Strong: a burst of softened noise looping through a damped delay line
const stringBuffer = (pc) => {
  if (strings.has(pc)) return strings.get(pc);
  const freq = mtof(BASE_NOTE + pc);
  const rate = ctx.sampleRate;
  const period = Math.max(2, Math.round(rate / freq));
  const len = Math.floor(rate * STRING_SECONDS);
  const buf = ctx.createBuffer(1, len, rate);
  const out = buf.getChannelData(0);
  const ring = new Float32Array(period);
  for (let i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < period; i++) ring[i] = (ring[i] + ring[(i + 1) % period]) / 2; // silkier attack
  }
  const decay = 0.9965 + Math.min(0.0025, freq / 400000);
  let idx = 0;
  for (let i = 0; i < len; i++) {
    const next = (idx + 1) % period;
    const v = ring[idx];
    out[i] = v;
    ring[idx] = decay * 0.5 * (v + ring[next]);
    idx = next;
  }
  strings.set(pc, buf);
  return buf;
};

// a plucked string; `when` (audio clock seconds) schedules it ahead for songs
export const pluck = ({ freq, velocity = 0.6, pan = 0, when = 0 }) => {
  if (!ready()) return;
  const m = Math.round(69 + 12 * Math.log2(freq / 440));
  const pc = ((m % 12) + 12) % 12;
  const rate = freq / mtof(BASE_NOTE + pc);
  const t = Math.max(ctx.currentTime, when);
  const life = Math.min(2.6, STRING_SECONDS / rate);
  const src = ctx.createBufferSource();
  src.buffer = stringBuffer(pc);
  src.playbackRate.value = rate;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.32 * Math.min(1, velocity), t);
  gain.gain.setTargetAtTime(0.0001, t + life - 0.3, 0.08); // no click where the buffer ends
  src.connect(gain);
  gain.connect(output(pan));
  // plucking a string again damps its previous ring (fast passages stay clear and cheap)
  const prev = ringing.get(m);
  if (prev) {
    prev.gain.gain.cancelScheduledValues(t);
    prev.gain.gain.setTargetAtTime(0.0001, t, 0.015);
    try {
      prev.src.stop(t + 0.1);
    } catch {
      // already stopped
    }
  }
  ringing.set(m, { src, gain });
  track(src, life, t);
};

// the soft "thwip" of grabbing a thread
export const thwip = ({ velocity = 0.7, pan = 0, pitch = 1 } = {}) => {
  if (!ready()) return;
  hiss(output(pan), ctx.currentTime, {
    q: 4,
    path: [
      [0, 4200 * pitch],
      [0.16, 650 * pitch],
    ],
    peak: 0.5 * velocity,
    attack: 0.008,
    length: 0.22,
  });
};

// Three web-shooter voices, synthesised here in the spirit of each film era (no
// recorded film audio). Tweak the numbers below to taste.
const SHOTS = {
  // 2002, organic: a soft "th" puff, then an airy "wip" whose pitch flicks up and
  // falls, over a small fleshy thump
  organic: (out, t, v) => {
    hiss(out, t, { type: "lowpass", q: 0.7, path: [[0, 1200]], peak: 0.35 * v, attack: 0.003, length: 0.02 });
    hiss(out, t + 0.01, {
      q: 2.5,
      path: [
        [0, 1800],
        [0.025, 3600],
        [0.17, 700],
      ],
      peak: 0.65 * v,
      attack: 0.008,
      length: 0.2,
    });
    tone(out, t, { path: [[0, 240], [0.08, 110]], peak: 0.18 * v, attack: 0.004, length: 0.09 });
  },
  // 2012, mechanical: a double trigger click and a metal ping, then a pneumatic jet
  // with a falling whistle ("tsew")
  mechanical: (out, t, v) => {
    hiss(out, t, { type: "highpass", q: 0.7, path: [[0, 4000]], peak: 0.45 * v, attack: 0.001, length: 0.006 });
    hiss(out, t + 0.014, { type: "highpass", q: 0.7, path: [[0, 4500]], peak: 0.35 * v, attack: 0.001, length: 0.006 });
    tone(out, t, { type: "triangle", path: [[0, 3150], [0.06, 3050]], peak: 0.05 * v, length: 0.07 });
    tone(out, t, { type: "triangle", path: [[0, 4720], [0.05, 4600]], peak: 0.03 * v, length: 0.05 });
    hiss(out, t + 0.022, {
      q: 5,
      path: [
        [0, 1400],
        [0.02, 6000],
        [0.15, 1100],
      ],
      peak: 0.65 * v,
      attack: 0.003,
      length: 0.17,
    });
    tone(out, t + 0.022, { path: [[0, 2600], [0.12, 1500]], peak: 0.06 * v, attack: 0.004, length: 0.13 });
  },
  // 2021, nano-tech: a digital blip, an electronic chirp and a bright zip
  nano: (out, t, v) => {
    tone(out, t, { type: "square", path: [[0, 1900]], peak: 0.03 * v, attack: 0.001, length: 0.025 });
    tone(out, t + 0.01, { path: [[0, 3400], [0.12, 620]], peak: 0.17 * v, attack: 0.003, length: 0.14 });
    tone(out, t + 0.01, { type: "triangle", path: [[0, 5200], [0.08, 3000]], peak: 0.025 * v, attack: 0.002, length: 0.09 });
    hiss(out, t + 0.01, { q: 7, path: [[0, 7000], [0.1, 1600]], peak: 0.45 * v, attack: 0.002, length: 0.12 });
  },
};

export const webShot = ({ style = "mechanical", velocity = 0.8, pan = 0 } = {}) => {
  if (!ready()) return;
  (SHOTS[style] || SHOTS.mechanical)(output(pan), ctx.currentTime, Math.min(1, velocity));
};

// the web landing: a soft thud and a splash
export const webImpact = ({ velocity = 0.7, pan = 0 } = {}) => {
  if (!ready()) return;
  const t = ctx.currentTime;
  const out = output(pan);
  tone(out, t, { path: [[0, 160], [0.09, 55]], peak: 0.35 * velocity, attack: 0.002, length: 0.12 });
  hiss(out, t, { type: "lowpass", q: 0.8, path: [[0, 1800], [0.06, 500]], peak: 0.3 * velocity, attack: 0.002, length: 0.08 });
};

// reeling in on a line: a rising zip
export const zip = ({ velocity = 0.5, pan = 0 } = {}) => {
  if (!ready()) return;
  hiss(output(pan), ctx.currentTime, { q: 5, path: [[0, 500], [0.22, 3200]], peak: 0.3 * velocity, attack: 0.03, length: 0.26 });
};

// glassy bell: a sine plus an inharmonic partial
export const chime = ({ freq = 1320, velocity = 0.4, pan = 0 } = {}) => {
  if (!ready()) return;
  const t = ctx.currentTime;
  const out = output(pan);
  [
    [1, 1],
    [2.76, 0.35],
  ].forEach(([ratio, level]) => {
    tone(out, t, { path: [[0, freq * ratio]], peak: 0.12 * velocity * level, attack: 0.01, length: 1.4 });
  });
};

// thread length -> a note: short threads ring high, long ones low
export const noteForLength = (len, min, max) => {
  const f = Math.min(1, Math.max(0, (len - min) / (max - min || 1)));
  return SCALE[Math.round((1 - f) * (SCALE.length - 1))];
};
