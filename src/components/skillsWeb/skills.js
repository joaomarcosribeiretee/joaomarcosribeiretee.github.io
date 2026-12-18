import { SKILL_CATEGORIES } from "../../data/skills";

// The technologies caught in the web (desktop and touch), primaries first: they take
// the inner ring.
const PICK = [
  "openai", "langchain", "claude-api", "langgraph", "mcp",
  "playwright", "cypress", "postman",
  "react", "nextjs", "typescript", "tailwind", "electron",
  "nodejs", "python", "fastapi", "postgresql", "supabase", "prisma",
  "docker", "git", "figma",
];

export const WEB_SKILLS = (() => {
  const all = SKILL_CATEGORIES.flatMap((c) => c.skills);
  const list = PICK.map((id) => all.find((s) => s.id === id)).filter(Boolean);
  return [...list.filter((s) => s.primary), ...list.filter((s) => !s.primary)];
})();
