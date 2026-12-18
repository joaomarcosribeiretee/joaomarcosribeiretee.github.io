import React, { useEffect, useRef, useState } from "react";
import { FiArrowUpRight, FiBriefcase, FiCheck, FiCopy, FiDownload, FiX } from "react-icons/fi";
import { useT } from "../contexts/LanguageContext";
import { SKILL_CATEGORIES } from "../data/skills";
import { OUTFITS } from "../data/player";
import { asset } from "../lib/asset";
import { cvHref } from "../lib/cv";
import { requestOpenProject } from "../lib/projectsFilter";
import { setRecruiter } from "../lib/recruiter";
import { EMAIL } from "../pages/Contact";
import { SOCIALS } from "./SocialIcons";
import "../styles/RecruiterBrief.css";

// Recruiter mode's summary, opening the page: who, what, best projects, availability,
// résumé and contact, readable in about ten seconds. Everything else stays below, calm.

const FEATURED = ["relampago", "nublar", "medprotocol"];
const CORE_STACK = SKILL_CATEGORIES.flatMap((c) => c.skills.filter((s) => s.primary).map((s) => s.label));
const AVAILABILITY = ["reply", "location", "contract"];

const RecruiterBrief = () => {
  const t = useT("recruiter");
  const home = useT("home");
  const contact = useT("contact");
  const meta = useT("meta");
  const items = useT("projects").items;
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef(0);

  useEffect(() => () => clearTimeout(copiedTimer.current), []);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  };

  return (
    <section id="recruiter" className="recruiter" aria-labelledby="recruiter-title">
      <div className="container">
        <div className="recruiter-card">
          <header className="recruiter-head">
            <p className="recruiter-badge">
              <FiBriefcase aria-hidden="true" /> {t.badge}
              <span className="recruiter-note">· {t.note}</span>
            </p>
            <button type="button" className="recruiter-exit" onClick={() => setRecruiter(false)}>
              <FiX aria-hidden="true" /> {t.exit}
            </button>
          </header>

          <div className="recruiter-grid">
            <div className="recruiter-who">
              <img src={asset(OUTFITS[0].src)} alt="" width="72" height="72" />
              <div>
                <h2 id="recruiter-title" className="recruiter-name">
                  João Marcos Ribeirete Garbelini
                </h2>
                <p className="recruiter-role">{home.role}</p>
              </div>
            </div>

            <dl className="recruiter-facts">
              {home.facts.map((f) => (
                <div key={f.label}>
                  <dt>{f.label}</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>

            <div className="recruiter-block">
              <h3>{t.stackLabel}</h3>
              <ul className="recruiter-chips">
                {CORE_STACK.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>

            <div className="recruiter-block recruiter-block--projects">
              <h3>{t.projectsLabel}</h3>
              <ul className="recruiter-projects">
                {FEATURED.filter((id) => items[id]).map((id) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => requestOpenProject(id)}
                      aria-label={t.openProject.replace("{name}", items[id].title)}
                    >
                      <span className="recruiter-project-text">
                        <strong>{items[id].title}</strong>
                        <span>{items[id].shortDesc}</span>
                      </span>
                      <FiArrowUpRight aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="recruiter-block">
              <h3>{t.availabilityLabel}</h3>
              <ul className="recruiter-avail">
                {AVAILABILITY.map((id) => (
                  <li key={id}>{contact.availability[id]}</li>
                ))}
              </ul>
            </div>

            <div className="recruiter-actions">
              <a className="btn btn-primary" href={cvHref(meta)} download={meta.cvFile} target="_blank" rel="noopener noreferrer">
                <FiDownload aria-hidden="true" /> {contact.downloadCV}
              </a>
              <button type="button" className="btn btn-ghost" onClick={copyEmail} aria-label={contact.copyLabel}>
                {copied ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />} {copied ? contact.copied : EMAIL}
              </button>
              <span className="recruiter-socials">
                {SOCIALS.filter((s) => s.label !== "Instagram").map(({ label, href, Icon }) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
                    <Icon aria-hidden="true" />
                  </a>
                ))}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default RecruiterBrief;
