// Carpenter bee sub-boss (story chapter 4). Self-contained: flies, tunnels underground and pops up near Pam,
// shoots slow stingers, dashes after every hit; 3 whip hits, then it slams into the key rack.
// Art: src/art/carpenterBee.ts (bee-* textures). Driven by story/leatherShop.ts; no scene wiring of its own.
import Phaser from 'phaser';
import type { Player } from '../Player';
import { makeCarpenterBeeTextures } from '../art/carpenterBee';
import { playSfx } from '../audio/sfx';

type State = 'tunnel' | 'emerge' | 'fly' | 'shoot' | 'dive' | 'hurt' | 'dash' | 'slam' | 'fall' | 'dead';
interface Rect { x: number; y: number; w: number; h: number }
const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export interface BeeOpts {
  bounds: Rect;                                   // flight area (px)
  solidAt: (x: number, y: number, w: number, h: number) => boolean; // furniture, for choosing emerge spots
  slamTarget: { x: number; y: number };           // where the 3rd hit sends it (the key rack)
  onSlam: () => void;                             // keys fall
  onHp: (hp: number) => void;                     // update HUD pips
  onDefeated: () => void;
}

export class CarpenterBee {
  hp = 3;
  x: number; y: number; // ground position
  state: State = 'tunnel';
  private t = 0;            // time in current state
  private clock = 0;
  private shootT = 2600;
  private diveT = 6500;
  private target = { x: 0, y: 0 };
  private dashDir = { x: 0, y: 0 };
  private sprite: Phaser.GameObjects.Image;
  private shadow: Phaser.GameObjects.Ellipse;
  private hole: Phaser.GameObjects.Image;
  private stingers: { img: Phaser.GameObjects.Image; vx: number; vy: number }[] = [];
  private slammed = false;
  private face: 'down' | 'up' | 'side' = 'down';
  private flip = false;

  constructor(private scene: Phaser.Scene, private pam: Player, private o: BeeOpts) {
    makeCarpenterBeeTextures(scene);
    this.x = o.bounds.x + o.bounds.w / 2; this.y = o.bounds.y + o.bounds.h / 2;
    this.sprite = scene.add.image(this.x, this.y, 'bee-fly-down-0').setDepth(12).setVisible(false);
    this.shadow = scene.add.ellipse(this.x, this.y, 14, 5, 0x000000, 0.35).setDepth(4).setVisible(false);
    this.hole = scene.add.image(this.x, this.y, 'bee-hole-0').setDepth(3).setVisible(false);
    this.enter('tunnel');
    this.pickEmerge(true);
  }

  get isDead() { return this.state === 'dead'; }
  /** Body rect while above ground (hit and contact box). */
  private get body(): Rect { const c = this.center; return { x: c.x - 8, y: c.y - 8, w: 16, h: 16 }; }
  get center() { return { x: this.x, y: this.y - 14 - (this.state === 'fly' || this.state === 'shoot' ? 2 * Math.sin(this.clock / 140) : 0) }; }
  private get vulnerable() { return this.state === 'fly' || this.state === 'shoot'; }

  private enter(s: State) { this.state = s; this.t = 0; }

  private pickEmerge(first = false) {
    const f = this.pam.feet, b = this.o.bounds;
    if (first) { // first emerge: right side of the shed
      for (let i = 0; i < 40; i++) {
        const px = b.x + b.w - 24 - Math.random() * 24, py = b.y + b.h * (0.3 + Math.random() * 0.5);
        if (Math.hypot(px - f.x, py - f.y) < 36 || this.o.solidAt(px - 9, py - 9, 18, 18)) continue;
        this.x = px; this.y = py; return;
      }
    }
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2, d = first ? 60 : 44 + Math.random() * 30;
      const px = Phaser.Math.Clamp(f.x + Math.cos(a) * d, b.x + 12, b.x + b.w - 12);
      const py = Phaser.Math.Clamp(f.y + Math.sin(a) * d, b.y + 12, b.y + b.h - 4);
      if (Math.hypot(px - f.x, py - f.y) < 36 || this.o.solidAt(px - 9, py - 9, 18, 18)) continue;
      this.x = px; this.y = py; return;
    }
  }

  private frame(key: string) { this.sprite.setTexture(key); }

  update(dt: number) {
    if (this.state === 'dead') return;
    this.clock += dt; this.t += dt;
    this.updateStingers(dt);
    const f = this.pam.feet;
    this.sprite.setVisible(this.state !== 'tunnel').setFlipX(false).setRotation(0).setAlpha(1);
    this.shadow.setVisible(this.state !== 'tunnel' && this.state !== 'fall').setPosition(this.x, this.y - 1);

    switch (this.state) {
      case 'tunnel': {
        this.hole.setVisible(this.t > 450).setPosition(this.x, this.y).setTexture('bee-hole-' + (Math.floor(this.clock / 90) % 2)).setAlpha(1);
        if (this.t > 450 && this.t - dt <= 450) playSfx('hiss', { volume: 0.25 });
        if (this.t > 1300) { this.enter('emerge'); playSfx('poof', { volume: 0.5 }); }
        break;
      }
      case 'emerge': {
        const k = Math.min(3, Math.floor(this.t / 130));
        this.sprite.setOrigin(0.5, 28 / 32).setPosition(this.x, this.y + 4); this.frame('bee-emerge-' + k);
        this.shadow.setVisible(false);
        if (this.t > 520) { this.hole.setVisible(false); this.enter('fly'); this.pickTarget(); }
        break;
      }
      case 'fly': case 'shoot': {
        const dx = f.x - this.x, dy = f.y - 14 - this.y;
        if (Math.abs(dx) > Math.abs(dy)) { this.face = 'side'; this.flip = dx < 0; } else { this.face = dy < 0 ? 'up' : 'down'; this.flip = false; }
        const ph = Math.floor(this.clock / 55) % 4;
        const c = this.center;
        if (this.state === 'shoot') {
          this.sprite.setOrigin(0.5).setPosition(c.x, c.y).setFlipX(false); this.frame('bee-shoot-' + Math.min(2, Math.floor(this.t / 170)));
          if (this.t >= 520) { this.fire(); this.shootT = 2200 + Math.random() * 1200; this.enter('fly'); }
        } else {
          this.sprite.setOrigin(0.5).setPosition(c.x, c.y).setFlipX(this.flip); this.frame(`bee-fly-${this.face}-${ph}`);
          this.wander(dt);
          this.shootT -= dt; this.diveT -= dt;
          if (this.diveT <= 0) { this.diveT = 5500 + Math.random() * 2500; this.enter('dive'); playSfx('hiss', { volume: 0.4 }); }
          else if (this.shootT <= 0) { this.enter('shoot'); playSfx('blip', { volume: 0.4, pitchVar: 0.3 }); }
        }
        break;
      }
      case 'dive': {
        const k = Math.min(3, Math.floor(this.t / 140));
        this.sprite.setOrigin(0.5, 28 / 32).setPosition(this.x, this.y + 4); this.frame('bee-dive-' + k);
        this.shadow.setVisible(false);
        if (this.t > 600) { this.enter('tunnel'); this.pickEmerge(); this.sprite.setVisible(false); }
        break;
      }
      case 'hurt': {
        const c = this.center; this.sprite.setOrigin(0.5).setPosition(c.x, c.y); this.frame('bee-hurt-' + (Math.floor(this.t / 70) % 2));
        if (this.t > 320) {
          if (this.hp <= 0) { this.enter('slam'); this.dashDir = { x: 0, y: 0 }; playSfx('hiss', { volume: 0.6 }); }
          else { this.enter('dash'); const d = Math.hypot(f.x - this.x, f.y - this.y) || 1; this.dashDir = { x: (f.x - this.x) / d, y: (f.y - 8 - this.y) / d }; playSfx('swipe', { volume: 0.7 }); }
        }
        break;
      }
      case 'dash': { // fast reaction rush aimed where Pam stood: dodge sideways
        this.move(this.dashDir.x * 200 * dt / 1000, this.dashDir.y * 200 * dt / 1000);
        const c = this.center; this.sprite.setOrigin(0.5).setPosition(c.x, c.y).setRotation(this.clock / 40); this.frame('bee-hurt-' + (Math.floor(this.t / 60) % 2));
        if (this.t > 650) { this.enter('fly'); this.shootT = Math.max(this.shootT, 1200); this.pickTarget(); }
        break;
      }
      case 'slam': {
        const tx = this.o.slamTarget.x, ty = this.o.slamTarget.y + 14;
        const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy);
        const step = 260 * dt / 1000;
        const c = this.center; this.sprite.setOrigin(0.5).setPosition(c.x, c.y).setRotation(this.clock / 35); this.frame('bee-hurt-' + (Math.floor(this.t / 60) % 2));
        if (d <= step + 2 || this.t > 2500) {
          this.x = tx; this.y = ty;
          if (!this.slammed) { this.slammed = true; this.o.onSlam(); this.scene.cameras.main.shake(180, 0.006); playSfx('thwack', { volume: 1 }); }
          this.enter('fall');
        } else { this.x += dx / d * step; this.y += dy / d * step; }
        break;
      }
      case 'fall': {
        const c = this.center; this.sprite.setOrigin(0.5).setPosition(c.x, c.y + Math.min(14, this.t / 20)).setRotation(0.4).setAlpha(1 - this.t / 1100); this.frame('bee-hurt-0');
        if (this.t > 1100) { this.destroy(); this.o.onDefeated(); }
        break;
      }
    }

    // damage in, damage out
    if (this.vulnerable || this.state === 'dash') {
      const hb = this.body;
      if (this.vulnerable) {
        const sw = this.pam.swingHitBox;
        if (sw && overlaps(sw, hb)) this.hit();
      }
      if (this.state !== 'hurt' && overlaps(this.pam.hitBox, hb)) this.pam.hurt(1, this.x, this.y - 8);
    }
  }

  private hit() {
    this.hp -= 1; this.o.onHp(this.hp);
    this.enter('hurt'); playSfx('thwack', { volume: 1 }); playSfx('whipCrack', { volume: 0.5 });
    this.scene.cameras.main.shake(90, 0.004);
  }

  private pickTarget() {
    const b = this.o.bounds;
    this.target = { x: b.x + 20 + Math.random() * (b.w - 40), y: b.y + 30 + Math.random() * (b.h - 50) };
  }
  private wander(dt: number) {
    if (!this.target.x || Math.hypot(this.target.x - this.x, this.target.y - this.y) < 4) this.pickTarget();
    const dx = this.target.x - this.x, dy = this.target.y - this.y, d = Math.hypot(dx, dy) || 1, s = 38 * dt / 1000;
    this.x += dx / d * s; this.y += dy / d * s;
  }
  private move(dx: number, dy: number) {
    const b = this.o.bounds;
    this.x = Phaser.Math.Clamp(this.x + dx, b.x + 8, b.x + b.w - 8);
    this.y = Phaser.Math.Clamp(this.y + dy, b.y + 16, b.y + b.h);
  }

  private fire() {
    const c = this.center, f = this.pam.feet;
    const d = Math.hypot(f.x - c.x, f.y - c.y) || 1;
    const img = this.scene.add.image(c.x, c.y + 8, 'bee-stinger-0').setDepth(12);
    img.setRotation(Math.atan2(f.y - c.y, f.x - c.x) - Math.PI / 2);
    this.stingers.push({ img, vx: (f.x - c.x) / d * 62, vy: (f.y - c.y) / d * 62 });
    playSfx('throw', { volume: 0.7, pitchVar: 0.2 });
  }
  private updateStingers(dt: number) {
    const b = this.o.bounds, body = this.pam.hitBox;
    this.stingers = this.stingers.filter(s => {
      s.img.x += s.vx * dt / 1000; s.img.y += s.vy * dt / 1000;
      s.img.setTexture('bee-stinger-' + (Math.floor(this.clock / 120) % 2));
      let gone = s.img.x < b.x - 8 || s.img.x > b.x + b.w + 8 || s.img.y < b.y - 8 || s.img.y > b.y + b.h + 8;
      if (!gone && overlaps(body, { x: s.img.x - 3, y: s.img.y - 4, w: 6, h: 8 }) && this.pam.hurt(1, s.img.x, s.img.y)) gone = true;
      if (gone) { s.img.destroy(); return false; }
      return true;
    });
  }

  destroy() {
    this.state = 'dead';
    for (const s of this.stingers) s.img.destroy();
    this.stingers = [];
    this.sprite.destroy(); this.shadow.destroy(); this.hole.destroy();
  }
}
