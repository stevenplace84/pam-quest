import { EFFECTS, noiseBurst, tone } from './sfx';

// Sound effects for the outdoor interactions (props/YardProps.ts). Registered into EFFECTS from here so
// sfx.ts stays untouched. playSfx cuts every effect off after 1s, so keep each one under that.
Object.assign(EFFECTS, {
  // fire table: whoomp when lit, then little pops while it burns
  fireWhoomp: (c, d, t, r) => {
    tone(c, d, t, { type: 'sine', from: 70 * r, to: 150 * r, dur: 0.35, gain: 0.5 });
    noiseBurst(c, d, t, { type: 'lowpass', freq: 700 * r, q: 0.5, dur: 0.6, gain: 0.55, attack: 0.04 });
    noiseBurst(c, d, t + 0.05, { type: 'highpass', freq: 3500, dur: 0.4, gain: 0.12, attack: 0.1 });
  },
  fireCrackle: (c, d, t, r) => {
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++)
      noiseBurst(c, d, t + Math.random() * 0.25, { type: 'bandpass', freq: (2500 + Math.random() * 3500) * r, q: 2, dur: 0.02 + Math.random() * 0.02, gain: 0.4, attack: 0.001 });
    noiseBurst(c, d, t, { type: 'lowpass', freq: 500 * r, dur: 0.3, gain: 0.12, attack: 0.05 });
  },
  // fountain: pipes gurgle on, then a steady trickle slice that is retriggered while it runs
  fountainOn: (c, d, t, r) => {
    for (let i = 0; i < 5; i++) tone(c, d, t + i * 0.09, { type: 'sine', from: (150 + (i % 2) * 70) * r, to: (260 + (i % 3) * 50) * r, dur: 0.12, gain: 0.2 });
    noiseBurst(c, d, t + 0.25, { type: 'bandpass', freq: 3000 * r, q: 0.8, dur: 0.6, gain: 0.3, attack: 0.25 });
  },
  trickle: (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'bandpass', freq: 3200 * r, q: 0.9, dur: 0.4, gain: 0.16, attack: 0.1 });
    noiseBurst(c, d, t, { type: 'highpass', freq: 5500, dur: 0.35, gain: 0.07, attack: 0.1 });
    for (let i = 0; i < 3; i++) tone(c, d, t + Math.random() * 0.35, { type: 'sine', from: (1100 + Math.random() * 900) * r, to: 2200 * r, dur: 0.04, gain: 0.05 });
  },
  // soft thump of a cushion or a chair
  cushion: (c, d, t, r) => {
    tone(c, d, t, { type: 'sine', from: 130 * r, to: 65 * r, dur: 0.14, gain: 0.35 });
    noiseBurst(c, d, t, { type: 'lowpass', freq: 600 * r, dur: 0.16, gain: 0.3, attack: 0.01 });
  },
  chairScrape: (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'bandpass', freq: 1100 * r, q: 5, dur: 0.28, gain: 0.25, attack: 0.04 });
    tone(c, d, t, { type: 'sawtooth', from: 190 * r, to: 150 * r, dur: 0.25, gain: 0.04 });
  },
  // the wooden gate: a long, opinionated creak and a latch
  gateCreak: (c, d, t, r) => {
    tone(c, d, t, { type: 'sawtooth', from: 150 * r, to: 330 * r, dur: 0.5, gain: 0.07 });
    tone(c, d, t + 0.15, { type: 'square', from: 420 * r, to: 260 * r, dur: 0.4, gain: 0.04 });
    noiseBurst(c, d, t, { type: 'bandpass', freq: 900 * r, q: 6, dur: 0.6, gain: 0.12, attack: 0.1 });
    noiseBurst(c, d, t + 0.62, { type: 'highpass', freq: 2500, dur: 0.03, gain: 0.45, attack: 0.001 });
  },
  // shaken tree: leaves shush, then a nut bounces
  rustle: (c, d, t, r) => {
    for (let i = 0; i < 7; i++)
      noiseBurst(c, d, t + i * 0.09 + Math.random() * 0.05, { type: 'bandpass', freq: (3500 + Math.random() * 2500) * r, q: 1, dur: 0.18, gain: 0.22 * (1 - i / 9), attack: 0.03 });
  },
  acorn: (c, d, t, r) => {
    [0, 0.13, 0.22, 0.28].forEach((dt, i) => tone(c, d, t + dt, { type: 'triangle', from: (900 - i * 120) * r, to: (500 - i * 80) * r, dur: 0.05, gain: 0.22 - i * 0.04 }));
  },
  // metal statue ping
  tink: (c, d, t, r) => {
    tone(c, d, t, { type: 'triangle', from: 2200 * r, dur: 0.3, gain: 0.2 });
    tone(c, d, t, { type: 'sine', from: 3300 * r, dur: 0.18, gain: 0.1 });
  },
} as Record<string, (c: BaseAudioContext, d: AudioNode, t: number, r: number) => void>);
