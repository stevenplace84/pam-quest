// "Septic Showdown" (Joe's hero theme) — an original anime-opening-style battle song for Joe's side-view septic tank fight.
// E minor, 176 BPM, 64 bars (about 1:27): double-time kit, driving 8th-note bass, chugging guitars, a soaring hero lead,
// a breakdown bridge, then a key change up a whole step (F# minor) for the final verse and chorus.
// Played through the area-music registry as 'animeFight' (see startAnimeFightMusic in music.ts).
import type { Section, Song } from './yardSong';

const CHORDS: Song['chords'] = {
  Em:  { pad: [52, 55, 59, 64], bass: 40 },
  C:   { pad: [48, 55, 60, 64], bass: 36 },
  G:   { pad: [55, 59, 62, 67], bass: 43 },
  D:   { pad: [50, 57, 62, 66], bass: 38 },
  Am:  { pad: [57, 60, 64, 69], bass: 45 },
  B:   { pad: [47, 54, 59, 63], bass: 47 },
  // key change: F# minor
  F2m: { pad: [54, 57, 61, 66], bass: 42 },
  E:   { pad: [52, 56, 59, 64], bass: 40 },
  A:   { pad: [57, 61, 64, 69], bass: 45 },
  C2:  { pad: [53, 56, 61, 65], bass: 49 },
  Bm:  { pad: [59, 62, 66, 71], bass: 47 },
};

const PROG_A = ['Em', 'C', 'G', 'D', 'Em', 'C', 'D', 'B'];
const PROG_B = ['C', 'G', 'Am', 'Em', 'C', 'G', 'B', 'B'];
const PROG_BR = ['Am', 'Am', 'D', 'D', 'C', 'C', 'B', 'B'];
const PROG_UP_A = ['F2m', 'D', 'A', 'E', 'F2m', 'D', 'E', 'C2'];
const PROG_UP_B = ['D', 'A', 'Bm', 'F2m', 'D', 'A', 'C2', 'C2'];

// Hero verse.
const THEME_A = [
  'b4:1 e5:1 g5:2 b5:2 g5:2', 'c6:2 b5:2 g5:2 e5:2', 'd5:1 g5:1 b5:2 d6:4', 'a5:2 f#5:2 d5:4',
  'e6:3 d6:1 b5:2 g5:2', 'c6:3 b5:1 g5:2 e5:2', 'f#5:2 a5:2 d6:2 f#6:2', 'd#6:2 f#6:2 b5:4',
];
// Soaring chorus.
const THEME_B = [
  'g5:2 c6:2 e6:4', 'd6:2 b5:2 g5:4', 'e5:2 a5:2 c6:4', 'b5:2 g5:2 e5:4',
  'g5:2 c6:2 e6:2 g6:2', 'f#6:2 d6:2 b5:4', 'd#6:2 f#6:2 b6:2 f#6:2', 'b6:6 -:2',
];
// Breakdown: long held notes, tension building.
const BRIDGE = [
  'a5:4 e5:4', 'a5:2 c6:2 e6:4', 'f#5:4 a5:4', 'd6:6 -:2',
  'e5:4 g5:4', 'c6:2 e6:2 g6:4', 'd#6:4 f#6:4', 'b6:6 -:2',
];
// Intro: drums, then a rising "here he comes" run.
const INTRO = ['-:8', '-:8', '-:8', '-:8', '-:8', '-:8', 'e5:1 g5:1 b5:1 e6:1 g6:2 e6:2', 'b5:1 d6:1 f#6:1 b6:1 b6:4'];

// Transpose "note:len" tokens up n semitones.
const NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
function up(part: string[], n: number): string[] {
  return part.map(bar => bar.split(' ').map(tok => {
    const m = tok.match(/^([a-g]#?)(\d):(\d+)$/);
    if (!m) return tok;
    const midi = (Number(m[2]) + 1) * 12 + NAMES.indexOf(m[1]) + n;
    return `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}:${m[3]}`;
  }).join(' '));
}

const SECTIONS: Section[] = [
  { name: 'intro',   chords: PROG_A, lead: INTRO, arp: 'sparkle', bass: 'drive', drums: 'rock', guitar: 'chug', padVoice: 'none' },
  { name: 'verse',   chords: PROG_A, lead: THEME_A, arp: 'sparkle', bass: 'drive', drums: 'rock', guitar: 'chug', padVoice: 'saw' },
  { name: 'chorus',  chords: PROG_B, lead: THEME_B, bell: THEME_B, bellOctave: 12, arp: 'flow', bass: 'drive', drums: 'rock', guitar: 'riff', padVoice: 'organ' },
  { name: 'verse2',  chords: PROG_A, lead: THEME_A, leadVoice: 'guitar', arp: 'sparkle', bass: 'drive', drums: 'rock', guitar: 'chug', padVoice: 'saw' },
  { name: 'bridge',  chords: PROG_BR, lead: BRIDGE, leadVoice: 'slide', arp: 'sparse', bass: 'rock', drums: 'soft', guitar: 'open', padVoice: 'epiano' },
  { name: 'chorus2', chords: PROG_B, lead: THEME_B, leadVoice: 'guitar', bell: THEME_B, bellOctave: 12, arp: 'flow', bass: 'drive', drums: 'rock', guitar: 'riff', padVoice: 'organ' },
  { name: 'verseUp', chords: PROG_UP_A, lead: up(THEME_A, 2), leadVoice: 'guitar', arp: 'sparkle', bass: 'drive', drums: 'rock', guitar: 'chug', padVoice: 'saw' },
  { name: 'finale',  chords: PROG_UP_B, lead: up(THEME_B, 2), bell: up(THEME_B, 2), bellOctave: 12, arp: 'flow', bass: 'drive', drums: 'rock', guitar: 'riff', padVoice: 'organ' },
];

export const ANIME_FIGHT_SONG: Song = { bpm: 176, chords: CHORDS, sections: SECTIONS, volume: 0.9 };
