import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
} from "framer-motion";
import { FaGithub } from "react-icons/fa";
import { FiArrowRight, FiArrowUpRight, FiChevronLeft, FiChevronRight, FiImage, FiPlay, FiX } from "react-icons/fi";
import SectionHeader from "../components/SectionHeader";
import Reveal from "../components/Reveal";
import { scrollToSection } from "../components/Header";
import { useLanguage, useT } from "../contexts/LanguageContext";
import { projects, PROJECT_FILTERS } from "../data/projects";
import { BugHit, useBug } from "../game/Bug";
import { track } from "../game/store";
import { FILTER_EVENT, OPEN_PROJECT_EVENT } from "../lib/projectsFilter";
import { DUR, EASE_DRAWER, EASE_OUT, fadeInUp, itemEnter, pressable, transitions } from "../lib/motion";
import "../styles/Projects.css";

const INITIAL_COUNT = 6;
const CHIP_COUNT = 3;

const FOCUSABLE = 'a[href], button:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])';

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// True while the element's content overflows to the right (drives the filter fade).
const useHasMoreToRight = (ref, deps) => {
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const update = () => setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return more;
};

const useMediaQuery = (query) => {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return matches;
};

// 3D tilt + glare that follows the mouse. Mouse only, never with reduced motion;
// motion values drive the transform, so moving the pointer doesn't re-render React.
const TILT_DEG = 6;
const TILT_SPRING = { stiffness: 260, damping: 24, mass: 0.6 };

const useTilt = () => {
  const enabled = useRef(null);
  const rotateX = useSpring(0, TILT_SPRING);
  const rotateY = useSpring(0, TILT_SPRING);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const glareOpacity = useSpring(0, TILT_SPRING);
  const background = useMotionTemplate`radial-gradient(480px circle at ${glareX}% ${glareY}%, var(--tilt-glare), transparent 60%)`;

  const onPointerMove = (e) => {
    if (e.pointerType !== "mouse") return;
    if (enabled.current === null) {
      enabled.current = window.matchMedia("(hover: hover) and (pointer: fine)").matches && !prefersReducedMotion();
    }
    if (!enabled.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    rotateY.set((x - 0.5) * 2 * TILT_DEG);
    rotateX.set((0.5 - y) * 2 * TILT_DEG);
    glareX.set(x * 100);
    glareY.set(y * 100);
    glareOpacity.set(1);
  };

  const onPointerLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
    glareOpacity.set(0);
  };

  return {
    style: { rotateX, rotateY, transformPerspective: 1000 },
    glare: { background, opacity: glareOpacity },
    handlers: { onPointerMove, onPointerLeave },
  };
};

const playFromStart = (v) => {
  if (!v) return;
  v.muted = true;
  v.currentTime = 0;
  v.play().catch(() => {}); // interrupted by a quick leave, or blocked: the cover stays
};

// Touch screens have no hover: there, the card resting nearest the middle of the screen
// plays its preview once scrolling stops, one card at a time, and stops when scrolling
// starts again. Only on a fast connection, never with Save-Data or reduced motion.
const TOUCH_REST_MS = 650;
const touchCards = new Set(); // { el, start, stop }
let touchCurrent = null;
let touchTimer = 0;

const touchPreviewsAllowed = () => {
  const c = navigator.connection;
  return (
    window.matchMedia("(hover: none), (pointer: coarse)").matches &&
    !prefersReducedMotion() &&
    !c?.saveData &&
    !["slow-2g", "2g", "3g"].includes(c?.effectiveType)
  );
};

const pickTouchCard = () => {
  // not under an open dialog or menu
  if (document.body.style.overflow === "hidden") return;
  const mid = window.innerHeight / 2;
  let best = null;
  let bestDistance = Infinity;
  touchCards.forEach((card) => {
    const r = card.el.getBoundingClientRect();
    // mostly on screen
    const shown = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
    if (shown < r.height * 0.7) return;
    const distance = Math.abs(r.top + r.height / 2 - mid);
    if (distance < bestDistance) {
      best = card;
      bestDistance = distance;
    }
  });
  if (best === touchCurrent) return;
  touchCurrent?.stop();
  touchCurrent = best;
  best?.start();
};

const onTouchScroll = () => {
  touchCurrent?.stop();
  touchCurrent = null;
  clearTimeout(touchTimer);
  touchTimer = setTimeout(pickTouchCard, TOUCH_REST_MS);
};

const registerTouchCard = (card) => {
  if (!touchCards.size) window.addEventListener("scroll", onTouchScroll, { passive: true });
  touchCards.add(card);
  clearTimeout(touchTimer);
  touchTimer = setTimeout(pickTouchCard, TOUCH_REST_MS);
  return () => {
    touchCards.delete(card);
    if (touchCurrent === card) {
      card.stop();
      touchCurrent = null;
    }
    if (!touchCards.size) {
      window.removeEventListener("scroll", onTouchScroll);
      clearTimeout(touchTimer);
    }
  };
};

// Muted looping preview over the cover while the mouse is on the card (or, on touch
// screens, while the card rests in the middle of the screen, see above). Never with
// reduced motion or Save-Data; the video is fetched the first time it should play.
const usePreview = (src) => {
  const videoRef = useRef(null);
  const cardRef = useRef(null);
  const hovering = useRef(false);
  const allowed = useRef(null);
  const [armed, setArmed] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = cardRef.current;
    if (!src || !el || !touchPreviewsAllowed()) return undefined;
    return registerTouchCard({
      el,
      start: () => {
        hovering.current = true;
        if (videoRef.current?.querySelector("source")) playFromStart(videoRef.current);
        else setArmed(true);
      },
      stop: () => {
        hovering.current = false;
        setPlaying(false);
        videoRef.current?.pause();
      },
    });
  }, [src]);

  // sources are attached on the first hover; load them, then play if still hovering
  useEffect(() => {
    if (!armed || !videoRef.current) return;
    videoRef.current.load();
    if (hovering.current) playFromStart(videoRef.current);
  }, [armed]);

  const onPointerEnter = (e) => {
    if (!src || e.pointerType !== "mouse") return;
    if (allowed.current === null) {
      allowed.current =
        window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
        !prefersReducedMotion() &&
        !navigator.connection?.saveData;
    }
    if (!allowed.current) return;
    hovering.current = true;
    if (armed) playFromStart(videoRef.current);
    else setArmed(true);
  };

  const onPointerLeave = () => {
    hovering.current = false;
    setPlaying(false);
    videoRef.current?.pause();
  };

  const video = src ? (
    <video
      ref={videoRef}
      className={`project-preview ${playing ? "is-playing" : ""}`}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
      onPlaying={() => hovering.current && setPlaying(true)}
    >
      {armed && (
        <>
          <source src={`${src}.webm`} type="video/webm" />
          <source src={`${src}.mp4`} type="video/mp4" />
        </>
      )}
    </video>
  ) : null;

  return { video, cardRef, onPointerEnter, onPointerLeave };
};

const ProjectCard = ({ project, copy, openLabel, onOpen, index, landing }) => {
  const extra = project.stack.length - CHIP_COUNT;
  const tilt = useTilt();
  const preview = usePreview(project.preview);
  // bug hunt: the first project's cover is upside down
  const flipOn = useBug("flip");
  const flipped = flipOn && project.id === projects[0].id;
  return (
    <motion.li
      layout
      className={`project-card-item ${flipped ? "is-bugged" : ""}`}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0, transition: itemEnter(index, 0.05, 0.3) }}
      exit={{ opacity: 0, scale: 0.96, transition: transitions.fast }}
      transition={transitions.layout}
    >
      <motion.button
        ref={preview.cardRef}
        className={`project-card ${landing ? "is-landing" : ""}`}
        data-project-id={project.id}
        onClick={(e) => {
          onTouchScroll(); // a playing preview stops when its case opens
          onOpen(project, e.currentTarget);
        }}
        style={tilt.style}
        onPointerMove={tilt.handlers.onPointerMove}
        onPointerEnter={preview.onPointerEnter}
        onPointerLeave={(e) => {
          tilt.handlers.onPointerLeave(e);
          preview.onPointerLeave();
        }}
        whileTap={{ scale: 0.985, transition: { duration: DUR.press, ease: EASE_OUT } }}
      >
        <motion.span className="project-glare" style={tilt.glare} aria-hidden="true" />
        <div className="project-cover">
          <img src={project.cover} alt="" loading="lazy" decoding="async" width="1600" height="1000" />
          {preview.video}
          <span className="project-open" aria-hidden="true">
            {openLabel} <FiArrowUpRight />
          </span>
        </div>
        <div className="project-body">
          <p className="project-meta">
            <span>{project.year}</span>
            <span aria-hidden="true">·</span>
            <span>{copy.meta ?? copy.context}</span>
          </p>
          <h3 className="project-title">{copy.title}</h3>
          <p className="project-desc">{copy.shortDesc}</p>
          <ul className="project-chips" aria-label="Stack">
            {project.stack.slice(0, CHIP_COUNT).map((s) => (
              <li key={s}>{s}</li>
            ))}
            {extra > 0 && <li className="chip-more">+{extra}</li>}
          </ul>
        </div>
      </motion.button>
      {flipped && <BugHit id="flip" />}
    </motion.li>
  );
};

// The cover "flies" between the card and the modal (open and close). Desktop dialog only
// (the phone sheet slides up instead) and never with reduced motion.
const canFly = () =>
  window.matchMedia("(min-width: 721px)").matches && !prefersReducedMotion();

const rectOf = (el) => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  const visible = r.bottom > 0 && r.top < window.innerHeight && r.width > 0;
  return visible ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
};

const cardOf = (id) => document.querySelector(`.project-card[data-project-id="${id}"]`);

// A copy of the cover image moving from one rectangle to another, above everything.
const CoverFlight = ({ flight, onDone }) =>
  createPortal(
    <motion.img
      className="cover-flight"
      src={flight.src}
      alt=""
      aria-hidden="true"
      initial={{ ...flight.from, borderRadius: flight.fromRadius }}
      animate={{ ...flight.to, borderRadius: flight.toRadius }}
      transition={transitions.drawer}
      onAnimationComplete={onDone}
    />,
    document.body
  );

// A case's highlights are a run of <h3>title</h3><ul>…</ul> blocks: one numbered card each.
const sectionsOf = (html = "") =>
  html
    .split("<h3>")
    .filter((chunk) => chunk.trim())
    .map((chunk) => {
      const [title, body] = chunk.includes("</h3>") ? chunk.split("</h3>") : ["", chunk];
      return { title, body };
    });

const pad2 = (n) => String(n).padStart(2, "0");

const CARD_RADIUS = "17px 17px 0px 0px"; // the cover's corners inside a card
const MEDIA_RADIUS = "0px 0px 0px 0px";

const ProjectModal = ({ project, copy, t, onClose, onNavigate, position, next, flightFrom, onLanded }) => {
  const isMobile = useMediaQuery("(max-width: 720px)");
  const { language } = useLanguage();
  const [media, setMedia] = useState("cover");
  const [direction, setDirection] = useState(0); // -1 previous, 1 next: which way content slides
  const [flight, setFlight] = useState(null);
  const closeRef = useRef(null);
  const panelRef = useRef(null);
  const scrollRef = useRef(null);
  const mediaRef = useRef(null);
  const heroRef = useRef(null);
  const [heroGone, setHeroGone] = useState(false); // the title moves up into the bar
  const { scrollY, scrollYProgress } = useScroll({ container: scrollRef });
  // a case read to the end (Reader achievement)
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (v > 0.97) track("caseEnd");
  });
  useMotionValueEvent(scrollY, "change", (y) => {
    setHeroGone(y > (heroRef.current?.offsetHeight ?? Infinity) - 40);
  });
  const quality = project.quality?.[language] ?? [];
  const flying = Boolean(flightFrom);

  // fly the card's cover into the media slot (measured once the panel is laid out)
  useLayoutEffect(() => {
    if (!flightFrom) return;
    const to = rectOf(mediaRef.current);
    if (!to) {
      onLanded();
      return;
    }
    setFlight({ src: flightFrom.src, from: flightFrom.rect, to, fromRadius: CARD_RADIUS, toRadius: MEDIA_RADIUS });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // The focus ring on this first focus only shows if the modal was opened with the
    // keyboard (see src/lib/inputModality.js and the focus rules in App.css).
    closeRef.current?.focus({ preventScroll: true });
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !e.target.closest?.("input, textarea")) {
        e.preventDefault();
        const dir = e.key === "ArrowLeft" ? -1 : 1;
        setDirection(dir);
        onNavigate(dir);
        return;
      }
      if (e.key !== "Tab") return;
      // focus trap: Tab and Shift+Tab cycle inside the dialog
      const panel = panelRef.current;
      if (!panel) return;
      const items = [...panel.querySelectorAll(FOCUSABLE)];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!panel.contains(active)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, onNavigate]);

  // another project: back to its cover, back to the top
  useEffect(() => {
    setMedia("cover");
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [project.id]);

  const go = (dir) => {
    setDirection(dir);
    onNavigate(dir);
  };

  const goToContact = () => {
    onClose();
    // wait for the sheet to leave before scrolling the page behind it
    setTimeout(() => scrollToSection("contact"), DUR.slow * 1000);
  };

  const panelMotion = isMobile
    ? {
        initial: { y: "100%" },
        animate: { y: 0, transition: { duration: 0.45, ease: EASE_DRAWER } },
        exit: { y: "100%", transition: { duration: DUR.slow, ease: EASE_DRAWER } },
      }
    : {
        // with a flying cover the panel only fades, so the cover lands where it was measured
        initial: flying ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 },
        animate: { opacity: 1, scale: 1, y: 0, transition: { duration: DUR.slow, ease: EASE_OUT } },
        exit: { opacity: 0, scale: 0.97, transition: { duration: DUR.base, ease: EASE_OUT } },
      };

  const solo = project.team.length === 1;
  const facts = [
    { label: t.year, value: project.year },
    { label: t.context, value: copy.context },
    { label: t.role, value: copy.role },
  ];
  // the title sits on the cover; below it on phones and while the video plays
  const overlay = !isMobile && media === "cover";
  const stats = copy.stats ?? [];
  const cards = sectionsOf(copy.fullDetails);
  const nextCopy = next ? t.items[next.id] : null;

  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: transitions.base }}
      exit={{ opacity: 0, transition: transitions.base }}
      onClick={onClose}
    >
      <motion.div
        ref={panelRef}
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-modal-title"
        onClick={(e) => e.stopPropagation()}
        {...panelMotion}
      >
        <div className="modal-topbar">
          <div className="modal-topbar-start">
            {project.video ? (
              <div className="media-tabs" role="tablist">
                {[
                  { id: "cover", label: t.cover, Icon: FiImage },
                  { id: "video", label: t.video, Icon: FiPlay },
                ].map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    role="tab"
                    aria-selected={media === id}
                    className={`media-tab ${media === id ? "is-active" : ""}`}
                    onClick={() => setMedia(id)}
                  >
                    {media === id && (
                      <motion.span className="media-tab-pill" layoutId="media-pill" transition={transitions.layout} />
                    )}
                    <Icon aria-hidden="true" /> <span>{label}</span>
                  </button>
                ))}
              </div>
            ) : (
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={heroGone ? "title" : "kicker"}
                  className={`modal-kicker ${heroGone ? "is-title" : ""}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0, transition: transitions.fast }}
                  exit={{ opacity: 0, y: -6, transition: transitions.fast }}
                >
                  {heroGone ? copy.title : copy.meta ?? copy.context}
                </motion.span>
              </AnimatePresence>
            )}
          </div>

          {position.total > 1 && (
            <div className="modal-nav">
              <button className="modal-nav-btn" onClick={() => go(-1)} aria-label={t.prev} title={`${t.prev} (←)`}>
                <FiChevronLeft aria-hidden="true" />
              </button>
              <span className="modal-count" aria-live="polite">
                {t.counter.replace("{n}", position.n).replace("{total}", position.total)}
              </span>
              <button className="modal-nav-btn" onClick={() => go(1)} aria-label={t.next} title={`${t.next} (→)`}>
                <FiChevronRight aria-hidden="true" />
              </button>
            </div>
          )}

          <button ref={closeRef} className="modal-close" onClick={onClose} aria-label={t.close}>
            <FiX aria-hidden="true" />
          </button>

          <motion.span className="modal-progress" style={{ scaleX: scrollYProgress }} aria-hidden="true" />
        </div>

        <div className="modal-scroll" ref={scrollRef} data-lenis-prevent>
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div
              key={project.id}
              className="modal-body"
              custom={direction}
              variants={BODY}
              initial="enter"
              animate="show"
              exit="leave"
            >
              <div className={`modal-hero ${overlay ? "is-overlay" : ""}`} ref={heroRef}>
                <div className={`modal-media ${flight ? "is-waiting" : ""}`} ref={mediaRef}>
                  {media === "video" && project.video ? (
                    <iframe
                      src={`${project.video}?autoplay=1&rel=0`}
                      title={copy.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <img src={project.cover} alt={copy.title} />
                  )}
                </div>

                <motion.header className="modal-header" initial="hidden" animate="show">
                  {copy.meta && (
                    <motion.p className="modal-eyebrow" variants={fadeInUp} custom={0}>
                      {copy.meta}
                    </motion.p>
                  )}
                  <motion.h2 id="project-modal-title" className="modal-title" variants={fadeInUp} custom={1}>
                    {copy.title}
                  </motion.h2>
                  <motion.dl className="modal-facts" variants={fadeInUp} custom={2}>
                    {facts.map(({ label, value }) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </motion.dl>
                </motion.header>
              </div>

              <motion.div className="modal-content" initial="hidden" animate="show">
                {/* the case's own numbers, quoted from its text */}
                {stats.length > 0 && (
                  <motion.ul className="modal-stats" variants={fadeInUp} custom={3}>
                    {stats.map(({ value, label }) => (
                      <li key={label} className="modal-stat">
                        <strong>{value}</strong>
                        <span>{label}</span>
                      </li>
                    ))}
                  </motion.ul>
                )}

                <div className="modal-columns">
                  <motion.div className="modal-main" variants={fadeInUp} custom={4}>
                    <h3 className="modal-label">{t.overview}</h3>
                    <p className="modal-overview" dangerouslySetInnerHTML={{ __html: copy.longDesc }} />

                    <h3 className="modal-label">{t.highlights}</h3>
                    <ol className="modal-highlights">
                      {cards.map(({ title, body }, i) => (
                        <li key={title || i} className="modal-highlight">
                          <span className="modal-highlight-n" aria-hidden="true">
                            {pad2(i + 1)}
                          </span>
                          <div className="modal-details">
                            {title && <h4 dangerouslySetInnerHTML={{ __html: title }} />}
                            <div dangerouslySetInnerHTML={{ __html: body }} />
                          </div>
                        </li>
                      ))}
                      {quality.length > 0 && (
                        <li className="modal-highlight">
                          <span className="modal-highlight-n" aria-hidden="true">
                            {pad2(cards.length + 1)}
                          </span>
                          <div className="modal-details">
                            <h4>{t.quality}</h4>
                            <ul>
                              {quality.map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        </li>
                      )}
                    </ol>
                  </motion.div>

                  <motion.aside className="modal-side" variants={fadeInUp} custom={5}>
                    <div className="modal-block">
                      <h3 className="modal-label">{t.stack}</h3>
                      <ul className="modal-stack">
                        {project.stack.map((s, i) => (
                          <motion.li
                            key={s}
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1, transition: itemEnter(i + 6, 0.04, 0.8) }}
                          >
                            {s}
                          </motion.li>
                        ))}
                      </ul>
                    </div>

                    <div className="modal-block">
                      <h3 className="modal-label">{solo ? t.solo : t.team}</h3>
                      {!solo && (
                        <ul className="modal-team">
                          {project.team.map((m) => (
                            <li key={m}>{m}</li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <motion.a
                      className="btn btn-primary btn-block"
                      href={project.repo}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-magnetic
                      {...pressable}
                    >
                      <FaGithub aria-hidden="true" /> {t.github}
                    </motion.a>

                    <p className="modal-cta">
                      {t.footer}{" "}
                      <button className="link-button" onClick={goToContact}>
                        {t.footerLink}
                      </button>
                    </p>
                  </motion.aside>
                </div>

                {/* the next case, with its cover: keep reading without going back to the grid */}
                {next && nextCopy && (
                  <motion.button
                    type="button"
                    className="modal-next"
                    onClick={() => go(1)}
                    variants={fadeInUp}
                    custom={6}
                    {...pressable}
                  >
                    <span className="modal-next-cover">
                      <img src={next.cover} alt="" loading="lazy" decoding="async" />
                    </span>
                    <span className="modal-next-text">
                      <span className="modal-next-label">{t.next}</span>
                      <span className="modal-next-title">{nextCopy.title}</span>
                      <span className="modal-next-meta">{nextCopy.meta ?? nextCopy.context}</span>
                    </span>
                    <FiArrowRight className="modal-next-arrow" aria-hidden="true" />
                  </motion.button>
                )}
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>

      {flight && (
        <CoverFlight
          flight={flight}
          onDone={() => {
            setFlight(null);
            onLanded();
          }}
        />
      )}
    </motion.div>
  );
};

// Switching project inside the modal: the content slides out one way and in the other.
const BODY = {
  enter: (dir) => ({ opacity: 0, x: dir * 28 }),
  show: { opacity: 1, x: 0, transition: { duration: DUR.slow, ease: EASE_OUT } },
  leave: (dir) => ({ opacity: 0, x: dir * -28, transition: { duration: DUR.fast, ease: EASE_OUT } }),
};

const Projects = () => {
  const t = useT("projects");
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState(false);
  const [selected, setSelected] = useState(null);
  const [flightIn, setFlightIn] = useState(null); // { src, rect } of the card that opened the modal
  const [flightOut, setFlightOut] = useState(null); // the cover flying back to its card
  const [landing, setLanding] = useState(null); // id of the card whose cover is in flight
  const triggerRef = useRef(null);
  const filtersRef = useRef(null);
  const filtersHaveMore = useHasMoreToRight(filtersRef, [t]);

  // other sections (e.g. the FIAP card in Experience) can choose the filter
  useEffect(() => {
    const onFilter = (e) => {
      if (!PROJECT_FILTERS.includes(e.detail)) return;
      setFilter(e.detail);
      setExpanded(false);
    };
    window.addEventListener(FILTER_EVENT, onFilter);
    return () => window.removeEventListener(FILTER_EVENT, onFilter);
  }, []);

  const filtered = filter === "all" ? projects : projects.filter((p) => p.tags.includes(filter));
  const canCollapse = filtered.length > INITIAL_COUNT;
  const visible = canCollapse && !expanded ? filtered.slice(0, INITIAL_COUNT) : filtered;
  // prev/next walk the cards on screen; a project opened from elsewhere walks them all
  const deck = selected && visible.some((p) => p.id === selected.id) ? visible : projects;
  const index = selected ? deck.findIndex((p) => p.id === selected.id) : -1;

  const open = (project, trigger) => {
    triggerRef.current = trigger;
    const rect = canFly() ? rectOf(trigger?.querySelector(".project-cover img")) : null;
    setFlightIn(rect ? { src: project.cover, rect } : null);
    setLanding(rect ? project.id : null);
    setSelected(project);
  };

  // the command palette can open any project's case
  const openRef = useRef(open);
  openRef.current = open;
  useEffect(() => {
    const onOpen = (e) => {
      const project = projects.find((p) => p.id === e.detail);
      if (project) openRef.current(project, cardOf(project.id));
    };
    window.addEventListener(OPEN_PROJECT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_PROJECT_EVENT, onOpen);
  }, []);

  const selectedRef = useRef(null);
  selectedRef.current = selected;

  // every case opened counts (Curious, Marathon)
  useEffect(() => {
    if (selected) track("project", selected.id);
  }, [selected]);

  const close = React.useCallback(() => {
    const current = selectedRef.current;
    if (!current) return;
    // fly the cover back to its card if both are on screen
    const from = canFly() ? rectOf(document.querySelector(".modal-media img")) : null;
    const to = from ? rectOf(cardOf(current.id)?.querySelector(".project-cover img")) : null;
    if (from && to) {
      // the modal's own copy hides while it fades out (see .modal-media in Projects.css)
      document.documentElement.dataset.coverFlight = "out";
      setFlightOut({ src: current.cover, from, to, fromRadius: MEDIA_RADIUS, toRadius: CARD_RADIUS });
      setLanding(current.id);
    }
    setSelected(null);
  }, []);

  const navigate = React.useCallback(
    (dir) => {
      if (index < 0) return;
      const next = deck[(index + dir + deck.length) % deck.length];
      triggerRef.current = cardOf(next.id) ?? triggerRef.current;
      setFlightIn(null);
      setSelected(next);
    },
    [deck, index]
  );

  const toggleExpanded = () => {
    if (expanded) scrollToSection("projects");
    setExpanded((e) => !e);
  };

  return (
    <section id="projects" className="section projects" aria-labelledby="projects-title">
      <div className="container">
        <SectionHeader id="projects-title" title={t.title} subtitle={t.subtitle} />

        <Reveal className="project-filters" index={1}>
          <div className="segmented-wrap" data-fade={filtersHaveMore}>
          <div className="segmented" role="group" aria-label={t.title} ref={filtersRef}>
            {PROJECT_FILTERS.map((f) => {
              const count = f === "all" ? projects.length : projects.filter((p) => p.tags.includes(f)).length;
              return (
                <button
                  key={f}
                  className={`segmented-option ${filter === f ? "is-active" : ""}`}
                  aria-pressed={filter === f}
                  onClick={(e) => {
                    setFilter(f);
                    setExpanded(false);
                    // keep the chosen filter inside the scrollable row on small screens
                    e.currentTarget.scrollIntoView({
                      inline: "nearest",
                      block: "nearest",
                      behavior: prefersReducedMotion() ? "auto" : "smooth",
                    });
                  }}
                >
                  {filter === f && (
                    <motion.span className="segmented-pill" layoutId="filter-pill" transition={transitions.layout} />
                  )}
                  <span className="segmented-label">
                    {t.filters[f]} <span className="segmented-count">{count}</span>
                  </span>
                </button>
              );
            })}
          </div>
          </div>
        </Reveal>

        <motion.ul
          className="projects-grid"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0, transition: transitions.reveal }}
          viewport={{ once: true, margin: "0px 0px -10% 0px" }}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map((project, i) => (
              <ProjectCard
                key={project.id}
                project={project}
                copy={t.items[project.id]}
                openLabel={t.open}
                onOpen={open}
                index={i}
                landing={landing === project.id}
              />
            ))}
          </AnimatePresence>
        </motion.ul>

        {canCollapse && (
          <div className="projects-more">
            <motion.button className="btn btn-ghost" data-magnetic onClick={toggleExpanded} {...pressable}>
              {expanded ? t.showLess : `${t.showAll} (${filtered.length})`}
            </motion.button>
          </div>
        )}
      </div>

      <AnimatePresence onExitComplete={() => triggerRef.current?.focus({ preventScroll: true })}>
        {selected && (
          <ProjectModal
            key="project-modal"
            project={selected}
            copy={t.items[selected.id]}
            t={t}
            onClose={close}
            onNavigate={navigate}
            position={{ n: index + 1, total: deck.length }}
            next={deck.length > 1 ? deck[(index + 1) % deck.length] : null}
            flightFrom={flightIn}
            onLanded={() => {
              setFlightIn(null);
              setLanding(null);
            }}
          />
        )}
      </AnimatePresence>

      {flightOut && (
        <CoverFlight
          flight={flightOut}
          onDone={() => {
            delete document.documentElement.dataset.coverFlight;
            setFlightOut(null);
            setLanding(null);
          }}
        />
      )}
    </section>
  );
};

export default Projects;
