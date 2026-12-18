import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { useRecruiter } from "../lib/recruiter";
import { GAME_PANEL_EVENT } from "./events";
import { getGame, hasQueuedEvents, markOffered, refreshGame, track, useGame } from "./store";

// Always mounted and tiny. Decides when to invite the visitor to the bug hunt, listens
// for the Konami code and for requests to open the achievements panel, and only then
// downloads the game's UI (toasts, HUD, panel, the crawling bug: ./GameUI).

const GameUI = lazy(() => import("./GameUI"));

// The invitation never greets a first look: it waits until the visitor has been through
// the page for a while, or comes back another time. At most OFFER_MAX times, once per visit.
const OFFER_MAX = 3;
const FIRST_VISIT_AFTER = 60; // s on the page, with most sections seen
const RETURN_VISIT_AFTER = 25; // s on the page
const SECTIONS_SEEN = 5;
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
  const ready = game.visits >= 2 ? seconds >= RETURN_VISIT_AFTER : seconds >= FIRST_VISIT_AFTER && game.seen.sections.length >= SECTIONS_SEEN;
  if (!ready) return false;
  // not over a modal, the menu or the palette, and not while the hero fills the screen
  if (document.body.style.overflow === "hidden") return false;
  return window.scrollY > window.innerHeight * 0.6;
};

const GameHost = () => {
  const game = useGame();
  const recruiter = useRecruiter();
  const [panelOpen, setPanelOpen] = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const started = useRef(performance.now());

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
      if (!offerDue(getGame(), (performance.now() - started.current) / 1000)) return;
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
