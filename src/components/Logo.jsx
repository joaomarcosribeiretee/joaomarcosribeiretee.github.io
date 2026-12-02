import { useId } from "react";

// JM monogram. The J follows the text color (white in dark, graphite in light);
// the M and its slash carry the brand gradient (#00B3FF -> #0070FF).
export default function Logo({ className, title }) {
  const gradId = `jm-grad-${useId().replace(/:/g, "")}`;

  return (
    <svg
      className={className}
      viewBox="400 175 730 670"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : "true"}
      focusable="false"
    >
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={gradId} x1="1118" y1="309" x2="610" y2="833" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#00B3FF" />
          <stop offset="1" stopColor="#0070FF" />
        </linearGradient>
      </defs>
      <path
        fill="currentColor"
        d="M674 311H878L800 392V588L692 704H414L520 572H612L574 617H664L707 569V413H576Z"
      />
      <path
        fill={`url(#${gradId})`}
        d="M842 381L1022 188L857 397Z M822 400L931 502L1118 309V641L1022 750V529L931 620L857 541V632L610 833L822 599Z"
      />
    </svg>
  );
}
