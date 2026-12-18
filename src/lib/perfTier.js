// How much visual effect this device should get. Read once per mount; cheap.
//
//   "off"     no WebGL: skip 3D entirely
//   "static"  prefers-reduced-motion: render the final frame, no animation loop
//   "low"     touch, few cores or little memory: lighter scenes
//   "high"    everything

let webglCache;

const hasWebGL = () => {
  if (webglCache !== undefined) return webglCache;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    webglCache = Boolean(gl);
    // browsers cap live contexts; give this probe's back right away
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    webglCache = false;
  }
  return webglCache;
};

export const getPerfTier = () => {
  if (typeof window === "undefined" || !hasWebGL()) return "off";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "static";

  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 8; // not exposed outside Chromium
  if (coarse || cores <= 4 || memory <= 4) return "low";
  return "high";
};
