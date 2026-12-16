// "Curtain Call of the Marble Diva" — boss music for the Erté statue fight (north living room).
// Two original songs in D minor: ERTE_FIGHT_SONG (140 BPM, 56 bars) opens with a spooky organ/bell overture,
// builds into a driving rock groove with an operatic aria break, then loops. ERTE_GIANT_SONG (156 BPM, 32 bars)
// is the faster, shreddier final phase when the statue grows into a giant with laser eyes.
// Registered as 'erteFight' / 'erteGiant'; erteFight.ts calls startErteFightMusic(), startErteGiantMusic(), endErteFightMusic().
import type { Section, Song } from './yardSong';

const CHORDS: Song['chords'] = {
  Dm: { pad: [50, 57, 62, 65], bass: 38 },
  Bb: { pad: [53, 58, 62, 65], bass: 46 },
  C:  { pad: [55, 60, 64, 67], bass: 36 },
  Gm: { pad: [55, 58, 62, 67], bass: 43 },
  Eb: { pad: [51, 55, 58, 63], bass: 39 }, // the Neapolitan "gasp" chord
  A:  { pad: [57, 61, 64, 69], bass: 45 },
};

const TONES: Record<string, number[]> = { Dm: [62, 65, 69, 74], Bb: [58, 62, 65, 70], C: [60, 64, 67, 72], Gm: [55, 58, 62, 67], Eb: [63, 67, 70, 75], A: [57, 61, 64, 69] };
const NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
const nm = (m: number) => `${NAMES[m % 12]}${Math.floor(m / 12) - 1}`;
/** One bar of sixteenth-note arpeggio shred up and down a chord. */
const shred = (chord: string, up = 0) => {
  const t = TONES[chord]; const tones = [...t, ...t.map(m => m + 12)];
  return [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 4, 5, 4, 3, 2, 3].map(i => `${nm(tones[i] + up)}:0.5`).join(' ');
};

// --- Overture: eerie, slow, theatrical (organ + bells) ---
const OVERTURE_C = ['Dm', 'Dm', 'Bb', 'A', 'Dm', 'Gm', 'Eb', 'A'];
const OVERTURE = [
  'd5:4 f5:2 a5:2', 'g5:3 f5:1 e5:2 d5:2', 'bb5:3 a5:1 f5:4', 'e5:2 c#5:2 e5:2 a5:2',
  'd6:4 c6:2 a5:2', 'bb5:3 a5:1 g5:4', 'eb5:2 g5:2 bb5:2 eb6:2', 'e6:2 c#6:2 a5:4',
];
// --- Build: rising arpeggio ostinato ---
const BUILD_C = ['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'Eb', 'A'];
const BUILD = [
  'd5:1 f5:1 a5:1 d6:1 a5:1 f5:1 d5:1 f5:1', 'd5:1 f5:1 a5:1 d6:1 a5:1 f5:1 d5:1 f5:1',
  'bb4:1 d5:1 f5:1 bb5:1 f5:1 d5:1 bb4:1 d5:1', 'bb4:1 d5:1 f5:1 bb5:1 d6:1 bb5:1 f5:1 d5:1',
  'g4:1 bb4:1 d5:1 g5:1 d5:1 bb4:1 g4:1 bb4:1', 'g4:1 bb4:1 d5:1 g5:1 bb5:1 g5:1 d5:1 bb4:1',
  'eb5:1 g5:1 bb5:1 eb6:1 bb5:1 g5:1 eb5:1 g5:1', 'e5:1 g5:1 a5:1 c#6:1 e6:1 c#6:1 a5:1 e5:1',
];
// --- Boss groove A / B (guitar riff lead) ---
const BOSS_A_C = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'Gm', 'A'];
const BOSS_A = [
  'd5:1 d5:1 f5:1 d5:1 a5:2 g5:1 f5:1', 'd5:1 d5:1 f5:1 d5:1 e5:2 f5:1 g5:1', 'a#5:2 a5:1 f5:1 d5:2 f5:2', 'g5:2 e5:2 c5:2 e5:1 g5:1',
  'a5:2 d6:2 c6:1 a5:1 f5:2', 'd6:1 c6:1 a5:1 f5:1 g5:2 a5:2', 'g5:2 a#5:2 d6:2 c6:1 a#5:1', 'a5:1 c#6:1 e6:2 d6:1 c#6:1 a5:2',
];
const BOSS_B_C = ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'Bb', 'Eb', 'A'];
const BOSS_B = [
  'f6:2 e6:1 d6:1 a5:2 d6:2', 'd6:2 c6:1 a#5:1 f5:2 a#5:2', 'g5:1 a#5:1 d6:2 g6:2 f6:1 d6:1', 'e6:2 c#6:2 a5:2 e6:2',
  'f6:2 e6:1 d6:1 a5:2 f6:2', 'd6:2 c6:1 a#5:1 f6:2 d6:2', 'd#6:2 g6:2 a#6:2 g6:1 d#6:1', 'e6:1 f6:1 e6:1 c#6:1 a5:4',
];
// --- Aria: the diva sings (flute + bells over electric piano) ---
const ARIA_C = ['Gm', 'Dm', 'Eb', 'A', 'Gm', 'Bb', 'A', 'A'];
const ARIA = ['a#5:4 g5:4', 'a5:4 f5:4', 'g5:4 d#5:2 g5:2', 'c#6:6 -:2', 'd6:4 a#5:4', 'f6:6 d6:2', 'c#6:4 e6:4', 'a5:8'];

const FIGHT_SECTIONS: Section[] = [
  { name: 'overture', chords: OVERTURE_C, lead: OVERTURE, leadVoice: 'flute', bell: OVERTURE, bellOctave: 12, arp: 'sparse', bass: 'pedal', drums: 'none', padVoice: 'organ' },
  { name: 'build',    chords: BUILD_C, lead: BUILD, leadVoice: 'guitar', arp: 'flow', bass: 'drive', drums: 'soft', guitar: 'open', padVoice: 'organ' },
  { name: 'bossA',    chords: BOSS_A_C, lead: BOSS_A, leadVoice: 'guitar', arp: 'sparkle', bass: 'drive', drums: 'rock', guitar: 'chug', padVoice: 'organ' },
  { name: 'bossB',    chords: BOSS_B_C, lead: BOSS_B, leadVoice: 'guitar', arp: 'sparkle', bass: 'drive', drums: 'rock', guitar: 'chug', padVoice: 'organ' },
  { name: 'aria',     chords: ARIA_C, lead: ARIA, leadVoice: 'flute', bell: ARIA, bellOctave: 12, arp: 'felt', bass: 'roots', drums: 'brush', padVoice: 'epiano' },
  { name: 'bossA2',   chords: BOSS_A_C, lead: BOSS_A, leadVoice: 'slide', bell: BOSS_A, bellOctave: 12, arp: 'flow', bass: 'drive', drums: 'rock', guitar: 'riff', padVoice: 'organ' },
  { name: 'bossB2',   chords: BOSS_B_C, lead: BOSS_B, leadVoice: 'guitar', bell: BOSS_B, bellOctave: 12, arp: 'flow', bass: 'drive', drums: 'rock', guitar: 'riff', padVoice: 'organ' },
];
export const ERTE_FIGHT_SONG: Song = { bpm: 140, chords: CHORDS, sections: FIGHT_SECTIONS, volume: 0.9 };

// --- Giant phase: relentless shred over the Neapolitan progression ---
const G1_C = ['Dm', 'Dm', 'Bb', 'A', 'Dm', 'Gm', 'Eb', 'A'];
const G2_C = ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'Bb', 'Eb', 'A'];
const SHRED1 = G1_C.map(c => shred(c));
const SHRED2 = G2_C.map(c => shred(c, 12));
const GIANT_SECTIONS: Section[] = [
  { name: 'giant1', chords: G1_C, lead: SHRED1, leadVoice: 'guitar', arp: 'flow', bass: 'drive', drums: 'rock', guitar: 'chug', padVoice: 'organ' },
  { name: 'giant2', chords: BOSS_A_C, lead: BOSS_A, leadVoice: 'guitar', bell: BOSS_A, bellOctave: 12, arp: 'sparkle', bass: 'drive', drums: 'rock', guitar: 'riff', padVoice: 'organ' },
  { name: 'giant3', chords: G2_C, lead: SHRED2, leadVoice: 'slide', bell: SHRED1, bellOctave: 12, arp: 'flow', bass: 'drive', drums: 'rock', guitar: 'chug', padVoice: 'organ' },
  { name: 'giant4', chords: BOSS_B_C, lead: BOSS_B, leadVoice: 'guitar', bell: BOSS_B, bellOctave: 12, arp: 'sparkle', bass: 'drive', drums: 'rock', guitar: 'riff', padVoice: 'saw' },
];
export const ERTE_GIANT_SONG: Song = { bpm: 156, chords: CHORDS, sections: GIANT_SECTIONS, volume: 0.95 };
