import { EFFECTS, noiseBurst, tone } from './sfx';

// Sound effects for bedroom and dining-room interactions (props/RoomProps.ts). Each stays under 1s.
Object.assign(EFFECTS, {
  lampClick: (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'highpass', freq: 2500, dur: 0.02, gain: 0.45, attack: 0.001 });
    tone(c, d, t, { type: 'square', from: 900 * r, to: 600 * r, dur: 0.03, gain: 0.1 });
  },
  // mattress springs: boing-boing
  springs: (c, d, t, r) => {
    for (let i = 0; i < 4; i++) tone(c, d, t + i * 0.1, { type: 'triangle', from: (220 + i * 30) * r, to: (130 - i * 10) * r, dur: 0.12, gain: 0.22 - i * 0.04 });
    noiseBurst(c, d, t, { type: 'lowpass', freq: 500, dur: 0.3, gain: 0.2, attack: 0.02 });
  },
  // soft cardboard hat box lid
  hatbox: (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'bandpass', freq: 1200 * r, q: 1.5, dur: 0.15, gain: 0.3, attack: 0.03 });
    noiseBurst(c, d, t + 0.18, { type: 'lowpass', freq: 700, dur: 0.1, gain: 0.25, attack: 0.002 });
  },
  // mirror: sparkle
  sparkle: (c, d, t, r) => {
    [0, 0.07, 0.14, 0.22].forEach((dt, i) => tone(c, d, t + dt, { type: 'sine', from: (1800 + i * 500) * r, dur: 0.2, gain: 0.1 }));
  },
  // wooden cabinet door with a little glassware rattle
  cabinet: (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'bandpass', freq: 600 * r, q: 2, dur: 0.2, gain: 0.25, attack: 0.04 });
    tone(c, d, t + 0.22, { type: 'triangle', from: 260 * r, to: 140 * r, dur: 0.08, gain: 0.3 });
    tone(c, d, t + 0.3, { type: 'sine', from: 3200 * r, dur: 0.2, gain: 0.06 });
    tone(c, d, t + 0.36, { type: 'sine', from: 2700 * r, dur: 0.2, gain: 0.05 });
  },
  // ottoman / chest lid
  lid: (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'bandpass', freq: 500 * r, q: 3, dur: 0.25, gain: 0.2, attack: 0.1 });
    tone(c, d, t + 0.25, { type: 'sine', from: 140 * r, to: 70 * r, dur: 0.12, gain: 0.35 });
  },
  // table: dishes, plates being set
  plates: (c, d, t, r) => {
    for (let i = 0; i < 3; i++) tone(c, d, t + i * 0.12, { type: 'sine', from: (2600 + i * 400) * r, dur: 0.15, gain: 0.1 });
    noiseBurst(c, d, t, { type: 'bandpass', freq: 3000, q: 3, dur: 0.05, gain: 0.2, attack: 0.001 });
  },
} as Record<string, (c: BaseAudioContext, d: AudioNode, t: number, r: number) => void>);
