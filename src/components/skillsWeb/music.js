// Music for the harp web: the 12 spokes are the 12 notes of the chromatic scale
// (C at the top, rising clockwise), played from the computer keyboard (A..K, Z/X octave).
//
// SONGS are the chips under the web, identified only by year. Each has a tune and the
// web-shooter voice used while it is selected. The tunes live in songs.js.
//
// Notation, one string per voice: "NOTE:BEATS" tokens, chords joined with "+",
// "r:BEATS" for a rest, and an optional third field for that token's loudness (0-1,
// scaled by the voice's velocity). "[...]xN" repeats a group N times. Example:
// "D4:.5 F#4+A4:1:.8 r:.5 [E3:.25 B3:.25]x4". The voice with `lead: true` lights red,
// the others blue.

import TUNES from "./songs";

// piano layout on a QWERTY row: A..K are the white keys, W E T Y U the black ones
export const KEYS = ["a", "w", "s", "e", "d", "f", "t", "g", "y", "h", "u", "j", "k"];
export const OCTAVE_KEYS = { z: -1, x: 1 };
export const OCTAVES = { min: 2, max: 6, start: 4 };

const STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const toMidi = (name) => {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`bad note "${name}"`);
  const accidental = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0;
  return 12 * (Number(m[3]) + 1) + STEPS[m[1]] + accidental;
};

// "[A B]x3" -> "A B A B A B"
const expandRepeats = (notes) =>
  notes.replace(/\[([^\]]+)\]x(\d+)/g, (_, group, times) => Array(Number(times)).fill(group).join(" "));

const parseVoice = ({ notes, velocity, lead }, bpm) => {
  const beat = 60 / bpm;
  const out = [];
  let at = 0;
  expandRepeats(notes)
    .trim()
    .split(/\s+/)
    .forEach((token) => {
      const [pitch, length, loudness] = token.split(":");
      const v = loudness === undefined ? velocity : velocity * Number(loudness);
      if (pitch !== "r") {
        pitch.split("+").forEach((n) => out.push({ t: at * beat, m: toMidi(n), velocity: v, lead }));
      }
      at += Number(length);
    });
  return out;
};

/** Events sorted by time: [{ t (seconds), m (MIDI note), velocity, lead }] */
export const songEvents = (song) =>
  song.voices.flatMap((voice) => parseVoice(voice, song.bpm)).sort((a, b) => a.t - b.t || a.m - b.m);

// oldest first
export const SONGS = [...TUNES].sort((a, b) => a.id.localeCompare(b.id));

export const songLength = (events) => (events.length ? events[events.length - 1].t + 1.6 : 0);
