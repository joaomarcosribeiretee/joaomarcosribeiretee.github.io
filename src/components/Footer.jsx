import React from "react";
import { FiArrowUp } from "react-icons/fi";
import SocialIcons from "./SocialIcons";
import QualitySeal from "./QualitySeal";
import { scrollToSection } from "./Header";
import { useT } from "../contexts/LanguageContext";
import { BugHit, useBug } from "../game/Bug";
import "../styles/Footer.css";

const Footer = () => {
  const t = useT("footer");
  const yearBug = useBug("year");

  return (
    <footer className="footer">
      <div className="footer-inner container">
        <p className="footer-copy">
          ©{" "}
          {yearBug ? (
            // bug hunt: the year fell back to the Unix epoch
            <span className="bug-host">
              <span className="bug-glitch">1970</span>
              <BugHit id="year" />
            </span>
          ) : (
            new Date().getFullYear()
          )}{" "}
          João Marcos Ribeirete Garbelini · {t.built}
        </p>
        <div className="footer-actions">
          <SocialIcons variant="inline" />
          <button className="btn btn-ghost btn-sm" data-magnetic onClick={() => scrollToSection("home")}>
            <FiArrowUp aria-hidden="true" /> {t.top}
          </button>
        </div>
      </div>
      <div className="container">
        <QualitySeal />
      </div>
    </footer>
  );
};

export default Footer;
