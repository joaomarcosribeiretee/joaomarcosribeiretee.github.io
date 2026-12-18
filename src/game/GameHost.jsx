import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { useRecruiter } from "../lib/recruiter";
import { GAME_PANEL_EVENT } from "./events";
import { getGame, hasQueuedEvents, markOffered, refreshGame, track, useGame } from "./store";

// Always mounted and tiny. Decides when to invite the visitor to the bug hunt, listens
// for the Konami code and for requests to open the achievements panel, and only then
// downloads the game's UI (toasts, HUD, panel, the crawling bug: ./GameUI).

const GameUI = lazy(() => import("./GameUI"));

// The invitation never greets a first look: it waits until the visitor has spent a while
// on the page (time with the tab in view), less on a return visit. At most OFFER_MAX
// times, once per visit.
const OFFER_MAX = 3;
const FIRST_VISIT_AFTER = 45; // s with the page in view
const RETURN_VISIT_AFTER = 20;
const OFFER_CHECK_MS = 3000;

const KONAMI = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];

const useKonami = (onCode) => {
  useEffect(() => {
    let at = 0;
    const onKey = (e) => {
      const target = e.target;
      if (target?.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName)) return;
      const key = e.key?.toLowerCase();
      at = key === KONAMI[at] ? at + 1 : key === KONAMI[0] ? 1 : 0;
      if (at === KONAMI.length) {
        at = 0;
        onCode();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCode]);
};

const offerDue = (game, seconds) => {
  if (game.hunt.active || game.offers.count >= OFFER_MAX || game.offers.visit === game.visits) return false;
  if (game.hunt.finishedAt) return false;
  if (seconds < (game.visits >= 2 ? RETURN_VISIT_AFTER : FIRST_VISIT_AFTER)) return false;
  // not over the intro, a modal, the menu or the palette
  return document.body.style.overflow !== "hidden";
};

const GameHost = () => {
  const game = useGame();
  const recruiter = useRecruiter();
  const [panelOpen, setPanelOpen] = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const inView = useRef(0); // seconds the page has been visible

  useKonami(useCallback(() => track("konami"), []));

  // bugs hide while recruiter mode is on
  useEffect(() => {
    refreshGame();
    if (recruiter) {
      setPanelOpen(false);
      setOfferOpen(false);
    }
  }, [recruiter]);

  useEffect(() => {
    const open = () => setPanelOpen(true);
    window.addEventListener(GAME_PANEL_EVENT, open);
    return () => window.removeEventListener(GAME_PANEL_EVENT, open);
  }, []);

  // the invitation
  useEffect(() => {
    if (recruiter || offerOpen || game.hunt.active) return undefined;
    if (game.offers.count >= OFFER_MAX || game.offers.visit === game.visits) return undefined;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") inView.current += OFFER_CHECK_MS / 1000;
      if (!offerDue(getGame(), inView.current)) return;
      markOffered();
      setOfferOpen(true);
    }, OFFER_CHECK_MS);
    return () => clearInterval(timer);
  }, [recruiter, offerOpen, game.hunt.active, game.offers.count, game.offers.visit, game.visits]);

  const needed = !recruiter && (game.hunt.active || panelOpen || offerOpen || hasQueuedEvents());
  useEffect(() => {
    if (needed) setLoaded(true);
  }, [needed]);

  const closePanel = useCallback(() => setPanelOpen(false), []);
  const closeOffer = useCallback(() => setOfferOpen(false), []);

  if (!loaded || recruiter) return null;
  return (
    <Suspense fallback={null}>
      <GameUI panelOpen={panelOpen} closePanel={closePanel} offerOpen={offerOpen} closeOffer={closeOffer} />
    </Suspense>
  );
};

export default GameHost;
