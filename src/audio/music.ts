// Plays the backyard song in a loop. Browsers block sound until the player presses
// something, so the music starts on the first key, click, or tap. M (or the
// controller's Select button) mutes, and the choice is remembered.
import Phaser from 'phaser';
import { Band } from './synth';
import { YARD_SONG, type Song } from './yardSong';
import { TITLE_SONG } from './titleSong';

const MUTE_KEY = 'pamelot.muted';
const VOLUME = 0.8;
const LOOKAHEAD = 0.25; // seconds of notes scheduled ahead of the clock

class MusicPlayer {
  private ctx?: AudioContext;
  private band?: Band;
  private master?: GainNode;
  private bar = 0;
  private song: Song = YARD_SONG;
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

  play(song: Song = YARD_SONG) {
    if (this.playing) return;
    this.playing = true;
    this.song = song;
    this.bar = 0;
    if (this.ctx?.state === 'running') this.startClock();
  }

  stop() {
    this.playing = false;
    if (this.timer !== undefined) clearInterval(this.timer);
    this.timer = undefined;
    if (this.ctx && this.master) {
      // Fade out and drop the old band so scheduled notes don't ring on.
      this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
      const old = this.master;
      setTimeout(() => old.disconnect(), 1500);
      this.master = undefined; this.band = undefined;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : VOLUME, this.ctx.currentTime, 0.1);
  }

  private unlock() {
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state !== 'running') this.ctx.resume().then(() => { if (this.playing) this.startClock(); });
    else if (this.playing && this.timer === undefined) this.startClock();
  }

  private startClock() {
    const ctx = this.ctx!;
    if (!this.band) {
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : VOLUME;
      this.master.connect(ctx.destination);
      this.band = new Band(ctx, this.master, this.song);
    }
    this.nextBarTime = ctx.currentTime + 0.1;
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
    if (!ctx || !this.band || ctx.state !== 'running') return;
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
  player.play();
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => player?.stop());
}

/** Title screen fanfare (its own song), looping until the scene ends. */
export function playTitleMusic(scene: Phaser.Scene) {
  player ??= new MusicPlayer();
  player.play(TITLE_SONG);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => player?.stop());
}

export function toggleMute() { player ??= new MusicPlayer(); player.toggleMute(); }
export function isMuted() { return player?.muted ?? localStorage.getItem(MUTE_KEY) === '1'; }
