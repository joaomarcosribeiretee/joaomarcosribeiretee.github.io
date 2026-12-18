import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { track } from "../game/store";
import { PALETTE_EVENT } from "../lib/commandPalette";

const CommandPalette = lazy(() => import("./CommandPalette"));

// Owns the ⌘K / Ctrl+K shortcut and the open state. The palette itself (cmdk) is only
// downloaded the first time it opens, so it costs nothing on page load.
const CommandPaletteHost = () => {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const isOpen = useRef(false);
  const returnFocus = useRef(null);

  const setPalette = useCallback((value) => {
    if (value && !isOpen.current) returnFocus.current = document.activeElement;
    isOpen.current = value;
    setOpen(value);
    if (value) setLoaded(true);
  }, []);

  const close = useCallback(() => setPalette(false), [setPalette]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key?.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey)) return;
      e.preventDefault();
      if (!isOpen.current) track("palette"); // the bug hunt rewards knowing the shortcut
      setPalette(!isOpen.current);
    };
    const onOpen = () => setPalette(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(PALETTE_EVENT, onOpen);
    };
  }, [setPalette]);

  if (!loaded) return null;
  return (
    <Suspense fallback={null}>
      <CommandPalette open={open} close={close} returnFocus={returnFocus} />
    </Suspense>
  );
};

export default CommandPaletteHost;
