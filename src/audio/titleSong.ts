// "Pamelot" title tune: an original, bright and bouncy major-key jig, quicker than the backyard song.
// C major, 138 BPM, 16 bars (two 8-bar sections) that loops while the title screen waits.
import type { Section, Song } from './yardSong';

const CHORDS: Song['chords'] = {
  C:  { pad: [60, 64, 67, 72], bass: 36 },
  F:  { pad: [57, 60, 65, 69], bass: 41 },
  G:  { pad: [55, 59, 62, 67], bass: 43 },
  Am: { pad: [57, 60, 64, 69], bass: 45 },
  Em: { pad: [55, 59, 64, 67], bass: 40 },
  Dm: { pad: [57, 62, 65, 69], bass: 38 },
};

const HOP = [
  'e5:2 g5:2 c6:2 g5:2', 'a5:2 f5:2 a5:2 c6:2', 'e5:2 g5:2 c6:3 d6:1', 'd6:2 b5:2 g5:4',
  'c6:2 b5:1 a5:1 e5:2 a5:2', 'f5:2 a5:2 c6:2 a5:2', 'g5:2 b5:2 d6:2 g6:2', 'e6:4 c6:2 g5:2',
];
const SKIP = [
  'g5:1 a5:1 g5:1 e5:1 c6:4', 'b5:1 c6:1 b5:1 g5:1 d6:4', 'c6:2 e6:2 d6:2 c6:2', 'b5:2 g5:2 e5:2 g5:2',
  'a5:2 c6:2 f6:2 c6:2', 'e6:2 d6:1 c6:1 g5:4', 'f5:2 a5:2 d6:2 a5:2', 'g5:2 b5:2 d6:4',
];

const SECTIONS: Section[] = [
  { name: 'hop', chords: ['C', 'F', 'C', 'G', 'Am', 'F', 'G', 'C'], lead: HOP, arp: 'flow', bass: 'walk', drums: 'soft' },
  { name: 'skip', chords: ['C', 'G', 'Am', 'Em', 'F', 'C', 'Dm', 'G'], lead: SKIP, bell: SKIP, bellOctave: 12, arp: 'sparkle', bass: 'walk', drums: 'soft' },
];

export const TITLE_SONG: Song = { bpm: 138, chords: CHORDS, sections: SECTIONS };
