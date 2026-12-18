import React, { useEffect, useState } from "react";
import { FiCheckCircle, FiZap } from "react-icons/fi";
import { useLanguage } from "../contexts/LanguageContext";
import { translations } from "../translations";
import { asset } from "../lib/asset";

// The site's own quality seal, in the footer: the end-to-end tests that passed and the
// Lighthouse scores measured at deploy, desktop and mobile (scripts/quality.mjs writes
// data/quality.json), plus how long this very visit took to load. Without the file only
// the load time shows.

const SCORES = ["performance", "accessibility", "bestPractices", "seo"];
const RING = 2 * Math.PI * 15; // circumference of the score ring (r = 15)

// Lighthouse's own bands: 90+ good, 50+ fair, below poor
const band = (score) => (score >= 90 ? "good" : score >= 50 ? "fair" : "poor");

const useQuality = () => {
  const [data, setData] = useState(null);
  useEffect(() => {
    let alive = true;
    fetch(asset("/data/quality.json"))
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => alive && setData(json))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return data;
};

// seconds from navigation start to the load event of this visit
const useLoadTime = () => {
  const [seconds, setSeconds] = useState(null);
  useEffect(() => {
    const read = () => {
      const nav = performance.getEntriesByType?.("navigation")[0];
      if (nav?.loadEventEnd > 0) setSeconds(nav.loadEventEnd / 1000);
    };
    if (document.readyState === "complete") {
      // loadEventEnd is set right after the load handlers finish
      const id = setTimeout(read, 0);
      return () => clearTimeout(id);
    }
    const onLoad = () => setTimeout(read, 0);
    window.addEventListener("load", onLoad, { once: true });
    return () => window.removeEventListener("load", onLoad);
  }, []);
  return seconds;
};

const Score = ({ value, label }) => (
  <li className={`seal-score is-${band(value)}`} title={`${label}: ${value}`}>
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <circle className="seal-score-track" cx="18" cy="18" r="15" />
      <circle
        className="seal-score-arc"
        cx="18"
        cy="18"
        r="15"
        strokeDasharray={RING}
        strokeDashoffset={RING * (1 - value / 100)}
      />
    </svg>
    <span className="seal-score-value" aria-hidden="true">
      {value}
    </span>
    <span className="sr-only">
      {label}: {value}
    </span>
  </li>
);

const QualitySeal = () => {
  const { language } = useLanguage();
  const t = translations[language].footer.seal;
  const locale = translations[language].meta.htmlLang;
  const data = useQuality();
  const load = useLoadTime();

  const tests = data?.tests;
  const scores = data?.lighthouse;
  const mobile = data?.lighthouseMobile;
  const number = (v) => v.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const date = data?.at && new Date(data.at).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });

  if (!tests && !scores && load == null) return null;

  return (
    <section className="seal" aria-label={t.label}>
      {tests && (
        <p className="seal-chip seal-chip--tests">
          <FiCheckCircle aria-hidden="true" />
          {t.tests.replace("{p}", tests.passed).replace("{t}", tests.total)}
        </p>
      )}
      {scores && (
        <div className="seal-chip seal-chip--lighthouse">
          <span className="seal-chip-label">{t.lighthouse}</span>
          <ul className="seal-scores">
            {SCORES.map((id) => (
              <Score key={id} value={scores[id]} label={t.scores[id]} />
            ))}
          </ul>
        </div>
      )}
      {mobile && (
        <div className="seal-chip seal-chip--lighthouse">
          <span className="seal-chip-label">{t.mobile}</span>
          <ul className="seal-scores">
            <Score value={mobile.performance} label={`${t.mobile} · ${t.scores.performance}`} />
          </ul>
        </div>
      )}
      {load != null && (
        <p className="seal-chip seal-chip--load">
          <FiZap aria-hidden="true" />
          {t.load.replace("{s}", number(load))}
        </p>
      )}
      {date && <p className="seal-note">{t.measured.replace("{d}", date)}</p>}
    </section>
  );
};

export default QualitySeal;
