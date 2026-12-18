import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import { MotionConfig } from "framer-motion";

import Header from "./components/Header";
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

import Home from "./pages/Home";
import About from "./pages/About";
import Skills from "./pages/Skills";
import Projects from "./pages/Projects";
import Experience from "./pages/Experience";
import Contact from "./pages/Contact";

import "./styles/tokens.css";
import "./styles/App.css";
import "./styles/Cursor.css";

installInputModality();

// star dust behind the page and the cursor's comet tail: decoration, loaded after paint
const Ambient = lazy(() => import("./components/ambient/Ambient"));

const AppContent = () => {
  const recruiter = useRecruiter();
  // recruiter mode skips the intro too
  const [isLoading, setIsLoading] = useState(() => shouldShowIntro() && !isRecruiter());
  const wasRecruiter = useRef(recruiter);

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
            <About />
            <Skills />
            <Projects />
            <Experience />
            <Contact />
          </main>

          <Footer />
          <CommandPaletteHost />
          <GameHost />
          <Magnetic />
          <Suspense fallback={null}>
            <Ambient />
          </Suspense>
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
