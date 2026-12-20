// "Speaker Solo" — a ~10 s screaming rock guitar solo for the garage speaker gag.
// Call playSpeakerSolo(scene) when the clothes blow off; area music ducks and then comes back.
import type { Section, Song } from './yardSong';
import { Band } from './synth';
import { playOneShotOverMusic } from './music';

const CHORDS: Song['chords'] = {
  A: { pad: [57, 64, 69], bass: 45 },
  G: { pad: [55, 62, 67], bass: 43 },
  F: { pad: [53, 60, 65], bass: 41 },
  E: { pad: [52, 59, 64], bass: 40 },
};
// Every bar must add up to 8 eighths. Fast runs use 0.5 (sixteenths).
const LEAD = [
  'a5:1 c6:1 e6:2 d6:1 c6:1 a5:2',
  'e6:0.5 d6:0.5 c6:0.5 a5:0.5 c6:0.5 a5:0.5 g5:0.5 a5:0.5 e5:0.5 g5:0.5 a5:0.5 c6:0.5 d6:0.5 c6:0.5 a5:0.5 g5:0.5',
  'a6:2 g6:1 e6:1 d6:1 e6:1 g6:2',
  'a6:0.5 g6:0.5 e6:0.5 d6:0.5 c6:0.5 d6:0.5 e6:0.5 g6:0.5 a6:0.5 g6:0.5 e6:0.5 d6:0.5 e6:0.5 g6:0.5 a6:0.5 c7:0.5',
  'c7:1 a6:1 c7:1 d7:1 e7:2 d7:1 c7:1',
  'e7:0.5 d7:0.5 c7:0.5 a6:0.5 g6:0.5 a6:0.5 c7:0.5 d7:0.5 e7:0.5 d7:0.5 c7:0.5 a6:0.5 g6:0.5 e6:0.5 d6:0.5 e6:0.5',
  'a6:8',
  '-:8',
];
const SOLO: Section = {
  name: 'speaker-solo', chords: ['A', 'A', 'G', 'F', 'A', 'E', 'A', 'A'], lead: LEAD, leadVoice: 'slide',
  arp: 'none', bass: 'drive', drums: 'rock', guitar: 'chug', padVoice: 'organ',
};
const SONG: Song = { bpm: 172, chords: CHORDS, sections: [SOLO], volume: 1 };
const BARS_PLAYED = 7;

/** Play the solo over (and ducking) whatever area music is running. */
export function playSpeakerSolo(_scene?: Phaser.Scene) {
  const barLen = 60 / SONG.bpm * 4;
  playOneShotOverMusic((ctx, dest) => {
    const band = new Band(ctx, dest, SONG);
    const t0 = ctx.currentTime + 0.08;
    for (let b = 0; b < BARS_PLAYED; b++) band.scheduleBar(b, t0 + b * barLen);
  }, BARS_PLAYED * barLen + 1.2);
}
