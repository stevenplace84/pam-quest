// "Backyard" — an original, light and airy overworld loop for Pamelot.
// D major with Lydian color, 92 BPM, 64 bars (about 2:47) so the loop point is far apart.
// Melodies are written as "note:length" tokens, length in eighth notes (8 per bar), '-' is a rest.

export const BPM = 92;

/** Chord voicings (MIDI notes) for the pad, plus a bass root. */
export const CHORDS: Record<string, { pad: number[]; bass: number }> = {
  Dmaj7: { pad: [50, 57, 61, 66], bass: 38 },
  Gmaj7: { pad: [55, 59, 62, 66], bass: 43 },
  Bm7:   { pad: [59, 62, 66, 69], bass: 35 },
  Em7:   { pad: [52, 59, 62, 67], bass: 40 },
  A:     { pad: [57, 61, 64, 69], bass: 45 },
  Asus:  { pad: [57, 62, 64, 69], bass: 45 },
  Fsm7:  { pad: [54, 57, 61, 64], bass: 42 },
  G6:    { pad: [55, 59, 62, 64], bass: 43 },
  D:     { pad: [50, 57, 62, 66], bass: 38 },
};

const PROG_HOME = ['Dmaj7', 'Gmaj7', 'Dmaj7', 'Gmaj7', 'Bm7', 'Em7', 'Gmaj7', 'Asus'];
const PROG_HOME_B = ['Dmaj7', 'Gmaj7', 'Dmaj7', 'Gmaj7', 'Bm7', 'Em7', 'Gmaj7', 'A'];
const PROG_BRIDGE = ['Gmaj7', 'Fsm7', 'Em7', 'Dmaj7', 'Bm7', 'Gmaj7', 'Em7', 'A'];
const PROG_LIFT = ['G6', 'A', 'Fsm7', 'Bm7', 'G6', 'A', 'D', 'Asus'];

const THEME_A = [
  'f#5:3 e5:1 d5:2 a4:2', 'b4:4 d5:2 e5:2', 'f#5:3 a5:1 g5:2 f#5:2', 'e5:6 -:2',
  'd5:3 e5:1 f#5:2 b5:2', 'a5:3 g5:1 e5:2 d5:2', 'e5:2 f#5:2 g5:2 b5:2', 'a5:6 -:2',
];
const THEME_A2 = [
  'f#5:3 e5:1 d5:2 a4:2', 'b4:3 c#5:1 d5:2 g5:2', 'f#5:2 e5:2 d5:2 e5:1 f#5:1', 'a5:6 -:2',
  'b5:3 a5:1 f#5:2 d5:2', 'e5:3 f#5:1 g5:2 b4:2', 'd5:2 e5:2 c#5:2 a4:2', 'd5:4 c#5:4',
];
const THEME_B = [
  'b4:4 a4:2 b4:2', 'c#5:4 a4:4', 'g4:2 a4:2 b4:2 e5:2', 'd5:6 -:2',
  'f#5:4 e5:2 d5:2', 'd5:2 b4:2 e5:4', 'g5:4 f#5:2 e5:2', 'e5:2 c#5:2 a4:4',
];
const THEME_C = [
  'd5:1 e5:1 g5:2 b5:3 a5:1', 'a5:4 e5:2 c#5:2', 'c#5:1 d5:1 e5:2 a5:3 f#5:1', 'f#5:6 -:2',
  'd5:1 e5:1 g5:2 b5:2 d6:2', 'c#6:4 a5:2 e5:2', 'f#5:3 e5:1 d5:2 a5:2', 'a5:4 -:4',
];
// Sparse high bell answers used in the breakdown.
const ECHOES = [
  '-:4 b5:2 d6:2', 'c#6:6 -:2', '-:4 g5:2 b5:2', 'a5:6 -:2',
  '-:4 f#5:2 a5:2', 'b5:4 d6:4', '-:4 e6:2 d6:2', 'c#6:6 -:2',
];

export type ArpName = 'none' | 'sparse' | 'flow' | 'sparkle' | 'felt' | 'pick' | 'strum';
export interface Section {
  name: string;
  chords: string[];       // one per bar
  lead?: string[];        // flute melody
  bell?: string[];        // bell part
  bellOctave?: number;    // semitone shift for the bell part
  arp: ArpName;
  bass: 'none' | 'pedal' | 'roots' | 'walk' | 'groove' | 'rock' | 'drive' | 'disco';
  drums: 'none' | 'shaker' | 'soft' | 'brush' | 'kit' | 'rock' | 'disco';
  guitar?: 'chug' | 'riff' | 'open';          // distorted power-chord rhythm guitar
  leadVoice?: 'flute' | 'guitar' | 'slide';  // default flute
  padVoice?: 'saw' | 'epiano' | 'organ' | 'none';                // default saw
}

export const SECTIONS: Section[] = [
  { name: 'intro',     chords: PROG_HOME,   arp: 'sparse',  bass: 'pedal', drums: 'none' },
  { name: 'theme',     chords: PROG_HOME,   lead: THEME_A,  arp: 'flow',    bass: 'roots', drums: 'shaker' },
  { name: 'theme2',    chords: PROG_HOME_B, lead: THEME_A2, arp: 'flow',    bass: 'walk',  drums: 'soft' },
  { name: 'bridge',    chords: PROG_BRIDGE, lead: THEME_B,  arp: 'sparse',  bass: 'roots', drums: 'shaker' },
  { name: 'lift',      chords: PROG_LIFT,   lead: THEME_C,  bell: THEME_C, bellOctave: 12, arp: 'sparkle', bass: 'walk', drums: 'soft' },
  { name: 'breakdown', chords: PROG_BRIDGE, bell: ECHOES,   bellOctave: 0, arp: 'sparse', bass: 'pedal', drums: 'none' },
  { name: 'return',    chords: PROG_HOME,   lead: THEME_A,  bell: THEME_A, bellOctave: 12, arp: 'flow', bass: 'roots', drums: 'shaker' },
  { name: 'outro',     chords: PROG_HOME_B, lead: THEME_A2, arp: 'sparkle', bass: 'walk', drums: 'soft' },
];

const PC: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

/** A note event in sixteenth-note steps from the start of its bar. */
export interface NoteEv { step: number; len: number; midi: number }

export function parseBar(bar: string): NoteEv[] {
  const out: NoteEv[] = [];
  let step = 0;
  for (const tok of bar.trim().split(/\s+/)) {
    const [name, lenStr] = tok.split(':');
    const len = Number(lenStr) * 2;
    if (name !== '-') {
      const m = /^([a-g])(#|b)?(\d)$/.exec(name);
      if (!m) throw new Error(`bad note ${tok}`);
      const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
      out.push({ step, len, midi: 12 * (Number(m[3]) + 1) + PC[m[1]] + acc });
    }
    step += len;
  }
  if (step !== 16) throw new Error(`bar "${bar}" is ${step / 2} eighths, not 8`);
  return out;
}

export const BARS = SECTIONS.length * 8;

export interface Song {
  bpm: number; chords: typeof CHORDS; sections: Section[];
  volume?: number; // overall level, default 1
  soft?: boolean;  // gentle sine/triangle pads instead of saws
  keys?: boolean;  // soft piano plays the arp and lead instead of pluck and flute
}
export const YARD_SONG: Song = { bpm: BPM, chords: CHORDS, sections: SECTIONS };
