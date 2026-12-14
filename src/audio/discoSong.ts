// Two original disco grooves for Joe's renovated shed (jukebox swaps between them).
// "Boogie Shed Fever": A minor, 118 BPM. "Punch Bowl Stomp": D minor, 126 BPM. Four-on-the-floor kick,
// off-beat open hats, octave-bouncing bass, electric-piano stabs, sparkly arps and a flute hook.
import type { Section, Song } from './yardSong';

const CHORDS: Song['chords'] = {
  Am7:    { pad: [57, 60, 64, 67], bass: 45 },
  Dm7:    { pad: [57, 60, 62, 65], bass: 38 },
  G7:     { pad: [55, 59, 62, 65], bass: 43 },
  Cmaj7:  { pad: [55, 60, 64, 67], bass: 36 },
  Fmaj7:  { pad: [53, 57, 60, 64], bass: 41 },
  E7:     { pad: [56, 59, 62, 64], bass: 40 },
  Gm7:    { pad: [58, 62, 65, 67], bass: 43 },
  C7:     { pad: [55, 58, 60, 64], bass: 36 },
  Bbmaj7: { pad: [58, 62, 65, 69], bass: 34 },
  A7:     { pad: [55, 57, 61, 64], bass: 45 },
};

const PROG_A = ['Am7', 'Am7', 'Dm7', 'Dm7', 'G7', 'Cmaj7', 'Fmaj7', 'E7'];
const HOOK_A = [
  'a4:2 c5:2 e5:2 d5:2', 'c5:6 -:2', 'd5:2 f5:2 a5:2 g5:2', 'f5:6 -:2',
  'g5:2 f5:2 d5:2 b4:2', 'e5:2 g5:2 c6:4', 'a5:2 g5:2 f5:2 c5:2', 'b4:2 d5:2 g#5:4',
];
const ECHO_A = [
  '-:4 e6:2 d6:2', 'c6:6 -:2', '-:4 a5:2 c6:2', 'a5:6 -:2',
  '-:4 b5:2 d6:2', 'e6:4 g6:4', 'f6:2 e6:2 c6:4', 'b5:4 g#5:4',
];

const SECTIONS_A: Section[] = [
  { name: 'intro',  chords: PROG_A, arp: 'none',    bass: 'disco', drums: 'disco', padVoice: 'epiano' },
  { name: 'groove', chords: PROG_A, lead: HOOK_A, arp: 'sparkle', bass: 'disco', drums: 'disco', padVoice: 'epiano' },
  { name: 'break',  chords: PROG_A, bell: ECHO_A, bellOctave: 0, arp: 'sparse', bass: 'pedal', drums: 'none', padVoice: 'epiano' },
  { name: 'peak',   chords: PROG_A, lead: HOOK_A, bell: HOOK_A, bellOctave: 12, arp: 'sparkle', bass: 'disco', drums: 'disco', padVoice: 'epiano' },
];

const PROG_B = ['Dm7', 'Dm7', 'Gm7', 'Gm7', 'C7', 'Bbmaj7', 'A7', 'A7'];
const HOOK_B = [
  'd5:2 f5:2 a5:2 g5:2', 'f5:6 -:2', 'g5:2 bb5:2 d6:2 c6:2', 'bb5:6 -:2',
  'e5:2 g5:2 c6:2 bb5:2', 'a5:2 bb5:2 d6:4', 'c#6:2 e6:2 a5:2 e5:2', 'a5:6 -:2',
];

const SECTIONS_B: Section[] = [
  { name: 'intro',  chords: PROG_B, arp: 'sparkle', bass: 'disco', drums: 'disco', padVoice: 'epiano' },
  { name: 'groove', chords: PROG_B, lead: HOOK_B, arp: 'sparkle', bass: 'disco', drums: 'disco', padVoice: 'epiano' },
  { name: 'peak',   chords: PROG_B, lead: HOOK_B, bell: HOOK_B, bellOctave: 12, arp: 'flow', bass: 'disco', drums: 'disco', padVoice: 'epiano' },
];

export const DISCO_SONG: Song = { bpm: 118, chords: CHORDS, sections: SECTIONS_A, volume: 0.85 };
export const DISCO_SONG_B: Song = { bpm: 126, chords: CHORDS, sections: SECTIONS_B, volume: 0.85 };
