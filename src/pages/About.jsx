import React, { Suspense, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "framer-motion";
import { FaSpotify } from "react-icons/fa";
import { FiArrowUpRight, FiMapPin } from "react-icons/fi";
import { TbMoon, TbSun, TbTrophy } from "react-icons/tb";
import SectionHeader from "../components/SectionHeader";
import Reveal from "../components/Reveal";
import ScrambleText from "../components/motion/ScrambleText";
import { useLanguage, useT } from "../contexts/LanguageContext";
import { CHARACTERS } from "../data/characters";
import { projects } from "../data/projects";
import { SKILL_CATEGORIES } from "../data/skills";
import { ATTRIBUTES, OUTFITS, PERK_ICONS, SPOTIFY_URL } from "../data/player";
import { effectComponent, effectDuration, hasEffect, preloadEffect } from "../components/effects";
import { ACHIEVEMENTS } from "../game/data";
import { BugHit, useBug } from "../game/Bug";
import { openGamePanel } from "../game/events";
import { track, useGame } from "../game/store";
import { asset } from "../lib/asset";
import { DUR, EASE_OUT } from "../lib/motion";
import { useRecruiter } from "../lib/recruiter";
import "../styles/About.css";

// The section is an RPG player sheet: a portrait card (two outfits), the sheet itself
// (class, status, attributes, numbers), then lore, class evolution, passives (hobbies),
// summons (the characters, each with its screen effect) and the equipped soundtrack.

const TIME_ZONE = "America/Sao_Paulo";
// a character effect runs its own length (`duration` on the effect), never more than this
const EFFECT_MAX_MS = 3200;
const DAY_MS = 86400000;

const fill = (text, values) => Object.entries(values).reduce((s, [k, v]) => s.replace(`{${k}}`, v), text);
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const CharacterIcon = ({ icon }) => {
  if (typeof icon !== "string") {
    const Icon = icon;
    return <Icon className="about-icon-glyph" aria-hidden="true" />;
  }
  // file icons are painted as a silhouette so their colour follows the state
  const url = `url("${asset(icon)}")`;
  return <span className="about-icon-glyph" aria-hidden="true" style={{ WebkitMaskImage: url, maskImage: url }} />;
};

// a tile lights up under the mouse (CSS reads --mx/--my)
const spotlight = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
};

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
        {suffix && <span className="sheet-stat-suffix">{suffix}</span>}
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
  return { hour: Number(parts.hour), hh: parts.hour, mm: parts.minute };
};

const periodOf = (hour) => {
  if (hour < 6) return "night";
  if (hour < 12) return "morning";
  if (hour < 18) return "afternoon";
  return "evening";
};

// the year of the first job listed in the Experience section (the level counts from it)
const firstYear = (work) => Math.min(...work.map((w) => parseInt(w.period, 10)).filter(Number.isFinite));

// how far into the current "level" (calendar year) we are, and the days left
const yearProgress = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const end = new Date(now.getFullYear() + 1, 0, 1);
  return { share: (now - start) / (end - start), daysLeft: Math.ceil((end - now) / DAY_MS) };
};

const TECH_COUNT = SKILL_CATEGORIES.reduce((sum, c) => sum + c.skills.length, 0);

// ---------- portrait card ----------

// 3D tilt + holographic sheen that follow the mouse (mouse only, never with reduced motion)
const TILT_DEG = 8;
const TILT_SPRING = { stiffness: 220, damping: 22, mass: 0.6 };

const useCardTilt = () => {
  const enabled = useRef(null);
  const rotateX = useSpring(0, TILT_SPRING);
  const rotateY = useSpring(0, TILT_SPRING);
  const px = useMotionValue(50);
  const py = useMotionValue(50);
  const shine = useSpring(0, TILT_SPRING);
  const glare = useMotionTemplate`radial-gradient(420px circle at ${px}% ${py}%, var(--sheet-glare), transparent 55%)`;
  const holoPos = useMotionTemplate`${px}% ${py}%`;

  const onPointerMove = (e) => {
    if (e.pointerType !== "mouse") return;
    if (enabled.current === null) {
      enabled.current = window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reducedMotion();
    }
    if (!enabled.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    rotateY.set((x - 0.5) * 2 * TILT_DEG);
    rotateX.set((0.5 - y) * 2 * TILT_DEG);
    px.set(x * 100);
    py.set(y * 100);
    shine.set(1);
  };
  const onPointerLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
    shine.set(0);
  };
  return { style: { rotateX, rotateY, transformPerspective: 1100 }, glare, holoPos, shine, handlers: { onPointerMove, onPointerLeave } };
};

const RING = 2 * Math.PI * 17;

const LevelBadge = ({ level, share, label }) => (
  <span className="sheet-level" title={label}>
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <circle className="sheet-level-track" cx="20" cy="20" r="17" />
      <motion.circle
        className="sheet-level-fill"
        cx="20"
        cy="20"
        r="17"
        strokeDasharray={RING}
        initial={{ strokeDashoffset: RING }}
        whileInView={{ strokeDashoffset: RING * (1 - share) }}
        viewport={{ once: true }}
        transition={{ duration: 1.2, ease: EASE_OUT, delay: 0.5 }}
      />
    </svg>
    <span className="sheet-level-num">{level}</span>
  </span>
);

const PortraitCard = ({ t, level, share, daysLeft }) => {
  const [outfit, setOutfit] = useState(OUTFITS[0].id);
  const tilt = useCardTilt();
  const current = OUTFITS.find((o) => o.id === outfit);

  const choose = (id) => {
    if (id === outfit) return;
    setOutfit(id);
    track("skin");
  };

  return (
    <motion.div
      className="sheet-card-wrap"
      initial={{ opacity: 0, rotateY: -38, y: 28 }}
      whileInView={{ opacity: 1, rotateY: 0, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -15% 0px" }}
      transition={{ type: "spring", stiffness: 90, damping: 16 }}
      style={{ transformPerspective: 1200 }}
    >
      <motion.div className="sheet-card" style={tilt.style} {...tilt.handlers}>
        <div className="sheet-card-top">
          <span className="sheet-chip">P1</span>
          <span className="sheet-card-player">{t.player}</span>
          <LevelBadge level={level} share={share} label={`${t.level} ${level} · ${fill(t.nextLevel, { n: daysLeft })}`} />
        </div>

        <div className="sheet-photo">
          <AnimatePresence initial={false}>
            <motion.img
              key={current.id}
              src={asset(current.src)}
              alt={t.outfitAlt[current.id]}
              width={current.width}
              height={current.height}
              loading="lazy"
              initial={{ opacity: 0, scale: 1.08 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: EASE_OUT }}
            />
          </AnimatePresence>
          {/* an "equip" scan line sweeps the picture on every outfit change */}
          <motion.span
            key={`scan-${current.id}`}
            className="sheet-scan"
            aria-hidden="true"
            initial={{ top: "-12%", opacity: 0 }}
            animate={{ top: ["-12%", "104%"], opacity: [0, 1, 0] }}
            transition={{ duration: 0.7, ease: "easeInOut" }}
          />
          <motion.span className="sheet-holo" aria-hidden="true" style={{ opacity: tilt.shine, backgroundPosition: tilt.holoPos }} />
          <motion.span className="sheet-glare" aria-hidden="true" style={{ background: tilt.glare, opacity: tilt.shine }} />
          <div className="sheet-nameplate">
            <p className="sheet-name">João Marcos</p>
            <p className="sheet-class">{t.className}</p>
          </div>
        </div>

        <div className="sheet-outfits" role="radiogroup" aria-label={t.outfit}>
          <span className="sheet-outfits-label" aria-hidden="true">
            {t.outfit}
          </span>
          {OUTFITS.map((o) => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={outfit === o.id}
              className={`sheet-outfit ${outfit === o.id ? "is-active" : ""}`}
              onClick={() => choose(o.id)}
            >
              {outfit === o.id && (
                <motion.span className="sheet-outfit-pill" layoutId="sheet-outfit-pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
              )}
              <span className="sheet-outfit-label">{t.outfits[o.id]}</span>
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
};

// ---------- the sheet ----------

const Status = ({ t, sheet }) => {
  const clockBug = useBug("clock");
  const { hour, hh, mm } = useLocalTime();
  const period = periodOf(hour);
  const PeriodIcon = period === "morning" || period === "afternoon" ? TbSun : TbMoon;
  return (
    <p className="sheet-status">
      <span className="sheet-online">
        <span className="sheet-online-dot" aria-hidden="true" /> {sheet.online}
      </span>
      <span className="sheet-status-item">
        <FiMapPin aria-hidden="true" /> {t.location}
      </span>
      <span className="sheet-status-item sheet-clock bug-host">
        <span className="sr-only">{t.clock.label}: </span>
        {clockBug ? (
          <span className="bug-glitch">25:61</span>
        ) : (
          <time dateTime={`${hh}:${mm}`}>
            {hh}
            <span className="clock-colon">:</span>
            {mm}
          </time>
        )}
        <BugHit id="clock" />
      </span>
      <span className="sheet-status-item sheet-period">
        <PeriodIcon aria-hidden="true" /> {t.clock.periods[period]}
      </span>
    </p>
  );
};

const Attributes = ({ sheet }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  return (
    <ul className="sheet-attrs" ref={ref}>
      {ATTRIBUTES.map((a, i) => (
        <li key={a.id} className="sheet-attr">
          <span className="sheet-attr-name">
            <a.Icon aria-hidden="true" /> {sheet.attrNames[a.id]}
          </span>
          <span className="sheet-attr-bar" aria-hidden="true">
            <motion.span
              className="sheet-attr-fill"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: inView ? a.value / 100 : 0 }}
              transition={{ duration: 1.1, ease: EASE_OUT, delay: 0.15 + i * 0.09 }}
            />
          </span>
          <span className="sheet-attr-value">
            <CountUp value={a.value} />
          </span>
        </li>
      ))}
    </ul>
  );
};

const Stats = ({ t, years }) => {
  const nanBug = useBug("nan");
  const stats = [
    { id: "years", value: years, suffix: "+" },
    { id: "projects", value: projects.length, bug: nanBug },
    { id: "tech", value: TECH_COUNT },
  ];
  return (
    <dl className="sheet-stats">
      {stats.map((s) => (
        <div key={s.id} className={`sheet-stat ${s.id === "projects" ? "bug-host" : ""}`}>
          <dt>{t.stats[s.id]}</dt>
          <dd>{s.bug ? <span className="bug-glitch">NaN</span> : <CountUp value={s.value} suffix={s.suffix} />}</dd>
          {s.id === "projects" && <BugHit id="nan" />}
        </div>
      ))}
    </dl>
  );
};

// the visitor's own progress in the game (its own component: it re-renders on every
// game change)
const YourJourney = ({ sheet }) => {
  const game = useGame();
  const unlocked = ACHIEVEMENTS.filter((a) => game.unlocked[a.id]).length;
  return (
    <button type="button" className="sheet-you" onClick={openGamePanel}>
      <span className="sheet-you-icon" aria-hidden="true">
        <TbTrophy />
      </span>
      <span className="sheet-you-text">
        <span className="sheet-you-label">{sheet.you}</span>
        <span>{fill(sheet.youProgress, { n: unlocked, total: ACHIEVEMENTS.length })}</span>
      </span>
      <span className="sheet-you-cta">
        {sheet.youCta} <FiArrowUpRight aria-hidden="true" />
      </span>
    </button>
  );
};

const Label = ({ n, children }) => (
  <p className="sheet-label">
    <span className="sheet-label-n" aria-hidden="true">
      {n}
    </span>
    {children}
  </p>
);

// ---------- the section ----------

const About = () => {
  const t = useT("about");
  const sheet = t.sheet;
  const experience = useT("experience");
  const { language } = useLanguage();
  const recruiter = useRecruiter();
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
    track("character", character.id);

    const audio = new Audio(asset(character.audio));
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

  // recruiter mode silences the summons
  useEffect(() => {
    if (!recruiter) return;
    audioRef.current?.pause();
    audioRef.current = null;
    clearTimeout(fxTimer.current);
    setFx(null);
    setPlaying(null);
  }, [recruiter]);

  const ActiveEffect = fx && effectComponent(fx.effect);
  const level = new Date().getFullYear() - firstYear(experience.work);
  const { share, daysLeft } = yearProgress();
  const guild = experience.work.find((w) => w.current) ?? experience.work[0];
  // oldest job first, then whatever is being studied now
  const journey = [
    ...[...experience.work].reverse().map((w) => ({
      key: `${w.company}-${w.role}`,
      role: w.role,
      where: w.company,
      year: parseInt(w.period, 10),
      state: w.current ? "now" : "done",
    })),
    ...experience.education
      .filter((e) => e.current)
      .map((e) => ({ key: `${e.company}-${e.role}`, role: e.role, where: e.company, year: parseInt(e.period, 10), state: "next" })),
  ];

  return (
    <section id="about" className="section about" aria-labelledby="about-title">
      <div className="container">
        <SectionHeader id="about-title" title={t.title} />

        <div className={`sheet ${recruiter ? "sheet--calm" : ""}`}>
          <PortraitCard t={sheet} level={level} share={share} daysLeft={daysLeft} />

          <Reveal className="sheet-tile sheet-panel" index={1} onPointerMove={spotlight}>
            <div className="sheet-head">
              <p className="sheet-kicker">
                <span aria-hidden="true">▸ </span>
                <ScrambleText text={sheet.kicker} />
              </p>
              <Status t={t} sheet={sheet} />
            </div>

            <dl className="sheet-ids">
              <div>
                <dt>{sheet.classLabel}</dt>
                <dd>{sheet.className}</dd>
              </div>
              <div>
                <dt>{sheet.originLabel}</dt>
                <dd>{sheet.origin}</dd>
              </div>
              <div>
                <dt>{sheet.guildLabel}</dt>
                <dd>
                  {guild.company} · {guild.role}
                </dd>
              </div>
              <div>
                <dt>{sheet.level}</dt>
                <dd>
                  {level} <span className="sheet-ids-sub">· {sheet.levelRule}</span>
                </dd>
              </div>
            </dl>

            <div className="sheet-attrs-block">
              <Label n="01">{sheet.attrs}</Label>
              <Attributes sheet={sheet} />
              <p className="sheet-note">{sheet.attrsNote}</p>
            </div>

            <Stats t={t} years={level} />
          </Reveal>

          <Reveal className="sheet-tile sheet-lore" index={2} onPointerMove={spotlight}>
            <Label n="02">{sheet.lore}</Label>
            <p dangerouslySetInnerHTML={{ __html: t.bio1 }} />
            <p dangerouslySetInnerHTML={{ __html: t.bio2 }} />
          </Reveal>

          <Reveal className="sheet-tile sheet-journey" index={3} onPointerMove={spotlight}>
            <Label n="03">{sheet.journey}</Label>
            <ol className="journey">
              {journey.map((step, i) => (
                <motion.li
                  key={step.key}
                  className={`journey-step is-${step.state}`}
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: DUR.reveal, ease: EASE_OUT, delay: 0.1 + i * 0.12 }}
                >
                  <span className="journey-dot" aria-hidden="true" />
                  <span className="journey-year">{step.year}</span>
                  <span className="journey-role">{step.role}</span>
                  <span className="journey-where">
                    {step.where}
                    {step.state === "now" && <span className="journey-tag">{sheet.journeyNow}</span>}
                    {step.state === "next" && <span className="journey-tag journey-tag--next">{sheet.journeyNext}</span>}
                  </span>
                </motion.li>
              ))}
            </ol>
          </Reveal>

          <Reveal className="sheet-tile sheet-perks" index={4} onPointerMove={spotlight}>
            <Label n="04">{sheet.perks}</Label>
            <ul className="perks">
              {sheet.perkList.map((perk, i) => {
                const Icon = PERK_ICONS[i] ?? PERK_ICONS[0];
                return (
                  <li key={perk.name} className="perk">
                    <span className="perk-icon" aria-hidden="true">
                      <Icon />
                    </span>
                    <span className="perk-name">{perk.name}</span>
                    <span className="perk-bonus">{perk.bonus}</span>
                  </li>
                );
              })}
            </ul>
            <p className="sheet-note">{sheet.perksNote}</p>
          </Reveal>

          {!recruiter && (
            <Reveal className="sheet-tile sheet-summons" index={5}>
              <Label n="05">{sheet.summons}</Label>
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
              <p className="sheet-note">{sheet.summonsHint}</p>
            </Reveal>
          )}

          {/* recruiter mode keeps the sheet to the essentials: no summons, no loot */}
          {!recruiter && (
            <Reveal className="sheet-tile sheet-loot" index={6} onPointerMove={spotlight}>
              <Label n="06">{sheet.equipped}</Label>
              <a className="loot" href={SPOTIFY_URL} target="_blank" rel="noopener noreferrer">
                <span className="loot-icon" aria-hidden="true">
                  <FaSpotify />
                </span>
                <span className="loot-text">
                  <span className="loot-name">{sheet.soundtrack}</span>
                  <span className="loot-sub">
                    {t.listeningLabel} <strong>Spotify</strong>
                  </span>
                </span>
                <span className="about-eq" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                </span>
                <FiArrowUpRight className="loot-arrow" aria-hidden="true" />
              </a>
              <YourJourney sheet={sheet} />
            </Reveal>
          )}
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
