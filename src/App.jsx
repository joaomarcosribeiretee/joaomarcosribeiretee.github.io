import React, { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";

import Header from "./components/Header";
import LoadingScreen, { shouldShowIntro } from "./components/LoadingScreen";
import SocialIcons from "./components/SocialIcons";
import Footer from "./components/Footer";
import Magnetic from "./components/motion/Magnetic";
import CommandPaletteHost from "./components/CommandPaletteHost";
import { LanguageProvider } from "./contexts/LanguageContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { installInputModality } from "./lib/inputModality";
import { startSmoothScroll } from "./lib/smoothScroll";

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

const AppContent = () => {
  const [isLoading, setIsLoading] = useState(shouldShowIntro);

  useEffect(() => {
    if (!isLoading) startSmoothScroll();
  }, [isLoading]);

  if (isLoading) return <LoadingScreen onLoadingComplete={() => setIsLoading(false)} />;

  return (
    <div className="app-container">
      <Header />
      <SocialIcons variant="rail" />

      <main>
        <Home />
        <About />
        <Skills />
        <Projects />
        <Experience />
        <Contact />
      </main>

      <Footer />
      <CommandPaletteHost />
      <Magnetic />
    </div>
  );
};

const App = () => (
  <LanguageProvider>
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <AppContent />
      </MotionConfig>
    </ThemeProvider>
  </LanguageProvider>
);

export default App;
