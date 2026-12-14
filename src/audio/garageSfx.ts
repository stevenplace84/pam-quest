import { EFFECTS, noiseBurst, tone } from './sfx';

// Sound effects for the garage interactions (props/GarageProps.ts). Each stays under 1s (playSfx cuts at 1s).
Object.assign(EFFECTS, {
  // gas pump: old-school bell, then the clunk-clunk of the price wheels
  pumpDing: (c, d, t, r) => {
    tone(c, d, t, { type: 'sine', from: 1760 * r, dur: 0.5, gain: 0.22 });
    tone(c, d, t, { type: 'sine', from: 2640 * r, dur: 0.3, gain: 0.08 });
    for (let i = 0; i < 4; i++) noiseBurst(c, d, t + 0.25 + i * 0.07, { type: 'bandpass', freq: 1500 * r, q: 4, dur: 0.03, gain: 0.3, attack: 0.001 });
  },
  // machine tools: a motor spinning up, then a cutting whine
  motorWhir: (c, d, t, r) => {
    tone(c, d, t, { type: 'sawtooth', from: 70 * r, to: 190 * r, dur: 0.8, gain: 0.07 });
    noiseBurst(c, d, t + 0.3, { type: 'bandpass', freq: 2600 * r, q: 3, dur: 0.6, gain: 0.12, attack: 0.15 });
  },
  sawBuzz: (c, d, t, r) => {
    tone(c, d, t, { type: 'sawtooth', from: 110 * r, to: 125 * r, dur: 0.7, gain: 0.08 });
    tone(c, d, t, { type: 'square', from: 220 * r, to: 250 * r, dur: 0.7, gain: 0.03 });
    noiseBurst(c, d, t, { type: 'highpass', freq: 3500, dur: 0.7, gain: 0.1, attack: 0.1 });
  },
  // grinding sparks
  sparkFizz: (c, d, t, r) => {
    for (let i = 0; i < 8; i++) noiseBurst(c, d, t + Math.random() * 0.5, { type: 'highpass', freq: (5000 + Math.random() * 2000) * r, dur: 0.04, gain: 0.25, attack: 0.001 });
  },
  // metal drawers on ball bearings
  drawer: (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'bandpass', freq: 700 * r, q: 3, dur: 0.3, gain: 0.25, attack: 0.05 });
    tone(c, d, t + 0.3, { type: 'triangle', from: 300 * r, to: 120 * r, dur: 0.08, gain: 0.3 });
    noiseBurst(c, d, t + 0.3, { type: 'lowpass', freq: 900, dur: 0.1, gain: 0.3, attack: 0.002 });
  },
  // squeaky stool
  squeak: (c, d, t, r) => {
    for (let i = 0; i < 3; i++) tone(c, d, t + i * 0.16, { type: 'square', from: (900 + i * 150) * r, to: (1500 + i * 100) * r, dur: 0.1, gain: 0.04 });
  },
  // glasses and bottles
  clink: (c, d, t, r) => {
    tone(c, d, t, { type: 'sine', from: 3100 * r, dur: 0.35, gain: 0.14 });
    tone(c, d, t + 0.09, { type: 'sine', from: 2400 * r, dur: 0.35, gain: 0.1 });
  },
  // knocking on an empty barrel
  barrel: (c, d, t, r) => {
    for (let i = 0; i < 2; i++) {
      tone(c, d, t + i * 0.16, { type: 'sine', from: 160 * r, to: 90 * r, dur: 0.25, gain: 0.4 });
      noiseBurst(c, d, t + i * 0.16, { type: 'lowpass', freq: 600, dur: 0.1, gain: 0.25, attack: 0.002 });
    }
  },
  fanWhir: (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'bandpass', freq: 500 * r, q: 0.8, dur: 0.9, gain: 0.3, attack: 0.3 });
    tone(c, d, t, { type: 'sawtooth', from: 55 * r, to: 90 * r, dur: 0.8, gain: 0.04 });
  },
} as Record<string, (c: BaseAudioContext, d: AudioNode, t: number, r: number) => void>);
