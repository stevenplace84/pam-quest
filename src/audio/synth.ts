// Small Web Audio band: pad, plucked arpeggio, flute lead, bell, bass, and light percussion,
// with a shared reverb and echo for an open-air sound. Works with live or offline contexts.
import { BPM, BARS, parseBar, NoteEv, YARD_SONG, Song } from './yardSong';

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
export const STEP = 60 / BPM / 4;         // one sixteenth note, seconds
export const BAR = STEP * 16;
export const SONG_SECONDS = BAR * BARS;

const ARPS: Record<string, number[]> = {
  // Indexes into the chord's tones (an octave up), -1 is a rest. 16 sixteenths per bar.
  sparse:  [0, -1, -1, -1, 2, -1, -1, -1, 3, -1, -1, -1, 1, -1, 2, -1],
  flow:    [0, -1, 1, -1, 2, -1, 3, -1, 4, -1, 3, -1, 2, -1, 1, -1],
  felt:    [0, -1, -1, -1, 1, -1, -1, -1, 2, -1, -1, 3, -1, -1, 1, -1],
  sparkle: [0, 2, 3, 4, 3, 2, 4, 5, 3, 4, 5, 4, 2, 3, 4, 2],
  // Clean-guitar fingerpicking (eighths).
  pick:    [0, -1, 2, -1, 3, -1, 4, -1, 3, -1, 2, -1, 4, -1, 3, -1],
};

interface Channel { input: GainNode }

export class Band {
  readonly out: GainNode;
  private reverb: ConvolverNode;
  private echoIn: GainNode;
  private noise: AudioBuffer;
  private ch: Record<'pad' | 'arp' | 'lead' | 'bell' | 'bass' | 'drum', Channel>;
  private parsed = new Map<string, NoteEv[]>();

  readonly step: number;
  readonly barLen: number;
  readonly bars_: number;

  constructor(private ctx: BaseAudioContext, destination: AudioNode, private song: Song = YARD_SONG) {
    this.step = 60 / song.bpm / 4; this.barLen = this.step * 16; this.bars_ = song.sections.length * 8;
    this.out = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 3;
    this.out.connect(comp).connect(destination);

    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.makeImpulse(3.2);
    const wet = ctx.createGain(); wet.gain.value = 0.55;
    this.reverb.connect(wet).connect(this.out);

    // Dotted-eighth echo, darkened, feeding the reverb as well.
    this.echoIn = ctx.createGain();
    const delay = ctx.createDelay(2); delay.delayTime.value = this.step * 3;
    const fb = ctx.createGain(); fb.gain.value = 0.32;
    const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 2400;
    this.echoIn.connect(delay).connect(tone).connect(fb).connect(delay);
    const echoOut = ctx.createGain(); echoOut.gain.value = 0.35;
    tone.connect(echoOut); echoOut.connect(this.out); echoOut.connect(this.reverb);

    const mk = (gain: number, pan: number, rev: number, echo = 0): Channel => {
      const input = ctx.createGain(); input.gain.value = gain;
      const p = ctx.createStereoPanner(); p.pan.value = pan;
      input.connect(p).connect(this.out);
      const s = ctx.createGain(); s.gain.value = rev; p.connect(s).connect(this.reverb);
      if (echo) { const e = ctx.createGain(); e.gain.value = echo; p.connect(e).connect(this.echoIn); }
      return { input };
    };
    this.ch = {
      pad:  mk(0.15, 0, 0.7),
      arp:  mk(0.13, 0.35, 0.5, 0.5),
      lead: mk(0.24, -0.1, 0.45, 0.45),
      bell: mk(0.10, -0.4, 0.6, 0.6),
      bass: mk(0.30, 0, 0.1),
      drum: mk(0.16, 0.15, 0.25),
    };

    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  private makeImpulse(seconds: number) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    return buf;
  }

  private bars(lines: string[]) {
    return lines.map(l => {
      let p = this.parsed.get(l);
      if (!p) { p = parseBar(l); this.parsed.set(l, p); }
      return p;
    });
  }

  /** Schedule every note of song bar `bar` (0..BARS-1) starting at time t. */
  scheduleBar(bar: number, t: number) {
    const STEP = this.step, BAR = this.barLen;
    const sec = this.song.sections[Math.floor(bar / 8) % this.song.sections.length];
    const i = bar % 8;
    const chord = this.song.chords[sec.chords[i]];

    if (sec.padVoice !== 'none') for (const m of chord.pad) {
      if (sec.padVoice === 'epiano') this.epiano(t, m);
      else if (sec.padVoice === 'organ') this.organ(t, BAR, m);
      else this.pad(t, BAR, m);
    }
    if (sec.guitar) {
      const root = chord.bass + 12;
      const hits: [number, number][] = sec.guitar === 'chug'
        ? [0, 2, 4, 6, 8, 10, 12, 14].map(s => [s, 1] as [number, number])
        : sec.guitar === 'riff' ? [[0, 5], [6, 2], [8, 2], [10, 2], [12, 4]] : [[0, 14], [8, 6]];
      for (const [s, len] of hits) this.power(t + s * STEP, root, sec.guitar === 'chug' ? STEP * 1.6 : STEP * len, s === 0 ? 1 : 0.8);
    }

    if (sec.arp === 'strum') {
      for (const [s, vel] of [[0, 1], [6, 0.7], [10, 0.85], [14, 0.6]]) this.strum(t + s * STEP, chord.pad, vel, s === 14);
    }
    const arp = ARPS[sec.arp];
    if (arp) {
      const tones = [...chord.pad.map(m => m + 12), chord.pad[1] + 24, chord.pad[2] + 24];
      arp.forEach((idx, s) => {
        if (idx < 0) return;
        if (sec.arp === 'pick') this.guitar(t + s * STEP, tones[idx], s % 4 === 0 ? 1 : 0.7, 0.9);
        else if (this.song.keys) this.piano(t + s * STEP, tones[idx], s % 4 === 0 ? 0.55 : 0.4, this.ch.arp.input);
        else this.pluck(t + s * STEP, tones[idx], s % 4 === 0 ? 1 : 0.7);
      });
    }

    if (sec.bass === 'pedal') {
      this.bass(t, STEP * 15, chord.bass);
    } else if (sec.bass === 'roots') {
      this.bass(t, STEP * 7, chord.bass);
      this.bass(t + STEP * 8, STEP * 6, chord.bass + 7);
    } else if (sec.bass === 'rock') {
      // Pumping riff: root, octave pop, then a climb through the third and fifth.
      for (const [st, len, off] of [[0, 2, 0], [2, 1, 0], [3, 1, 12], [4, 1, 0], [5, 1, 0], [6, 1, 4], [7, 1, 7]] as const)
        this.bass(t + st * 2 * STEP, len * 2 * STEP * 0.9, chord.bass + off);
    } else if (sec.bass === 'drive') {
      for (let e = 0; e < 8; e++) this.bass(t + e * 2 * STEP, STEP * 1.8, chord.bass + (e === 3 || e === 7 ? 12 : 0));
    } else if (sec.bass === 'disco') {
      // octave-bouncing eighths with a sixteenth pickup
      for (let e = 0; e < 8; e++) this.bass(t + e * 2 * STEP, STEP * 1.5, chord.bass + (e % 2 ? 12 : 0));
      this.bass(t + 15 * STEP, STEP * 0.8, chord.bass + 7);
    } else if (sec.bass === 'groove') {
      this.bass(t, STEP * 5, chord.bass);
      this.bass(t + STEP * 6, STEP * 2, chord.bass);
      this.bass(t + STEP * 8, STEP * 3, chord.bass + 7);
      this.bass(t + STEP * 12, STEP * 3, chord.bass + 12);
    } else if (sec.bass === 'walk') {
      this.bass(t, STEP * 5, chord.bass);
      this.bass(t + STEP * 6, STEP * 2, chord.bass + 12);
      this.bass(t + STEP * 8, STEP * 4, chord.bass + 7);
      this.bass(t + STEP * 12, STEP * 3, chord.pad[1] - 12);
    }

    if (sec.drums === 'rock') {
      const fill = i === 7;
      if (i === 0) this.crash(t);
      for (let s = 0; s < 16; s += 2) this.hat(t + s * STEP, s % 4 === 0 ? 1 : 0.7, s === 14 && !fill);
      this.kick(t, 1.5); this.kick(t + STEP * 8, 1.4); if (i % 2) this.kick(t + STEP * 10, 1.1); else this.kick(t + STEP * 6, 0.9);
      this.snare(t + STEP * 4, 1.6);
      if (fill) { this.snare(t + STEP * 12, 1.4); [[12, 190], [13, 160], [14, 130], [15, 100]].forEach(([s, f]) => this.tom(t + s * STEP, f, 1)); this.kick(t + STEP * 14, 1.2); }
      else this.snare(t + STEP * 12, 1.6);
    } else if (sec.drums === 'disco') {
      // four on the floor, clap on 2 and 4, open hat on the off-beats
      for (let s = 0; s < 16; s += 4) this.kick(t + s * STEP, 1.1);
      for (let s = 2; s < 16; s += 4) this.hat(t + s * STEP, 0.8, true);
      for (let s = 1; s < 16; s += 2) if (s % 4 !== 2) this.hat(t + s * STEP, 0.3, false);
      this.snare(t + STEP * 4, 0.8); this.snare(t + STEP * 12, 0.8);
      if (i === 7) { this.snare(t + STEP * 14, 0.6); this.snare(t + STEP * 15, 0.6); }
    } else if (sec.drums === 'kit') {
      for (let s = 0; s < 16; s += 2) this.hat(t + s * STEP, s % 4 === 0 ? 0.8 : 0.5, s === 14);
      this.kick(t, 0.8); this.kick(t + STEP * 7, 0.45); this.kick(t + STEP * 10, 0.7);
      this.snare(t + STEP * 4, 1); this.snare(t + STEP * 12, 1);
    } else if (sec.drums === 'brush') {
      for (let s = 0; s < 16; s += 2) this.hat(t + s * STEP, 0.35, false);
      this.kick(t, 0.5); this.kick(t + STEP * 10, 0.35);
      this.snare(t + STEP * 4, 0.35); this.snare(t + STEP * 12, 0.35);
    } else if (sec.drums !== 'none') {
      for (let s = 2; s < 16; s += 4) this.shaker(t + s * STEP, 0.8);
      if (sec.drums === 'soft') {
        for (let s = 0; s < 16; s += 2) if (s % 4 === 0) this.shaker(t + s * STEP, 0.35);
        this.kick(t); this.kick(t + STEP * 10, 0.6);
      }
    }

    if (sec.lead) for (const n of this.bars(sec.lead)[i]) {
      if (this.song.keys) this.piano(t + n.step * STEP, n.midi, 0.9, this.ch.lead.input, n.len * STEP);
      else if (sec.leadVoice === 'guitar' || sec.leadVoice === 'slide') this.guitarLead(t + n.step * STEP, n.len * STEP, n.midi, sec.leadVoice === 'slide');
      else this.flute(t + n.step * STEP, n.len * STEP, n.midi);
    }
    if (sec.bell) for (const n of this.bars(sec.bell)[i]) this.bell(t + n.step * STEP, n.midi + (sec.bellOctave ?? 0));
  }

  // ---- instruments ----

  private env(g: GainNode, t: number, a: number, peak: number, sus: number, end: number, rel: number) {
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setTargetAtTime(sus, t + a, 0.15);
    g.gain.setTargetAtTime(0, end, rel / 4);
  }

  private pad(t: number, dur: number, m: number) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    const soft = !!this.song.soft;
    f.type = 'lowpass'; f.frequency.setValueAtTime(soft ? 450 : 700, t); f.frequency.linearRampToValueAtTime(soft ? 800 : 1300, t + dur * 0.6);
    f.connect(g).connect(this.ch.pad.input);
    for (const det of [-7, 6]) {
      const o = c.createOscillator(); o.type = soft ? 'triangle' : 'sawtooth'; o.frequency.value = hz(m); o.detune.value = det;
      o.connect(f); o.start(t); o.stop(t + dur + 1.6);
    }
    this.env(g, t, 0.5, 0.25, 0.2, t + dur, 1.4);
  }

  /** Soft felt/electric piano: sine + quiet octave, mellow filter, long gentle decay. */
  private piano(t: number, m: number, vel: number, dest: AudioNode, dur = 1) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.setValueAtTime(900 + 1400 * vel, t); f.frequency.exponentialRampToValueAtTime(500, t + 1.2);
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = hz(m);
    const o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.value = hz(m) * 2;
    const g2 = c.createGain(); g2.gain.value = 0.22;
    const len = 1.4 + dur;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5 * vel, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(f); o2.connect(g2).connect(f); f.connect(g).connect(dest);
    o.start(t); o2.start(t); o.stop(t + len + 0.05); o2.stop(t + len + 0.05);
  }

  private pluck(t: number, m: number, vel: number) {
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'square'; o.frequency.value = hz(m);
    o2.type = 'triangle'; o2.frequency.value = hz(m) * 2;
    f.type = 'lowpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.25);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35 * vel, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    const g2 = c.createGain(); g2.gain.value = 0.3;
    o.connect(f); o2.connect(g2).connect(f); f.connect(g).connect(this.ch.arp.input);
    o.start(t); o2.start(t); o.stop(t + 0.5); o2.stop(t + 0.5);
  }

  private flute(t: number, dur: number, m: number) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 3500;
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(m);
    const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = hz(m) * 2;
    const g2 = c.createGain(); g2.gain.value = 0.18;
    // Vibrato that fades in on longer notes.
    const lfo = c.createOscillator(); lfo.frequency.value = 5.3;
    const depth = c.createGain(); depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(dur > 0.4 ? 14 : 0, t + Math.min(dur, 0.7));
    lfo.connect(depth); depth.connect(o.detune); depth.connect(o2.detune);
    // A breath of noise at the attack.
    const n = c.createBufferSource(); n.buffer = this.noise;
    const nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = hz(m) * 2; nf.Q.value = 3;
    const ng = c.createGain(); ng.gain.setValueAtTime(0.25, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    n.connect(nf).connect(ng).connect(f);
    o.connect(f); o2.connect(g2).connect(f); f.connect(g).connect(this.ch.lead.input);
    const end = t + dur * 0.95;
    this.env(g, t, 0.04, 0.9, 0.75, end, 0.25);
    for (const s of [o, o2, lfo]) { s.start(t); s.stop(end + 0.4); }
    n.start(t, Math.random() * 0.5); n.stop(t + 0.15);
  }

  private bell(t: number, m: number) {
    const c = this.ctx, g = c.createGain();
    g.connect(this.ch.bell.input);
    for (const [ratio, amp, decay] of [[1, 1, 1.8], [4.01, 0.25, 0.5], [2.76, 0.12, 0.8]]) {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = hz(m) * ratio;
      const og = c.createGain();
      og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(amp, t + 0.004);
      og.gain.exponentialRampToValueAtTime(0.001, t + decay);
      o.connect(og).connect(g); o.start(t); o.stop(t + decay + 0.05);
    }
  }

  private bass(t: number, dur: number, m: number) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 900;
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(m);
    const s = c.createOscillator(); s.type = 'sine'; s.frequency.value = hz(m);
    o.connect(f); s.connect(f); f.connect(g).connect(this.ch.bass.input);
    this.env(g, t, 0.01, 0.8, 0.55, t + dur, 0.12);
    o.start(t); s.start(t); o.stop(t + dur + 0.3); s.stop(t + dur + 0.3);
  }


  // ---- soft-rock instruments (garage song) ----

  /** Clean electric guitar pluck: detuned triangle+saw through a closing low-pass. */
  private guitar(t: number, m: number, vel: number, dur: number) {
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'lowpass'; f.Q.value = 1;
    f.frequency.setValueAtTime(3000, t); f.frequency.exponentialRampToValueAtTime(700, t + dur * 0.6);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.32 * vel, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    f.connect(g).connect(this.ch.arp.input);
    for (const [type, det, amp] of [['triangle', -5, 1], ['sawtooth', 6, 0.25]] as const) {
      const o = c.createOscillator(), og = c.createGain();
      o.type = type; o.frequency.value = hz(m); o.detune.value = det; og.gain.value = amp;
      o.connect(og).connect(f); o.start(t); o.stop(t + dur + 0.05);
    }
  }

  /** Down-strum: the chord's notes rolled a few milliseconds apart. */
  private strum(t: number, notes: number[], vel: number, up: boolean) {
    const order = up ? [...notes].reverse() : notes;
    order.forEach((m, k) => this.guitar(t + k * 0.012, m + 12, vel * 0.7, 0.7));
  }

  /** Singing guitar lead, optionally sliding up into each note. */
  private guitarLead(t: number, dur: number, m: number, slide: boolean) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 2600; f.Q.value = 2;
    const o = c.createOscillator(); o.type = 'sawtooth';
    const o2 = c.createOscillator(); o2.type = 'triangle';
    const o2g = c.createGain(); o2g.gain.value = 0.6;
    if (slide) {
      for (const x of [o, o2]) {
        x.frequency.setValueAtTime(hz(m - 3), t);
        x.frequency.exponentialRampToValueAtTime(hz(m), t + 0.09);
      }
    } else { o.frequency.value = hz(m); o2.frequency.value = hz(m); }
    const lfo = c.createOscillator(); lfo.frequency.value = 5.5;
    const depth = c.createGain(); depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(dur > 0.5 ? 16 : 0, t + Math.min(dur, 0.8));
    lfo.connect(depth); depth.connect(o.detune); depth.connect(o2.detune);
    o.connect(f); o2.connect(o2g).connect(f);
    if (slide) { const sh = c.createWaveShaper(); sh.curve = this.drive().curve; sh.oversample = '2x'; f.connect(sh).connect(g); } else f.connect(g);
    g.connect(this.ch.lead.input);
    const end = t + dur * 0.96;
    this.env(g, t, 0.02, 0.5, 0.4, end, 0.3);
    for (const s of [o, o2, lfo]) { s.start(t); s.stop(end + 0.5); }
  }

  /** Warm electric piano: sine body with a short tine on the attack. */
  private epiano(t: number, m: number) {
    const c = this.ctx, g = c.createGain();
    g.connect(this.ch.pad.input);
    for (const [ratio, amp, decay] of [[1, 0.5, 2.4], [2, 0.12, 1.2], [7, 0.05, 0.25]]) {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = hz(m) * ratio;
      const og = c.createGain();
      og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(amp, t + 0.006);
      og.gain.exponentialRampToValueAtTime(0.001, t + decay);
      o.connect(og).connect(g); o.start(t); o.stop(t + decay + 0.05);
    }
  }

  private snare(t: number, vel: number) {
    const c = this.ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    n.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 0.8;
    g.gain.setValueAtTime(0.5 * vel, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    n.connect(f).connect(g).connect(this.ch.drum.input);
    n.start(t, Math.random() * 0.8); n.stop(t + 0.2);
    const o = c.createOscillator(), og = c.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
    og.gain.setValueAtTime(0.4 * vel, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    o.connect(og).connect(this.ch.drum.input); o.start(t); o.stop(t + 0.12);
  }

  private hat(t: number, vel: number, open: boolean) {
    const c = this.ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    n.buffer = this.noise; f.type = 'highpass'; f.frequency.value = 8000;
    const len = open ? 0.22 : 0.045;
    g.gain.setValueAtTime(0.22 * vel, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    n.connect(f).connect(g).connect(this.ch.drum.input);
    n.start(t, Math.random() * 0.8); n.stop(t + len + 0.03);
  }

  // ---- rock band ----
  private shaper?: WaveShaperNode;
  private drive() {
    if (!this.shaper) {
      const s = this.ctx.createWaveShaper(), n = 1024, k = new Float32Array(n);
      for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; k[i] = Math.tanh(x * 5) * 0.8; }
      s.curve = k; s.oversample = '2x'; this.shaper = s;
    }
    return this.shaper;
  }

  /** Distorted power chord (root, fifth, octave) with an amp-like low-pass. */
  private power(t: number, root: number, dur: number, vel: number) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter(), pre = c.createGain();
    f.type = 'lowpass'; f.frequency.value = 2800; f.Q.value = 0.7; pre.gain.value = 0.5;
    const sh = c.createWaveShaper(); sh.curve = this.drive().curve; sh.oversample = '2x';
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.42 * vel, t + 0.006);
    g.gain.setTargetAtTime(0.28 * vel, t + 0.01, 0.25); g.gain.setTargetAtTime(0, t + dur, 0.04);
    pre.connect(sh).connect(f).connect(g).connect(this.ch.arp.input);
    for (const [m, det] of [[root, -6], [root + 7, 5], [root + 12, -4], [root, 7]]) {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = det;
      o.connect(pre); o.start(t); o.stop(t + dur + 0.4);
    }
  }

  /** Drawbar organ with a slow leslie shimmer. */
  private organ(t: number, dur: number, m: number) {
    const c = this.ctx, g = c.createGain(), lfo = c.createOscillator(), d = c.createGain();
    lfo.frequency.value = 6.2; d.gain.value = 6; lfo.connect(d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.02);
    g.gain.setTargetAtTime(0, t + dur * 0.95, 0.06);
    g.connect(this.ch.pad.input);
    for (const [r, a] of [[1, 1], [2, 0.7], [3, 0.35], [4, 0.2]]) {
      const o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.value = hz(m) * r; og.gain.value = a;
      d.connect(o.detune); o.connect(og).connect(g); o.start(t); o.stop(t + dur + 0.4);
    }
    lfo.start(t); lfo.stop(t + dur + 0.4);
  }

  private tom(t: number, f: number, vel: number) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(f * 1.4, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.1);
    g.gain.setValueAtTime(0.8 * vel, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    o.connect(g).connect(this.ch.drum.input); o.start(t); o.stop(t + 0.28);
  }

  private crash(t: number) {
    const c = this.ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    n.buffer = this.noise; n.loop = true; f.type = 'highpass'; f.frequency.value = 5500;
    g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
    n.connect(f).connect(g).connect(this.ch.drum.input); n.start(t); n.stop(t + 1.7);
  }

  private shaker(t: number, vel: number) {
    const c = this.ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    n.buffer = this.noise; f.type = 'highpass'; f.frequency.value = 7000;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3 * vel, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    n.connect(f).connect(g).connect(this.ch.drum.input);
    n.start(t, Math.random() * 0.8); n.stop(t + 0.1);
  }

  private kick(t: number, vel = 1) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(0.9 * vel, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g).connect(this.ch.drum.input); o.start(t); o.stop(t + 0.32);
  }
}

/** Schedule the whole song once (for offline rendering). */
export function scheduleWholeSong(band: Band, start: number) {
  for (let b = 0; b < BARS; b++) band.scheduleBar(b, start + b * BAR);
}
