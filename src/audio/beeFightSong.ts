// "Carpenter Bee Frenzy" — an original homage to Rimsky-Korsakov's "Flight of the Bumblebee" (public domain style):
// relentless sixteenth-note chromatic swarms in A minor, 150 BPM, 48 bars (~1:17), double-time drums and chugging bass.
// Registered as 'beeFight'; the workshop-shed bee fight calls startBeeFightMusic() and setArea('shed') when it ends.
import type { Section, Song } from './yardSong';

const CHORDS: Song['chords'] = {
  Am: { pad: [57, 60, 64, 69], bass: 45 },
  E:  { pad: [52, 56, 59, 64], bass: 40 },
  Dm: { pad: [50, 57, 62, 65], bass: 38 },
  F:  { pad: [53, 57, 60, 65], bass: 41 },
  G:  { pad: [55, 59, 62, 67], bass: 43 },
  Bd: { pad: [59, 62, 65, 68], bass: 47 },
};

const NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
const nm = (m: number) => `${NAMES[m % 12]}${Math.floor(m / 12) - 1}`;
/** One bar of 16 sixteenth notes from MIDI numbers. */
const bar = (ms: number[]) => { if (ms.length !== 16) throw new Error('bar needs 16 notes'); return ms.map(m => `${nm(m)}:0.5`).join(' '); };
const desc = (from: number, n = 16) => Array.from({ length: n }, (_, i) => from - i);
const asc = (from: number, n = 16) => Array.from({ length: n }, (_, i) => from + i);
/** Buzzing wobble: centre note, neighbour below, centre, neighbour above... */
const wob = (c: number) => [c, c - 1, c, c + 1, c, c - 1, c, c + 1, c, c - 1, c, c + 1, c, c - 1, c, c + 1];
/** Falling chromatic spiral that lands on `to`. */
const spiral = (top: number, to: number) => { const d = desc(top, top - to + 1); const out: number[] = []; while (out.length < 16) out.push(...(out.length % 2 ? d.slice().reverse() : d)); return out.slice(0, 15).concat(to); };
const arpUp = (r: number, notes: number[]) => Array.from({ length: 16 }, (_, i) => r + notes[i % notes.length] + 12 * Math.floor(i / notes.length));

// Verse swarm: the classic plunge from the top, a climb back, and wobbles on the chord notes.
const SWARM_A = [
  bar(desc(88)),                         // E6 down a chromatic octave+
  bar(asc(73)),                          // climb back up
  bar([...wob(81).slice(0, 8), ...wob(76).slice(0, 8)]),
  bar(spiral(86, 74)),
  bar(desc(88).map((m, i) => (i % 4 === 3 ? m + 12 - 12 : m))),
  bar(asc(68)),
  bar([...wob(80).slice(0, 8), ...wob(83).slice(0, 8)]),
  bar([...desc(81, 12), 72, 69, 64, 57]),
];
const SWARM_B = [
  bar(asc(69)), bar(desc(84)), bar(spiral(84, 71)), bar(asc(66)),
  bar(arpUp(69, [0, 3, 7, 3])), bar(desc(89)), bar(wob(77).slice(0, 8).concat(wob(79).slice(0, 8))), bar([...asc(68, 12), 81, 84, 88, 93]),
];
// Frenzy: the same swarm an octave higher over a pounding pedal.
const FRENZY = SWARM_A.map((b, i) => (i % 2 ? SWARM_B[i] : b));
const BUZZ = [
  bar(Array(16).fill(69)), bar([...Array(8).fill(69), ...Array(8).fill(70)]), bar([...Array(8).fill(71), ...Array(8).fill(72)]), bar(asc(69)),
  bar(Array(16).fill(76)), bar([...Array(8).fill(76), ...Array(8).fill(77)]), bar(asc(76)), bar(desc(88)),
];
// Bridge: sting-like leaps, sparse then speeding up.
const STING = ['a5:1 -:1 a5:1 -:1 e6:1 -:1 e6:1 -:1', 'f6:1 -:1 f6:1 -:1 e6:1 -:1 -:2', 'd6:1 -:1 d6:1 -:1 a5:1 -:1 a5:1 -:1', 'g#5:1 -:1 g#5:1 -:1 b5:2 -:2',
  bar(asc(69)), bar(asc(77)), bar(desc(93)), bar(desc(88))];

const SECTIONS: Section[] = [
  { name: 'buzz',   chords: ['Am', 'Am', 'Am', 'Am', 'E', 'E', 'E', 'E'], lead: BUZZ, leadVoice: 'guitar', arp: 'sparse', bass: 'drive', drums: 'soft', padVoice: 'none' },
  { name: 'swarm',  chords: ['Am', 'E', 'Am', 'Dm', 'E', 'Am', 'E', 'Am'], lead: SWARM_A, arp: 'sparkle', bass: 'drive', drums: 'rock', guitar: 'chug', padVoice: 'saw' },
  { name: 'swarm2', chords: ['Am', 'Dm', 'F', 'G', 'Bd', 'E', 'Dm', 'E'], lead: SWARM_B, leadVoice: 'guitar', arp: 'sparkle', bass: 'drive', drums: 'rock', guitar: 'chug', padVoice: 'organ' },
  { name: 'sting',  chords: ['Am', 'Dm', 'F', 'E', 'Am', 'Dm', 'E', 'E'], lead: STING, leadVoice: 'slide', arp: 'sparse', bass: 'rock', drums: 'soft', guitar: 'open', padVoice: 'epiano' },
  { name: 'frenzy', chords: ['Am', 'E', 'Am', 'Dm', 'E', 'Am', 'E', 'Am'], lead: FRENZY, bell: SWARM_A, bellOctave: 12, arp: 'flow', bass: 'drive', drums: 'rock', guitar: 'riff', padVoice: 'organ' },
  { name: 'finale', chords: ['Am', 'Dm', 'F', 'G', 'Bd', 'E', 'Dm', 'E'], lead: SWARM_B, leadVoice: 'guitar', bell: SWARM_B, bellOctave: 12, arp: 'flow', bass: 'drive', drums: 'rock', guitar: 'riff', padVoice: 'organ' },
];

export const BEE_FIGHT_SONG: Song = { bpm: 150, chords: CHORDS, sections: SECTIONS, volume: 0.9 };
