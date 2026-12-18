import React, { useState } from "react";
import { useRecruiter } from "../../lib/recruiter";
import StarDust from "./StarDust";
import StarField from "./StarField";
import CursorComet from "./CursorComet";
import TouchSpark from "./TouchSpark";
import "../../styles/Ambient.css";

// Decorative layers over and under the whole page, loaded once the page has settled
// (App.jsx). With a mouse: the canvas star dust (the mouse pushes it around) and the
// comet tail behind the cursor. On touch screens: the light star field (painted once,
// moved by the compositor) and a spark where a tap lands. Reduced motion keeps a still
// field and nothing that follows the pointer; recruiter mode turns everything off.

const readEnv = () => {
  const mq = (q) => window.matchMedia(q).matches;
  return {
    reduced: mq("(prefers-reduced-motion: reduce)"),
    mouse: mq("(hover: hover) and (pointer: fine)"),
    sparse: (navigator.hardwareConcurrency || 4) <= 4 || window.innerWidth < 720,
  };
};

const Ambient = () => {
  const recruiter = useRecruiter();
  const [env] = useState(readEnv);
  if (recruiter) return null;
  if (!env.mouse) {
    return (
      <>
        <StarField />
        {!env.reduced && <TouchSpark />}
      </>
    );
  }
  return (
    <>
      <StarDust still={env.reduced} sparse={env.sparse} interactive />
      {!env.reduced && <CursorComet />}
    </>
  );
};

export default Ambient;
