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

export function playSfx(name: string, opts: SfxOpts = {}) {
  const fx = EFFECTS[name];
  if (!fx || !ctx || !master || ctx.state !== 'running' || document.hidden) return;
  if (localStorage.getItem(MUTE_KEY) === '1') return;
  const g = ctx.createGain(); g.gain.value = opts.volume ?? 1; g.connect(master);
  const v = opts.pitchVar ?? 0.1;
  fx(ctx, g, ctx.currentTime + 0.005, 1 + (Math.random() * 2 - 1) * v);
  setTimeout(() => g.disconnect(), 1000);
}
