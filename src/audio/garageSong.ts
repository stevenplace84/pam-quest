// "Garage Radio" — an original smooth, laid-back 70s soft-rock tune for the garage.
// G major with minor colors (Em, Am), 90 BPM, 40 bars (about 1:47). Clean fingerpicked guitar,
// electric piano, mellow bass, easy kit, and a slide-guitar solo that falls back into the intro.
import type { Section, Song } from './yardSong';

const CHORDS: Song['chords'] = {
  G:  { pad: [55, 59, 62, 67], bass: 43 },
  D:  { pad: [57, 62, 66, 69], bass: 38 },
  Em: { pad: [55, 59, 64, 67], bass: 40 },
  C:  { pad: [55, 60, 64, 67], bass: 36 },
  Am: { pad: [57, 60, 64, 69], bass: 45 },
};

const VERSE_PROG = ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'D'];
const CHORUS_PROG = ['C', 'G', 'D', 'Em', 'C', 'G', 'Am', 'D'];
const SOLO_PROG = ['Em', 'C', 'G', 'D', 'Em', 'C', 'D', 'G'];

const VERSE_A = [
  'd5:3 b4:1 g4:4', 'f#5:3 e5:1 d5:4', 'e5:2 g5:2 b4:4', 'c5:3 e5:1 g5:2 e5:2',
  'd5:2 b4:2 g4:4', 'a4:2 d5:2 f#5:4', 'e5:3 c5:1 g4:4', 'd5:6 -:2',
];
const VERSE_B = [
  'g5:3 d5:1 b4:4', 'a5:3 f#5:1 d5:4', 'g5:2 e5:2 b4:2 e5:2', 'e5:3 g5:1 c6:4',
  'b5:2 g5:2 d5:4', 'f#5:2 a5:2 d6:4', 'c6:2 b5:2 g5:2 e5:2', 'd5:4 c5:2 b4:2',
];
const CHORUS = [
  'e5:3 g5:1 c6:4', 'd5:3 b4:1 g5:4', 'f#5:2 a5:2 d6:4', 'e5:2 g5:2 b5:4',
  'g5:3 e5:1 c6:4', 'b5:3 g5:1 d5:4', 'c6:2 a5:2 e5:4', 'd6:4 c6:2 a5:2',
];
const SOLO = [
  'b5:6 g5:2', 'e6:4 c6:2 g5:2', 'd6:3 b5:1 g5:4', 'a5:3 f#5:1 d6:4',
  'g5:2 b5:2 e6:4', 'e6:3 d6:1 c6:2 g5:2', 'f#5:2 a5:2 d6:2 f#6:2', 'g6:6 -:2',
];

const SECTIONS: Section[] = [
  { name: 'intro',  chords: VERSE_PROG,  arp: 'pick', bass: 'pedal',  drums: 'none',  padVoice: 'epiano' },
  { name: 'verse',  chords: VERSE_PROG,  lead: VERSE_A, leadVoice: 'guitar', arp: 'pick', bass: 'roots', drums: 'brush', padVoice: 'epiano' },
  { name: 'verse2', chords: VERSE_PROG,  lead: VERSE_B, leadVoice: 'guitar', arp: 'pick', bass: 'groove', drums: 'kit', padVoice: 'epiano' },
  { name: 'chorus', chords: CHORUS_PROG, lead: CHORUS, leadVoice: 'guitar', arp: 'strum', bass: 'groove', drums: 'kit', padVoice: 'epiano' },
  { name: 'solo',   chords: SOLO_PROG,   lead: SOLO, leadVoice: 'slide', arp: 'pick', bass: 'groove', drums: 'brush', padVoice: 'epiano' },
];

export const GARAGE_SONG: Song = { bpm: 90, chords: CHORDS, sections: SECTIONS };
