import React, { useRef } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { FiBriefcase, FiBookOpen } from "react-icons/fi";
import SectionHeader from "../components/SectionHeader";
import Reveal from "../components/Reveal";
import { useT } from "../contexts/LanguageContext";
import { scrollToSection } from "../components/Header";
import { BugHit, useBug } from "../game/Bug";
import { requestProjectsFilter } from "../lib/projectsFilter";
import "../styles/Experience.css";

const TRACK_INSET = 8; // px the track starts below the list's top (and ends above its bottom)

// The card lights up under the mouse (CSS reads --mx/--my).
const spotlight = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
};

// A vertical timeline whose line fills as the user scrolls through it. A glowing head
// rides the end of the fill, and each dot lights up once the line reaches it.
const Timeline = ({ label, Icon, items, copy, offset = 0, bugFirstDot = false }) => {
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
      </Reveal>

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
            <div className="timeline-card" onPointerMove={spotlight}>
              <p className="timeline-period">{item.period}</p>
              <h3 className="timeline-role">{item.role}</h3>
              <p className="timeline-company">{item.company}</p>
              <p className="timeline-desc">{item.description}</p>

              {item.chips?.length > 0 && (
                <ul className="timeline-chips" aria-label={copy.techLabel}>
                  {item.chips.map((chip) => (
                    <li key={chip}>{chip}</li>
                  ))}
                </ul>
              )}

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
            </div>
          </Reveal>
        ))}
      </ol>
    </div>
  );
};

const Experience = () => {
  const t = useT("experience");

  return (
    <section id="experience" className="section experience" aria-labelledby="experience-title">
      <div className="container">
        <SectionHeader id="experience-title" title={t.title} subtitle={t.subtitle} />
        <div className="experience-grid">
          <Timeline label={t.workLabel} Icon={FiBriefcase} items={t.work} copy={t} bugFirstDot />
          <Timeline label={t.educationLabel} Icon={FiBookOpen} items={t.education} copy={t} offset={1} />
        </div>
      </div>
    </section>
  );
};

export default Experience;
