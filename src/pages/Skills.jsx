import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import SectionHeader from "../components/SectionHeader";
import Reveal from "../components/Reveal";
import { useT } from "../contexts/LanguageContext";
import { SKILL_CATEGORIES } from "../data/skills";
import { BugHit, useBug } from "../game/Bug";
import "../styles/Skills.css";

const SkillsWeb = lazy(() => import("../components/skillsWeb/SkillsWeb"));
const TouchWeb = lazy(() => import("../components/skillsWeb/TouchWeb"));

// Wide screens with a mouse get the playable web; touch and small screens a lighter
// one (tap and swipe), above the grid.
const canPlay = () => window.matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)").matches;

// Mount the web shortly before the section scrolls into view, not on page load.
const useNearViewport = (ref, enabled) => {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "400px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, enabled]);
  return near;
};

const describe = (cat, copy) =>
  cat.id === "qa" && !cat.skills.some((s) => s.evals) ? copy.descriptionNoEvals : copy.description;

const SkillChip = ({ skill, coreLabel }) => {
  const { label, icon: Icon, primary } = skill;
  return (
    <li className={`skill-chip ${primary ? "is-primary" : ""}`} title={primary ? coreLabel : undefined}>
      <Icon aria-hidden="true" focusable="false" />
      <span>{label}</span>
      {primary && <span className="skill-sr">({coreLabel})</span>}
    </li>
  );
};

// The stage's text column before the web's code arrives (same layout, so nothing jumps).
const StageCopy = ({ children }) => (
  <div className="skills-overlay container">
    <div className="skills-copy">{children}</div>
  </div>
);

const Skills = () => {
  const t = useT("skills");
  const sectionRef = useRef(null);
  const [playable] = useState(canPlay);
  const near = useNearViewport(sectionRef, playable);
  const nearTouch = useNearViewport(sectionRef, !playable);
  const undefinedBug = useBug("undefined");
  // bug hunt: the subtitle ends in a glitched "undefined"
  const [before, after] = t.subtitleBug.split("{bug}");
  const subtitle = undefinedBug ? (
    <>
      {before}
      <span className="bug-host">
        <span className="bug-glitch">undefined</span>
        <BugHit id="undefined" />
      </span>
      {after}
    </>
  ) : (
    t.subtitle
  );
  const header = <SectionHeader id="skills-title" title={t.title} subtitle={subtitle} />;

  return (
    <section
      id="skills"
      className={`section skills ${playable ? "has-stage" : ""}`}
      aria-labelledby="skills-title"
      ref={sectionRef}
    >
      {/* desktop with a mouse: the heading sits beside the playable web, edge to edge */}
      {playable && (
        <div className="skills-stage">
          {near ? (
            <Suspense fallback={<StageCopy>{header}</StageCopy>}>
              <SkillsWeb labels={t.play}>{header}</SkillsWeb>
            </Suspense>
          ) : (
            <StageCopy>{header}</StageCopy>
          )}
        </div>
      )}

      <div className="container">
        {!playable && header}

        {/* touch screens: the light web; its box is reserved so nothing jumps when it arrives */}
        {!playable && (
          <div className="touch-web">
            {nearTouch ? (
              <Suspense fallback={<div className="touch-web-stage" />}>
                <TouchWeb labels={t.play} />
              </Suspense>
            ) : (
              <div className="touch-web-stage" />
            )}
            <p className="touch-web-hint">{t.play.touchHint}</p>
          </div>
        )}

        {/* a spec sheet: one row per category, name and count on the left, chips on the right */}
        <div className="skills-sheet">
          {SKILL_CATEGORIES.map((cat, i) => {
            const copy = t.categories[cat.id];
            return (
              <Reveal
                as="article"
                key={cat.id}
                index={i}
                className="skill-row"
                aria-labelledby={`skills-${cat.id}`}
              >
                <header className="skill-row-head">
                  <span className="skill-row-index" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 id={`skills-${cat.id}`}>{copy.label}</h3>
                  <p className="skill-row-desc">{describe(cat, copy)}</p>
                  <p className="skill-row-count">{t.count.replace("{n}", cat.skills.length)}</p>
                </header>
                <ul className="skill-list">
                  {cat.skills.map((skill) => (
                    <SkillChip key={skill.id} skill={skill} coreLabel={t.coreTech} />
                  ))}
                </ul>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Skills;
