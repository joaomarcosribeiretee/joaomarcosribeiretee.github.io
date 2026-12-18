import React, { Suspense, useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, useInView } from "framer-motion";
import { FaSpotify } from "react-icons/fa";
import { FiArrowUpRight, FiMapPin } from "react-icons/fi";
import { TbBallFootball, TbBarbell, TbDeviceGamepad2, TbMoon, TbMovie, TbRocket, TbSun } from "react-icons/tb";
import SectionHeader from "../components/SectionHeader";
import Reveal from "../components/Reveal";
import { useLanguage, useT } from "../contexts/LanguageContext";
import { CHARACTERS } from "../data/characters";
import { projects } from "../data/projects";
import { SKILL_CATEGORIES } from "../data/skills";
import { effectComponent, effectDuration, hasEffect, preloadEffect } from "../components/effects";
import { DUR, EASE_OUT } from "../lib/motion";
import "../styles/About.css";

// The section is a bento grid: bio, photo, numbers, local time, characters, hobbies and
// Spotify, each in its own tile.

const publicPath = (path) => `${process.env.PUBLIC_URL}${path}`;

const SPOTIFY_URL = "https://open.spotify.com/user/22lseke5ukek7jgd4sepaacoy?si=81add31631224262";
const TIME_ZONE = "America/Sao_Paulo";
// one per entry of about.hobbies in the translations, same order
const HOBBY_ICONS = [TbBarbell, TbBallFootball, TbDeviceGamepad2, TbRocket, TbMovie];
// a character effect runs its own length (`duration` on the effect), never more than this
const EFFECT_MAX_MS = 3200;

const CharacterIcon = ({ icon }) => {
  if (typeof icon !== "string") {
    const Icon = icon;
    return <Icon className="about-icon-glyph" aria-hidden="true" />;
  }
  // file icons are painted as a silhouette so their colour follows the state
  const url = `url("${publicPath(icon)}")`;
  return <span className="about-icon-glyph" aria-hidden="true" style={{ WebkitMaskImage: url, maskImage: url }} />;
};

// a tile lights up under the mouse (CSS reads --mx/--my)
const spotlight = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
};

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// A number that counts up from 0 the first time it scrolls into view. Screen readers get
// the final value straight away.
const CountUp = ({ value, suffix = "" }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const [shown, setShown] = useState(() => (reducedMotion() ? value : 0));

  useEffect(() => {
    if (!inView) return undefined;
    if (reducedMotion()) {
      setShown(value);
      return undefined;
    }
    const controls = animate(0, value, {
      duration: DUR.count,
      ease: EASE_OUT,
      onUpdate: (v) => setShown(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, value]);

  return (
    <>
      <span className="sr-only">
        {value}
        {suffix}
      </span>
      <span ref={ref} aria-hidden="true">
        {shown}
        {suffix && <span className="bento-stat-suffix">{suffix}</span>}
      </span>
    </>
  );
};

// São Paulo's time, refreshed on every minute change.
const useLocalTime = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer = 0;
    const schedule = () => {
      timer = setTimeout(() => {
        setNow(new Date());
        schedule();
      }, 60000 - (Date.now() % 60000) + 50);
    };
    schedule();
    return () => clearTimeout(timer);
  }, []);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(now)
      .map((p) => [p.type, p.value])
  );
  return { hour: Number(parts.hour), minute: Number(parts.minute), hh: parts.hour, mm: parts.minute };
};

const periodOf = (hour) => {
  if (hour < 6) return "night";
  if (hour < 12) return "morning";
  if (hour < 18) return "afternoon";
  return "evening";
};

const ClockTile = ({ t, index }) => {
  const { hour, minute, hh, mm } = useLocalTime();
  const period = periodOf(hour);
  const PeriodIcon = period === "morning" || period === "afternoon" ? TbSun : TbMoon;
  const dayShare = ((hour * 60 + minute) / 1440) * 100;

  return (
    <Reveal className="bento-tile bento-clock" index={index} onPointerMove={spotlight}>
      <p className="bento-kicker">
        <FiMapPin aria-hidden="true" /> {t.location}
      </p>
      <p className="clock-time">
        <span className="sr-only">{t.clock.label}: </span>
        <time dateTime={`${hh}:${mm}`}>
          {hh}
          <span className="clock-colon">:</span>
          {mm}
        </time>
      </p>
      <p className="clock-meta">
        <PeriodIcon aria-hidden="true" /> {t.clock.periods[period]} · {t.clock.zone}
      </p>
      {/* the day as a line, with a dot at the current time */}
      <span className="clock-day" aria-hidden="true">
        <span className="clock-day-fill" style={{ width: `${dayShare}%` }} />
        <span className="clock-day-dot" style={{ left: `${dayShare}%` }} />
      </span>
    </Reveal>
  );
};

// years since the first job listed in the Experience section
const careerYears = (work) => {
  const starts = work.map((w) => parseInt(w.period, 10)).filter(Number.isFinite);
  return starts.length ? new Date().getFullYear() - Math.min(...starts) : 0;
};

const TECH_COUNT = SKILL_CATEGORIES.reduce((sum, c) => sum + c.skills.length, 0);

const About = () => {
  const t = useT("about");
  const experience = useT("experience");
  const { language } = useLanguage();
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(null);
  const [fx, setFx] = useState(null); // { key, effect, origin } while a screen effect runs
  const fxTimer = useRef(0);

  useEffect(
    () => () => {
      audioRef.current?.pause();
      clearTimeout(fxTimer.current);
    },
    []
  );

  const stop = () => {
    audioRef.current?.pause();
    audioRef.current = null;
    clearTimeout(fxTimer.current);
    setFx(null);
    setPlaying(null);
  };

  // One sound at a time: another character replaces it, the same one stops it.
  const toggleSound = (character, button) => {
    const wasPlaying = playing === character.id;
    stop();
    if (wasPlaying) return;

    const audio = new Audio(publicPath(character.audio));
    audioRef.current = audio;
    setPlaying(character.id);

    if (hasEffect(character.effect)) {
      const rect = button.getBoundingClientRect();
      setFx({
        key: Date.now(),
        effect: character.effect,
        character,
        origin: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
      });
      fxTimer.current = setTimeout(() => setFx(null), Math.min(effectDuration(character.effect) ?? EFFECT_MAX_MS, EFFECT_MAX_MS));
    }

    // the sound ending only resets the button: the effect finishes on its own timer
    const done = () => {
      if (audioRef.current !== audio) return;
      audioRef.current = null;
      setPlaying(null);
    };
    audio.onended = done;
    audio.play().catch(done); // sound missing or blocked: the effect still runs its course
  };

  const ActiveEffect = fx && effectComponent(fx.effect);
  const stats = [
    { id: "years", value: careerYears(experience.work), suffix: "+" },
    { id: "projects", value: projects.length },
    { id: "tech", value: TECH_COUNT },
  ];

  return (
    <section id="about" className="section about" aria-labelledby="about-title">
      <div className="container">
        <SectionHeader id="about-title" title={t.title} />

        <div className="bento">
          <Reveal className="bento-tile bento-bio" index={1} onPointerMove={spotlight}>
            <p dangerouslySetInnerHTML={{ __html: t.bio1 }} />
            <p dangerouslySetInnerHTML={{ __html: t.bio2 }} />
          </Reveal>

          <Reveal className="bento-tile bento-photo" index={2}>
            <img src={publicPath("/icons/fotoabout.jpg")} alt="João Marcos" loading="lazy" width="560" height="700" />
          </Reveal>

          <Reveal className="bento-tile bento-stats" index={3} onPointerMove={spotlight}>
            <dl>
              {stats.map((s) => (
                <div key={s.id} className="bento-stat">
                  <dt>{t.stats[s.id]}</dt>
                  <dd>
                    <CountUp value={s.value} suffix={s.suffix} />
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>

          <ClockTile t={t} index={4} />

          <Reveal className="bento-tile bento-chars" index={5}>
            <p className="bento-kicker">{t.soundHint}</p>
            <div className="about-icons">
              {CHARACTERS.map((c) => {
                const name = c.name[language];
                const isPlaying = playing === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`about-icon ${isPlaying ? "is-playing" : ""}`}
                    style={{ "--char-accent": c.accentColor }}
                    onClick={(e) => toggleSound(c, e.currentTarget)}
                    onPointerEnter={() => preloadEffect(c.effect)}
                    onFocus={() => preloadEffect(c.effect)}
                    aria-label={t.playSound.replace("{name}", name)}
                    aria-pressed={isPlaying}
                  >
                    <CharacterIcon icon={c.icon} />
                    <span className="about-tooltip" aria-hidden="true">
                      {name}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="bento-note">{t.charsNote}</p>
          </Reveal>

          <Reveal className="bento-tile bento-hobbies" index={6} onPointerMove={spotlight}>
            <p className="bento-kicker">{t.hobbiesTitle}</p>
            <ul className="hobbies">
              {t.hobbies.map((label, i) => {
                const Icon = HOBBY_ICONS[i] ?? TbRocket;
                return (
                  <li key={label}>
                    <Icon aria-hidden="true" /> {label}
                  </li>
                );
              })}
            </ul>
            <p className="bento-note">{t.hobbiesNote}</p>
          </Reveal>

          <Reveal
            as="a"
            className="bento-tile bento-spotify"
            index={7}
            href={SPOTIFY_URL}
            target="_blank"
            rel="noopener noreferrer"
            onPointerMove={spotlight}
          >
            <span className="bento-spotify-top">
              <FaSpotify className="bento-spotify-logo" aria-hidden="true" />
              <FiArrowUpRight className="bento-spotify-arrow" aria-hidden="true" />
            </span>
            <span className="about-eq" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </span>
            <span className="bento-spotify-text">
              {t.listeningLabel} <strong>Spotify</strong>
            </span>
          </Reveal>
        </div>
      </div>

      <AnimatePresence>
        {ActiveEffect && (
          <Suspense key={fx.key} fallback={null}>
            <ActiveEffect origin={fx.origin} character={fx.character} accent={fx.character.accentColor} />
          </Suspense>
        )}
      </AnimatePresence>
    </section>
  );
};

export default About;
