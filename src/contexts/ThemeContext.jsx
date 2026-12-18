import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { track } from "../game/store";
import { DUR, EASE_IN_OUT } from "../lib/motion";
import { isRecruiter } from "../lib/recruiter";

// Dark is the default. The choice is saved in localStorage and applied as
// <html data-theme="dark|light">; index.html applies it before first paint.
const STORAGE_KEY = "portfolio-theme";
const META_COLOR = { dark: "#09090b", light: "#f6f7f9" };

// The new theme spreads in a circle from where it was asked for (the toggle), with the
// View Transitions API. Without it, with reduced motion or in recruiter mode, colours
// just ease across (the .theme-switching class in App.css).
const canReveal = () =>
  typeof document.startViewTransition === "function" &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
  !isRecruiter();

const reveal = (origin, swap) => {
  const x = origin?.x ?? window.innerWidth - 64;
  const y = origin?.y ?? 32;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const transition = document.startViewTransition(swap);
  transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        {
          duration: DUR.themeReveal * 1000,
          easing: `cubic-bezier(${EASE_IN_OUT.join(", ")})`,
          pseudoElement: "::view-transition-new(root)",
        }
      );
    })
    .catch(() => {}); // skipped (e.g. the tab was hidden): the theme still changed
};

const ThemeContext = createContext();

const readSaved = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(readSaved);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", META_COLOR[theme]);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // storage blocked: the theme just won't persist
    }
  }, [theme]);

  /** origin: { x, y } in the viewport, where the circle starts (optional) */
  const toggleTheme = useCallback((origin) => {
    const root = document.documentElement;
    const next = themeRef.current === "dark" ? "light" : "dark";
    track("theme");
    if (canReveal()) {
      // the DOM must hold the new theme when the callback returns
      reveal(origin, () => {
        root.dataset.theme = next;
        flushSync(() => setTheme(next));
      });
      return;
    }
    // a short-lived class lets colours ease between themes (see App.css)
    root.classList.add("theme-switching");
    setTimeout(() => root.classList.remove("theme-switching"), 400);
    setTheme(next);
  }, []);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within a ThemeProvider");
  return context;
};
