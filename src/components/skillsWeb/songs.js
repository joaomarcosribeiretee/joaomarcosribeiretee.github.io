// The site owner's songs for the web's plucked strings: a stretch of each of their
// recordings, with the notes taken from a MIDI of the piece (checked against the recording)
// and cut down to three voices: the melody up front, the accompaniment and bass quiet.
// Notes carry a loudness (third field) for accents and swells.
// Notation: see music.js.

const SONGS = [
  {
    // from 1:25-1:46 of the recording; notes from a MIDI of the piece that follows the
    // recording beat for beat. In threes here: one line per three beats.
    id: "2002",
    shooter: "organic",
    bpm: 130,
    voices: [
      { // melody: the strings' line, and the brass where the strings only hold a chord
        lead: true,
        velocity: 1,
        notes: `
          C#6:.25:.92 G#5:.25:.88 E5:.25:.88 G#5:.25:.88 E5:.25:.92 C#5:.25:.88
          C#6:.25:.88 G#5:.25:.88 E5:.25:.92 G#5:.25:.88 E5:.25:.88 C#5:.25:.88
          G#4:3:1
          B4:2.5:.95 C#5:.5:.9
          B4:1.5:1 E5:1.5:.95
          D#5:1.5:.95 F#5:.5:.9 D#5:.5:.9 F#4:.5:.9
          G#4:1:.95 C#5:.5:.9 E5:.5:.9 G#5:.5:.92 C#6:.5:.95
          C#6:1.5:1 A5:.75:.92 D#5:.75:.92
          A#4:1.5:.95 C5:1.5:.95
          D5:3:.97
          F5:.5:1 C#5:.5:.9 G#4:.5:.9 C#5:.5:.9 G#4:.5:.9 F4:.5:.9
          C5:.5:.95 G#4:.5:.9 F4:.5:.9 G#4:.5:.9 C5:.5:.9 F5:.5:.92
          A#5:.5:1 F5:.5:.92 C#5:.5:.92 F#5:.5:.95 D#5:.5:.92 A#4:.5:.92
          A5:.5:.97 F5:.5:.92 C5:.5:.92 F4:.5:.92 C5:.5:.92 F5:.5:.95
          D#5:2:1 D#5:.5:.9
          B4:.5:.9 G#4:2:.95 G#4:.5:.9 B4:.5:.92
          E5:1:1`,
      },
      { // accompaniment: the brass line, and the strings' chords under the brass
        velocity: 0.35,
        notes: `
          r:3
          C#4+E4:3:.9
          D4+G4:3:.9
          G#4:2:.95 r:.5 A#4:.5:.85
          B4:2:.95 r:1
          C#4+E4:3:.9
          C#5:3:1
          F4:1.5:.9 G#4:1.5:.9
          B4:1.5:.95 A#4:1.5:.9
          G#4:3:.95
          F4:2.5:.9 C5:.5:.85
          F5:1.5:.95 D#5:1.5:.9
          F5:3:1
          B3+D#4:3:.9
          D#4+G4:3:.9
          E4+G#4+B4:1:1.1`,
      },
      { // bass
        velocity: 0.41,
        notes: `
          C#2:3:.9
          C#2:3:.95
          G2:3:.95
          E2:1.5:.95 G#2:1.5:.9
          B1:1.5:.95 D#2:.75:.85 F#2:.75:.85
          G#2:1.5:.95 E2:.5:.85 C#2:.5:.85 E2:.5:.85
          A2:3:.95
          A#2:1.5:.95 F2:1.5:.9
          G2:3:.95
          C#2:3:1
          F2:3:1
          A#2:1.5:1 F#2:1.5:.95
          A2:1.5:1 F2:1.5:.95
          G#2:3:1
          D#2:2:1 D#2:.5:.9 F#2:.5:.9
          E2:1:1.1`,
      },
    ],
  },
  {
    // from 0:30 of the recording to its end; notes from a MIDI of the piece that follows
    // the recording beat for beat. Four parts: the choir's line over held chords, the
    // guitar riff, the high chromatic riff, and the quiet outro.
    id: "2008",
    shooter: "mechanical",
    bpm: 140,
    voices: [
      { // melody
        lead: true,
        velocity: 1,
        notes: `
          r:1 B3:1:.95 D4:1:.92 F#4:1:.95 E4:2:1 F#4:2:.95
          r:1 B3:1:.95 D4:1:.92 F#4:1:.95 E4:1:.95 D4:1:.92 B3:2:1
          [B3:1:1 B3:1:.9 G3:1:.95 G3:1:.9 E3:1:.95 E3:1:.9 A3:1:.95 A#3:1:.95]x2
          B3:1:1 B3:1:.9 G3:1:.95 G3:1:.9 E3:.75:.95 E3:1.25:.9 A3:.75:.95 A3:1.25:1
          [B5:1:1 F#5:1:.92 F5:1:.92 D5:.75:.95 B4:.25:.9]x4
          [B4:1:1 F#4:1:.92 F4:1:.92 D4:.75:.95 B3:.25:.9]x2
          [B3:1:.95 D4:.75:.9 F#4:.25:.88 F4:1:.92 F4:.75:.88 F#4:.25:.88]x3 B3:1:1`,
      },
      { // accompaniment: the guitars' open fifths
        velocity: 0.33,
        notes: `
          B2+E3:4:.9 B2+E3:4:.9 E3+A3:4:.9 F3+A#3:2:.9 F#3:2:.95
          r:24
          [F#3+B3:4:.9]x6
          F#3:13:.9`,
      },
      { // bass: doubles the riff an octave down, then a pulse on B
        velocity: 0.42,
        notes: `
          E2:4:1 E2:4:.9 A2:4:1 A#2:2:1 B2:2:1
          [B2:1:1 B2:1:.9 G2:1:.95 G2:1:.9 E2:1:.95 E2:1:.9 A2:1:.95 A#2:1:.95]x2
          B2:1:1 B2:1:.9 G2:1:.95 G2:1:.9 E2:.75:.95 E2:1.25:.9 A2:.75:.95 A2:1.25:1
          [B2:1:1 B2:1:.85]x12
          [B2:4:.95]x3 B2:1:1`,
      },
    ],
  },
  {
    // from 0:19 of the recording to its end; notes from a MIDI of the piece that follows
    // the recording beat for beat
    id: "2012",
    shooter: "mechanical",
    bpm: 110,
    voices: [
      { // melody: the brass theme over the ostinato
        lead: true,
        velocity: 1,
        notes: `
          r:1.5
          G4:.75:1 F4:.25:.9 D#4:.5:.92 A#4:4.5:1
          G#4:.25:.9 G4:.5:.88 F4:.25:.88 G4:.5:.9 G#4:.75:.92 C#5:5.25:1
          C5:.75:.95 A#4:.25:.9 G#4:.5:.92 D#5:4.5:1
          D#4:.25:.88 G#4:.5:.9 G#4:.25:.88 D#5:.5:.95 A#4:1.75:.95 D#4:2.25:1`,
      },
      { // accompaniment: the piano's three-note ostinato, under the melody once it climbs
        velocity: 0.37,
        notes: `
          G5:.75:.9 E5:.25:.8 C5:.5:.85
          G5:.75:.9 F5:.25:.8 D#5:.5:.85 G5:.75:.9 F5:.25:.8 D#5:.5:.85
          G5:.75:.9 F5:.25:.8 D#5:.5:.85 G5:.75:.9 F5:.25:.8 D#5:.5:.85
          G5:.75:.9 F5:.25:.8 D#5:.5:.85
          F4:.75:.9 D#4:.25:.8 C#4:.5:.85 F4:.75:.9 D#4:.25:.8 C#4:.5:.85
          F4:.75:.9 D#4:.25:.8 C#4:.5:.85 F4:.75:.9 D#4:.25:.8 C#4:.5:.85
          G#4:.75:.9 D#4:.25:.8 C4:.5:.85 G#4:.75:.9 D#4:.25:.8 C4:.5:.85
          G#4:.75:.9 D#4:.25:.8 C4:.5:.85 G#4:.75:.9 D#4:.25:.8 C4:.5:.85
          G#4:.75:.9 D#4:.25:.8 C4:.5:.85
          D#4+G4:4:1.05`,
      },
      { // bass: only once the strings come in
        velocity: 0.42,
        notes: `
          r:15
          G#2:7.5:1
          G2:4:1.05`,
      },
    ],
  },
  {
    // from 0:04-0:27 of the recording; notes from a MIDI of the piece that follows the
    // recording beat for beat
    id: "2014",
    shooter: "mechanical",
    bpm: 110,
    voices: [
      { // melody: the theme, first time through
        lead: true,
        velocity: 1,
        notes: `
          E4:.25:.95 B3:.25:.9 B4:5:1
          E4:.5:.9 B4:.5:.92 E5:1.5:.97
          D5:2:1 A4:2:.92 C#5:2:.97 A4:2:.92
          B4:.25:.95 E5:.25:.92 E4:5:1
          B4:.5:.9 E5:.5:.92 B5:1.5:.97
          A5:2:1 G#5:2:.94 E5:2:.94 A4:2:.92
          A5:1:1 G#5:1:.94 E5:1:.94 A4:1:.92
          A5:.5:1 A5:.5:.9 G#5:.5:.95 G#5:.5:.9 E5:.5:.95 E5:.5:.9 A4:.5:.95 A4:.5:.9
          B4:.25:.95 E5:.25:.95 E4:1:1`,
      },
      { // accompaniment: the harp's running sixteenths over an E (then D) pedal
        velocity: 0.33,
        notes: `
          [B3:.25:1 E3:.25:.9 A3:.25:.9 E3:.25:.9]x8
          [B3:.25:1 D3:.25:.9 A3:.25:.9 D3:.25:.9]x4
          [B3:.25:1 E3:.25:.9 A3:.25:.9 E3:.25:.9]x12
          [B3:.25:1 D3:.25:.9 A3:.25:.9 D3:.25:.9]x16
          B3:.25:1 E3:.25:.9 A3:.25:.9 E3:.25:.9 B3:.5:1`,
      },
      { // bass
        velocity: 0.42,
        notes: `
          E2:4:1 E2:4:.9 D2:4:1 A2:4:1
          E2:4:1 E2:4:.9 D2:4:1 D2:4:.9 D2:4:.95 D2:4:.9
          E2:1.5:1.05`,
      },
    ],
  },
  {
    // from 0:08-0:30 of the recording; notes from a MIDI of the piece that follows the
    // recording beat for beat
    id: "2017",
    shooter: "nano",
    bpm: 110,
    voices: [
      { // melody: the theme
        lead: true,
        velocity: 1,
        notes: `
          A4:.75:1 C5:.75:.92 E5:1.5:.97
          D5:.75:.92 E5:.75:.94 F5:1.5:.97
          C5:3:.95
          A4:.75:1 C5:.75:.92 E5:1.5:.97
          D5:.75:.92 E5:.75:.94 F#5:1.5:.97
          D5:3:.95
          A4:.75:1 C5:.75:.92 E5:1.5:.97
          C5:.75:.92 E5:.75:.94 A5:1.5:1
          C5:3:.95 C5:3:.92
          D5:1.5:.95 G5:3:1 G5:1.5:.95 A5:4:1`,
      },
      { // accompaniment: the cellos' rocking arpeggio, then the closing chords
        velocity: 0.33,
        notes: `
          A3:.75:1 C4:.75:.9 C4:.75:.9 E4:.75:.95 E4:.75:.9 A4:.75:.95
          A3:.75:1 C4:.75:.9 C4:.75:.9 F4:.75:.95 F4:.75:.9 A4:.75:.95
          A3:.75:1 C4:.75:.9 C4:.75:.9 E4:.75:.95 E4:.75:.9 A4:.75:.95
          D4:.75:1 F#4:.75:.9 F#4:.75:.9 A4:.75:.95 A4:.75:.9 D4:.75:.95
          A3:.75:1 C4:.75:.9 C4:.75:.9 E4:.75:.95 E4:.75:.9 A4:.75:.95
          A3:.75:1 C4:.75:.9 C4:.75:.9 F4:.75:.95 F4:.75:.9 A4:.75:.95
          F3+C4:3:1 F3+D4:1.5:.95 G3+B3:3:1 G3+B3:1.5:.95 A3+C4+E4:4:1.1`,
      },
      { // bass
        velocity: 0.42,
        notes: `
          A2:1.5:1 E2:3:.95 F2:1.5:1 C2:3:.95
          A2:1.5:1 E2:3:.95 F#2:1.5:1 D2:3:.95
          A2:1.5:1 E2:3:.95 A2:1.5:1 C2:3:.95
          F2:3:1 F2:1.5:.95 G2:3:1 G2:1.5:.95 A2:4:1.05`,
      },
    ],
  },
];

export default SONGS;
