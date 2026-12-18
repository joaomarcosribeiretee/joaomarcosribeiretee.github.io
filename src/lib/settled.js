import { useEffect, useState } from "react";

// "The page has settled": the load event has fired and the main thread has had an idle
// moment. Decoration that is costly to fetch or start (three.js, the ambient layers)
// waits for this, so it never competes with the first paint and the first interactions.

const idle = (fn, timeout) =>
  "requestIdleCallback" in window ? window.requestIdleCallback(fn, { timeout }) : window.setTimeout(fn, 200);
const cancelIdle = (id) =>
  "cancelIdleCallback" in window ? window.cancelIdleCallback(id) : window.clearTimeout(id);

/** Calls `fn` once the page has loaded and gone idle, plus `delay` ms. Returns a cancel. */
export const whenSettled = (fn, { delay = 0, timeout = 2500 } = {}) => {
  let idleId = 0;
  let timer = 0;
  let done = false;
  const go = () => {
    idleId = idle(() => {
      timer = window.setTimeout(() => {
        done = true;
        fn();
      }, delay);
    }, timeout);
  };
  const onLoad = () => go();
  if (document.readyState === "complete") go();
  else window.addEventListener("load", onLoad, { once: true });
  return () => {
    if (done) return;
    window.removeEventListener("load", onLoad);
    cancelIdle(idleId);
    window.clearTimeout(timer);
  };
};

/** True once the page has settled (see whenSettled). */
export const useSettled = (options) => {
  const [settled, setSettled] = useState(false);
  const delay = options?.delay ?? 0;
  useEffect(() => whenSettled(() => setSettled(true), { delay }), [delay]);
  return settled;
};

/** Slow or data-saving connections: skip the heavy, purely decorative downloads. */
export const prefersLightweight = () => {
  const c = navigator.connection;
  if (!c) return false;
  return Boolean(c.saveData) || ["slow-2g", "2g", "3g"].includes(c.effectiveType);
};
