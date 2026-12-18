import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue } from "framer-motion";
import { FiCheck, FiLock, FiPause, FiPlay, FiRotateCcw, FiX } from "react-icons/fi";
import { TbBug, TbBugOff, TbBulb, TbTrophy } from "react-icons/tb";
import { useT } from "../contexts/LanguageContext";
import { scrollToSection } from "../components/Header";
import { CHARACTERS } from "../data/characters";
import { smoothScrollTo } from "../lib/smoothScroll";
import { DUR, EASE_OUT, transitions } from "../lib/motion";
import { ACHIEVEMENTS, BUGS, BUG_XP, LEVELS, hintLevelOf, levelOf, levelProgress, secretHintLevelOf, xpOf } from "./data";
import { openGamePanel } from "./events";
import { declineOffer, getGame, noteHint, onGameEvent, pauseHunt, resetGame, squash, startHunt, useBugActive, useGame } from "./store";
import "../styles/Game.css";

// The bug hunt's interface, downloaded only once the game is in play (see GameHost):
// toasts, the HUD pill, the invitation, the achievements panel and the crawling bug.

const TOAST_MS = 4200;
const MAX_TOASTS = 4;
const fill = (text, values) => Object.entries(values).reduce((s, [k, v]) => s.replace(`{${k}}`, v), text);
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const achievementDesc = (copy, id) => fill(copy.achievements[id].desc, { n: CHARACTERS.length });
const CRAWLER_EVENT = "portfolio:crawler-now";
const HINT_CHECK_MS = 5000;
const BEACON_MS = 4500;

// The element to point at for a bug ("Show" in the panel): its hit area, or the field.
const bugTarget = (id) => (id === "lorem" ? document.getElementById("contact-message") : document.querySelector(`.bug-hit--${id}`));

// Scroll a bug into the middle of the screen and make it pulse for a few seconds.
const revealBug = (id) => {
  const el = bugTarget(id);
  if (!el) return;
  // the logo lives in the fixed header: going back to the top is enough
  if (el.closest(".header")) smoothScrollTo(document.getElementById("home"));
  else smoothScrollTo(el, { center: true });
  el.setAttribute("data-beacon", "");
  setTimeout(() => el.removeAttribute("data-beacon"), BEACON_MS);
};

const clock = (ms) => {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

// ---------- toasts + splats ----------

const useToasts = () => {
  const t = useT("game");
  const tRef = useRef(t);
  tRef.current = t;
  const [toasts, setToasts] = useState([]);
  const [splats, setSplats] = useState([]);

  const dismiss = useCallback((key) => setToasts((list) => list.filter((x) => x.key !== key)), []);

  useEffect(() => {
    const timers = new Set();
    const push = (toast) => {
      const key = `${Date.now()}-${Math.random()}`;
      setToasts((list) => [...list, { ...toast, key }].slice(-MAX_TOASTS));
      const timer = setTimeout(() => {
        timers.delete(timer);
        setToasts((list) => list.filter((x) => x.key !== key));
      }, TOAST_MS);
      timers.add(timer);
    };
    const off = onGameEvent((e) => {
      const copy = tRef.current;
      if (e.type === "achievement") {
        const a = ACHIEVEMENTS.find((x) => x.id === e.id);
        push({ kind: "achievement", Icon: a.Icon, kicker: copy.toast.achievement, title: copy.achievements[e.id].title, body: achievementDesc(copy, e.id), xp: a.xp });
      } else if (e.type === "level") {
        push({ kind: "level", Icon: TbTrophy, kicker: copy.toast.level, title: copy.levels[e.level] });
      } else if (e.type === "squash") {
        push({ kind: "squash", Icon: TbBugOff, kicker: copy.toast.squash, title: copy.bugs[e.id], xp: BUG_XP });
        if (!reduced()) setSplats((list) => [...list, { key: `${Date.now()}`, x: e.x, y: e.y }]);
      } else if (e.type === "hunt") {
        push({ kind: "hunt", Icon: TbBug, kicker: copy.toast.hunt, title: copy.toast.huntBody });
      } else if (e.type === "hint") {
        push({ kind: "hint", Icon: TbBulb, kicker: copy.toast.hint, title: copy.toast.hints[e.level - 1] ?? copy.toast.hints[0] });
      }
    });
    return () => {
      off();
      timers.forEach(clearTimeout);
    };
  }, []);

  const clearSplat = useCallback((key) => setSplats((list) => list.filter((s) => s.key !== key)), []);
  return { toasts, dismiss, splats, clearSplat };
};

const Toasts = ({ toasts, dismiss }) => (
  <div className="game-toasts" aria-live="polite">
    <AnimatePresence initial={false}>
      {toasts.map((toast) => (
        <motion.div
          key={toast.key}
          layout
          className={`game-toast game-toast--${toast.kind}`}
          initial={{ opacity: 0, x: 48, scale: 0.96 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 48, transition: transitions.fast }}
          transition={{ type: "spring", stiffness: 420, damping: 32 }}
          onClick={() => {
            dismiss(toast.key);
            if (toast.kind === "hint") openGamePanel();
          }}
        >
          <span className="game-toast-icon" aria-hidden="true">
            <toast.Icon />
          </span>
          <span className="game-toast-text">
            <span className="game-toast-kicker">{toast.kicker}</span>
            <strong>{toast.title}</strong>
            {toast.body && <span className="game-toast-body">{toast.body}</span>}
          </span>
          {toast.xp ? <span className="game-toast-xp">+{toast.xp} XP</span> : null}
        </motion.div>
      ))}
    </AnimatePresence>
  </div>
);

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315];

// a burst where a bug was squashed
const Splat = ({ x, y, onDone }) => (
  <div className="game-splat" style={{ left: x, top: y }} aria-hidden="true">
    <motion.span
      className="game-splat-ring"
      initial={{ scale: 0.2, opacity: 1 }}
      animate={{ scale: 2.6, opacity: 0 }}
      transition={{ duration: 0.55, ease: EASE_OUT }}
    />
    {RAYS.map((angle) => (
      <span key={angle} className="game-splat-arm" style={{ transform: `rotate(${angle}deg)` }}>
        <motion.span
          className="game-splat-ray"
          initial={{ x: 6, scaleX: 0, opacity: 1 }}
          animate={{ x: 30, scaleX: [0, 1, 0.3], opacity: [1, 1, 0] }}
          transition={{ duration: 0.5, ease: EASE_OUT }}
        />
      </span>
    ))}
    <motion.span
      className="game-splat-xp"
      initial={{ y: 0, opacity: 0 }}
      animate={{ y: -54, opacity: [0, 1, 1, 0] }}
      transition={{ duration: 1.1, ease: EASE_OUT, times: [0, 0.15, 0.7, 1] }}
      onAnimationComplete={onDone}
    >
      +{BUG_XP} XP
    </motion.span>
  </div>
);

// ---------- HUD ----------

const Hud = ({ game }) => {
  const t = useT("game");
  const found = BUGS.filter((b) => game.bugs[b.id]).length;
  const xp = xpOf(game);
  const level = levelOf(xp);
  return (
    <motion.button
      type="button"
      className="game-hud"
      onClick={openGamePanel}
      aria-label={fill(t.hud, { found, total: BUGS.length })}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24, transition: transitions.fast }}
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
    >
      <span className="game-hud-bug" aria-hidden="true">
        <TbBug />
        {game.hunt.hintLevel > 0 && found < BUGS.length && (
          <motion.span className="game-hud-hint" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 20 }}>
            <TbBulb />
          </motion.span>
        )}
      </span>
      <span className="game-hud-count" aria-hidden="true">
        <motion.span
          key={found}
          className="game-hud-found"
          initial={{ y: -12, opacity: 0, scale: 1.4 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 500, damping: 22 }}
        >
          {found}
        </motion.span>
        /{BUGS.length}
      </span>
      <span className="game-hud-level" aria-hidden="true">
        {t.levels[level]}
        <span className="game-hud-bar">
          <motion.span initial={false} animate={{ scaleX: levelProgress(xp) }} transition={{ duration: DUR.reveal, ease: EASE_OUT }} />
        </span>
      </span>
    </motion.button>
  );
};

// ---------- the invitation ----------

const Offer = ({ game, onAccept, onLater }) => {
  const t = useT("game");
  const already = ACHIEVEMENTS.filter((a) => game.unlocked[a.id]).length;
  return (
    <motion.aside
      className="game-offer"
      aria-label={t.offer.label}
      initial={{ opacity: 0, y: 48, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 32, transition: transitions.fast }}
      transition={{ type: "spring", stiffness: 320, damping: 28 }}
    >
      <div className="game-offer-art" aria-hidden="true">
        <TbBug className="game-offer-bug" />
      </div>
      <div className="game-offer-copy">
        <p className="game-offer-kicker">{t.offer.kicker}</p>
        <h2 className="game-offer-title">{t.offer.title}</h2>
        <p className="game-offer-body">{t.offer.body}</p>
        {already > 0 && <p className="game-offer-already">{fill(t.offer.already, { n: already })}</p>}
        <div className="game-offer-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={onAccept}>
            <TbBug aria-hidden="true" /> {t.offer.accept}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onLater}>
            {t.offer.later}
          </button>
        </div>
      </div>
      <button type="button" className="game-offer-close" onClick={onLater} aria-label={t.panel.close}>
        <FiX aria-hidden="true" />
      </button>
    </motion.aside>
  );
};

// ---------- the achievements panel ----------

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
const RING = 2 * Math.PI * 26;

const LevelRing = ({ level, progress }) => (
  <span className="game-ring" aria-hidden="true">
    <svg viewBox="0 0 60 60">
      <circle className="game-ring-track" cx="30" cy="30" r="26" />
      <motion.circle
        className="game-ring-fill"
        cx="30"
        cy="30"
        r="26"
        strokeDasharray={RING}
        initial={{ strokeDashoffset: RING }}
        animate={{ strokeDashoffset: RING * (1 - progress) }}
        transition={{ duration: 0.9, ease: EASE_OUT, delay: 0.15 }}
      />
    </svg>
    <span className="game-ring-level">{level + 1}</span>
  </span>
);

const Panel = ({ game, onClose }) => {
  const t = useT("game");
  const nav = useT("header");
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    const returnTo = document.activeElement;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const items = [...(panelRef.current?.querySelectorAll(FOCUSABLE) ?? [])];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      returnTo?.focus?.({ preventScroll: true });
    };
  }, [onClose]);

  const xp = xpOf(game);
  const level = levelOf(xp);
  const next = LEVELS[level + 1];
  const progress = levelProgress(xp);
  const found = BUGS.filter((b) => game.bugs[b.id]).length;
  const unlocked = ACHIEVEMENTS.filter((a) => game.unlocked[a.id]).length;
  const done = found === BUGS.length;

  const hint = hintLevelOf(game);
  const secretHint = secretHintLevelOf(game);

  const go = (section) => {
    onClose();
    setTimeout(() => scrollToSection(section), DUR.slow * 1000);
  };
  const show = (id) => {
    onClose();
    setTimeout(() => (id === "crawler" ? window.dispatchEvent(new Event(CRAWLER_EVENT)) : revealBug(id)), DUR.slow * 1000);
  };

  const reset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    resetGame();
    setConfirmReset(false);
  };

  return (
    <motion.div
      className="game-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: transitions.fast }}
      exit={{ opacity: 0, transition: transitions.fast }}
      onClick={onClose}
    >
      <motion.div
        ref={panelRef}
        className="game-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="game-panel-title"
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: DUR.slow, ease: EASE_OUT } }}
        exit={{ opacity: 0, y: 12, scale: 0.98, transition: transitions.fast }}
      >
        <header className="game-panel-head">
          <LevelRing level={level} progress={progress} />
          <div className="game-panel-who">
            <p className="game-panel-kicker">{t.panel.title}</p>
            <h2 id="game-panel-title">{t.levels[level]}</h2>
            <p className="game-panel-xp">
              <strong>{xp} XP</strong> · {next === undefined ? t.panel.maxLevel : fill(t.panel.xpTo, { n: next - xp, level: t.levels[level + 1] })}
            </p>
            <span className="game-panel-bar" aria-hidden="true">
              <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: progress }} transition={{ duration: 0.9, ease: EASE_OUT, delay: 0.15 }} />
            </span>
          </div>
          <button ref={closeRef} type="button" className="game-panel-close" onClick={onClose} aria-label={t.panel.close}>
            <FiX aria-hidden="true" />
          </button>
        </header>

        <div className="game-panel-body" data-lenis-prevent>
          <section className="game-block" aria-labelledby="game-bugs-title">
            <div className="game-block-head">
              <h3 id="game-bugs-title">
                <TbBug aria-hidden="true" /> {t.panel.bugsTitle}
              </h3>
              <span>{fill(t.panel.bugsCount, { n: found, total: BUGS.length })}</span>
            </div>
            <div className="game-hunt">
              <p>
                {done ? t.panel.huntDone : game.hunt.active ? t.panel.huntOn : t.panel.huntOff}
                {!done && game.hunt.active && (
                  <span className={`game-hunt-hint ${hint ? "is-on" : ""}`}>
                    <TbBulb aria-hidden="true" /> {hint ? t.panel.hintsOn : t.panel.hintsNote}
                  </span>
                )}
              </p>
              {!done &&
                (game.hunt.active ? (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={pauseHunt}>
                    <FiPause aria-hidden="true" /> {t.panel.pause}
                  </button>
                ) : (
                  <button type="button" className="btn btn-primary btn-sm" onClick={startHunt}>
                    <FiPlay aria-hidden="true" /> {t.panel.start}
                  </button>
                ))}
            </div>
            <ul className="game-bugs">
              {BUGS.map((b, i) => {
                const fixed = Boolean(game.bugs[b.id]);
                const where = b.section ? fill(t.panel.where, { section: nav[b.section] }) : t.panel.wanders;
                return (
                  <motion.li
                    key={b.id}
                    className={fixed ? "is-fixed" : ""}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0, transition: { ...transitions.slow, delay: 0.1 + i * 0.025 } }}
                  >
                    <span className="game-bug-status" aria-hidden="true">
                      {fixed ? <FiCheck /> : <TbBug />}
                    </span>
                    <span className="game-bug-name">{fixed ? t.bugs[b.id] : "???"}</span>
                    <span className="game-bug-where">{fixed ? t.panel.fixed : where}</span>
                    {!fixed && game.hunt.active && hint >= 1 && <span className="game-bug-clue">{t.clues[b.id]}</span>}
                    {!fixed && game.hunt.active && (hint >= 2 ? (
                      <button
                        type="button"
                        className="game-bug-go is-show"
                        onClick={() => show(b.id)}
                        aria-label={b.section ? fill(t.panel.showLabel, { section: nav[b.section] }) : t.panel.callLabel}
                      >
                        {b.section ? t.panel.show : t.panel.call}
                      </button>
                    ) : (
                      b.section && (
                        <button type="button" className="game-bug-go" onClick={() => go(b.section)} aria-label={fill(t.panel.goLabel, { section: nav[b.section] })}>
                          {t.panel.go}
                        </button>
                      )
                    ))}
                  </motion.li>
                );
              })}
            </ul>
          </section>

          <section className="game-block" aria-labelledby="game-ach-title">
            <div className="game-block-head">
              <h3 id="game-ach-title">
                <TbTrophy aria-hidden="true" /> {t.panel.achievementsTitle}
              </h3>
              <span>{fill(t.panel.achievementsCount, { n: unlocked, total: ACHIEVEMENTS.length })}</span>
            </div>
            <ul className="game-achievements">
              {ACHIEVEMENTS.map((a, i) => {
                const got = Boolean(game.unlocked[a.id]);
                const hidden = a.secret && !got;
                const copy = t.achievements[a.id];
                return (
                  <motion.li
                    key={a.id}
                    className={`${got ? "is-unlocked" : "is-locked"} ${hidden && secretHint ? "has-hint" : ""}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0, transition: { ...transitions.slow, delay: 0.15 + i * 0.02 } }}
                  >
                    <span className="game-ach-icon" aria-hidden="true">
                      {got ? <a.Icon /> : <FiLock />}
                    </span>
                    <span className="game-ach-text">
                      <strong>{hidden ? "???" : copy.title}</strong>
                      <span>{hidden ? (secretHint ? t.secretHints[secretHint - 1] : t.panel.secret) : achievementDesc(t, a.id)}</span>
                    </span>
                    <span className="game-ach-xp">{a.xp} XP</span>
                  </motion.li>
                );
              })}
            </ul>
          </section>
        </div>

        <footer className="game-panel-foot">
          <button type="button" className={`game-reset ${confirmReset ? "is-confirming" : ""}`} onClick={reset} onBlur={() => setConfirmReset(false)}>
            <FiRotateCcw aria-hidden="true" /> {confirmReset ? t.panel.resetConfirm : t.panel.reset}
          </button>
        </footer>
      </motion.div>
    </motion.div>
  );
};

// ---------- the crawling bug ----------

// Every so often a beetle scurries across the bottom of the screen, stopping and
// starting like a real one, and running from the mouse. Catch it to fix it.
const FIRST_RUN_MS = 6000;
const RUN_GAP_MS = [14000, 22000];
const SPEED = 120; // px/s walking
const FLEE_RADIUS = 130;
const between = ([a, b]) => a + Math.random() * (b - a);

const Beetle = () => (
  <svg viewBox="-22 -16 44 32" width="44" height="32" aria-hidden="true">
    <g className="game-crawler-legs game-crawler-legs--top">
      <path d="M-7 -6 L-12 -14 M0 -8 L-1 -15 M7 -6 L11 -14" />
    </g>
    <g className="game-crawler-legs game-crawler-legs--bottom">
      <path d="M-7 6 L-12 14 M0 8 L-1 15 M7 6 L11 14" />
    </g>
    <path className="game-crawler-antenna" d="M13 -2 Q18 -8 21 -10 M13 2 Q18 8 21 10" />
    <circle className="game-crawler-head" cx="12" cy="0" r="5" />
    <ellipse className="game-crawler-shell" cx="-1" cy="0" rx="12" ry="10" />
    <path className="game-crawler-seam" d="M-13 0 H10" />
    <circle className="game-crawler-spot" cx="-6" cy="-5" r="2.2" />
    <circle className="game-crawler-spot" cx="3" cy="-5" r="1.8" />
    <circle className="game-crawler-spot" cx="-6" cy="5" r="2.2" />
    <circle className="game-crawler-spot" cx="3" cy="5" r="1.8" />
  </svg>
);

const Crawler = () => {
  const t = useT("game");
  const on = useBugActive("crawler");
  const [running, setRunning] = useState(false);
  const [walking, setWalking] = useState(false);
  const x = useMotionValue(-80);
  const y = useMotionValue(-80);
  const rotate = useMotionValue(0);
  const pointer = useRef({ x: -9999, y: -9999 });
  const runs = useRef(0);

  useEffect(() => {
    const onMove = (e) => {
      if (e.pointerType === "mouse") pointer.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // "Call" in the panel: come out now
  useEffect(() => {
    const now = () => setRunning(true);
    window.addEventListener(CRAWLER_EVENT, now);
    return () => window.removeEventListener(CRAWLER_EVENT, now);
  }, []);

  // schedule runs
  useEffect(() => {
    if (!on || running) return undefined;
    const timer = setTimeout(() => {
      runs.current += 1;
      setRunning(true);
    }, runs.current ? between(RUN_GAP_MS) : FIRST_RUN_MS);
    return () => clearTimeout(timer);
  }, [on, running]);

  // one run across the screen
  useEffect(() => {
    if (!on || !running) return undefined;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const lane = h - between([130, Math.min(280, h * 0.45)]);
    const phase = Math.random() * Math.PI * 2;

    if (reduced()) {
      // no scurrying: it just sits by the bottom edge for a while
      x.set(w * between([0.2, 0.7]));
      y.set(lane);
      rotate.set(dir > 0 ? 0 : 180);
      const timer = setTimeout(() => setRunning(false), 9000);
      return () => clearTimeout(timer);
    }

    let px = dir > 0 ? -40 : w + 40;
    let py = lane;
    let dodge = 0;
    let pauseLeft = 0;
    let stepLeft = between([0.6, 1.4]);
    let last = performance.now();
    let frame = 0;
    setWalking(true);

    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const dx = px - pointer.current.x;
      const dy = py - pointer.current.y;
      const near = Math.hypot(dx, dy) < FLEE_RADIUS;
      if (pauseLeft > 0 && !near) {
        pauseLeft -= dt;
        if (pauseLeft <= 0) setWalking(true);
      } else {
        stepLeft -= dt;
        if (stepLeft <= 0 && !near) {
          pauseLeft = between([0.25, 0.7]);
          stepLeft = between([0.6, 1.4]);
          setWalking(false);
        }
        const speed = near ? SPEED * 3.2 : SPEED;
        if (near) dodge += Math.sign(dy || 1) * 160 * dt; // swerve away from the mouse
        dodge *= 0.985;
        const wobble = Math.sin(now / 260 + phase) * 10;
        const nx = px + dir * speed * dt;
        const ny = Math.min(h - 40, Math.max(h * 0.3, lane + wobble + dodge));
        rotate.set((Math.atan2(ny - py, nx - px) * 180) / Math.PI);
        px = nx;
        py = ny;
      }
      x.set(px);
      y.set(py);
      if ((dir > 0 && px > w + 60) || (dir < 0 && px < -60)) {
        setWalking(false);
        setRunning(false);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [on, running, x, y, rotate]);

  if (!on || !running) return null;
  return (
    <motion.button
      type="button"
      className={`game-crawler ${walking ? "is-walking" : ""}`}
      style={{ x, y, rotate }}
      aria-label={t.bugLabel.replace("{title}", t.bugs.crawler)}
      title={t.bugs.crawler}
      onClick={(e) => {
        squash("crawler", { x: e.clientX || x.get(), y: e.clientY || y.get() });
        setRunning(false);
      }}
    >
      <Beetle />
    </motion.button>
  );
};

// ---------- the finale ----------

// Every bug fixed: a control-room terminal reruns the site's tests and brings its
// systems back online, one line at a time.
const LINE_S = 0.28; // between lines

const Finale = ({ game, onClose, onPanel }) => {
  const t = useT("game");
  const f = t.finale;
  const closeRef = useRef(null);
  const reduce = reduced();
  const xp = xpOf(game);
  const time = clock((game.hunt.finishedAt || Date.now()) - game.hunt.startedAt);

  useEffect(() => {
    const returnTo = document.activeElement;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      returnTo?.focus?.({ preventScroll: true });
    };
  }, [onClose]);

  let n = 0;
  const line = (children, className = "", key = undefined) => {
    const delay = reduce ? 0 : 0.35 + n++ * LINE_S;
    return (
      <motion.p
        key={key}
        className={`game-term-line ${className}`}
        initial={reduce ? false : { opacity: 0, x: -6 }}
        animate={{ opacity: 1, x: 0, transition: { delay, duration: DUR.fast } }}
      >
        {children}
      </motion.p>
    );
  };
  const half = Math.ceil(BUGS.length / 2);

  return (
    <motion.div
      className="game-backdrop game-backdrop--term"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: transitions.base }}
      exit={{ opacity: 0, transition: transitions.fast }}
      onClick={onClose}
    >
      <motion.div
        className="game-term"
        role="dialog"
        aria-modal="true"
        aria-label={f.label}
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: DUR.slow, ease: EASE_OUT } }}
        exit={{ opacity: 0, scale: 0.98, transition: transitions.fast }}
      >
        <div className="game-term-bar" aria-hidden="true">
          <i />
          <i />
          <i />
          <span>{f.title}</span>
        </div>
        <div className="game-term-screen">
          {line(<><span className="game-term-prompt">$</span> {f.run}</>)}
          <div className="game-term-tests">
            {[BUGS.slice(0, half), BUGS.slice(half)].map((col, c) => (
              <div key={c}>{col.map((b) => line(<><span className="game-term-ok">✓</span> {t.bugs[b.id]}</>, "", b.id))}</div>
            ))}
          </div>
          {line(fill(f.passed, { n: BUGS.length, time }), "is-pass")}
          {line(<><span className="game-term-prompt">$</span> {f.reboot}</>)}
          {f.systems.map((name) => line(<><span className="game-term-dots">{name}</span> <span className="game-term-on">{f.on}</span></>, "is-system", name))}
          {line(f.online, "is-online")}
          {line(
            <>
              {f.level}: <strong>{t.levels[levelOf(xp)]}</strong> · {f.xp}: <strong>{xp}</strong>
            </>,
            "is-stats"
          )}
          {!game.unlocked.konami && line(f.secret, "is-secret")}
          <span className="game-term-cursor" aria-hidden="true" />
        </div>
        <div className="game-term-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onPanel}>
            <TbTrophy aria-hidden="true" /> {f.panel}
          </button>
          <button ref={closeRef} type="button" className="btn btn-primary btn-sm" onClick={onClose}>
            {f.close}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

// ---------- all together ----------

// Every few seconds: has the visitor been stuck long enough for the next hint?
const useHintClock = (on) => {
  useEffect(() => {
    if (!on) return undefined;
    const check = () => noteHint(hintLevelOf(getGame()));
    check();
    const timer = setInterval(check, HINT_CHECK_MS);
    return () => clearInterval(timer);
  }, [on]);
};

// The finale, shortly after the last bug (once the toasts have had a moment).
const useFinale = () => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let timer = 0;
    const off = onGameEvent((e) => {
      if (e.type !== "restored") return;
      clearTimeout(timer);
      timer = setTimeout(() => setOpen(true), 1400);
    });
    return () => {
      off();
      clearTimeout(timer);
    };
  }, []);
  return [open, setOpen];
};

// The corner rises with the footer so the HUD never sits on its buttons.
const useFooterLift = (ref) => {
  useEffect(() => {
    const footer = document.querySelector(".footer");
    if (!footer) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const lift = Math.max(0, window.innerHeight - footer.getBoundingClientRect().top);
      ref.current?.style.setProperty("--game-lift", `${Math.round(lift)}px`);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [ref]);
};

const GameUI = ({ panelOpen, closePanel, offerOpen, closeOffer }) => {
  const game = useGame();
  const { toasts, dismiss, splats, clearSplat } = useToasts();
  const cornerRef = useRef(null);
  useFooterLift(cornerRef);
  const done = BUGS.every((b) => game.bugs[b.id]);
  useHintClock(game.hunt.active && !done);
  const [finaleOpen, setFinaleOpen] = useFinale();
  const closeFinale = useCallback(() => setFinaleOpen(false), [setFinaleOpen]);
  const finaleToPanel = () => {
    setFinaleOpen(false);
    openGamePanel();
  };

  const accept = () => {
    closeOffer();
    startHunt();
  };
  const later = () => {
    closeOffer();
    declineOffer();
  };

  return (
    <>
      <div className="game-corner" ref={cornerRef}>
        <Toasts toasts={toasts} dismiss={dismiss} />
        <AnimatePresence>{offerOpen && <Offer key="offer" game={game} onAccept={accept} onLater={later} />}</AnimatePresence>
        <AnimatePresence>{game.hunt.active && !offerOpen && <Hud key="hud" game={game} />}</AnimatePresence>
      </div>
      {game.hunt.active && <Crawler />}
      {splats.map((s) => (
        <Splat key={s.key} x={s.x} y={s.y} onDone={() => clearSplat(s.key)} />
      ))}
      <AnimatePresence>{panelOpen && <Panel key="panel" game={game} onClose={closePanel} />}</AnimatePresence>
      <AnimatePresence>
        {finaleOpen && !panelOpen && <Finale key="finale" game={game} onClose={closeFinale} onPanel={finaleToPanel} />}
      </AnimatePresence>
    </>
  );
};

export default GameUI;
