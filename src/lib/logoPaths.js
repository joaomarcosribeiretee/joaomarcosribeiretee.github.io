// JM monogram geometry. Single source for the header <Logo> and the hero particles.
// Coordinates are in the SVG's own space; VIEWBOX crops it to the mark.

export const LOGO_VIEWBOX = { x: 400, y: 175, w: 730, h: 670 };

// The J follows the text colour.
export const LOGO_J = "M674 311H878L800 392V588L692 704H414L520 572H612L574 617H664L707 569V413H576Z";

// The M and its slash carry the brand gradient.
export const LOGO_M =
  "M842 381L1022 188L857 397Z M822 400L931 502L1118 309V641L1022 750V529L931 620L857 541V632L610 833L822 599Z";

export const LOGO_GRADIENT = {
  from: { x: 1118, y: 309, color: "#00B3FF" },
  to: { x: 610, y: 833, color: "#0070FF" },
};
