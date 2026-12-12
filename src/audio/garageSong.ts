// "Garage Radio" — an original classic-rock tune for the garage: think The Who / Stones / Eagles.
// A mixolydian (A, D, E, G), 112 BPM, 48 bars (about 1:43): pumping bass riff, full drum kit with
// fills and crashes, crunchy power-chord guitar, organ on the choruses, and a screaming slide solo.
import type { Section, Song } from './yardSong';

const CHORDS: Song['chords'] = {
  A: { pad: [57, 61, 64, 69], bass: 45 },
  D: { pad: [57, 62, 66, 69], bass: 38 },
  E: { pad: [56, 59, 64, 68], bass: 40 },
  G: { pad: [55, 59, 62, 67], bass: 43 },
};

const VERSE_PROG = ['A', 'A', 'D', 'D', 'A', 'A', 'G', 'E'];
const CHORUS_PROG = ['D', 'A', 'E', 'A', 'D', 'A', 'G', 'E'];
const SOLO_PROG = ['A', 'A', 'D', 'A', 'G', 'D', 'A', 'E'];

const VERSE = [
  '-:4 e5:1 g5:1 a5:2', 'a5:6 -:2', '-:4 a5:2 f#5:2', 'd5:6 -:2',
  '-:4 e5:1 g5:1 a5:2', 'c#6:6 -:2', 'b5:2 g5:2 d5:4', 'e5:4 g#5:2 b5:2',
];
const CHORUS = [
  'f#5:3 a5:1 d6:4', 'e6:3 c#6:1 a5:4', 'g#5:2 b5:2 e6:4', 'c#6:4 a5:4',
  'f#5:3 a5:1 d6:4', 'c#6:2 e6:2 a6:4', 'g5:2 b5:2 d6:4', 'e6:6 -:2',
];
const SOLO = [
  'e5:2 g5:1 a5:3 e5:2', 'a5:4 g5:2 e5:2', 'd5:2 f#5:2 a5:4', 'c#6:6 a5:2',
  'b5:2 g5:2 d6:4', 'a5:2 f#5:2 d6:4', 'e6:3 c#6:1 a5:4', 'b5:4 g#5:2 e5:2',
];

const SECTIONS: Section[] = [
  { name: 'intro',   chords: VERSE_PROG,  arp: 'none', bass: 'rock', drums: 'rock', guitar: 'riff', padVoice: 'none' },
  { name: 'verse',   chords: VERSE_PROG,  lead: VERSE, leadVoice: 'guitar', arp: 'none', bass: 'rock', drums: 'rock', guitar: 'chug', padVoice: 'none' },
  { name: 'chorus',  chords: CHORUS_PROG, lead: CHORUS, leadVoice: 'guitar', arp: 'none', bass: 'drive', drums: 'rock', guitar: 'open', padVoice: 'organ' },
  { name: 'verse2',  chords: VERSE_PROG,  lead: VERSE, leadVoice: 'guitar', arp: 'none', bass: 'rock', drums: 'rock', guitar: 'riff', padVoice: 'organ' },
  { name: 'solo',    chords: SOLO_PROG,   lead: SOLO, leadVoice: 'slide', arp: 'none', bass: 'rock', drums: 'rock', guitar: 'chug', padVoice: 'organ' },
  { name: 'chorus2', chords: CHORUS_PROG, lead: CHORUS, leadVoice: 'slide', arp: 'none', bass: 'drive', drums: 'rock', guitar: 'open', padVoice: 'organ' },
];

export const GARAGE_SONG: Song = { bpm: 112, chords: CHORDS, sections: SECTIONS };
