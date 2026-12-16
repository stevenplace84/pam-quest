// Tiny synthesized sound-effects layer (no audio files). One entry in EFFECTS per sound:
// a function that schedules nodes into `dest` starting at time `t`. Play with
// playSfx('step-grass', { volume: 0.5, pitchVar: 0.15 }). The M mute key (see music.ts) also mutes these.
export interface SfxOpts { volume?: number; pitchVar?: number }
/** `rate` is a playback/pitch multiplier (1 = normal); `ctx` may be an OfflineAudioContext. */
export type SfxFn = (ctx: BaseAudioContext, dest: AudioNode, t: number, rate: number) => void;

let noiseBuf: AudioBuffer | undefined;
function noise(ctx: BaseAudioContext): AudioBuffer {
  if (!noiseBuf || noiseBuf.sampleRate !== ctx.sampleRate) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

/** Enveloped noise burst through one filter. */
export function noiseBurst(ctx: BaseAudioContext, dest: AudioNode, t: number, o: {
  type: BiquadFilterType; freq: number; q?: number; dur: number; gain: number; attack?: number;
}) {
  const src = ctx.createBufferSource(); src.buffer = noise(ctx);
  const f = ctx.createBiquadFilter(); f.type = o.type; f.frequency.value = o.freq; f.Q.value = o.q ?? 0.7;
  const g = ctx.createGain(); const a = o.attack ?? 0.004;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(o.gain, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  src.connect(f); f.connect(g); g.connect(dest);
  src.start(t, Math.random() * 0.5); src.stop(t + o.dur + 0.02);
}

/** Enveloped oscillator with an optional pitch slide. */
export function tone(ctx: BaseAudioContext, dest: AudioNode, t: number, o: {
  type?: OscillatorType; from: number; to?: number; dur: number; gain: number;
}) {
  const osc = ctx.createOscillator(); osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.from, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + o.dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(o.gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  osc.connect(g); g.connect(dest); osc.start(t); osc.stop(t + o.dur + 0.02);
}

export const EFFECTS: Record<string, SfxFn> = {
  // Footsteps: one entry per surface. Add combat/UI effects the same way.
  'step-grass': (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'bandpass', freq: 1800 * r, q: 0.6, dur: 0.11, gain: 0.5, attack: 0.02 });
    noiseBurst(c, d, t + 0.02, { type: 'highpass', freq: 5000, dur: 0.06, gain: 0.12, attack: 0.01 });
  },
  'step-gravel': (c, d, t, r) => {
    for (let i = 0; i < 4; i++)
      noiseBurst(c, d, t + i * 0.022 + Math.random() * 0.01, { type: 'bandpass', freq: (2800 + Math.random() * 1800) * r, q: 1.2, dur: 0.035, gain: 0.45, attack: 0.001 });
  },
  'step-wood': (c, d, t, r) => {
    tone(c, d, t, { type: 'triangle', from: 170 * r, to: 90 * r, dur: 0.09, gain: 0.7 });
    noiseBurst(c, d, t, { type: 'lowpass', freq: 900 * r, dur: 0.05, gain: 0.35, attack: 0.002 });
  },
  'step-tile': (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'highpass', freq: 3500 * r, dur: 0.03, gain: 0.5, attack: 0.001 });
    tone(c, d, t, { type: 'sine', from: 1900 * r, to: 1500 * r, dur: 0.05, gain: 0.25 });
    tone(c, d, t, { type: 'sine', from: 260 * r, to: 200 * r, dur: 0.06, gain: 0.25 });
  },
  'step-carpet': (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'lowpass', freq: 500 * r, dur: 0.08, gain: 0.45, attack: 0.012 });
  },
  // ---- actions & enemies ----
  'swipe': (c, d, t, r) => { // whoosh: bandpass noise sweeping up then down
    const src = c.createBufferSource(); src.buffer = noise(c);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(700 * r, t); f.frequency.exponentialRampToValueAtTime(3200 * r, t + 0.09); f.frequency.exponentialRampToValueAtTime(1200 * r, t + 0.2);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.55, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    src.connect(f); f.connect(g); g.connect(d); src.start(t); src.stop(t + 0.25);
  },
  'whipCrack': (c, d, t, r) => { // sharp snap: bright noise crack + short high tone drop
    noiseBurst(c, d, t, { type: 'highpass', freq: 2500 * r, dur: 0.07, gain: 0.9, attack: 0.001 });
    tone(c, d, t, { type: 'sawtooth', from: 1800 * r, to: 300 * r, dur: 0.06, gain: 0.25 });
    noiseBurst(c, d, t + 0.05, { type: 'bandpass', freq: 1200, dur: 0.12, gain: 0.25 });
  },
  'thwack': (c, d, t, r) => {
    tone(c, d, t, { type: 'triangle', from: 260 * r, to: 80 * r, dur: 0.12, gain: 0.9 });
    noiseBurst(c, d, t, { type: 'lowpass', freq: 1500, dur: 0.06, gain: 0.6, attack: 0.001 });
  },
  'hurt': (c, d, t, r) => {
    tone(c, d, t, { type: 'square', from: 520 * r, to: 150 * r, dur: 0.22, gain: 0.35 });
    tone(c, d, t + 0.02, { type: 'sawtooth', from: 260 * r, to: 90 * r, dur: 0.2, gain: 0.2 });
  },
  'heart': (c, d, t, r) => {
    tone(c, d, t, { type: 'sine', from: 988 * r, dur: 0.09, gain: 0.5 });
    tone(c, d, t + 0.09, { type: 'sine', from: 1319 * r, dur: 0.22, gain: 0.5 });
    tone(c, d, t + 0.09, { type: 'triangle', from: 2638 * r, dur: 0.15, gain: 0.12 });
  },
  'door': (c, d, t, r) => { // latch click + soft creak
    noiseBurst(c, d, t, { type: 'highpass', freq: 2500, dur: 0.025, gain: 0.5, attack: 0.001 });
    tone(c, d, t + 0.03, { type: 'sawtooth', from: 120 * r, to: 190 * r, dur: 0.22, gain: 0.07 });
    noiseBurst(c, d, t + 0.05, { type: 'bandpass', freq: 600 * r, q: 4, dur: 0.2, gain: 0.12, attack: 0.05 });
  },
  'doorLocked': (c, d, t, r) => { // handle rattle: two metallic clacks
    for (let k = 0; k < 3; k++) {
      noiseBurst(c, d, t + k * 0.08, { type: 'highpass', freq: 3000, dur: 0.03, gain: 0.35, attack: 0.001 });
      tone(c, d, t + k * 0.08, { type: 'square', from: 260 * r, to: 180 * r, dur: 0.04, gain: 0.08 });
    }
  },
  'fire': (c, d, t, r) => { // short roar slice, retriggered while firing
    noiseBurst(c, d, t, { type: 'lowpass', freq: 900 * r, q: 0.5, dur: 0.2, gain: 0.55, attack: 0.03 });
    noiseBurst(c, d, t, { type: 'highpass', freq: 3500, dur: 0.15, gain: 0.12, attack: 0.03 });
  },
  // Item-get fanfare (~2s, original): rising arpeggio, triumphant held chord, sparkle tail.
  'itemGet': (c, d, t, r) => {
    const n = (f: number, at: number, dur: number, g = 0.16) => {
      tone(c, d, t + at, { type: 'square', from: f * r, dur, gain: g });
      tone(c, d, t + at, { type: 'triangle', from: f * r / 2, dur: dur * 1.1, gain: g * 1.3 });
    };
    n(392, 0.00, 0.12); n(494, 0.12, 0.12); n(587, 0.24, 0.12); n(784, 0.36, 0.22);
    n(587, 0.62, 0.10); n(784, 0.72, 0.10); n(988, 0.82, 0.28);
    for (const f of [659, 784, 988, 1319]) tone(c, d, t + 1.15, { type: 'sawtooth', from: f * r, dur: 0.85, gain: 0.07 });
    for (let i = 0; i < 6; i++) tone(c, d, t + 1.3 + i * 0.08, { type: 'sine', from: (1568 + i * 220) * r, dur: 0.25, gain: 0.07 });
  },
  'blip': (c, d, t, r) => tone(c, d, t, { type: 'square', from: 660 * r, to: 880 * r, dur: 0.06, gain: 0.22 }),
  // Hallway antique clocks: very quiet dry click; tick is a touch higher than tock.
  'clockTick': (c, d, t, r) => { noiseBurst(c, d, t, { type: 'bandpass', freq: 2600 * r, q: 3, dur: 0.025, gain: 0.07 }); tone(c, d, t, { type: 'triangle', from: 1500 * r, to: 900 * r, dur: 0.035, gain: 0.03 }); },
  'clockTock': (c, d, t, r) => { noiseBurst(c, d, t, { type: 'bandpass', freq: 1900 * r, q: 3, dur: 0.03, gain: 0.07 }); tone(c, d, t, { type: 'triangle', from: 1100 * r, to: 650 * r, dur: 0.04, gain: 0.03 }); },
  'cuckoo': (c, d, t, r) => { tone(c, d, t, { from: 880 * r, dur: 0.18, gain: 0.12 }); tone(c, d, t + 0.22, { from: 700 * r, dur: 0.22, gain: 0.12 }); },
  'tick': (c, d, t, r) => tone(c, d, t, { type: 'square', from: 440 * r, dur: 0.03, gain: 0.15 }),
  'throw': (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'bandpass', freq: 1800 * r, q: 1, dur: 0.14, gain: 0.4, attack: 0.04 });
    for (let i = 0; i < 3; i++) tone(c, d, t + 0.1 + i * 0.05, { type: 'square', from: (1100 + i * 120) * r, to: 800 * r, dur: 0.04, gain: 0.1 });
  },
  'splat': (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'bandpass', freq: 700 * r, q: 0.8, dur: 0.1, gain: 0.5, attack: 0.002 });
    tone(c, d, t, { type: 'sine', from: 300 * r, to: 100 * r, dur: 0.08, gain: 0.3 });
  },
  // Riding mower: a putt per engine beat, a sputtering start and a winding-down stop.
  'mower-putt': (c, d, t, r) => {
    tone(c, d, t, { type: 'sawtooth', from: 64 * r, to: 52 * r, dur: 0.07, gain: 0.22 });
    noiseBurst(c, d, t, { type: 'lowpass', freq: 500, dur: 0.05, gain: 0.18, attack: 0.002 });
  },
  'mower-start': (c, d, t, r) => {
    for (let i = 0; i < 5; i++) {
      tone(c, d, t + i * 0.1, { type: 'sawtooth', from: (44 + i * 7) * r, to: 38 * r, dur: 0.08, gain: 0.25 });
      noiseBurst(c, d, t + i * 0.1, { type: 'lowpass', freq: 600, dur: 0.06, gain: 0.2, attack: 0.002 });
    }
  },
  'mower-stop': (c, d, t, r) => {
    tone(c, d, t, { type: 'sawtooth', from: 75 * r, to: 28 * r, dur: 0.45, gain: 0.22 });
    noiseBurst(c, d, t, { type: 'lowpass', freq: 400, dur: 0.3, gain: 0.12 });
  },
  'hiss': (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'highpass', freq: 4500 * r, q: 0.5, dur: 0.35, gain: 0.5, attack: 0.04 });
    noiseBurst(c, d, t, { type: 'bandpass', freq: 6500 * r, q: 2, dur: 0.3, gain: 0.25, attack: 0.05 });
  },
  'waterPour': (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'bandpass', freq: 3200 * r, q: 1.2, dur: 0.3, gain: 0.3, attack: 0.04 });
    for (let i = 0; i < 4; i++) tone(c, d, t + 0.04 + i * 0.06, { type: 'sine', from: (900 + Math.random() * 600) * r, to: 1800 * r, dur: 0.05, gain: 0.07 });
  },
  'sinkRun': (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'bandpass', freq: 2600 * r, q: 0.9, dur: 0.7, gain: 0.3, attack: 0.05 });
    for (let i = 0; i < 6; i++) tone(c, d, t + 0.1 + i * 0.1, { type: 'sine', from: (700 + Math.random() * 500) * r, to: 1500 * r, dur: 0.05, gain: 0.06 });
  },
  'sinkOff': (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'bandpass', freq: 1800 * r, q: 1, dur: 0.15, gain: 0.2, attack: 0.002 });
    tone(c, d, t + 0.2, { type: 'sine', from: 1400 * r, to: 700 * r, dur: 0.05, gain: 0.12 }); // last drip
  },
  'bubblePop': (c, d, t, r) => {
    tone(c, d, t, { type: 'sine', from: 500 * r, to: 1400 * r, dur: 0.07, gain: 0.2 });
    noiseBurst(c, d, t + 0.07, { type: 'highpass', freq: 5000 * r, dur: 0.04, gain: 0.2, attack: 0.001 });
  },
  'dishDrop': (c, d, t, r) => {
    tone(c, d, t, { type: 'sine', from: 200 * r, to: 90 * r, dur: 0.12, gain: 0.3 });
    noiseBurst(c, d, t, { type: 'bandpass', freq: 3500 * r, q: 2, dur: 0.08, gain: 0.2, attack: 0.002 });
  },
  'sparkle': (c, d, t, r) => {
    for (let i = 0; i < 4; i++) tone(c, d, t + i * 0.06, { type: 'triangle', from: (1500 + i * 450) * r, dur: 0.1, gain: 0.1 });
  },
  'ps5Chime': (c, d, t, r) => { // rising startup shimmer
    [523, 659, 784, 1047].forEach((f, i) => tone(c, d, t + i * 0.09, { type: 'sine', from: f * r, dur: 0.35, gain: 0.12 }));
  },
  'zeldaJingle': (c, d, t, r) => { // secret-found chime, first notes
    [784, 740, 622, 220, 415, 659, 831, 1047].forEach((f, i) => {
      tone(c, d, t + i * 0.1, { type: 'square', from: f * r, dur: 0.14, gain: 0.08 });
      tone(c, d, t + i * 0.1, { type: 'triangle', from: f * r / 2, dur: 0.14, gain: 0.1 });
    });
  },
  'fridgeOpen': (c, d, t, r) => { // door seal pop + suction
    noiseBurst(c, d, t, { type: 'bandpass', freq: 900 * r, q: 1.2, dur: 0.12, gain: 0.3, attack: 0.004 });
    tone(c, d, t, { type: 'sine', from: 220 * r, to: 120 * r, dur: 0.1, gain: 0.2 });
  },
  'stoveClick': (c, d, t, r) => { // igniter tick-tick-whoosh
    for (let k = 0; k < 3; k++) tone(c, d, t + k * 0.07, { type: 'square', from: 1800 * r, to: 900 * r, dur: 0.02, gain: 0.18 });
    noiseBurst(c, d, t + 0.2, { type: 'lowpass', freq: 600 * r, dur: 0.25, gain: 0.3, attack: 0.03 });
  },
  'stoveSizzle': (c, d, t, r) => { // pan sizzle + kettle whistle
    noiseBurst(c, d, t, { type: 'highpass', freq: 5000 * r, dur: 0.9, gain: 0.2, attack: 0.05 });
    tone(c, d, t + 0.1, { type: 'sine', from: 1500 * r, to: 1750 * r, dur: 0.5, gain: 0.05 });
  },
  'canPop': (c, d, t, r) => { // can tab click-pop + fizz
    tone(c, d, t, { type: 'square', from: 2400 * r, to: 900 * r, dur: 0.03, gain: 0.15 });
    noiseBurst(c, d, t + 0.02, { type: 'bandpass', freq: 1200 * r, q: 0.8, dur: 0.08, gain: 0.3, attack: 0.002 });
    noiseBurst(c, d, t + 0.08, { type: 'highpass', freq: 6000 * r, dur: 0.9, gain: 0.12, attack: 0.05 });
  },
  'fridgeHum': (c, d, t, r) => { // compressor hum
    tone(c, d, t, { type: 'sawtooth', from: 58 * r, dur: 1.4, gain: 0.05 });
    tone(c, d, t, { type: 'triangle', from: 116 * r, dur: 1.4, gain: 0.04 });
  },
  'fridgeClose': (c, d, t, r) => { // soft thunk
    tone(c, d, t, { type: 'sine', from: 150 * r, to: 55 * r, dur: 0.16, gain: 0.45 });
    noiseBurst(c, d, t, { type: 'lowpass', freq: 700 * r, dur: 0.1, gain: 0.35, attack: 0.002 });
  },
  'dollMama': (c, d, t, r) => { // creepy pull-string doll saying "ma-ma": nasal m -> ah, wobbly pitch, wind-down, eerie echo
    const echo = c.createDelay(0.5); echo.delayTime.value = 0.16;
    const eg = c.createGain(); eg.gain.value = 0.3; echo.connect(eg); eg.connect(echo); eg.connect(d);
    const send = c.createGain(); send.connect(d); send.connect(echo);
    const syl = (st: number, f0: number, f1: number, dur: number) => {
      const o = c.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(f0 * r, st); o.frequency.linearRampToValueAtTime(f1 * r, st + dur);
      const lfo = c.createOscillator(); lfo.frequency.value = 6.5; const lg = c.createGain(); lg.gain.value = 9 * r;
      lfo.connect(lg); lg.connect(o.frequency); lfo.start(st); lfo.stop(st + dur + 0.05);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(320, st); lp.frequency.linearRampToValueAtTime(4200, st + 0.11);
      const env = c.createGain(); env.gain.setValueAtTime(0.0001, st);
      env.gain.linearRampToValueAtTime(0.5, st + 0.05); env.gain.setValueAtTime(0.5, st + dur * 0.55); env.gain.exponentialRampToValueAtTime(0.0001, st + dur);
      o.connect(lp);
      for (const [f, q, gn] of [[760, 6, 1], [1250, 8, 0.7], [2700, 8, 0.25]] as const) { // formants for "ah"
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
        const g = c.createGain(); g.gain.value = gn * 0.9; lp.connect(bp); bp.connect(g); g.connect(env);
      }
      env.connect(send); o.start(st); o.stop(st + dur + 0.05);
    };
    syl(t, 430, 400, 0.3);
    syl(t + 0.46, 400, 250, 0.62);
    noiseBurst(c, d, t + 0.02, { type: 'bandpass', freq: 3200 * r, q: 2, dur: 0.06, gain: 0.05, attack: 0.004 }); // tiny mechanical click
  },
  // Cookie mini-game (story/cookies.ts)
  'eggCrack': (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'bandpass', freq: 2400 * r, q: 2, dur: 0.05, gain: 0.35, attack: 0.001 });
    noiseBurst(c, d, t + 0.07, { type: 'lowpass', freq: 900 * r, q: 1, dur: 0.12, gain: 0.25, attack: 0.004 });
  },
  'flourPoof': (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'highpass', freq: 1800 * r, q: 0.5, dur: 0.35, gain: 0.22, attack: 0.03 });
    noiseBurst(c, d, t, { type: 'lowpass', freq: 600 * r, q: 0.5, dur: 0.2, gain: 0.15, attack: 0.01 });
  },
  'whisk': (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'bandpass', freq: 3200 * r, q: 4, dur: 0.07, gain: 0.2, attack: 0.002 });
    tone(c, d, t, { type: 'triangle', from: 520 * r, to: 380 * r, dur: 0.07, gain: 0.05 });
  },
  'ovenDing': (c, d, t, r) => {
    tone(c, d, t, { type: 'sine', from: 1568 * r, dur: 0.9, gain: 0.22 });
    tone(c, d, t, { type: 'sine', from: 3136 * r, dur: 0.5, gain: 0.06 });
    tone(c, d, t + 0.01, { type: 'square', from: 220 * r, to: 160 * r, dur: 0.15, gain: 0.05 });
  },
  'pantryCreak': (c, d, t, r) => { // door creak: rising/wobbling squeak + latch click
    tone(c, d, t, { type: 'sawtooth', from: 280 * r, to: 520 * r, dur: 0.4, gain: 0.07 });
    tone(c, d, t + 0.1, { type: 'square', from: 700 * r, to: 420 * r, dur: 0.25, gain: 0.04 });
    noiseBurst(c, d, t, { type: 'bandpass', freq: 1500 * r, q: 3, dur: 0.05, gain: 0.2, attack: 0.002 });
  },
  'pantryShut': (c, d, t, r) => {
    tone(c, d, t, { type: 'sine', from: 180 * r, to: 70 * r, dur: 0.12, gain: 0.4 });
    noiseBurst(c, d, t, { type: 'lowpass', freq: 900 * r, dur: 0.08, gain: 0.3, attack: 0.002 });
  },
  'plantPerk': (c, d, t, r) => {
    tone(c, d, t, { type: 'triangle', from: 1200 * r, to: 1800 * r, dur: 0.07, gain: 0.18 });
    tone(c, d, t + 0.07, { type: 'triangle', from: 1800 * r, dur: 0.09, gain: 0.14 });
  },
  'poof': (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'lowpass', freq: 1200 * r, dur: 0.22, gain: 0.5, attack: 0.005 });
    tone(c, d, t, { type: 'sine', from: 500 * r, to: 140 * r, dur: 0.2, gain: 0.35 });
  },
  'bark': (c, d, t, r) => {
    for (let i = 0; i < 2; i++) {
      const s = t + i * 0.16;
      tone(c, d, s, { type: 'sawtooth', from: 520 * r, to: 300 * r, dur: 0.1, gain: 0.28 });
      noiseBurst(c, d, s, { type: 'bandpass', freq: 1200, q: 1.5, dur: 0.06, gain: 0.25, attack: 0.002 });
    }
  },
  'flush': (c, d, t, r) => { // gurgling swirl then tank refill
    for (let i = 0; i < 6; i++) noiseBurst(c, d, t + i * 0.18, { type: 'bandpass', freq: (2400 - i * 300) * r, q: 0.8, dur: 0.25, gain: 0.3, attack: 0.03 });
    for (let i = 0; i < 4; i++) tone(c, d, t + 0.9 + i * 0.1, { type: 'sine', from: (240 + i * 40) * r, to: 120 * r, dur: 0.12, gain: 0.15 });
    noiseBurst(c, d, t + 1.3, { type: 'highpass', freq: 3500 * r, dur: 0.6, gain: 0.12, attack: 0.15 });
  },
  'toiletSuck': (c, d, t, r) => { // glug-glug swirl: falling gurgle + rising slurp
    for (let i = 0; i < 9; i++) tone(c, d, t + i * 0.15, { type: 'sine', from: (420 - i * 25) * r, to: (180 - i * 8) * r, dur: 0.13, gain: 0.2 });
    noiseBurst(c, d, t, { type: 'bandpass', freq: 1500 * r, q: 1.2, dur: 1.4, gain: 0.25, attack: 0.1 });
    tone(c, d, t + 1.2, { type: 'sine', from: 160 * r, to: 600 * r, dur: 0.25, gain: 0.25 });
  },
  'shower': (c, d, t, r) => { // steady spray with a drip
    noiseBurst(c, d, t, { type: 'highpass', freq: 3000 * r, dur: 1.2, gain: 0.3, attack: 0.1 });
    noiseBurst(c, d, t, { type: 'bandpass', freq: 5500 * r, q: 0.7, dur: 1.2, gain: 0.2, attack: 0.1 });
    for (let i = 0; i < 4; i++) tone(c, d, t + 0.3 + i * 0.25, { type: 'sine', from: 1200 * r, to: 700 * r, dur: 0.05, gain: 0.08 });
  },
  'bubbles': (c, d, t, r) => {
    for (let i = 0; i < 9; i++) {
      const s = t + i * 0.07 + Math.random() * 0.04, f = (300 + Math.random() * 500) * r;
      tone(c, d, s, { type: 'sine', from: f, to: f * 1.8, dur: 0.07, gain: 0.18 });
    }
    noiseBurst(c, d, t, { type: 'lowpass', freq: 600, dur: 0.7, gain: 0.12, attack: 0.1 });
  },
  'splash': (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'bandpass', freq: 2200 * r, q: 0.6, dur: 0.3, gain: 0.45, attack: 0.01 });
    noiseBurst(c, d, t + 0.04, { type: 'lowpass', freq: 900 * r, dur: 0.25, gain: 0.3, attack: 0.02 });
  },
  'coverThump': (c, d, t, r) => {
    tone(c, d, t, { type: 'sine', from: 140 * r, to: 55 * r, dur: 0.15, gain: 0.5 });
    noiseBurst(c, d, t, { type: 'lowpass', freq: 400, dur: 0.1, gain: 0.35, attack: 0.002 });
  },
  'snorkelSpurt': (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'bandpass', freq: 3000 * r, q: 1.5, dur: 0.25, gain: 0.4, attack: 0.02 });
    tone(c, d, t, { type: 'triangle', from: 500 * r, to: 900 * r, dur: 0.2, gain: 0.15 });
  },
  'coffeeBrew': (c, d, t, r) => { // percolating burble
    for (let k = 0; k < 6; k++) tone(c, d, t + k * 0.22, { type: 'sine', from: (260 + (k % 3) * 60) * r, to: (420 + (k % 2) * 80) * r, dur: 0.16, gain: 0.12 });
    noiseBurst(c, d, t, { type: 'bandpass', freq: 2500 * r, q: 1, dur: 1.2, gain: 0.08, attack: 0.1 });
  },
  'coffeeGurgle': (c, d, t, r) => {
    for (let k = 0; k < 3; k++) tone(c, d, t + k * 0.12, { type: 'sine', from: 180 * r, to: 340 * r, dur: 0.1, gain: 0.18 });
  },
  'microHum': (c, d, t, r) => { // door click + magnetron hum
    noiseBurst(c, d, t, { type: 'bandpass', freq: 1800 * r, q: 2, dur: 0.04, gain: 0.25, attack: 0.002 });
    tone(c, d, t + 0.1, { type: 'sawtooth', from: 120 * r, dur: 1.4, gain: 0.05 });
  },
  'microBeep': (c, d, t, r) => {
    for (let k = 0; k < 3; k++) tone(c, d, t + k * 0.18, { type: 'square', from: 1700 * r, dur: 0.1, gain: 0.1 });
  },
  // ---- Erté boss ----
  'erteFlame': (c, d, t, r) => { // fire whoosh: roaring noise sweep + crackle
    noiseBurst(c, d, t, { type: 'bandpass', freq: 500 * r, q: 0.8, dur: 0.55, gain: 0.7, attack: 0.05 });
    noiseBurst(c, d, t + 0.05, { type: 'highpass', freq: 3000, dur: 0.4, gain: 0.25, attack: 0.02 });
    tone(c, d, t, { type: 'sawtooth', from: 220 * r, to: 70 * r, dur: 0.5, gain: 0.18 });
    for (let k = 0; k < 5; k++) noiseBurst(c, d, t + 0.1 + k * 0.07, { type: 'bandpass', freq: 4000 + k * 300, q: 2, dur: 0.02, gain: 0.3, attack: 0.001 });
  },
  'erteLaserCharge': (c, d, t, r) => { // rising whine, ~1s
    tone(c, d, t, { type: 'sawtooth', from: 180 * r, to: 1800 * r, dur: 1.0, gain: 0.12 });
    tone(c, d, t, { type: 'square', from: 90 * r, to: 900 * r, dur: 1.0, gain: 0.06 });
    noiseBurst(c, d, t, { type: 'highpass', freq: 5000, dur: 1.0, gain: 0.08, attack: 0.9 });
  },
  'erteLaserLock': (c, d, t, r) => { // two sharp lock-on beeps
    for (let k = 0; k < 2; k++) tone(c, d, t + k * 0.09, { type: 'square', from: 2200 * r, dur: 0.06, gain: 0.14 });
  },
  'erteLaserFire': (c, d, t, r) => { // pew-zap
    tone(c, d, t, { type: 'sawtooth', from: 2600 * r, to: 140 * r, dur: 0.4, gain: 0.35 });
    tone(c, d, t, { type: 'square', from: 1300 * r, to: 70 * r, dur: 0.45, gain: 0.2 });
    noiseBurst(c, d, t, { type: 'bandpass', freq: 3500, q: 1, dur: 0.4, gain: 0.4, attack: 0.002 });
    tone(c, d, t + 0.05, { type: 'sine', from: 90 * r, to: 40 * r, dur: 0.4, gain: 0.4 });
  },
  'erteCurtain': (c, d, t, r) => { // cloth swish + sparkle glissando
    noiseBurst(c, d, t, { type: 'bandpass', freq: 1200 * r, q: 0.5, dur: 0.7, gain: 0.45, attack: 0.25 });
    noiseBurst(c, d, t + 0.2, { type: 'highpass', freq: 4000, dur: 0.4, gain: 0.15, attack: 0.1 });
    [1568, 1976, 2349, 2637, 3136, 3951].forEach((f, k) => tone(c, d, t + 0.3 + k * 0.07, { type: 'sine', from: f * r, dur: 0.35, gain: 0.12 }));
  },
  'erteCurtainClose': (c, d, t, r) => {
    noiseBurst(c, d, t, { type: 'bandpass', freq: 900 * r, q: 0.5, dur: 0.5, gain: 0.45, attack: 0.15 });
    tone(c, d, t + 0.4, { type: 'sine', from: 110 * r, to: 60 * r, dur: 0.25, gain: 0.4 });
  },
  'erteVulnerable': (c, d, t, r) => { // bright rising bell arpeggio
    [784, 988, 1175, 1568].forEach((f, k) => {
      tone(c, d, t + k * 0.09, { type: 'sine', from: f * r, dur: 0.9, gain: 0.3 });
      tone(c, d, t + k * 0.09, { type: 'sine', from: f * 2.76 * r, dur: 0.4, gain: 0.08 });
    });
  },
  'erteWake': (c, d, t, r) => { // stone rumble + low groan
    noiseBurst(c, d, t, { type: 'lowpass', freq: 220 * r, q: 1, dur: 1.6, gain: 0.8, attack: 0.3 });
    tone(c, d, t, { type: 'sawtooth', from: 55 * r, to: 38 * r, dur: 1.6, gain: 0.3 });
    for (let k = 0; k < 6; k++) noiseBurst(c, d, t + 0.2 + k * 0.22, { type: 'bandpass', freq: 1500 + Math.random() * 1500, q: 2, dur: 0.04, gain: 0.25, attack: 0.001 });
  },
};

const MUTE_KEY = 'pamelot.muted';
const MASTER = 0.35; // keeps effects quieter than the music
let ctx: AudioContext | undefined;
let master: GainNode | undefined;

function unlock() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain(); master.gain.value = MASTER; master.connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume();
}
if (typeof window !== 'undefined')
  for (const ev of ['keydown', 'pointerdown', 'touchstart']) window.addEventListener(ev, unlock, { capture: true });

const lastPlayed: Record<string, number> = {};
const MIN_GAP_MS = 45; // per-effect rate limit so nothing retriggers into a buzz
export function playSfx(name: string, opts: SfxOpts = {}) {
  const fx = EFFECTS[name];
  if (!fx || !ctx || !master || ctx.state !== 'running' || document.hidden) return;
  const now = performance.now();
  if (now - (lastPlayed[name] ?? -1e9) < MIN_GAP_MS) return;
  lastPlayed[name] = now;
  if (localStorage.getItem(MUTE_KEY) === '1') return;
  const g = ctx.createGain(); g.gain.value = opts.volume ?? 1; g.connect(master);
  const v = opts.pitchVar ?? 0.1;
  fx(ctx, g, ctx.currentTime + 0.005, 1 + (Math.random() * 2 - 1) * v);
  setTimeout(() => g.disconnect(), 1000);
}
