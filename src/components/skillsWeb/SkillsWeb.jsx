import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FiPause, FiPlay, FiRefreshCw, FiVolume2, FiVolumeX } from "react-icons/fi";
import { useTheme } from "../../contexts/ThemeContext";
import { SKILL_CATEGORIES } from "../../data/skills";
import { track } from "../../game/store";
import { createScene } from "./scene";
import * as sfx from "./audio";
import { KEYS, OCTAVE_KEYS, OCTAVES, SONGS, songEvents, songLength } from "./music";
import { HAPTIC, buzz } from "../../lib/haptics";

// Skills section toy: a playable spider web with the main technologies caught in it.
// The drawing, physics and sound live in scene.js / geometry.js / audio.js; this
// component mounts the canvas, feeds it icons and theme, and keeps the few controls
// inside the web: sound, re-spin, pause, the era chips (each plays its song on the web's
// strings and sets the web-shooter voice) and a small piano. Keys A..K (or the piano)
// play notes on the spokes; Z/X (or the stepper) change the octave.
// Decorative: the skills grid below stays the accessible source.

const PICK = [
  "openai", "langchain", "claude-api", "langgraph", "mcp",
  "playwright", "cypress", "postman",
  "react", "nextjs", "typescript", "tailwind", "electron",
  "nodejs", "python", "fastapi", "postgresql", "supabase", "prisma",
  "docker", "git", "figma",
];

// primaries first: they take the inner ring
const SKILLS = (() => {
  const all = SKILL_CATEGORIES.flatMap((c) => c.skills);
  const list = PICK.map((id) => all.find((s) => s.id === id)).filter(Boolean);
  return [...list.filter((s) => s.primary), ...list.filter((s) => !s.primary)];
})();

const ICON_COLORS = {
  dark: { icon: "#ededef", primary: "#00bfff" },
  light: { icon: "#14161a", primary: "#00739a" },
};

const ERA_KEY = "portfolio-web-era";
const LATEST = SONGS[SONGS.length - 1].id;

const readEra = () => {
  try {
    const saved = localStorage.getItem(ERA_KEY);
    return SONGS.some((s) => s.id === saved) ? saved : LATEST;
  } catch {
    return LATEST;
  }
};

const shooterOf = (era) => SONGS.find((s) => s.id === era)?.shooter ?? "mechanical";

const svgUrl = (markup) => {
  const svg = markup.includes("xmlns=") ? markup : markup.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const fill = (text, name) => text.replace("{name}", name);

// the piano: 13 keys from C to the next C, in KEYS order (semitones above C)
const WHITE = [0, 2, 4, 5, 7, 9, 11, 12];
const BLACK = [1, 3, 6, 8, 10];
// a black key sits on the line after white key n
const BLACK_AT = { 1: 1, 3: 2, 6: 4, 8: 5, 10: 6 };
const LIT_MS = 220;
const OCTAVE_RANGE = Array.from({ length: OCTAVES.max - OCTAVES.min + 1 }, (_, i) => OCTAVES.min + i);

// Click a key, or drag across them for a glissando. The keys light up (class toggles,
// not state: songs play many notes a second) whenever the web sounds a note.
const Piano = ({ keysRef, octave, notes, label, onKey }) => {
  const held = useRef(false);
  useEffect(() => {
    const up = () => {
      held.current = false;
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  const key = (idx, black) => (
    <button
      key={idx}
      type="button"
      tabIndex={-1}
      ref={(el) => {
        keysRef.current[idx] = el;
      }}
      className={`skills-key ${black ? "is-black" : "is-white"}`}
      style={black ? { "--at": BLACK_AT[idx] } : undefined}
      aria-label={`${notes[idx % 12]}${octave + Math.floor(idx / 12)}`}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        held.current = true;
        // touch captures the pointer to the first key; let go so a slide plays the others
        if (e.pointerType !== "mouse") e.currentTarget.releasePointerCapture?.(e.pointerId);
        if (e.pointerType === "touch") buzz(HAPTIC.tap);
        onKey(idx);
      }}
      onPointerEnter={(e) => {
        if (!held.current || !(e.buttons & 1 || e.pointerType === "touch")) return;
        if (e.pointerType === "touch") buzz(HAPTIC.tap);
        onKey(idx);
      }}
    >
      <span className="skills-key-cap" aria-hidden="true">
        {KEYS[idx].toUpperCase()}
      </span>
    </button>
  );

  return (
    <div className="skills-piano" role="group" aria-label={label}>
      <div className="skills-piano-keys">
        {WHITE.map((i) => key(i, false))}
        {BLACK.map((i) => key(i, true))}
      </div>
    </div>
  );
};

// Where the web sits: the open space right of the text column, up to the container's
// right edge; its threads still run out to the panel edges. Also tells the CSS where the
// text column ends (--copy-edge), so the threads can fade behind it.
const frameBeside = (wrap, copy, box) => (w, h) => {
  const wr = wrap.getBoundingClientRect();
  const left = copy ? copy.getBoundingClientRect().right - wr.left + 40 : 0;
  const boxR = box?.getBoundingClientRect();
  const right = boxR ? boxR.right - wr.left - parseFloat(getComputedStyle(box).paddingRight || 0) : w;
  wrap.style.setProperty("--copy-edge", `${Math.round(left)}px`);
  const span = Math.max(320, right - left);
  const b = h / 2 - 64;
  const a = Math.min(span / 2, b * 1.5);
  return { cx: left + span / 2, cy: h / 2, a, b };
};

/**
 * children: the section heading, shown at the top of the text column.
 */
const SkillsWeb = ({ labels, children }) => {
  const { theme } = useTheme();
  const palette = ICON_COLORS[theme];
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const labelsRef = useRef(labels);
  labelsRef.current = labels;
  const wrapRef = useRef(null);
  const boxRef = useRef(null);
  const copyRef = useRef(null);
  const canvasRef = useRef(null);
  const iconsRef = useRef(null);
  const images = useRef([]);
  const scene = useRef(null);
  const armed = useRef({ hover: false, focus: false });
  const player = useRef({ timer: 0 });
  const keyEls = useRef([]);
  const keyTimers = useRef([]);

  // shown in the stepper, read by the key handlers (a ref, so they never go stale)
  const [octave, setOctaveState] = useState(OCTAVES.start);
  const octaveRef = useRef(octave);

  const [sound, setSoundState] = useState(sfx.soundOn);
  const [era, setEra] = useState(readEra);
  const eraRef = useRef(era);
  eraRef.current = era;
  const [playing, setPlaying] = useState(null);
  const [paused, setPaused] = useState(false);

  const songs = useMemo(() => Object.fromEntries(SONGS.map((s) => [s.id, songEvents(s)])), []);

  // icons in the theme's colours, read from the hidden row rendered below
  useEffect(() => {
    const nodes = iconsRef.current?.children ?? [];
    images.current = SKILLS.map((_, i) => {
      const img = new Image();
      img.onload = () => scene.current?.redraw();
      img.src = svgUrl(nodes[i]?.outerHTML ?? "<svg/>");
      return img;
    });
    scene.current?.redraw();
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    scene.current = createScene({
      wrap: wrapRef.current,
      canvas,
      skills: SKILLS,
      getTheme: () => themeRef.current,
      getImages: () => images.current,
      getShooter: () => shooterOf(eraRef.current),
      getShotText: () => labelsRef.current.shot,
      getFrame: frameBeside(wrapRef.current, copyRef.current, boxRef.current),
      reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      onSoundAuto: setSoundState,
      onNote: (m, lead) => lightRef.current(m, lead),
      onPlay: () => track("note"),
    });
    const timers = keyTimers.current;
    return () => {
      clearInterval(player.current.timer);
      timers.forEach(clearTimeout);
      scene.current?.destroy();
      scene.current = null;
      canvas.style.cursor = "";
    };
  }, []);

  // sound for music: on if never chosen; `force` also overrides an explicit "off"
  const enableSound = (force) => {
    if (sfx.soundOn()) {
      sfx.unlock();
      return;
    }
    if (force || sfx.soundPref() === null) {
      sfx.setSound(true);
      setSoundState(true);
    }
  };

  // ---------- songs ----------

  const stopSong = useCallback(() => {
    clearInterval(player.current.timer);
    player.current = { timer: 0 };
    setPlaying(null);
    setPaused(false);
  }, []);

  const toggleSound = () => {
    const next = !sound;
    sfx.setSound(next);
    setSoundState(next);
    if (next) sfx.chime({ freq: 1318.5, velocity: 0.35 });
    else stopSong();
  };

  // Notes are scheduled a little ahead on the audio clock. run.t0 is when the song
  // started; a resume moves it so the song picks up where it was paused.
  const pump = useCallback((run) => {
    const tick = () => {
      const { events } = run;
      const t = run.clock();
      while (run.idx < events.length && run.t0 + events[run.idx].t < t + 0.15) {
        const e = events[run.idx++];
        const at = run.t0 + e.t;
        if (at < t - 0.25) continue; // fell behind (background tab): skip rather than burst
        scene.current?.note(e.m, {
          velocity: e.velocity,
          lead: e.lead,
          when: run.useAudio ? at : 0,
          delay: Math.max(0, (at - t) * 1000),
        });
      }
      if (run.idx >= events.length && t > run.t0 + run.length) {
        clearInterval(run.timer);
        if (player.current === run) {
          player.current = { timer: 0 };
          setPlaying(null);
          track("song", run.id); // heard to the end
        }
      }
    };
    clearInterval(run.timer);
    tick();
    run.timer = setInterval(tick, 40);
  }, []);

  const playEvents = useCallback(
    (events, id, offset) => {
      clearInterval(player.current.timer);
      setPaused(false);
      if (!events?.length) return;
      const run = { timer: 0, idx: 0, id, events, length: songLength(events), clock: null, t0: 0, at: 0 };
      player.current = run;
      setPlaying(id);
      const start = () => {
        if (player.current !== run) return; // stopped or replaced while the audio woke up
        run.useAudio = sfx.clock() !== null;
        run.clock = run.useAudio ? sfx.clock : () => performance.now() / 1000;
        run.t0 = run.clock() + offset;
        pump(run);
      };
      sfx.resume().then(start, start);
    },
    [pump]
  );

  const pauseSong = () => {
    const run = player.current;
    if (!run.clock) return; // not started yet
    clearInterval(run.timer);
    run.at = run.clock() - run.t0;
    setPaused(true);
  };

  const resumeSong = () => {
    const run = player.current;
    if (!run.clock) return;
    enableSound(true);
    setPaused(false);
    const go = () => {
      if (player.current !== run) return;
      run.t0 = run.clock() - run.at;
      pump(run);
    };
    sfx.resume().then(go, go);
  };

  // an era chip: fire that era's web-shooter, then play its song (or stop / resume it)
  const pickEra = (id) => {
    if (playing === id) return paused ? resumeSong() : stopSong();
    setEra(id);
    try {
      localStorage.setItem(ERA_KEY, id);
    } catch {
      // not remembered
    }
    enableSound(true);
    sfx.webShot({ style: shooterOf(id), velocity: 0.8 });
    return playEvents(songs[id], id, 0.35);
  };

  // ---------- piano + computer keyboard ----------

  // light the key a note belongs to: the exact key when it's in the shown octave,
  // otherwise its note name (songs span several octaves)
  const light = (m, lead) => {
    const rel = m - 12 * (octaveRef.current + 1);
    const idx = rel >= 0 && rel <= 12 ? rel : ((m % 12) + 12) % 12;
    const el = keyEls.current[idx];
    if (!el) return;
    clearTimeout(keyTimers.current[idx]);
    el.classList.toggle("is-accomp", !lead);
    el.classList.add("is-lit");
    keyTimers.current[idx] = setTimeout(() => el.classList.remove("is-lit"), LIT_MS);
  };
  const lightRef = useRef(light);
  lightRef.current = light;

  const playKey = (idx) => {
    enableSound(false);
    const m = 12 * (octaveRef.current + 1) + idx;
    const name = `${labels.notes[idx % 12]}${Math.floor(m / 12) - 1}`;
    scene.current?.note(m, { velocity: 0.8, lead: true, label: name });
    track("note");
  };

  const shiftOctave = (step) => {
    const next = Math.min(OCTAVES.max, Math.max(OCTAVES.min, octaveRef.current + step));
    if (next === octaveRef.current) return;
    octaveRef.current = next;
    setOctaveState(next);
  };

  // keys play while the pointer is over the toy or focus is inside it
  const handlers = useRef(null);
  handlers.current = { playKey, shiftOctave };
  useEffect(() => {
    const onKey = (e) => {
      const { hover, focus } = armed.current;
      if ((!hover && !focus) || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target;
      if (target?.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName)) return;
      const k = e.key.toLowerCase();
      const idx = KEYS.indexOf(k);
      if (idx >= 0) {
        e.preventDefault();
        handlers.current.playKey(idx);
      } else if (OCTAVE_KEYS[k]) {
        e.preventDefault();
        handlers.current.shiftOctave(OCTAVE_KEYS[k]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      className="skills-playground"
      ref={wrapRef}
      onPointerEnter={() => {
        armed.current.hover = true;
      }}
      onPointerLeave={() => {
        armed.current.hover = false;
      }}
      onFocus={() => {
        armed.current.focus = true;
      }}
      onBlur={(e) => {
        if (!wrapRef.current?.contains(e.relatedTarget)) armed.current.focus = false;
      }}
    >
      <canvas ref={canvasRef} className="skills-web-canvas" aria-hidden="true" />

      <div className="skills-overlay container" ref={boxRef}>
        <div className="skills-copy" ref={copyRef}>
          {children}

          <div className={`skills-player ${paused ? "is-paused" : ""}`}>
            {/* the label and the sound/reset buttons share a row, so the deck holds the years only */}
            <div className="skills-player-head">
              <p className="skills-player-label" aria-hidden="true">
                <span className={`skills-live ${playing && !paused ? "is-on" : ""}`} />
                {labels.tracks}
              </p>
              <div className="skills-player-tools">
                <button
                  type="button"
                  className={`skills-icon-btn ${paused ? "is-on" : ""}`}
                  onClick={paused ? resumeSong : pauseSong}
                  disabled={!playing}
                  aria-label={paused ? labels.resume : labels.pause}
                  title={paused ? labels.resume : labels.pause}
                >
                  {paused ? <FiPlay aria-hidden="true" /> : <FiPause aria-hidden="true" />}
                </button>
                <button
                  type="button"
                  className={`skills-icon-btn ${sound ? "is-on" : ""}`}
                  onClick={toggleSound}
                  aria-pressed={sound}
                  aria-label={labels.soundLabel}
                  title={labels.soundLabel}
                >
                  {sound ? <FiVolume2 aria-hidden="true" /> : <FiVolumeX aria-hidden="true" />}
                </button>
                <button
                  type="button"
                  className="skills-icon-btn"
                  onClick={() => scene.current?.respin()}
                  aria-label={labels.reset}
                  title={labels.reset}
                >
                  <FiRefreshCw aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="skills-deck">
              <div className="skills-tracks" role="group" aria-label={labels.erasLabel}>
                {SONGS.map(({ id }) => {
                  const on = playing === id;
                  const text = fill(on ? (paused ? labels.resumeEra : labels.stopEra) : labels.playEra, id);
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`skills-track ${era === id ? "is-active" : ""} ${on ? "is-playing" : ""}`}
                      onClick={() => pickEra(id)}
                      aria-pressed={on}
                      aria-label={text}
                      title={text}
                    >
                      <span className="era-eq" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                      </span>
                      {id}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="skills-progress" aria-hidden="true">
              {playing && (
                <span key={playing} style={{ "--dur": `${(songLength(songs[playing]) + 0.35).toFixed(2)}s` }} />
              )}
            </div>

            <div className="skills-keyboard">
              <div className="skills-octave">
                <p className="skills-player-label" aria-hidden="true">
                  {labels.octaveLabel}
                </p>
                <span className="skills-octave-pips" aria-hidden="true">
                  {OCTAVE_RANGE.map((n) => (
                    <i key={n} className={n === octave ? "is-on" : ""} />
                  ))}
                </span>
                <div className="skills-octave-step">
                  <button
                    type="button"
                    className="skills-octave-btn"
                    onClick={() => shiftOctave(-1)}
                    disabled={octave <= OCTAVES.min}
                    aria-label={labels.octaveDown}
                    title={labels.octaveDown}
                  >
                    <kbd aria-hidden="true">Z</kbd>
                  </button>
                  <output className="skills-octave-num" aria-live="polite" aria-label={fill(labels.octaveNow, octave)}>
                    <span key={octave}>{octave}</span>
                  </output>
                  <button
                    type="button"
                    className="skills-octave-btn"
                    onClick={() => shiftOctave(1)}
                    disabled={octave >= OCTAVES.max}
                    aria-label={labels.octaveUp}
                    title={labels.octaveUp}
                  >
                    <kbd aria-hidden="true">X</kbd>
                  </button>
                </div>
              </div>
              <Piano keysRef={keyEls} octave={octave} notes={labels.notes} label={labels.piano} onKey={playKey} />
            </div>
          </div>

          <p className="skills-hint" aria-hidden="true">
            {labels.gesture}
          </p>
        </div>
      </div>

      <div hidden ref={iconsRef}>
        {SKILLS.map(({ id, icon: Icon, primary }) => (
          <Icon key={id} size={96} color={primary ? palette.primary : palette.icon} />
        ))}
      </div>
    </div>
  );
};

export default SkillsWeb;
