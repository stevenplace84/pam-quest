// "Quiet Rooms" — an original, gentle house song for Pamelot: felt/electric-piano keys over a few
// soft pads, 66 BPM, F major. 32 bars (about 1:56) so the loop is hard to notice. Much quieter than the yard song.
import type { Section, Song } from './yardSong';

const CHORDS: Song['chords'] = {
  Fmaj7: { pad: [53, 57, 60, 64], bass: 41 },
  Am7:   { pad: [57, 60, 64, 67], bass: 45 },
  Dm7:   { pad: [57, 60, 62, 65], bass: 38 },
  Bbmaj7:{ pad: [58, 62, 65, 69], bass: 34 },
  Gm7:   { pad: [58, 62, 65, 67], bass: 43 },
  Csus:  { pad: [55, 60, 65, 67], bass: 36 },
  C:     { pad: [55, 60, 64, 67], bass: 36 },
};

const P1 = ['Fmaj7', 'Am7', 'Dm7', 'Bbmaj7', 'Fmaj7', 'Am7', 'Gm7', 'Csus'];
const P2 = ['Bbmaj7', 'Am7', 'Gm7', 'Csus', 'Fmaj7', 'Dm7', 'Gm7', 'C'];

const MEL_A = [
  'c5:4 a4:2 c5:2', 'e5:6 -:2', 'd5:4 f5:2 e5:2', 'd5:6 -:2',
  'c5:2 a4:2 f4:2 a4:2', 'e5:4 c5:4', 'bb4:2 d5:2 g5:4', 'f5:4 e5:4',
];
const MEL_A2 = [
  'a4:2 c5:2 f5:4', 'e5:4 c5:2 a4:2', 'f5:2 e5:2 d5:4', 'f5:4 d5:4',
  'c5:6 -:2', 'e5:2 g5:2 e5:4', 'd5:2 bb4:2 g4:4', 'c5:6 -:2',
];
const MEL_B = [
  'd5:4 f5:4', 'e5:4 c5:4', 'bb4:4 d5:4', 'c5:4 f5:4',
  'a4:4 c5:4', 'a4:2 d5:2 f5:4', 'g5:4 d5:4', 'e5:6 -:2',
];

const SECTIONS: Section[] = [
  { name: 'hush',   chords: P1, arp: 'felt', bass: 'pedal', drums: 'none' },
  { name: 'theme',  chords: P1, lead: MEL_A,  arp: 'felt', bass: 'pedal', drums: 'none' },
  { name: 'bridge', chords: P2, lead: MEL_B,  arp: 'felt', bass: 'pedal', drums: 'none' },
  { name: 'return', chords: P1, lead: MEL_A2, arp: 'felt', bass: 'pedal', drums: 'none' },
];

export const HOUSE_SONG: Song = { bpm: 66, chords: CHORDS, sections: SECTIONS, volume: 0.5, soft: true, keys: true };
