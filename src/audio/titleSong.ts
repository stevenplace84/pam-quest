// "Pamelot" title fanfare: an original, brighter and more marching tune than the backyard song.
// A minor, 108 BPM, 16 bars (two 8-bar sections) that loops while the title screen waits.
import type { Section, Song } from './yardSong';

const CHORDS: Song['chords'] = {
  Am: { pad: [57, 60, 64, 69], bass: 45 },
  F:  { pad: [53, 57, 60, 65], bass: 41 },
  C:  { pad: [55, 60, 64, 67], bass: 36 },
  G:  { pad: [55, 59, 62, 67], bass: 43 },
  Dm: { pad: [53, 57, 62, 65], bass: 38 },
  E:  { pad: [56, 59, 64, 68], bass: 40 },
};

const FANFARE = [
  'a4:2 c5:2 e5:4', 'f5:3 e5:1 c5:2 a4:2', 'g4:2 c5:2 e5:2 g5:2', 'f5:2 e5:2 d5:4',
  'a4:2 c5:2 e5:2 a5:2', 'g5:3 f5:1 e5:2 c5:2', 'b4:2 e5:2 g#5:2 b5:2', 'e5:6 -:2',
];
const MARCH = [
  'e5:3 e5:1 a5:2 e5:2', 'd5:3 f5:1 a5:4', 'c6:2 b5:2 a5:2 e5:2', 'g#5:4 b5:2 e5:2',
  'f5:2 a5:2 c6:4', 'e5:2 g5:2 c6:4', 'b5:2 a5:2 g5:2 d5:2', 'e5:4 b4:2 g#4:2',
];

const SECTIONS: Section[] = [
  { name: 'fanfare', chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'E', 'E'], lead: FANFARE, arp: 'flow', bass: 'roots', drums: 'soft' },
  { name: 'march', chords: ['Am', 'Dm', 'Am', 'E', 'F', 'C', 'G', 'E'], lead: MARCH, bell: MARCH, bellOctave: 12, arp: 'sparkle', bass: 'walk', drums: 'soft' },
];

export const TITLE_SONG: Song = { bpm: 108, chords: CHORDS, sections: SECTIONS };
