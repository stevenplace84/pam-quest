// "Nut Job" — an original cartoon-chase romp for the squirrel scene: A minor, 152 BPM, 56 bars (about 1:29).
// Scampering eighth-note runs, a driving bass, a snappy kit, a sneaky tiptoe bridge, then a bell-doubled finale.
// Played through the area-music registry as 'squirrelChase' (see startSquirrelChaseMusic in music.ts).
import type { Section, Song } from './yardSong';

const CHORDS: Song['chords'] = {
  Am:   { pad: [57, 60, 64, 69], bass: 45 },
  E7:   { pad: [56, 59, 62, 64], bass: 40 },
  Dm:   { pad: [57, 62, 65, 69], bass: 38 },
  C:    { pad: [55, 60, 64, 67], bass: 36 },
  G:    { pad: [55, 59, 62, 67], bass: 43 },
  F:    { pad: [57, 60, 65, 69], bass: 41 },
  Bdim: { pad: [57, 59, 62, 65], bass: 47 },
};

const PROG_A = ['Am', 'Am', 'E7', 'E7', 'Dm', 'Dm', 'E7', 'Am'];
const PROG_B = ['C', 'G', 'Am', 'E7', 'F', 'C', 'E7', 'E7'];
const PROG_C = ['Am', 'Am', 'Bdim', 'E7', 'Am', 'Am', 'Dm', 'E7'];

// Main scamper.
const THEME_A = [
  'a5:1 c6:1 e6:1 c6:1 a5:1 c6:1 e6:2', 'a5:1 c6:1 e6:1 c6:1 a5:2 -:2',
  'g#5:1 b5:1 e6:1 b5:1 g#5:1 b5:1 d6:2', 'e6:1 d6:1 b5:1 g#5:1 b5:4',
  'd6:1 f6:1 a6:1 f6:1 d6:1 f6:1 a6:2', 'a6:1 g6:1 f6:1 e6:1 d6:2 -:2',
  'e6:1 d6:1 c6:1 b5:1 a5:1 g#5:1 b5:2', 'a5:1 -:1 a5:1 -:1 a5:2 -:2',
];
// Higher, giddier answer.
const THEME_B = [
  'e6:1 g6:1 c7:1 g6:1 e6:1 g6:1 c7:2', 'd6:1 g6:1 b6:1 g6:1 d6:2 -:2',
  'c6:1 e6:1 a6:1 e6:1 c6:1 e6:1 a6:2', 'g#6:1 e6:1 b5:1 e6:1 g#6:4',
  'f6:1 a6:1 c7:1 a6:1 f6:1 a6:1 c7:2', 'c7:1 b6:1 a6:1 g6:1 e6:2 -:2',
  'b5:1 d6:1 e6:1 g#6:1 b6:1 g#6:1 e6:2', 'e6:1 -:1 e6:1 -:1 g#5:1 b5:1 e6:2',
];
// Tiptoe bridge: staccato and chromatic, like creeping up on a squirrel.
const SNEAK = [
  'a4:1 -:1 c5:1 -:1 c#5:1 -:1 d5:1 -:1', 'e5:1 -:1 e5:1 -:1 e5:2 -:2',
  'd5:1 -:1 f5:1 -:1 e5:1 -:1 d#5:1 -:1', 'e5:2 g#5:2 b5:2 -:2',
  'a4:1 -:1 c5:1 -:1 c#5:1 -:1 d5:1 -:1', 'e5:1 -:1 e5:1 -:1 a5:4',
  'f5:1 -:1 a5:1 -:1 g5:1 -:1 f5:1 -:1', 'g#5:1 b5:1 g#5:1 b5:1 e6:4',
];
// Intro: silence, then a rising "here we go" run in the last two bars.
const INTRO = [
  '-:8', '-:8', '-:8', '-:8', '-:8', '-:8',
  'a4:1 c5:1 e5:1 a5:1 c6:1 a5:1 e5:2', 'e5:1 g#5:1 b5:1 d6:1 e6:1 d6:1 b5:2',
];

const SECTIONS: Section[] = [
  { name: 'intro',  chords: PROG_A, lead: INTRO,   arp: 'sparkle', bass: 'drive', drums: 'kit', padVoice: 'none' },
  { name: 'chaseA', chords: PROG_A, lead: THEME_A, arp: 'sparkle', bass: 'drive', drums: 'kit', padVoice: 'epiano' },
  { name: 'chaseB', chords: PROG_B, lead: THEME_B, arp: 'flow',    bass: 'drive', drums: 'kit', padVoice: 'epiano' },
  { name: 'sneak',  chords: PROG_C, lead: SNEAK,   arp: 'sparse',  bass: 'walk',  drums: 'brush', padVoice: 'none' },
  { name: 'chaseA2', chords: PROG_A, lead: THEME_A, leadVoice: 'guitar', arp: 'sparkle', bass: 'drive', drums: 'rock', padVoice: 'epiano' },
  { name: 'chaseB2', chords: PROG_B, lead: THEME_B, bell: THEME_B, bellOctave: 12, arp: 'flow', bass: 'drive', drums: 'rock', padVoice: 'epiano' },
  { name: 'finale', chords: PROG_A, lead: THEME_A, bell: THEME_A, bellOctave: 12, arp: 'sparkle', bass: 'drive', drums: 'rock', padVoice: 'epiano' },
];

export const SQUIRREL_CHASE_SONG: Song = { bpm: 152, chords: CHORDS, sections: SECTIONS, volume: 0.9 };
