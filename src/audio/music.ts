// Plays the backyard song in a loop. Browsers block sound until the player presses
// something, so the music starts on the first key, click, or tap. M (or the
// controller's Select button) mutes, and the choice is remembered.
import Phaser from 'phaser';
import { Band } from './synth';
import { YARD_SONG, type Song } from './yardSong';
import { TITLE_SONG } from './titleSong';
import { SONGS, AREA_SONG } from './songs';

const MUTE_KEY = 'pamelot.muted';
const VOLUME = 0.8;
const LOOKAHEAD = 0.25; // seconds of notes scheduled ahead of the clock

class MusicPlayer {
  private ctx?: AudioContext;
  private band?: Band;
  private master?: GainNode;
  private bar = 0;
  private song: Song = YARD_SONG;
  private songId = 'yard';
  private savedBar: Record<string, number> = {}; // where each song left off, so returning resumes it
  private nextBarTime = 0;
  private timer?: number;
  private playing = false;
  private selectWasDown = false;
  muted = localStorage.getItem(MUTE_KEY) === '1';

  constructor() {
    const unlock = () => this.unlock();
    for (const ev of ['keydown', 'pointerdown', 'touchstart']) window.addEventListener(ev, unlock, { capture: true });
    window.addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat) this.toggleMute(); });
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend();
      else if (this.playing) this.ctx.resume().then(() => this.resync());
    });
  }

  play(song: Song = YARD_SONG, id = 'yard') {
    if (this.playing) { if (id !== this.songId) this.crossfadeTo(song, id); return; }
    this.playing = true;
    this.song = song; this.songId = id;
    this.bar = this.savedBar[id] ?? 0;
    if (this.ctx?.state === 'running') this.startClock();
  }

  /** Fade the current song out while the new one fades in (from where it last stopped). */
  crossfadeTo(song: Song, id: string) {
    this.savedBar[this.songId] = this.bar;
    this.retire();
    this.song = song; this.songId = id;
    this.bar = this.savedBar[id] ?? 0;
    if (this.ctx?.state === 'running') this.startClock(true);
  }

  private retire() {
    if (this.ctx && this.master) {
      const old = this.master;
      old.gain.setTargetAtTime(0, this.ctx.currentTime, 0.5);
      setTimeout(() => old.disconnect(), 3500);
    }
    this.master = undefined; this.band = undefined;
  }

  stop() {
    this.playing = false;
    if (this.timer !== undefined) clearInterval(this.timer);
    this.timer = undefined;
    this.savedBar[this.songId] = this.bar;
    this.retire();
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(this.level(), this.ctx.currentTime, 0.1);
  }

  private unlock() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      // Laptops suspend/interrupt audio (sleep, headphone or device switch): recover when it changes.
      this.ctx.addEventListener('statechange', () => {
        if (this.ctx && this.ctx.state !== 'running' && !document.hidden) this.ctx.resume().catch(() => {});
        else if (this.ctx?.state === 'running' && this.playing) { this.resync(); if (this.timer === undefined) this.startClock(); }
      });
    }
    if (this.ctx.state !== 'running') this.ctx.resume().then(() => { if (this.playing) this.startClock(); });
    else if (this.playing && this.timer === undefined) this.startClock();
  }

  /** Duck the current song, run `build` on a temporary bus, then bring the song back. */
  oneShot(build: (ctx: AudioContext, dest: AudioNode) => void, seconds: number) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || this.muted) return;
    const bus = ctx.createGain(); bus.gain.value = VOLUME * 1.3; bus.connect(ctx.destination);
    build(ctx, bus);
    const m = this.master;
    if (m) {
      m.gain.cancelScheduledValues(ctx.currentTime);
      m.gain.setTargetAtTime(this.level() * 0.12, ctx.currentTime, 0.05);
    }
    setTimeout(() => {
      if (m && this.master === m) m.gain.setTargetAtTime(this.level(), ctx.currentTime, 0.4);
      setTimeout(() => bus.disconnect(), 3500);
    }, seconds * 1000);
  }

  private level() { return this.muted ? 0 : VOLUME * (this.song.volume ?? 1); }

  private startClock(fadeIn = false) {
    const ctx = this.ctx!;
    if (!this.band) {
      this.master = ctx.createGain();
      if (fadeIn) {
        this.master.gain.value = 0;
        this.master.gain.setTargetAtTime(this.level(), ctx.currentTime, 0.5);
      } else this.master.gain.value = this.level();
      this.master.connect(ctx.destination);
      this.band = new Band(ctx, this.master, this.song);
    }
    this.nextBarTime = ctx.currentTime + 0.1;
    this.bar %= this.band.bars_;
    if (this.timer === undefined) this.timer = window.setInterval(() => this.tick(), 50);
    this.tick();
  }

  /** After the tab was hidden, pick up from the next bar instead of cramming missed ones. */
  private resync() {
    if (this.ctx && this.nextBarTime < this.ctx.currentTime) this.nextBarTime = this.ctx.currentTime + 0.1;
  }

  private tick() {
    this.pollSelect();
    const ctx = this.ctx;
    if (!ctx || !this.band) return;
    if (ctx.state !== 'running') { if (this.playing && !document.hidden) ctx.resume().catch(() => {}); return; }
    this.resync();
    while (this.nextBarTime < ctx.currentTime + LOOKAHEAD + this.band.barLen) {
      this.band.scheduleBar(this.bar, this.nextBarTime);
      this.bar = (this.bar + 1) % this.band.bars_;
      this.nextBarTime += this.band.barLen;
    }
  }

  private pollSelect() {
    const pads = navigator.getGamepads?.() ?? [];
    const down = pads.some(p => p?.buttons[8]?.pressed);
    if (down && !this.selectWasDown) this.toggleMute();
    this.selectWasDown = down;
  }
}

let player: MusicPlayer | undefined;

/** Start the backyard song for this scene; it stops when the scene shuts down. */
export function playYardMusic(scene: Phaser.Scene) {
  player ??= new MusicPlayer();
  setArea('outdoors');
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => player?.stop());
}

let currentArea = 'outdoors';
const overrides: Record<string, string> = {};

function songFor(area: string) {
  const id = overrides[area] ?? AREA_SONG[area] ?? 'house';
  // Fallback chain: a song that doesn't exist yet (e.g. garage) uses the house song.
  return SONGS[id] ? { id, song: SONGS[id] } : { id: 'house', song: SONGS.house };
}

/** Switch the music to the song for an area ('outdoors', 'house', 'garage', 'shed'), crossfading. */
export function setArea(area: string) {
  currentArea = area;
  player ??= new MusicPlayer();
  const { id, song } = songFor(area);
  player.play(song, id);
}

/** Make an area play a different registered song (e.g. a record player in the living room). */
export function setAreaSong(area: string, songId: string) {
  overrides[area] = songId;
  if (area === currentArea) setArea(area);
}

/** Cut to the squirrel chase song (a cutscene calls this; it crossfades from whatever plays). */
export function startSquirrelChaseMusic() { setArea('squirrelChase'); }

/** Cut to Joe's anime fight song (the septic fight scene calls this; leave with setArea('outdoors') or stopMusic()). */
export function startAnimeFightMusic() { setArea('animeFight'); }

/** Cut to the carpenter bee fight song (leatherShop calls this; restore with setArea('shed')). */
export function startBeeFightMusic() { setArea('beeFight'); }

/** Erté boss fight songs (erteFight.ts). End with endErteFightMusic(), which returns to the house song. */
export function startErteFightMusic() { setArea('erteFight'); }
export function startErteGiantMusic() { setArea('erteGiant'); }
export function endErteFightMusic() { setArea('house'); }

/** Music off (e.g. cutscene silence). Call setArea('outdoors') or startSquirrelChaseMusic() to bring music back. */
export function stopMusic() { player?.stop(); }

/** Title screen fanfare (its own song), looping until the scene ends. */
export function playTitleMusic(scene: Phaser.Scene) {
  player ??= new MusicPlayer();
  player.play(TITLE_SONG);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => player?.stop());
}
export function toggleMute() { player ??= new MusicPlayer(); player.toggleMute(); }
export function isMuted() { return player?.muted ?? localStorage.getItem(MUTE_KEY) === '1'; }

export function playOneShotOverMusic(build: (ctx: AudioContext, dest: AudioNode) => void, seconds: number) {
  player ??= new MusicPlayer(); player.oneShot(build, seconds);
}
