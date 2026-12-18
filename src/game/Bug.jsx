import React from "react";
import { useT } from "../contexts/LanguageContext";
import { squash, useBugActive } from "./store";
import "../styles/Bugs.css";

// The bugs of the bug hunt are planted by the components themselves: while
// useBug(id) is true they render their "broken" look (a typo, a crooked logo, 25:61…)
// and put a <BugHit id> over it. Clicking it fixes the bug for good.
// Ids and where they live: BUGS in src/game/data.js.

export const useBug = useBugActive;

const centerOf = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

/**
 * A transparent button over the bugged element (its parent must be positioned).
 * Size and place it with .bug-hit--<id> in src/styles/Game.css, or pass `style`.
 */
export const BugHit = ({ id, className = "", style }) => {
  const t = useT("game");
  const on = useBugActive(id);
  if (!on) return null;
  return (
    <button
      type="button"
      className={`bug-hit bug-hit--${id} ${className}`}
      style={style}
      aria-label={t.bugLabel.replace("{title}", t.bugs[id])}
      title={t.bugs[id]}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        // a keyboard press has no pointer position: splat in the middle
        const at = e.detail === 0 ? centerOf(e.currentTarget) : { x: e.clientX, y: e.clientY };
        squash(id, at);
      }}
    />
  );
};
