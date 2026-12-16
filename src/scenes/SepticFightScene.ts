import Phaser from 'phaser';
import { Controls } from '../input';
import { SCREEN_WIDTH, SCREEN_HEIGHT, FONT } from '../config';
import { makeJoeAnimeTextures } from '../art/joeAnime';
import { makeSepticBossTextures } from '../art/septicBoss';
import { makeSepticStageTextures } from '../art/septicStage';
import { Hearts } from '../ui/Hearts';
import { DialogBox } from '../ui/DialogBox';
import { playSfx } from '../audio/sfx';
import { startAnimeFightMusic } from '../audio/music';

// Joe-only side-view brawler vs the septic tank boss (Mega Man / Streets of Rage style).
// Separate from the Zelda scenes. Launched by startSepticFight (story/septicFight.ts) or ?septic.

const W = SCREEN_WIDTH, H = SCREEN_HEIGHT;
const FLOOR = 150;               // y of the walkway top (feet stand here)
const GRAV = 900, RUN = 95, JUMP = -330;
const PLAYER_HP = 10;            // half hearts
const BOSS_HP = 40;
const BOSS_X = 268;
const AREA = 'septic';

type Phase = 'intro' | 'fight' | 'win' | 'lose';
type BossState = 'idle' | 'tele' | 'shoot' | 'slam';
interface Shot { img: Phaser.GameObjects.Image; vx: number; vy: number; g: number }

export class SepticFightScene extends Phaser.Scene {
  private controls!: Controls;
  private phase: Phase = 'intro';
  private onDone?: (won: boolean) => void;
  private dialog!: DialogBox;
  private hearts!: Hearts;
  private joe!: Phaser.GameObjects.Image;
  private boss!: Phaser.GameObjects.Image;
  private bar!: Phaser.GameObjects.Rectangle;
  private bgFar!: Phaser.GameObjects.TileSprite;
  private bgNear!: Phaser.GameObjects.TileSprite;
  private px = 50; private py = FLOOR; private vx = 0; private vy = 0; private face = 1;
  private hp = PLAYER_HP; private inv = 0;
  private atkT = 0; private atkN = 0; private comboT = 0; private hitDone = false; private blastT = 0; private blastCd = 0;
  private prevUp = false; private prevA = false; private prevB = false; private prevE = false;
  private bossHp = BOSS_HP; private bState: BossState = 'idle'; private bT = 1.4; private bHurt = 0;
  private bShots = 0; private bAnimT = 0;
  private balls: Shot[] = []; private waves: Shot[] = []; private kis: Shot[] = [];
  private clock = 0;
  private lines: string[] = []; private lineDone?: () => void;

  constructor() { super('septic'); }

  init(data: { onDone?: (won: boolean) => void }) {
    this.onDone = data?.onDone;
    this.phase = 'intro'; this.hp = PLAYER_HP; this.bossHp = BOSS_HP; this.inv = 0;
    this.px = 50; this.py = FLOOR; this.vx = this.vy = 0; this.face = 1;
    this.atkT = this.atkN = this.comboT = this.blastCd = this.blastT = 0;
    this.bState = 'idle'; this.bT = 1.4; this.bHurt = 0; this.bShots = 0;
    this.balls = []; this.waves = []; this.kis = []; this.lines = []; this.lineDone = undefined;
  }

  create() {
    makeJoeAnimeTextures(this); makeSepticBossTextures(this); makeSepticStageTextures(this);
    this.cameras.main.setBackgroundColor('#0b100f');
    this.bgFar = this.add.tileSprite(0, 0, W, H, 'septic-far').setOrigin(0);
    this.bgNear = this.add.tileSprite(0, 0, W, H, 'septic-near').setOrigin(0);
    // Walkway
    const g = this.add.graphics().setDepth(2);
    g.fillStyle(0x3a4a46).fillRect(0, FLOOR, W, H - FLOOR);
    g.fillStyle(0x5f7a6f).fillRect(0, FLOOR, W, 2);
    g.fillStyle(0x1b2220).fillRect(0, FLOOR + 14, W, H - FLOOR - 14);
    for (let x = 0; x < W; x += 24) g.fillStyle(0x27322e).fillRect(x, FLOOR + 3, 1, 11);
    this.add.rectangle(0, FLOOR + 14, W, 2, 0x6b8a2a).setOrigin(0).setDepth(2).setAlpha(0.6);

    this.boss = this.add.image(BOSS_X, FLOOR + 4, 'septic-idle-0').setOrigin(0.5, 1).setDepth(5).setFlipX(true);
    this.joe = this.add.image(this.px, this.py, 'joe-anime-idle-0').setOrigin(0.5, 1).setDepth(6);
    this.hearts = new Hearts(this, 4, 4, PLAYER_HP);
    this.add.text(4, 18, 'JOE', { fontFamily: FONT, fontSize: '8px', color: '#fcfcfc' }).setDepth(101);
    this.add.rectangle(W - 104, 6, 100, 8, 0x000000).setOrigin(0).setStrokeStyle(1, 0xfcfcfc).setDepth(100);
    this.bar = this.add.rectangle(W - 103, 7, 98, 6, 0x6b8a2a).setOrigin(0).setDepth(101);
    // Boss name: Suraimu Kaiju Goku = "slime monster, extreme". The setting is the septic tank.
    this.add.text(W - 4, 16, 'SURAIMU KAIJU GOKU', { fontFamily: FONT, fontSize: '8px', color: '#b6d36a' }).setOrigin(1, 0).setDepth(101);
    this.add.text(4, H - 11, 'STAGE: SEPTIC TANK', { fontFamily: FONT, fontSize: '8px', color: '#5f7a6f' }).setDepth(101);
    this.dialog = new DialogBox(this);
    this.controls = new Controls(this);
    startAnimeFightMusic();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.dialog.close());
    this.say(['Joe: This ends NOW!\nYour septic tank\nreign is over!', 'Suraimu Kaiju Goku:\nBLORP! Nobody flushes\nme and lives!'], () => { this.phase = 'fight'; });
  }

  /** Show lines one by one; any of A/B/E/Up advances. */
  private say(lines: string[], done: () => void) {
    this.lines = [...lines]; this.lineDone = done;
    this.dialog.open(this.lines.shift()!, true);
  }
  private advanceDialog() {
    if (this.lines.length) { this.dialog.open(this.lines.shift()!, true); return; }
    this.dialog.close();
    const d = this.lineDone; this.lineDone = undefined; d?.();
  }

  update(_t: number, dms: number) {
    const dt = Math.min(dms, 50) / 1000;
    this.clock += dt;
    this.bgFar.tilePositionX = this.clock * 4; this.bgNear.tilePositionX = this.clock * 10;
    const s = this.controls.read();
    const press = (cur: boolean, prev: boolean) => cur && !prev;
    const upP = press(s.up, this.prevUp), aP = press(s.attack, this.prevA), bP = press(s.item, this.prevB), eP = press(!!s.interact, this.prevE);
    this.prevUp = s.up; this.prevA = s.attack; this.prevB = s.item; this.prevE = !!s.interact;

    if (this.dialog.isOpen) { if (upP || aP || bP || eP) this.advanceDialog(); this.draw(); return; }

    if (this.phase === 'fight') this.updatePlayer(dt, s, upP, aP, bP);
    else { this.vx = 0; this.applyGravity(dt); }
    if (this.phase === 'fight') this.updateBoss(dt);
    this.updateShots(dt);
    this.draw();
  }

  private applyGravity(dt: number) {
    this.vy += GRAV * dt; this.py += this.vy * dt;
    if (this.py >= FLOOR) { this.py = FLOOR; this.vy = 0; }
  }

  private updatePlayer(dt: number, s: ReturnType<Controls['read']>, upP: boolean, aP: boolean, bP: boolean) {
    this.inv = Math.max(0, this.inv - dt); this.comboT = Math.max(0, this.comboT - dt);
    this.atkT = Math.max(0, this.atkT - dt); this.blastT = Math.max(0, this.blastT - dt); this.blastCd = Math.max(0, this.blastCd - dt);
    const grounded = this.py >= FLOOR && this.vy >= 0;
    const busy = this.atkT > 0 || this.blastT > 0;
    if (this.inv > 0.7) { this.vx *= 0.9; } // knockback
    else {
      const dir = (s.right ? 1 : 0) - (s.left ? 1 : 0);
      this.vx = busy && grounded ? 0 : dir * RUN;
      if (dir && !busy) this.face = dir;
      if (upP && grounded) { this.vy = JUMP; playSfx('swipe'); }
    }
    if (aP && this.atkT <= 0 && this.blastT <= 0) {
      this.atkN = this.comboT > 0 ? (this.atkN % 3) + 1 : 1;
      this.atkT = 0.26; this.comboT = 0.65; this.hitDone = false; playSfx('swipe');
    }
    if (bP && this.blastCd <= 0 && this.atkT <= 0) {
      this.blastT = 0.3; this.blastCd = 0.7; playSfx('fire');
      this.time.delayedCall(120, () => {
        if (this.phase !== 'fight') return;
        const img = this.add.image(this.px + this.face * 18, this.py - 22, 'joe-anime-ki-0').setDepth(7).setFlipX(this.face < 0);
        this.kis.push({ img, vx: this.face * 230, vy: 0, g: 0 });
      });
    }
    // punch hit (landed once per swing at the mid-point)
    if (this.atkT > 0 && !this.hitDone && this.atkT < 0.16) {
      this.hitDone = true;
      const box = new Phaser.Geom.Rectangle(this.px + (this.face > 0 ? 6 : -30), this.py - 34, 24, 28);
      if (Phaser.Geom.Intersects.RectangleToRectangle(box, this.bossRect())) this.hitBoss(this.atkN === 3 ? 2 : 1);
    }
    this.px = Phaser.Math.Clamp(this.px + this.vx * dt, 14, W - 14);
    this.applyGravity(dt);
    // Contact with the boss body hurts
    if (this.bossHp > 0 && Phaser.Geom.Intersects.RectangleToRectangle(this.joeRect(), this.bossRect())) this.hurtJoe(1, -1);
  }

  private joeRect() { return new Phaser.Geom.Rectangle(this.px - 7, this.py - 36, 14, 36); }
  private bossRect() { return new Phaser.Geom.Rectangle(BOSS_X - 24, FLOOR - 74, 48, 74); }

  private hurtJoe(dmg: number, dir: number) {
    if (this.inv > 0 || this.phase !== 'fight') return;
    this.hp = Math.max(0, this.hp - dmg); this.hearts.update(this.hp);
    this.inv = 1.2; this.vx = dir * 120; this.vy = -150; this.atkT = this.blastT = 0;
    playSfx('hurt');
    if (this.hp <= 0) this.lose();
  }

  private hitBoss(dmg: number) {
    if (this.bossHp <= 0 || this.phase !== 'fight') return;
    this.bossHp = Math.max(0, this.bossHp - dmg); this.bHurt = 0.18; playSfx('thwack');
    this.bar.width = 98 * (this.bossHp / BOSS_HP);
    if (this.bossHp <= 0) this.win();
  }

  private bossPhase() { return this.bossHp > 26 ? 1 : this.bossHp > 13 ? 2 : 3; }

  private updateBoss(dt: number) {
    this.bHurt = Math.max(0, this.bHurt - dt);
    this.bT -= dt; this.bAnimT += dt;
    const ph = this.bossPhase();
    if (this.bT > 0) return;
    if (this.bState === 'idle') {
      this.bState = 'tele'; this.bT = ph === 3 ? 0.45 : 0.65; this.bAnimT = 0;
      this.bShots = Math.random() < (ph === 1 ? 0.25 : ph === 2 ? 0.4 : 0.5) ? -1 : (ph === 1 ? 1 : ph === 2 ? 2 : 3); // -1 = slam
      playSfx('hiss');
    } else if (this.bState === 'tele') {
      if (this.bShots < 0) { this.bState = 'slam'; this.bT = 0.7; this.bAnimT = 0; this.spawnWave(); }
      else { this.bState = 'shoot'; this.bT = 0.3 + 0.18 * this.bShots; this.bAnimT = 0; this.fireBalls(this.bShots, ph); }
    } else {
      this.bState = 'idle'; this.bT = ph === 1 ? 1.5 : ph === 2 ? 1.1 : 0.75; this.bAnimT = 0;
    }
  }

  private fireBalls(n: number, ph: number) {
    playSfx('throw');
    for (let i = 0; i < n; i++) {
      this.time.delayedCall(i * 170, () => {
        if (this.phase !== 'fight') return;
        const high = Math.random() < 0.5;
        const img = this.add.image(BOSS_X - 28, FLOOR - 56, 'septic-ball-0').setDepth(7);
        // high: lobbed over low obstacles at head height; low: fast flat shot along the ground
        const spd = (high ? 120 : 150) + ph * 15;
        const dist = BOSS_X - 28 - this.px;
        const t = Math.max(0.4, dist / spd);
        const targetY = high ? this.py - 30 : FLOOR - 8;
        const vy = high ? (targetY - img.y - 0.5 * 300 * t * t) / t : (targetY - img.y) / t;
        this.balls.push({ img, vx: -dist / t, vy, g: high ? 300 : 0 });
      });
    }
  }

  private spawnWave() {
    playSfx('splat');
    const img = this.add.image(BOSS_X - 30, FLOOR, 'septic-wave-0').setOrigin(0.5, 1).setDepth(7);
    this.waves.push({ img, vx: -(90 + this.bossPhase() * 12), vy: 0, g: 0 });
  }

  private updateShots(dt: number) {
    const jr = this.joeRect();
    for (const b of this.balls) {
      b.vy += b.g * dt; b.img.x += b.vx * dt; b.img.y += b.vy * dt;
      b.img.setTexture(`septic-ball-${Math.floor(this.clock * 10) % 3}`);
      const r = new Phaser.Geom.Rectangle(b.img.x - 6, b.img.y - 6, 12, 12);
      if (Phaser.Geom.Intersects.RectangleToRectangle(r, jr)) { this.hurtJoe(1, b.vx < 0 ? -1 : 1); b.img.destroy(); }
      else if (b.img.y > FLOOR + 4 || b.img.x < -16) b.img.destroy();
    }
    this.balls = this.balls.filter(b => b.img.active);
    for (const w of this.waves) {
      w.img.x += w.vx * dt; w.img.setTexture(`septic-wave-${Math.floor(this.clock * 8) % 2}`);
      const r = new Phaser.Geom.Rectangle(w.img.x - 28, FLOOR - 14, 56, 14);
      if (Phaser.Geom.Intersects.RectangleToRectangle(r, new Phaser.Geom.Rectangle(jr.x, jr.y, jr.width, jr.height))) this.hurtJoe(2, -1);
      if (w.img.x < -40) w.img.destroy();
    }
    this.waves = this.waves.filter(w => w.img.active);
    for (const k of this.kis) {
      k.img.x += k.vx * dt; k.img.setTexture(`joe-anime-ki-${Math.floor(this.clock * 12) % 3}`);
      const r = new Phaser.Geom.Rectangle(k.img.x - 10, k.img.y - 6, 20, 12);
      if (this.bossHp > 0 && Phaser.Geom.Intersects.RectangleToRectangle(r, this.bossRect())) { this.hitBoss(2); k.img.destroy(); }
      else if (k.img.x > W + 20 || k.img.x < -20) k.img.destroy();
    }
    this.kis = this.kis.filter(k => k.img.active);
  }

  private draw() {
    const n = Math.floor(this.clock * 10);
    let jk: string;
    if (this.phase === 'win') jk = `victory-${Math.min(2, Math.floor((this.clock - this.winAt) * 3))}`;
    else if (this.inv > 0.9) jk = `hurt-${n % 2}`;
    else if (this.atkT > 0) jk = `punch${this.atkN}-${Math.min(2, Math.floor((1 - this.atkT / 0.26) * 3))}`;
    else if (this.blastT > 0) jk = `blast-${Math.min(2, Math.floor((1 - this.blastT / 0.3) * 3))}`;
    else if (this.py < FLOOR) jk = this.vy < 0 ? `jump-${n % 2}` : `fall-${n % 2}`;
    else if (Math.abs(this.vx) > 10) jk = `run-${n % 6}`;
    else jk = `idle-${Math.floor(this.clock * 4) % 4}`;
    this.joe.setTexture(`joe-anime-${jk}`).setPosition(this.px, this.py).setFlipX(this.face < 0);
    this.joe.setAlpha(this.inv > 0 && Math.floor(this.clock * 20) % 2 ? 0.4 : 1);

    if (this.phase !== 'win') {
      let bk: string;
      if (this.bHurt > 0) bk = `hurt-${n % 2}`;
      else if (this.bState === 'tele') bk = `tele-${Math.min(2, Math.floor(this.bAnimT * 4))}`;
      else if (this.bState === 'slam') bk = `slam-${Math.min(3, Math.floor(this.bAnimT * 6))}`;
      else if (this.bossPhase() === 3) bk = `rage-${Math.floor(this.clock * 6) % 2}`;
      else bk = `idle-${Math.floor(this.clock * 3) % 4}`;
      this.boss.setTexture(`septic-${bk}`);
      this.boss.setTint(this.bossPhase() === 3 ? 0xff9090 : 0xffffff);
    }
  }

  private winAt = 0;
  private win() {
    this.phase = 'win'; this.winAt = this.clock;
    this.balls.forEach(b => b.img.destroy()); this.waves.forEach(w => w.img.destroy()); this.balls = []; this.waves = [];
    this.boss.clearTint(); playSfx('poof');
    for (let i = 0; i < 5; i++) this.time.delayedCall(i * 260, () => this.boss.setTexture(`septic-melt-${i}`));
    this.time.delayedCall(1700, () => {
      this.boss.setVisible(false);
      this.say(['Joe: Justice is served...\nand so is the septic.', 'Joe: Time to get out of\nthis sewer. I smell awful!'], () => this.finish(true));
    });
  }

  private lose() {
    this.phase = 'lose'; this.balls.forEach(b => b.img.destroy()); this.waves.forEach(w => w.img.destroy());
    this.balls = []; this.waves = [];
    this.say(['Joe: Ugh... I am not\ndone yet!'], () => this.scene.restart({ onDone: this.onDone }));
  }

  private finish(won: boolean) {
    if (this.onDone) { this.onDone(won); }
    else this.scene.restart({}); // standalone (?septic): loop
  }
}
