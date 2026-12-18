// The About section's RPG player sheet. Labels live in src/translations
// (about.sheet); numbers and pictures live here.

import { LuBrainCircuit, LuLayoutTemplate, LuSearchCheck, LuServer, LuSmartphone } from "react-icons/lu";
import { GiDinosaurRex } from "react-icons/gi";
import { TbBallFootball, TbBarbell, TbDeviceGamepad2, TbMovie, TbRocket } from "react-icons/tb";

// Attributes, 0-100: a self-assessment shown as stat bars (names: about.sheet.attrNames).
// Edit freely; the order here is the order on screen.
export const ATTRIBUTES = [
  { id: "qa", value: 90, Icon: LuSearchCheck },
  { id: "frontend", value: 86, Icon: LuLayoutTemplate },
  { id: "ai", value: 82, Icon: LuBrainCircuit },
  { id: "backend", value: 78, Icon: LuServer },
  { id: "mobile", value: 74, Icon: LuSmartphone },
];

// Passives: one icon per entry of about.sheet.perkList, same order.
export const PERK_ICONS = [TbBarbell, TbBallFootball, TbDeviceGamepad2, TbRocket, TbMovie, GiDinosaurRex];

// Outfits for the portrait card (files in /public, 3:4). The first one shows by default.
export const OUTFITS = [
  { id: "social", src: "/about/joao-formal.webp", width: 900, height: 1200 },
  { id: "casual", src: "/about/joao-casual.webp", width: 720, height: 960 },
];

export const SPOTIFY_URL = "https://open.spotify.com/user/22lseke5ukek7jgd4sepaacoy?si=81add31631224262";
