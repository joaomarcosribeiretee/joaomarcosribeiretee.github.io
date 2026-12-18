import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Command } from "cmdk";
import {
  FiAward,
  FiBriefcase,
  FiCopy,
  FiDownload,
  FiFolder,
  FiGlobe,
  FiGrid,
  FiHome,
  FiMail,
  FiMoon,
  FiSearch,
  FiSun,
  FiUser,
  FiUserCheck,
  FiZap,
} from "react-icons/fi";
import { useLanguage, useT } from "../contexts/LanguageContext";
import { useTheme } from "../contexts/ThemeContext";
import { projects } from "../data/projects";
import { openGamePanel } from "../game/events";
import { cvHref } from "../lib/cv";
import { isMac } from "../lib/commandPalette";
import { requestOpenProject } from "../lib/projectsFilter";
import { setRecruiter, useRecruiter } from "../lib/recruiter";
import { DUR, EASE_OUT, transitions } from "../lib/motion";
import { EMAIL } from "../pages/Contact";
import { SECTIONS, scrollToSection } from "./Header";
import { SOCIALS } from "./SocialIcons";
import "../styles/CommandPalette.css";

// ⌘K / Ctrl+K palette: jump to a section or a project case, switch theme or language,
// download the résumé, copy the email, open a profile. Anything can open it with
// openCommandPalette() from src/lib/commandPalette.js (the header button does).
// It is code-split: CommandPaletteHost loads it the first time it opens.

const SECTION_ICONS = { home: FiHome, about: FiUser, skills: FiZap, projects: FiGrid, experience: FiBriefcase, contact: FiMail };

const Item = ({ icon: Icon, children, hint, ...rest }) => (
  <Command.Item className="palette-item" {...rest}>
    <Icon aria-hidden="true" className="palette-item-icon" />
    <span className="palette-item-label">{children}</span>
    {hint && <span className="palette-item-hint">{hint}</span>}
  </Command.Item>
);

// Loaded on first use (see CommandPaletteHost): `open` and `close` come from the host,
// which also owns the shortcut and the element focus returns to.
const CommandPalette = ({ open, close, returnFocus }) => {
  const t = useT("palette");
  const nav = useT("header");
  const meta = useT("meta");
  const items = useT("projects").items;
  const { language, setLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const recruiter = useRecruiter();
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    setQuery("");
    setCopied(false);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  // close first, then act once the page is unlocked
  const run = (action) => () => {
    close();
    requestAnimationFrame(action);
  };

  const downloadCV = () => {
    const a = document.createElement("a");
    a.href = cvHref(meta);
    a.download = meta.cvFile;
    a.rel = "noopener";
    a.click();
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      setTimeout(close, DUR.reveal * 1000);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  };

  return (
    <AnimatePresence onExitComplete={() => returnFocus.current?.focus?.({ preventScroll: true })}>
      {open && (
        <motion.div
          className="palette-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: transitions.fast }}
          exit={{ opacity: 0, transition: transitions.fast }}
          onClick={close}
        >
          <motion.div
            className="palette"
            role="dialog"
            aria-modal="true"
            aria-label={t.label}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: DUR.base, ease: EASE_OUT } }}
            exit={{ opacity: 0, scale: 0.98, transition: transitions.fast }}
          >
            <Command label={t.label} loop>
              <div className="palette-search">
                <FiSearch aria-hidden="true" />
                <Command.Input autoFocus value={query} onValueChange={setQuery} placeholder={t.placeholder} />
                <kbd className="palette-esc">esc</kbd>
              </div>

              <Command.List className="palette-list" data-lenis-prevent>
                <Command.Empty className="palette-empty">{t.empty}</Command.Empty>

                <Command.Group heading={t.groups.navigate}>
                  {SECTIONS.map((id) => (
                    <Item key={id} value={`section ${nav[id]}`} icon={SECTION_ICONS[id]} onSelect={run(() => scrollToSection(id))}>
                      {nav[id]}
                    </Item>
                  ))}
                </Command.Group>

                <Command.Group heading={t.groups.projects}>
                  {projects.map((p) => (
                    <Item
                      key={p.id}
                      value={`project ${items[p.id].title}`}
                      keywords={p.stack}
                      icon={FiFolder}
                      hint={p.year}
                      onSelect={run(() => requestOpenProject(p.id))}
                    >
                      {items[p.id].title}
                    </Item>
                  ))}
                </Command.Group>

                <Command.Group heading={t.groups.actions}>
                  <Item value="theme" keywords={["dark", "light", "tema", "escuro", "claro"]} icon={theme === "dark" ? FiSun : FiMoon} onSelect={run(toggleTheme)}>
                    {theme === "dark" ? nav.themeToLight : nav.themeToDark}
                  </Item>
                  <Item value="language" keywords={["idioma", "language", "english", "português"]} icon={FiGlobe} onSelect={run(() => setLanguage(language === "pt" ? "en" : "pt"))}>
                    {t.language}
                  </Item>
                  <Item value="cv" keywords={["cv", "resume", "currículo", "pdf"]} icon={FiDownload} onSelect={run(downloadCV)}>
                    {t.downloadCV}
                  </Item>
                  <Item value="email" keywords={["email", "contato", "contact"]} icon={FiCopy} hint={copied ? t.copied : EMAIL} onSelect={copyEmail}>
                    {t.copyEmail}
                  </Item>
                  <Item
                    value="recruiter"
                    keywords={["recrutador", "recruiter", "resumo", "summary", "rh", "hr"]}
                    icon={FiUserCheck}
                    onSelect={run(() => setRecruiter(!recruiter))}
                  >
                    {recruiter ? t.recruiterOff : t.recruiterOn}
                  </Item>
                  {!recruiter && (
                    <Item
                      value="achievements"
                      keywords={["conquistas", "achievements", "xp", "bugs", "game", "jogo", "nível", "level"]}
                      icon={FiAward}
                      onSelect={run(openGamePanel)}
                    >
                      {t.achievements}
                    </Item>
                  )}
                </Command.Group>

                <Command.Group heading={t.groups.links}>
                  {SOCIALS.map(({ label, href, Icon }) => (
                    <Item key={label} value={`link ${label}`} icon={Icon} hint="↗" onSelect={run(() => window.open(href, "_blank", "noopener,noreferrer"))}>
                      {label}
                    </Item>
                  ))}
                </Command.Group>
              </Command.List>

              <div className="palette-footer" aria-hidden="true">
                <span>
                  <kbd>↑</kbd>
                  <kbd>↓</kbd> {t.hints.move}
                </span>
                <span>
                  <kbd>↵</kbd> {t.hints.select}
                </span>
                <span>
                  <kbd>{isMac() ? "⌘" : "Ctrl"}</kbd>
                  <kbd>K</kbd> {t.hints.toggle}
                </span>
              </div>
            </Command>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CommandPalette;
