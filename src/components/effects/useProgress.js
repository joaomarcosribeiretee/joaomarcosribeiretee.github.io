import { useEffect, useRef } from "react";
import { animate, useMotionValue } from "framer-motion";

// A motion value that runs from 0 to 1 once, starting on mount: `seconds` long, after
// `delay`. Effects derive positions from it with useTransform, so nothing re-renders
// while they play.
export const useProgress = (seconds, { delay = 0, ease = "linear" } = {}) => {
  const value = useMotionValue(0);
  const options = useRef({ duration: seconds, delay, ease });
  useEffect(() => {
    const controls = animate(value, 1, options.current);
    return () => controls.stop();
  }, [value]);
  return value;
};
