import React, { useMemo } from "react";
import { motion } from "framer-motion";
import FxLayer from "./FxLayer";
import { EASE_IN_OUT } from "../../lib/motion";

// Contact form success: a paper plane takes off from the send button, does a loop
// and leaves through the top-right corner, drawing its trail. The plane rides the
// same SVG path as the trail (CSS offset-path), banking and growing/shrinking on the
// way for depth. The caller skips it under prefers-reduced-motion.

export const PLANE_DURATION = 1.9; // seconds

const flightPath = ({ x, y }) => {
  const exitX = window.innerWidth + 160;
  return [
    `M ${x} ${y}`,
    `C ${x - 220} ${y - 30}, ${x - 260} ${y - 260}, ${x - 60} ${y - 280}`,
    `C ${x + 140} ${y - 300}, ${x + 160} ${y - 140}, ${x + 40} ${y - 150}`,
    `C ${x - 80} ${y - 160}, ${x + 60} ${y - 420}, ${exitX} ${y - 620}`,
  ].join(" ");
};

const PaperPlane = ({ origin }) => {
  const d = useMemo(() => flightPath(origin), [origin]);
  const flight = { duration: PLANE_DURATION, ease: EASE_IN_OUT };

  return (
    <FxLayer>
      <svg className="fx-plane-trail" width="100%" height="100%">
        <motion.path
          d={d}
          initial={{ pathLength: 0, opacity: 0.6 }}
          animate={{ pathLength: 1, opacity: [0.6, 0.6, 0] }}
          transition={{ pathLength: flight, opacity: { duration: PLANE_DURATION + 0.4, times: [0, 0.75, 1] } }}
        />
      </svg>
      <motion.div
        className="fx-plane"
        style={{ offsetPath: `path("${d}")` }}
        initial={{ offsetDistance: "0%" }}
        animate={{ offsetDistance: "100%" }}
        transition={flight}
      >
        <motion.svg
          viewBox="0 0 64 40"
          width="60"
          height="38"
          initial={{ scale: 0.4 }}
          animate={{ scale: [0.4, 1.3, 1, 1.15, 0.7], rotateX: [0, 55, -35, 25, 0] }}
          transition={{ duration: PLANE_DURATION, ease: "easeInOut" }}
        >
          <polygon className="fx-plane-under" points="4,36 64,20 24,29" />
          <polygon className="fx-plane-keel" points="18,20 64,20 24,29" />
          <polygon className="fx-plane-top" points="2,4 64,20 18,20" />
        </motion.svg>
      </motion.div>
    </FxLayer>
  );
};

export default PaperPlane;
