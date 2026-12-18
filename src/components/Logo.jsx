import { useId } from "react";
import { LOGO_GRADIENT, LOGO_J, LOGO_M, LOGO_VIEWBOX } from "../lib/logoPaths";

const { x, y, w, h } = LOGO_VIEWBOX;

// JM monogram. The J follows the text color (white in dark, graphite in light);
// the M and its slash carry the brand gradient (#00B3FF -> #0070FF).
export default function Logo({ className, title }) {
  const gradId = `jm-grad-${useId().replace(/:/g, "")}`;
  const { from, to } = LOGO_GRADIENT;

  return (
    <svg
      className={className}
      viewBox={`${x} ${y} ${w} ${h}`}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : "true"}
      focusable="false"
    >
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={gradId} x1={from.x} y1={from.y} x2={to.x} y2={to.y} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={from.color} />
          <stop offset="1" stopColor={to.color} />
        </linearGradient>
      </defs>
      <path fill="currentColor" d={LOGO_J} />
      <path fill={`url(#${gradId})`} d={LOGO_M} />
    </svg>
  );
}
