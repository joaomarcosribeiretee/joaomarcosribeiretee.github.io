import React, { useState } from "react";
import { useRecruiter } from "../../lib/recruiter";
import StarDust from "./StarDust";
import CursorComet from "./CursorComet";
import "../../styles/Ambient.css";

// Decorative layers over and under the whole page, loaded after first paint (App.jsx):
// the star dust behind every section and the comet tail behind the mouse cursor.
// Recruiter mode turns both off; reduced motion keeps a still dust and no tail.

const readEnv = () => {
  const mq = (q) => window.matchMedia(q).matches;
  return {
    reduced: mq("(prefers-reduced-motion: reduce)"),
    mouse: mq("(hover: hover) and (pointer: fine)"),
    sparse: mq("(pointer: coarse)") || (navigator.hardwareConcurrency || 4) <= 4 || window.innerWidth < 720,
  };
};

const Ambient = () => {
  const recruiter = useRecruiter();
  const [env] = useState(readEnv);
  if (recruiter) return null;
  return (
    <>
      <StarDust still={env.reduced} sparse={env.sparse} interactive={env.mouse} />
      {env.mouse && !env.reduced && <CursorComet />}
    </>
  );
};

export default Ambient;
