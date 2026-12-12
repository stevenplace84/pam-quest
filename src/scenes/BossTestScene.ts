import Phaser from 'phaser';
import { Controls } from '../input';
import { Player } from '../Player';
import { TILE, SCREEN_COLS, SCREEN_ROWS, FONT } from '../config';
import { PAM_FRAMES, SPOON_UP, makePixelTexture, rotateArt } from '../art/pam';
import { ERTE_ART, ERTE_PALETTE } from '../art/erte';

// Boss test room: a bare room for trying out the Erte statue fight. Not the real living
// room; the house dungeon will reuse the boss logic once it exists.

// Screen layout, kept local so this page builds whatever the main game's layout is:
// 320x180 (16:9) with a 64px HUD column on the left, matching the title screen PR.
export const BOSS_SCREEN = { width: 320, height: 180 };
const HUD_W = 64;
const PLAY_X = HUD_W, PLAY_Y = 2;

const ROOM_W = SCREEN_COLS * TILE; // 256
const ROOM_H = SCREEN_ROWS * TILE; // 176
const WALL = TILE;                 // 1-tile border
const FLOOR = { x0: WALL, y0: WALL, x1: ROOM_W - WALL, y1: ROOM_H - WALL };

const BOSS_W = 48, BOSS_H = 64;
const BOSS_MAX_HP = 8;
const PAM_MAX_HP = 6; // half hearts

type Rect = { x: number; y: number; w: number; h: number };
const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

interface Flame { img: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number }
interface Mask {
  img: Phaser.GameObjects.Image; side: -1 | 1; x: number; y: number;
  state: 'docked' | 'out' | 'back'; t: number; sx: number; sy: number; tx: number; ty: number;
}
interface Dancer {
  img: Phaser.GameObjects.Image; x: number; y: number; hp: number;
  hop: number; hopMs: number; rest: number; fx: number; fy: number; tx: number; ty: number; frame: number;
}

const HEART = ['.RR.RR.', 'RRRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'];
const SPARK = ['..W..', '.W.W.', 'W...W', '.W.W.', '..W..'];
const PUFF = ['.WW.W', 'W..WW', 'W.W..', '.W..W', 'WW.W.'];

export class BossTestScene extends Phaser.Scene {
  private pam!: Player;
  private controls!: Controls;
  private pamHp = PAM_MAX_HP;
  private pamHurtMs = 0;
  private attackWasDown = true;

  private boss!: Phaser.GameObjects.Image;
  private bx = (ROOM_W - BOSS_W) / 2;
  private by = WALL;
  private bossHp = BOSS_MAX_HP;
  private bossHurtMs = 0;
  private hitsSinceCurtain = 0;
  private curtainMs = 0;
  private chargeMs = 0;          // headdress glowing before a flame fan
  private cooldown = 2000;
  private glideDir = 1;
  private lastAttack = '';
  private animMs = 0;

  private flames: Flame[] = [];
  private masks: Mask[] = [];
  private dancers: Dancer[] = [];
  private dancerCooldown = 0;

  private state: 'intro' | 'fight' | 'dying' | 'won' | 'gotPresent' | 'dead' = 'intro';
  private present?: Phaser.GameObjects.Image;
  private hearts: Phaser.GameObjects.Image[] = [];
  private bossBar!: Phaser.GameObjects.Rectangle;
  private dialog?: { box: Phaser.GameObjects.Container; text: Phaser.GameObjects.Text; full: string; shown: number; ms: number; onDone: () => void };

  constructor() { super('boss-test'); }

  create() {
    // Reset per-run state (scene.restart reuses this object).
    Object.assign(this, {
      pamHp: PAM_MAX_HP, pamHurtMs: 0, attackWasDown: true, bx: (ROOM_W - BOSS_W) / 2, by: WALL,
      bossHp: BOSS_MAX_HP, bossHurtMs: 0, hitsSinceCurtain: 0, curtainMs: 0, chargeMs: 0, cooldown: 2000,
      glideDir: 1, lastAttack: '', animMs: 0, flames: [], masks: [], dancers: [], dancerCooldown: 0,
      state: 'intro', present: undefined, hearts: [], dialog: undefined,
    });

    this.makeTextures();
    this.cameras.main.setScroll(-PLAY_X, -PLAY_Y);
    this.add.image(0, 0, 'room').setOrigin(0);

    this.boss = this.add.image(this.bx, this.by, 'erte-full-0').setOrigin(0).setDepth(5);
    for (const side of [-1, 1] as const) {
      const img = this.add.image(0, 0, side < 0 ? 'mask-comedy' : 'mask-tragedy').setOrigin(0).setDepth(15).setVisible(false);
      const m: Mask = { img, side, x: 0, y: 0, state: 'docked', t: 0, sx: 0, sy: 0, tx: 0, ty: 0 };
      this.masks.push(m);
    }

    this.controls = new Controls(this);
    this.pam = new Player(this, this.controls, 7.5, 8, 'pam', (x, y, w, h) => this.hitsWall({ x, y, w, h }));
    this.pam.facing = 'up';
    this.pam.draw();

    this.makeHud();
    this.say("THE STATUE STIRS...\n\n\"NO ONE LEAVES BEFORE\n THE CURTAIN CALL!\"", () => { this.state = 'fight'; });

    (window as unknown as { __boss: BossTestScene }).__boss = this; // handy for testing in the console
  }

  // ---------------------------------------------------------------- art

  private makeTextures() {
    if (this.textures.exists('room')) return;
    for (const [name, art] of Object.entries(PAM_FRAMES)) makePixelTexture(this, `pam-${name}`, art);
    makePixelTexture(this, 'spoon-up', SPOON_UP);
    makePixelTexture(this, 'spoon-right', rotateArt(SPOON_UP));
    for (const [key, art] of Object.entries(ERTE_ART)) this.pixelTexture(key, art, ERTE_PALETTE);
    this.pixelTexture('heart', HEART, { R: '#d82800' });
    this.pixelTexture('heart-half', HEART.map(r => r.slice(0, 4) + r.slice(4).replace(/R/g, 'E')), { R: '#d82800', E: '#5c1a10' });
    this.pixelTexture('heart-empty', HEART, { R: '#5c1a10' });
    this.pixelTexture('spark', SPARK, { W: '#fcfcfc' });
    this.pixelTexture('puff', PUFF, { W: '#fcfcfc' });

    // Placeholder room: plank floor, rug, dark wainscot walls.
    const tex = this.textures.createCanvas('room', ROOM_W, ROOM_H)!;
    const c = tex.getContext();
    c.fillStyle = '#4a3428'; c.fillRect(0, 0, ROOM_W, ROOM_H);
    c.fillStyle = '#6b4c38'; c.fillRect(4, 4, ROOM_W - 8, ROOM_H - 8);
    c.fillStyle = '#2e1f17'; for (let x = 0; x < ROOM_W; x += 8) c.fillRect(x, 0, 1, WALL), c.fillRect(x, ROOM_H - WALL, 1, WALL);
    c.fillStyle = '#9a7650'; c.fillRect(WALL, WALL, ROOM_W - 2 * WALL, ROOM_H - 2 * WALL);
    c.fillStyle = '#80603f';
    for (let y = WALL; y < ROOM_H - WALL; y += 6) c.fillRect(WALL, y, ROOM_W - 2 * WALL, 1);
    for (let y = WALL, row = 0; y < ROOM_H - WALL; y += 6, row++)
      for (let x = WALL + (row % 3) * 13; x < ROOM_W - WALL; x += 40) c.fillRect(x, y, 1, 6);
    // rug
    c.fillStyle = '#5a2a3a'; c.fillRect(56, 92, 144, 64);
    c.fillStyle = '#c8a050'; c.strokeStyle = '#c8a050'; c.fillRect(60, 96, 136, 1); c.fillRect(60, 151, 136, 1);
    c.fillRect(60, 96, 1, 56); c.fillRect(195, 96, 1, 56);
    c.fillStyle = '#7a3a4a'; c.fillRect(64, 100, 128, 48);
    tex.refresh();
  }

  private pixelTexture(key: string, art: string[], pal: Record<string, string>) {
    const tex = this.textures.createCanvas(key, art[0].length, art.length)!;
    const ctx = tex.getContext();
    art.forEach((row, y) => [...row].forEach((ch, x) => {
      if (pal[ch]) { ctx.fillStyle = pal[ch]; ctx.fillRect(x, y, 1, 1); }
    }));
    tex.refresh();
  }

  private makeHud() {
    const fix = <T extends Phaser.GameObjects.GameObject>(o: T) => {
      (o as unknown as Phaser.GameObjects.Components.ScrollFactor).setScrollFactor(0);
      (o as unknown as Phaser.GameObjects.Components.Depth).setDepth(100);
      return o;
    };
    fix(this.add.rectangle(0, 0, HUD_W, BOSS_SCREEN.height, 0x000000).setOrigin(0));
    const text = (x: number, y: number, s: string, color = '#fcfcfc') =>
      fix(this.add.text(x, y, s, { fontFamily: FONT, fontSize: '8px', color }));
    text(4, 8, 'PAMELOT').setFontSize(7);
    text(4, 20, 'BOSS TEST', '#bcbcbc').setFontSize(6);
    text(8, 44, '-LIFE-', '#d82800');
    for (let i = 0; i < 3; i++) this.hearts.push(fix(this.add.image(18 + i * 9, 56, 'heart').setOrigin(0)));
    text(4, 84, 'ERTE', '#e8c46a');
    fix(this.add.rectangle(4, 96, 56, 8, 0x3a1010).setOrigin(0));
    this.bossBar = fix(this.add.rectangle(5, 97, 54, 6, 0xd8423a).setOrigin(0));
    text(4, 150, 'SPOON:', '#7c7c7c').setFontSize(6);
    text(4, 160, 'SPACE/J/B', '#7c7c7c').setFontSize(6);
  }

  private updateHud() {
    this.hearts.forEach((h, i) => {
      const v = this.pamHp - i * 2;
      h.setTexture(v >= 2 ? 'heart' : v === 1 ? 'heart-half' : 'heart-empty');
    });
    this.bossBar.width = 54 * Math.max(0, this.bossHp) / BOSS_MAX_HP;
  }

  // ---------------------------------------------------------------- dialog box

  private say(full: string, onDone: () => void) {
    const box = this.add.container(16, 8).setDepth(200);
    const bg = this.add.rectangle(0, 0, ROOM_W - 32, 56, 0x000000).setOrigin(0).setStrokeStyle(2, 0xfcfcfc);
    const text = this.add.text(8, 8, '', { fontFamily: FONT, fontSize: '8px', color: '#fcfcfc', lineSpacing: 2 });
    box.add([bg, text]);
    this.dialog = { box, text, full, shown: 0, ms: 0, onDone };
  }

  private updateDialog(dt: number, pressed: boolean) {
    const d = this.dialog!;
    if (d.shown < d.full.length) {
      d.ms += dt;
      d.shown = Math.min(d.full.length, Math.floor(d.ms / 35));
      if (pressed) d.shown = d.full.length;
      d.text.setText(d.full.slice(0, d.shown));
      return;
    }
    if (pressed) { d.box.destroy(); this.dialog = undefined; d.onDone(); }
  }

  // ---------------------------------------------------------------- geometry

  private bossSolid(): Rect { return { x: this.bx + 2, y: this.by + 16, w: BOSS_W - 4, h: BOSS_H - 16 }; }
  /** The gown down the middle is the only spot the spoon hurts. */
  private bossWeakSpot(): Rect { return { x: this.bx + 18, y: this.by + 8, w: 12, h: BOSS_H - 8 }; }
  private bossBody(): Rect { return { x: this.bx, y: this.by, w: BOSS_W, h: BOSS_H }; }

  private hitsWall(r: Rect) {
    if (r.x < FLOOR.x0 || r.y < FLOOR.y0 || r.x + r.w > FLOOR.x1 || r.y + r.h > FLOOR.y1) return true;
    return this.state !== 'won' && this.state !== 'gotPresent' && overlap(r, this.bossSolid());
  }

  private panelSpot(side: -1 | 1) { return { x: this.bx + (side < 0 ? 8 : 28), y: this.by + 29 }; }

  // ---------------------------------------------------------------- main loop

  update(_t: number, delta: number) {
    const dt = Math.min(delta, 50);
    const input = this.controls.read();
    const pressed = input.attack && !this.attackWasDown;
    this.attackWasDown = input.attack;

    if (this.dialog) { this.updateDialog(dt, pressed); return; }
    if (this.state === 'dead') { if (pressed) this.scene.restart(); return; }
    if (this.state === 'gotPresent') { if (pressed) this.scene.restart(); return; }

    this.pam.update(dt, input);
    this.updatePamHurt(dt);

    if (this.state === 'fight') {
      this.updateBoss(dt);
      this.updateFlames(dt);
      this.updateMasks(dt);
      this.updateDancers(dt);
      this.checkSpoon();
      this.checkPamHits();
    }
    if (this.state === 'won' && this.present && overlap(this.pam.hitBox, { x: this.present.x, y: this.present.y, w: 16, h: 13 })) {
      this.state = 'gotPresent';
      this.present.setPosition(this.pam.x, this.pam.y - 14);
      this.say('YOU GOT THE PRESENT!\n\nTHE GRANDKIDS WILL\nLOVE IT.  (SPOON=AGAIN)', () => { this.state = 'gotPresent'; });
    }
    this.updateHud();
  }

  // ---------------------------------------------------------------- boss

  private get phase2() { return this.bossHp <= BOSS_MAX_HP / 2; }

  private updateBoss(dt: number) {
    this.animMs += dt;
    const frame = Math.floor(this.animMs / (this.chargeMs > 0 ? 80 : 250)) % 2;
    const masksHome = this.masks.every(m => m.state === 'docked');
    const dancersHome = this.dancers.length === 0;
    const variant = this.curtainMs > 0 ? 'curtain'
      : masksHome && dancersHome ? 'full' : masksHome ? 'nodancers' : dancersHome ? 'nomasks' : 'bare';
    this.boss.setTexture(`erte-${variant}-${frame}`).setPosition(Math.round(this.bx), this.by);
    this.boss.setTintFill(0xfcfcfc);
    if (!(this.bossHurtMs > 0 && Math.floor(this.bossHurtMs / 60) % 2 === 0)) this.boss.clearTint();
    if (this.bossHurtMs > 0) this.bossHurtMs -= dt;

    // Phase 2: she glides along the back wall, never into Pam.
    if (this.phase2 && this.curtainMs <= 0) {
      const nx = this.bx + this.glideDir * 28 * dt / 1000;
      const solid = { ...this.bossSolid(), x: nx + 2 };
      const pamFeet = { x: this.pam.x + 3, y: this.pam.y + 8, w: 10, h: 8 };
      if (nx < FLOOR.x0 || nx + BOSS_W > FLOOR.x1 || overlap(solid, pamFeet)) this.glideDir *= -1;
      else this.bx = nx;
    }

    if (this.curtainMs > 0) {
      this.curtainMs -= dt;
      if (this.curtainMs <= 0) this.flameRing();
      return;
    }
    if (this.chargeMs > 0) {
      this.chargeMs -= dt;
      if (this.chargeMs <= 0) this.flameFan();
      return;
    }

    this.cooldown -= dt;
    if (this.dancerCooldown > 0) this.dancerCooldown -= dt;
    if (this.cooldown > 0) return;

    const options = ['fan'];
    if (this.masks.every(m => m.state === 'docked') && this.lastAttack !== 'masks') options.push('masks', 'masks');
    if (this.phase2 && this.dancers.length === 0 && this.dancerCooldown <= 0) options.push('dancers', 'dancers');
    const pick = Phaser.Utils.Array.GetRandom(options);
    this.lastAttack = pick;
    if (pick === 'fan') this.chargeMs = 500;
    if (pick === 'masks') this.throwMasks();
    if (pick === 'dancers') this.releaseDancers();
    this.cooldown = this.phase2 ? 1300 : 1900;
  }

  private headdress() { return { x: this.bx + BOSS_W / 2 - 4, y: this.by + 2 }; }

  private shootFlame(angle: number, speed = 72) {
    const h = this.headdress();
    const img = this.add.image(h.x, h.y, 'flame').setOrigin(0).setDepth(16);
    this.flames.push({ img, x: h.x, y: h.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed });
  }

  /** Three flames fanned at Pam, like a certain dragon. */
  private flameFan() {
    const h = this.headdress();
    const aim = Math.atan2(this.pam.y + 8 - h.y, this.pam.x + 8 - h.x);
    const spread = this.phase2 ? [-0.45, -0.22, 0, 0.22, 0.45] : [-0.3, 0, 0.3];
    for (const a of spread) this.shootFlame(aim + a);
  }

  /** Curtain call ends with a ring of eight flames. */
  private flameRing() {
    for (let i = 0; i < 8; i++) this.shootFlame((i / 8) * Math.PI * 2 + Math.PI / 8, 64);
  }

  private updateFlames(dt: number) {
    for (const f of this.flames) {
      f.x += f.vx * dt / 1000; f.y += f.vy * dt / 1000;
      f.img.setPosition(Math.round(f.x), Math.round(f.y)).setFlipX(Math.floor(this.time.now / 80) % 2 === 0);
    }
    this.flames = this.flames.filter(f => {
      const gone = f.x < -8 || f.y < -8 || f.x > ROOM_W || f.y > ROOM_H;
      if (gone) f.img.destroy();
      return !gone;
    });
  }

  // ---- masks: comedy and tragedy fly off the panels like boomerangs

  private throwMasks() {
    for (const m of this.masks) {
      const p = this.panelSpot(m.side);
      Object.assign(m, { state: 'out', t: 0, sx: p.x, sy: p.y, x: p.x, y: p.y });
      // Each mask lands a little to its own side of Pam.
      m.tx = Phaser.Math.Clamp(this.pam.x + m.side * 18, FLOOR.x0, FLOOR.x1 - 12);
      m.ty = Phaser.Math.Clamp(this.pam.y + 4, FLOOR.y0, FLOOR.y1 - 12);
      m.img.setVisible(true);
    }
  }

  private updateMasks(dt: number) {
    for (const m of this.masks) {
      if (m.state === 'docked') continue;
      if (m.state === 'out') {
        m.t += dt / 900;
        const e = Math.min(1, m.t);
        // Swing out wide on its own side, then cut in toward Pam.
        const sway = Math.sin(Math.PI * e) * 30 * m.side;
        m.x = Phaser.Math.Linear(m.sx, m.tx, e) + sway;
        m.y = Phaser.Math.Linear(m.sy, m.ty, e);
        if (e >= 1) m.state = 'back';
      } else {
        const home = this.panelSpot(m.side);
        const dx = home.x - m.x, dy = home.y - m.y, d = Math.hypot(dx, dy);
        const step = 110 * dt / 1000;
        if (d <= step) { m.state = 'docked'; m.img.setVisible(false); continue; }
        m.x += dx / d * step; m.y += dy / d * step;
      }
      m.img.setPosition(Math.round(m.x), Math.round(m.y));
    }
  }

  // ---- dancers: the gold dancers leap off the panels and hop after Pam

  private releaseDancers() {
    for (const side of [-1, 1] as const) {
      const p = { x: this.bx + (side < 0 ? 10 : 28), y: this.by + 42 };
      const img = this.add.image(p.x, p.y, 'dancer-0').setOrigin(0).setDepth(14);
      this.dancers.push({ img, x: p.x, y: p.y, hp: 1, hop: 0, hopMs: 0, rest: 200 + Math.random() * 300, fx: p.x, fy: p.y, tx: p.x, ty: p.y, frame: 0 });
    }
  }

  private updateDancers(dt: number) {
    for (const d of this.dancers) {
      if (d.rest > 0) {
        d.rest -= dt;
        if (d.rest <= 0) {
          d.fx = d.x; d.fy = d.y;
          d.tx = Phaser.Math.Clamp(this.pam.x + Phaser.Math.Between(-40, 40), FLOOR.x0, FLOOR.x1 - 14);
          d.ty = Phaser.Math.Clamp(this.pam.y + Phaser.Math.Between(-30, 30), this.by + BOSS_H + 2, FLOOR.y1 - 14);
          d.hopMs = 550; d.hop = 0; d.frame ^= 1;
        }
      } else {
        d.hop += dt;
        const e = Math.min(1, d.hop / d.hopMs);
        d.x = Phaser.Math.Linear(d.fx, d.tx, e);
        d.y = Phaser.Math.Linear(d.fy, d.ty, e) - Math.sin(Math.PI * e) * 14;
        if (e >= 1) d.rest = 250 + Math.random() * 450;
      }
      d.img.setTexture(`dancer-${d.frame}`).setPosition(Math.round(d.x), Math.round(d.y));
    }
  }

  // ---------------------------------------------------------------- hits

  private checkSpoon() {
    const spoon = this.pam.spoonBox;
    if (!spoon) return;

    for (const m of this.masks) {
      if (m.state === 'out' && overlap(spoon, { x: m.x, y: m.y, w: 12, h: 11 })) {
        m.state = 'back'; this.fx('spark', m.x + 3, m.y + 3);
      }
    }
    for (const d of this.dancers) {
      if (d.hp > 0 && overlap(spoon, { x: d.x, y: d.y, w: 14, h: 14 })) { d.hp = 0; this.fx('puff', d.x + 4, d.y + 4); }
    }
    const before = this.dancers.length;
    this.dancers = this.dancers.filter(d => {
      if (d.hp <= 0) d.img.destroy();
      return d.hp > 0;
    });
    if (before > 0 && this.dancers.length === 0) this.dancerCooldown = 4000;

    if (overlap(spoon, this.bossWeakSpot()) && this.curtainMs <= 0) {
      if (this.bossHurtMs > 0) return;
      this.bossHp--;
      this.bossHurtMs = 600;
      this.hitsSinceCurtain++;
      this.cameras.main.shake(80, 0.01);
      if (this.bossHp <= 0) return this.defeatBoss();
      if (this.hitsSinceCurtain >= 3) {
        this.hitsSinceCurtain = 0;
        this.curtainMs = 2200;
        this.chargeMs = 0;
      }
    } else if (overlap(spoon, this.bossBody()) && Math.floor(this.time.now / 120) % 2 === 0) {
      this.fx('spark', spoon.x + spoon.w / 2 - 2, spoon.y + spoon.h / 2 - 2); // clink
    }
  }

  private checkPamHits() {
    if (this.pamHurtMs > 0) return;
    const body = this.pam.hitBox;
    for (const f of this.flames) {
      if (overlap(body, { x: f.x + 1, y: f.y + 1, w: 6, h: 6 })) { const fx = f.x, fy = f.y; f.x = -99; return this.hurtPam(fx + 4, fy + 4, 1); }
    }
    for (const m of this.masks) {
      if (m.state !== 'docked' && overlap(body, { x: m.x + 1, y: m.y + 1, w: 10, h: 9 })) return this.hurtPam(m.x + 6, m.y + 6, 1);
    }
    for (const d of this.dancers) {
      if (overlap(body, { x: d.x + 2, y: d.y + 2, w: 10, h: 10 })) return this.hurtPam(d.x + 7, d.y + 7, 1);
    }
  }

  private hurtPam(fromX: number, fromY: number, dmg: number) {
    this.pamHp -= dmg;
    this.pamHurtMs = 1000;
    const dx = this.pam.x + 8 - fromX, dy = this.pam.y + 8 - fromY;
    // Knock back along the main axis, Zelda style.
    if (Math.abs(dx) > Math.abs(dy)) this.pam.shove(Math.sign(dx) || 1, 0, 16);
    else this.pam.shove(0, Math.sign(dy) || 1, 16);
    if (this.pamHp <= 0) {
      this.pamHp = 0;
      this.state = 'dead';
      this.pam.setFlash(false);
      this.cameras.main.flash(300, 216, 40, 0);
      this.say('PAM NEEDS A NAP...\n\nPRESS SPOON TO\nTRY AGAIN.', () => { this.state = 'dead'; this.attackWasDown = true; });
    }
  }

  private updatePamHurt(dt: number) {
    if (this.pamHurtMs <= 0) return;
    this.pamHurtMs -= dt;
    this.pam.setFlash(this.pamHurtMs > 0 && Math.floor(this.pamHurtMs / 70) % 2 === 0);
  }

  private fx(key: string, x: number, y: number) {
    const img = this.add.image(Math.round(x), Math.round(y), key).setOrigin(0).setDepth(30);
    this.time.delayedCall(150, () => img.destroy());
  }

  private defeatBoss() {
    this.state = 'dying';
    for (const f of this.flames) f.img.destroy();
    for (const m of this.masks) m.img.setVisible(false);
    for (const d of this.dancers) d.img.destroy();
    this.flames = []; this.dancers = [];
    // Flicker and burst into puffs, then she's just a statue again... and leaves the present.
    let n = 0;
    this.time.addEvent({
      delay: 90, repeat: 18, callback: () => {
        n++;
        this.boss.setVisible(n % 2 === 0);
        this.fx('puff', this.bx + Phaser.Math.Between(4, BOSS_W - 8), this.by + Phaser.Math.Between(4, BOSS_H - 8));
        if (n === 19) {
          this.boss.setVisible(false);
          this.state = 'won';
          this.present = this.add.image(ROOM_W / 2 - 8, this.by + 40, 'present').setOrigin(0).setDepth(6);
          this.tweens.add({ targets: this.present, y: this.present.y - 3, duration: 400, yoyo: true, repeat: -1 });
        }
      },
    });
  }
}
