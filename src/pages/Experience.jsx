import React, { useId, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { FiBriefcase, FiBookOpen, FiChevronDown } from "react-icons/fi";
import GithubActivity from "../components/GithubActivity";
import SectionHeader from "../components/SectionHeader";
import Reveal from "../components/Reveal";
import { useT } from "../contexts/LanguageContext";
import { scrollToSection } from "../components/Header";
import { BugHit, useBug } from "../game/Bug";
import { requestProjectsFilter } from "../lib/projectsFilter";
import { DUR, EASE_OUT, transitions } from "../lib/motion";
import "../styles/Experience.css";

const TRACK_INSET = 8; // px the track starts below the list's top (and ends above its bottom)

// ---------- time axis ----------
// Periods are years only ("2023 · 2025", "2025 · atual"): a role runs from the start of
// its first year to the start of its last, and the current one runs up to today.
const today = () => {
  const d = new Date();
  const start = new Date(d.getFullYear(), 0, 1);
  return d.getFullYear() + (d - start) / (365.25 * 24 * 3600 * 1000);
};

const spanOf = (item, now) => {
  const [from, to] = (item.period.match(/\d{4}/g) ?? []).map(Number);
  if (!from) return null;
  return { from, to: item.current || !to ? now : to };
};

const axisOf = (items) => {
  const now = today();
  const spans = items.map((item) => spanOf(item, now)).filter(Boolean);
  if (!spans.length) return null;
  const min = Math.min(...spans.map((sp) => sp.from));
  const years = Array.from({ length: Math.floor(now) - min + 1 }, (_, i) => min + i);
  return { min, now, years, at: (y) => (y - min) / (now - min) };
};

// years since the first job (same rule as the About sheet)
const yearsSince = (work) =>
  new Date().getFullYear() - Math.min(...work.map((w) => parseInt(w.period, 10)).filter(Number.isFinite));

const Axis = ({ axis }) => (
  <div className="timeline-axis" aria-hidden="true">
    {axis.years.map((y) => (
      <span key={y} style={{ left: `${axis.at(y) * 100}%` }}>
        {y}
      </span>
    ))}
  </div>
);

// Where the role sits on the shared axis. Grows in when the card scrolls into view.
const Span = ({ item, axis }) => {
  const reduce = useReducedMotion();
  const sp = spanOf(item, axis.now);
  if (!sp) return null;
  const left = axis.at(sp.from);
  const width = Math.max(0.02, axis.at(sp.to) - left);
  return (
    <div className="timeline-span" aria-hidden="true">
      {axis.years.map((y) => (
        <i key={y} className="timeline-span-tick" style={{ left: `${axis.at(y) * 100}%` }} />
      ))}
      <motion.span
        className={`timeline-span-bar ${item.current ? "is-current" : ""}`}
        style={{ left: `${left * 100}%`, width: `${width * 100}%`, originX: 0 }}
        initial={reduce ? false : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, margin: "0px 0px -10% 0px" }}
        transition={{ duration: DUR.reveal * 1.4, ease: EASE_OUT, delay: 0.15 }}
      />
    </div>
  );
};

// A card's longer list (deliveries, projects), opened from its footer.
const Details = ({ id, items, open }) => {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          id={id}
          className="timeline-details"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={reduce ? { duration: 0 } : transitions.layout}
        >
          <ul>
            {items.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const Card = ({ item, copy, axis }) => {
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const hasDetails = item.details?.length > 0;
  return (
    <div className={`timeline-card ${open ? "is-open" : ""}`} onPointerMove={spotlight}>
      <p className="timeline-period">{item.period}</p>
      <h3 className="timeline-role">{item.role}</h3>
      <p className="timeline-company">{item.company}</p>
      {axis && <Span item={item} axis={axis} />}
      <p className="timeline-desc">{item.description}</p>

      {item.chips?.length > 0 && (
        <ul className="timeline-chips" aria-label={copy.techLabel}>
          {item.chips.map((chip) => (
            <li key={chip}>{chip}</li>
          ))}
        </ul>
      )}

      {hasDetails && <Details id={detailsId} items={item.details} open={open} />}

      {(item.filterLink || hasDetails) && (
        <div className="timeline-foot">
          {item.filterLink && (
            <a
              className="timeline-link"
              href="#projects"
              aria-label={copy.projectsLinkLabel}
              onClick={(e) => {
                e.preventDefault();
                requestProjectsFilter(item.filterLink);
                scrollToSection("projects");
              }}
            >
              {copy.projectsLink}
            </a>
          )}
          {hasDetails && (
            <button
              type="button"
              className="timeline-more"
              aria-expanded={open}
              aria-controls={open ? detailsId : undefined}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? copy.less : copy.more}
              <FiChevronDown aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

// The card lights up under the mouse (CSS reads --mx/--my).
const spotlight = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
};

// A vertical timeline whose line fills as the user scrolls through it. A glowing head
// rides the end of the fill, and each dot lights up once the line reaches it.
const Timeline = ({ label, total, Icon, items, copy, axis, offset = 0, bugFirstDot = false }) => {
  const ref = useRef(null);
  // bug hunt: the first dot slipped off the line
  const dotBug = useBug("dot") && bugFirstDot;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 60%"] });
  const headTop = useTransform(scrollYProgress, (v) => `${v * 100}%`);
  const headOpacity = useTransform(scrollYProgress, [0, 0.02, 0.98, 1], [0, 1, 1, 0]);

  // dots are toggled straight on the DOM: no re-render while scrolling
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const list = ref.current;
    if (!list) return;
    const track = list.offsetHeight - TRACK_INSET * 2;
    list.querySelectorAll(".timeline-dot").forEach((dot) => {
      const center = dot.parentElement.offsetTop + dot.offsetTop + dot.offsetHeight / 2;
      dot.classList.toggle("is-reached", v * track >= center - TRACK_INSET - 1);
    });
  });

  return (
    <div className="timeline-col">
      <Reveal className="timeline-label" index={offset}>
        <Icon aria-hidden="true" /> {label}
        {total && <span className="timeline-total">{total}</span>}
      </Reveal>
      {axis && (
        <Reveal className="timeline-axis-row" index={offset}>
          <Axis axis={axis} />
        </Reveal>
      )}

      <ol className="timeline" ref={ref}>
        <span className="timeline-track" aria-hidden="true">
          <motion.span className="timeline-fill" style={{ scaleY: scrollYProgress }} />
        </span>
        <span className="timeline-rail" aria-hidden="true">
          <motion.span className="timeline-head" style={{ top: headTop, opacity: headOpacity }} />
        </span>

        {items.map((item, i) => (
          <Reveal as="li" key={`${item.company}-${item.role}`} index={offset + i + 1} className="timeline-item">
            {/* data-bugged, not a class: the dots' classes are toggled straight on the DOM */}
            <span
              className={`timeline-dot ${item.current ? "is-current" : ""}`}
              data-bugged={dotBug && i === 0 ? "" : undefined}
              aria-hidden="true"
            />
            {dotBug && i === 0 && <BugHit id="dot" />}
            <Card item={item} copy={copy} axis={axis} />
          </Reveal>
        ))}
      </ol>
    </div>
  );
};

const Experience = () => {
  const t = useT("experience");
  // one axis for both columns, so a year sits at the same place on every bar
  const axis = axisOf([...t.work, ...t.education]);
  const total = t.total.replace("{n}", yearsSince(t.work));

  return (
    <section id="experience" className="section experience" aria-labelledby="experience-title">
      <div className="container">
        <SectionHeader id="experience-title" title={t.title} subtitle={t.subtitle} />
        <div className="experience-grid">
          <Timeline
            label={t.workLabel}
            total={total}
            Icon={FiBriefcase}
            items={t.work}
            copy={t}
            axis={axis}
            bugFirstDot
          />
          <Timeline
            label={t.educationLabel}
            Icon={FiBookOpen}
            items={t.education}
            copy={t}
            axis={axis}
            offset={1}
          />
        </div>
        <GithubActivity />
      </div>
    </section>
  );
};

export default Experience;
