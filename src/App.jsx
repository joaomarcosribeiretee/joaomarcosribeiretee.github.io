import React, { Suspense, lazy, startTransition, useEffect, useRef, useState } from "react";
import { MotionConfig } from "framer-motion";

import Header, { SECTIONS } from "./components/Header";
import LoadingScreen, { shouldShowIntro } from "./components/LoadingScreen";
import SocialIcons from "./components/SocialIcons";
import Footer from "./components/Footer";
import Magnetic from "./components/motion/Magnetic";
import CommandPaletteHost from "./components/CommandPaletteHost";
import RecruiterBrief from "./components/RecruiterBrief";
import GameHost from "./game/GameHost";
import { LanguageProvider } from "./contexts/LanguageContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { installInputModality } from "./lib/inputModality";
import { isRecruiter, useRecruiter } from "./lib/recruiter";
import { setSmoothScroll } from "./lib/smoothScroll";
import { prefersLightweight, useSettled } from "./lib/settled";
import { markSectionsReadyWhenPresent } from "./lib/sections";

import Home from "./pages/Home";

import "./styles/tokens.css";
import "./styles/App.css";
import "./styles/Cursor.css";

installInputModality();

// star dust behind the page and the cursor's comet tail (or the tap spark on touch
// screens): decoration, fetched once the page has settled
const Ambient = lazy(() => import("./components/ambient/Ambient"));

// The visitor already waited for a slow connection or phone: no intro on top of that.
const ARRIVED_LATE_MS = 2500;
// Below the hero, each section is its own chunk: all requested together once the hero is
// up, then mounted one at a time (see AppContent).
const SECTION_IMPORTS = [
  () => import("./pages/About"),
  () => import("./pages/Skills"),
  () => import("./pages/Projects"),
  () => import("./pages/Experience"),
  () => import("./pages/Contact"),
];
const BELOW_FOLD = SECTION_IMPORTS.map((load) => lazy(load));
const preloadSections = () => SECTION_IMPORTS.forEach((load) => load().catch(() => {}));
const nextIdle = (fn) =>
  "requestIdleCallback" in window ? window.requestIdleCallback(fn, { timeout: 300 }) : window.setTimeout(fn, 16);
const cancelIdle = (id) =>
  "cancelIdleCallback" in window ? window.cancelIdleCallback(id) : window.clearTimeout(id);
const arrivedLate = () => performance.now() > ARRIVED_LATE_MS || prefersLightweight();

const AppContent = () => {
  const recruiter = useRecruiter();
  // recruiter mode skips the intro too
  const [isLoading, setIsLoading] = useState(() => shouldShowIntro() && !isRecruiter() && !arrivedLate());
  // the hero renders first; the sections below it follow one at a time, each in an
  // idle moment, so no single render blocks the main thread for long
  const [mounted, setMounted] = useState(0);
  const rest = mounted >= BELOW_FOLD.length;
  const wasRecruiter = useRef(recruiter);
  const settled = useSettled();

  useEffect(() => {
    if (!isLoading) preloadSections();
  }, [isLoading]);

  useEffect(() => {
    if (isLoading || rest) return undefined;
    // after the frame that shows the previous step, in the next idle moment
    let id = 0;
    const frame = requestAnimationFrame(() => {
      id = nextIdle(() => startTransition(() => setMounted((n) => n + 1)));
    });
    return () => {
      cancelAnimationFrame(frame);
      cancelIdle(id);
    };
  }, [isLoading, mounted, rest]);

  useEffect(() => (rest ? markSectionsReadyWhenPresent(SECTIONS) : undefined), [rest]);

  useEffect(() => {
    if (!isLoading) setSmoothScroll(!recruiter);
  }, [isLoading, recruiter]);

  // turned on mid-page (⌘K, the hero link): bring the summary into view
  useEffect(() => {
    if (recruiter && !wasRecruiter.current) window.scrollTo({ top: 0, behavior: "auto" });
    wasRecruiter.current = recruiter;
  }, [recruiter]);

  return (
    // recruiter mode asks for the calm of reduced motion
    <MotionConfig reducedMotion={recruiter ? "always" : "user"}>
      {isLoading ? (
        <LoadingScreen onLoadingComplete={() => setIsLoading(false)} />
      ) : (
        <div className="app-container">
          <Header />
          <SocialIcons variant="rail" />

          <main>
            {recruiter && <RecruiterBrief />}
            <Home />
            {BELOW_FOLD.slice(0, mounted).map((Section, i) => (
              <Suspense key={i} fallback={<div className="sections-pending" aria-hidden="true" />}>
                <Section />
              </Suspense>
            ))}
            {!rest && <div className="sections-pending" aria-hidden="true" />}
          </main>

          {rest && <Footer />}
          <CommandPaletteHost />
          <GameHost />
          <Magnetic />
          {settled && (
            <Suspense fallback={null}>
              <Ambient />
            </Suspense>
          )}
        </div>
      )}
    </MotionConfig>
  );
};

const App = () => (
  <LanguageProvider>
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  </LanguageProvider>
);

export default App;
