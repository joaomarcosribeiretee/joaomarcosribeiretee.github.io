import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import { FiCheck } from "react-icons/fi";
import FxLayer from "./FxLayer";
import Logo from "../Logo";

// CV download: a sheet of paper with the JM mark rises out of the button, spins once
// in 3D, gets a check stamp and drops back into the button, which then fires two
// confetti cannons and a few stars. The download itself is the link's own job.

const DURATION = 1.7; // seconds
const TIMES = [0, 0.28, 0.58, 0.78, 1];

// white confetti would vanish on the light theme
const confettiColors = () =>
  document.documentElement.dataset.theme === "light"
    ? ["#00739a", "#14161a", "#0070ff"]
    : ["#00bfff", "#ffffff", "#0070ff"];

const fireConfetti = ({ x, y }) => {
  const base = {
    origin: { x: x / window.innerWidth, y: y / window.innerHeight },
    colors: confettiColors(),
    disableForReducedMotion: true,
    ticks: 180,
    zIndex: 3001,
  };
  confetti({ ...base, particleCount: 42, angle: 60, spread: 50, startVelocity: 40 });
  confetti({ ...base, particleCount: 42, angle: 120, spread: 50, startVelocity: 40 });
  confetti({ ...base, particleCount: 16, spread: 360, startVelocity: 16, shapes: ["star"], scalar: 1.3, gravity: 0.6 });
};

const CvSheet = ({ origin }) => (
  <FxLayer>
    <div className="fx-cv-anchor" style={{ left: origin.x, top: origin.y }}>
      <motion.div
        className="fx-cv-sheet"
        initial={{ opacity: 0, y: 0, scale: 0.2, rotateX: 70, rotateY: 0, rotateZ: -12 }}
        animate={{
          opacity: [0, 1, 1, 1, 0],
          y: [0, -190, -205, -180, 0],
          scale: [0.2, 1, 1, 1, 0.12],
          rotateX: [70, 0, 0, 0, 0],
          rotateY: [0, 0, 360, 360, 360],
          rotateZ: [-12, 4, 0, 0, 0],
        }}
        transition={{ duration: DURATION, times: TIMES, ease: "easeInOut" }}
      >
        <div className="fx-cv-head">
          <Logo className="fx-cv-logo" />
          <span className="fx-cv-title" />
        </div>
        <span className="fx-cv-line fx-cv-line--accent" />
        <span className="fx-cv-line" />
        <span className="fx-cv-line fx-cv-line--short" />
        <span className="fx-cv-line" />
        <span className="fx-cv-line fx-cv-line--short" />
        <motion.span
          className="fx-cv-stamp"
          initial={{ scale: 0 }}
          animate={{ scale: [0, 0, 1.3, 1, 1] }}
          transition={{ duration: DURATION, times: [0, 0.58, 0.66, 0.74, 1] }}
        >
          <FiCheck />
        </motion.span>
      </motion.div>
    </div>
  </FxLayer>
);

// Usage: const { fx, celebrate } = useCvFx(); <a onClick={(e) => celebrate(e.currentTarget)} /> ... {fx}
export const useCvFx = () => {
  const [run, setRun] = useState(null); // { key, origin }
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const celebrate = useCallback((button) => {
    if (!button) return;
    const rect = button.getBoundingClientRect();
    const origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    timers.current.forEach(clearTimeout);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    setRun({ key: Date.now(), origin });
    timers.current = [
      // the sheet lands back in the button at ~95% of the flight
      setTimeout(() => fireConfetti(origin), DURATION * 950),
      setTimeout(() => setRun(null), DURATION * 1000 + 200),
    ];
  }, []);

  const fx = <AnimatePresence>{run && <CvSheet key={run.key} origin={run.origin} />}</AnimatePresence>;
  return { fx, celebrate };
};

export default CvSheet;
