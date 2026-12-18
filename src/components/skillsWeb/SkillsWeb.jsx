import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FiRefreshCw, FiVolume2, FiVolumeX } from "react-icons/fi";
import { useTheme } from "../../contexts/ThemeContext";
import { SKILL_CATEGORIES } from "../../data/skills";
import { track } from "../../game/store";
import { createScene } from "./scene";
import * as sfx from "./audio";
import { KEYS, OCTAVE_KEYS, OCTAVES, SONGS, songEvents, songLength } from "./music";

// Skills section toy: a playable spider web with the main technologies caught in it.
// The drawing, physics and sound live in scene.js / geometry.js / audio.js; this
// component mounts the canvas, feeds it icons and theme, and keeps the few controls
// inside the web: sound, re-spin, and the era chips (each plays its song on the web's
// strings and sets the web-shooter voice). Keys A..K play notes on the spokes.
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
  const octave = useRef(OCTAVES.start);

  const [sound, setSoundState] = useState(sfx.soundOn);
  const [era, setEra] = useState(readEra);
  const eraRef = useRef(era);
  eraRef.current = era;
  const [playing, setPlaying] = useState(null);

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
      onPlay: () => track("note"),
    });
    return () => {
      clearInterval(player.current.timer);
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
  }, []);

  const toggleSound = () => {
    const next = !sound;
    sfx.setSound(next);
    setSoundState(next);
    if (next) sfx.chime({ freq: 1318.5, velocity: 0.35 });
    else stopSong();
  };

  // scheduled ahead on the audio clock
  const playEvents = useCallback((events, id, offset) => {
    clearInterval(player.current.timer);
    if (!events?.length) return;
    const run = { timer: 0, idx: 0 };
    player.current = run;
    setPlaying(id);
    const start = () => {
      if (player.current !== run) return; // stopped or replaced while the audio woke up
      const useAudio = sfx.clock() !== null;
      const clock = useAudio ? sfx.clock : () => performance.now() / 1000;
      const t0 = clock() + offset;
      const end = t0 + songLength(events);
      const pump = () => {
        const t = clock();
        while (run.idx < events.length && t0 + events[run.idx].t < t + 0.15) {
          const e = events[run.idx++];
          const at = t0 + e.t;
          if (at < t - 0.25) continue; // fell behind (background tab): skip rather than burst
          scene.current?.note(e.m, {
            velocity: e.velocity,
            lead: e.lead,
            when: useAudio ? at : 0,
            delay: Math.max(0, (at - t) * 1000),
          });
        }
        if (run.idx >= events.length && t > end) {
          clearInterval(run.timer);
          if (player.current === run) {
            player.current = { timer: 0 };
            setPlaying(null);
            track("song", id); // heard to the end
          }
        }
      };
      pump();
      run.timer = setInterval(pump, 40);
    };
    sfx.resume().then(start, start);
  }, []);

  // an era chip: fire that era's web-shooter, then play its song (or stop it)
  const pickEra = (id) => {
    if (playing === id) return stopSong();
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

  // ---------- computer keyboard ----------

  const playKey = (idx) => {
    enableSound(false);
    const m = 12 * (octave.current + 1) + idx;
    const name = `${labels.notes[idx % 12]}${Math.floor(m / 12) - 1}`;
    scene.current?.note(m, { velocity: 0.8, lead: true, label: name });
    track("note");
  };

  // keys play while the pointer is over the toy or focus is inside it
  const handlers = useRef(null);
  handlers.current = { playKey };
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
        octave.current = Math.min(OCTAVES.max, Math.max(OCTAVES.min, octave.current + OCTAVE_KEYS[k]));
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

          <div className="skills-player">
            {/* the label and the sound/reset buttons share a row, so the deck holds the years only */}
            <div className="skills-player-head">
              <p className="skills-player-label" aria-hidden="true">
                <span className={`skills-live ${playing ? "is-on" : ""}`} />
                {labels.tracks}
              </p>
              <div className="skills-player-tools">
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
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`skills-track ${era === id ? "is-active" : ""} ${on ? "is-playing" : ""}`}
                      onClick={() => pickEra(id)}
                      aria-pressed={on}
                      aria-label={fill(on ? labels.stopEra : labels.playEra, id)}
                      title={fill(on ? labels.stopEra : labels.playEra, id)}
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
          </div>

          <div className="skills-hint" aria-hidden="true">
            <p>{labels.gesture}</p>
            <p className="skills-keys">
              <kbd>A</kbd>–<kbd>K</kbd> {labels.keys}
              <span className="skills-keys-dot">·</span>
              <kbd>Z</kbd> <kbd>X</kbd> {labels.octave}
            </p>
          </div>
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
