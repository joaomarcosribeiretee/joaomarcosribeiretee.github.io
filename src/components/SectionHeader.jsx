import React from "react";
import Reveal from "./Reveal";
import ScrambleText from "./motion/ScrambleText";

const SectionHeader = ({ title, subtitle, id }) => (
  <Reveal className="section-header">
    <h2 className="section-title" id={id}>
      <ScrambleText text={title} />
    </h2>
    {subtitle && <p className="section-subtitle">{subtitle}</p>}
  </Reveal>
);

export default SectionHeader;
