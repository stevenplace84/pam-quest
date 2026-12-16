import Phaser from 'phaser';
import { hatState, makeHatTextures } from './art/hats';
import { Controls, InputState } from './input';
import { TILE } from './config';
import { rectHitsWall } from './map/overworld';
import { playSfx } from './audio/sfx';
import { overworldSurface, type Surface } from './audio/surfaces';
import { quest } from './story/quest';
import { makePamWhipTextures, whipOrigin, WHIP_L, WHIP_FRAMES } from './art/pamWhip';
import { WALK_FRAMES, SWING_TEX, spoonArt, swooshPixels, makePixelTexture } from './art/pam';

export type Facing = 'up' | 'down' | 'left' | 'right';
export interface Rect { x: number; y: number; w: number; h: number }
export const DIRS: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

// Collision box: the lower half of the 16x16 sprite, a bit narrower, like Zelda 1,
// so Pam's head can overlap walls above her and she fits through one-tile gaps.
const BOX = { x: 3, y: 8, w: 10, h: 8 };
const SPEED = 80; // pixels per second
const SLIDE = 7;  // how far (px) Pam is nudged around a corner she clips
const KNOCK_MS = 80, KNOCK_SPEED = 200; // Zelda-style shove when hit
const HURT_MS = 1000; // flashing, can't be hit again

/** One player character. Kept as a class (not a singleton) so a second player can join later. */
export class Player {
  x: number; // sprite top-left, world pixels
  y: number;
  facing: Facing = 'down';
  private moving = false;
  private stepMs = 0;
  /** Footstep surface under (tileX, tileY); scenes with other floors replace this. */
  surfaceAt: (tx: number, ty: number) => Surface = overworldSurface;
  private attackHeld = false;
  private trail?: Phaser.GameObjects.Image;
  private sprite: Phaser.GameObjects.Image;
  private spoon: Phaser.GameObjects.Image;
  private walkTime = 0;
  private swingMs = 0;
  private whipSwing = false;
  private whipCracked = false;
  private whip?: Phaser.GameObjects.Image;
  private hatImg?: Phaser.GameObjects.Image;
  /** Frame to show instead of walking or swinging (e.g. 'fire-side-0' while an item is in use). */
  pose: string | null = null;
  /** Mute footsteps (e.g. while riding the mower). */
  silentSteps = false;
  /** Health in half hearts, like Zelda 1. */
  maxHp = 6;
  hp = 6;
  private hurtMs = 0;
  private knockMs = 0;
  private knockDir: [number, number] = [0, 0];

  /** Wall test for a pixel rectangle. Defaults to the overworld map; other rooms pass their own. */
  private hitsWall: (x: number, y: number, w: number, h: number) => boolean;

  constructor(scene: Phaser.Scene, public controls: Controls, tileX: number, tileY: number, private prefix = 'pam',
    hitsWall: (x: number, y: number, w: number, h: number) => boolean = rectHitsWall) {
    this.hitsWall = hitsWall;
    this.x = tileX * TILE;
    this.y = tileY * TILE;
    this.sprite = scene.add.image(0, 0, `${prefix}-down-0`).setOrigin(0).setDepth(10);
    this.spoon = scene.add.image(0, 0, 'spoon-up').setOrigin(0).setDepth(11).setVisible(false);
    this.draw();
  }

  /** Center of the collision box, used to decide which screen Pam is on. */
  get feet() { return { x: this.x + BOX.x + BOX.w / 2, y: this.y + BOX.y + BOX.h / 2 }; }

  blocked(x: number, y: number) { return this.hitsWall(x + BOX.x, y + BOX.y, BOX.w, BOX.h); }

  /** Body hitbox in world pixels (the whole sprite, slightly inset). */
  get hitBox() { return { x: this.x + 2, y: this.y + 2, w: 12, h: 13 }; }

  /** Knock the player back, stopping at walls (no corner sliding). */
  shove(dx: number, dy: number, dist: number) {
    for (let i = 0; i < dist; i++) {
      if (this.blocked(this.x + dx, this.y + dy)) break;
      this.x += dx; this.y += dy;
    }
    this.draw();
  }

  setFlash(on: boolean) { this.sprite.setAlpha(on ? 0.3 : 1); }
  setVisible(on: boolean) { this.sprite.setVisible(on); if (!on) this.spoon.setVisible(false); }

  /** The spoon swipe's arc hitbox while swinging, else null (enemies and the boss test against this). */
  get spoonBox(): Rect | null { return this.swingHitBox; }

  get invulnerable() { return this.hurtMs > 0; }

  /** Take damage (half hearts) from something at (fromX, fromY). Returns false if Pam was still flashing. */
  hurt(damage: number, fromX: number, fromY: number): boolean {
    if (this.hurtMs > 0 || this.hp <= 0) return false;
    this.hp = Math.max(0, this.hp - damage);
    this.hurtMs = HURT_MS;
    playSfx('hurt');
    // Shoved straight away from the hit along one axis, like Link.
    const f = this.feet, dx = f.x - fromX, dy = f.y - fromY;
    this.knockDir = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dy) || 1];
    this.knockMs = KNOCK_MS;
    this.swingMs = 0;
    return true;
  }

  heal(n: number) { this.hp = Math.min(this.maxHp, this.hp + n); }

  /** Back to full health at a tile (after fainting). */
  respawn(tileX: number, tileY: number) {
    this.x = tileX * TILE; this.y = tileY * TILE;
    this.hp = this.maxHp; this.hurtMs = 0; this.knockMs = 0; this.swingMs = 0;
    this.facing = 'down';
    this.draw();
  }

  update(dtMs: number, input: InputState = this.controls.read()) {
    if (this.hurtMs > 0) this.hurtMs -= dtMs;
    if (this.knockMs > 0) {
      this.knockMs -= dtMs;
      const d = (KNOCK_SPEED * dtMs) / 1000;
      for (let i = 0; i < Math.ceil(d); i++) {
        const nx = this.x + this.knockDir[0] * Math.min(1, d - i), ny = this.y + this.knockDir[1] * Math.min(1, d - i);
        if (this.blocked(nx, ny)) { this.knockMs = 0; break; }
        this.x = nx; this.y = ny;
      }
      this.attackHeld = input.attack;
      this.draw();
      return;
    }
    // One swing per press, like Zelda (holding the button doesn't auto-repeat).
    if (input.attack && !this.attackHeld && this.swingMs <= 0) {
      this.whipSwing = hasWhip(); this.whipCracked = false;
      this.swingMs = this.whipSwing ? WHIP.total : SWING.total;
      if (!this.whipSwing) playSfx('swipe', { volume: 0.8, pitchVar: 0.15 });
    }
    this.attackHeld = input.attack;
    if (this.swingMs > 0) {
      this.swingMs -= dtMs;
      if (this.whipSwing && !this.whipCracked && WHIP.total - this.swingMs >= WHIP.crackAt) { this.whipCracked = true; playSfx('whipCrack', { volume: 0.9, pitchVar: 0.08 }); }
      this.draw(); return;
    } // Zelda: no walking mid-swing

    // One axis at a time, no diagonals.
    let dir: Facing | null = null;
    if (input.left) dir = 'left';
    else if (input.right) dir = 'right';
    else if (input.up) dir = 'up';
    else if (input.down) dir = 'down';
    this.moving = !!dir;
    if (!dir) this.stepMs = 200; // first step sounds soon after starting to walk
    if (dir) {
      this.facing = dir;
      this.walkTime += dtMs;
      this.step(dir, (SPEED * dtMs) / 1000);
      this.stepMs += dtMs;
      if (this.stepMs >= 280) { if (this.silentSteps) this.stepMs = 0; else { this.stepMs = 0; const f = this.feet; playSfx('step-' + this.surfaceAt(Math.floor(f.x / TILE), Math.floor(f.y / TILE)), { volume: 0.8, pitchVar: 0.12 }); } }
    }
    this.draw();
  }

  /** Moves along one axis; if the move is blocked near a corner, slides around it. */
  private step(dir: Facing, dist: number) {
    const [dx, dy] = DIRS[dir];
    const nx = this.x + dx * dist, ny = this.y + dy * dist;
    // Already overlapping a wall (shouldn't happen, but never leave Pam frozen): let her walk out.
    if (!this.blocked(nx, ny) || this.blocked(this.x, this.y)) { this.x = nx; this.y = ny; return; }
    // Move flush against the wall.
    let moved = 0;
    while (moved + 1 <= dist && !this.blocked(this.x + dx, this.y + dy)) { this.x += dx; this.y += dy; moved++; }
    // Corner assist: look a few pixels to each side for an opening and drift toward it.
    for (let off = 1; off <= SLIDE; off++) {
      for (const s of [-1, 1]) {
        const ox = dy !== 0 ? s * off : 0, oy = dx !== 0 ? s * off : 0;
        if (!this.blocked(this.x + ox, this.y + oy) && !this.blocked(this.x + ox + dx, this.y + oy + dy)) {
          const step = Math.min(dist, 1);
          if (!this.blocked(this.x + Math.sign(ox) * step, this.y + Math.sign(oy) * step)) {
            this.x += Math.sign(ox) * step; this.y += Math.sign(oy) * step;
          }
          return;
        }
      }
    }
  }

  /** Step in from the screen edge during a screen scroll, stopping at walls
   *  (a fence right by the edge used to swallow Pam and freeze her). */
  nudge(dir: Facing, dist: number) {
    const [dx, dy] = DIRS[dir];
    if (!this.blocked(this.x + dx * dist, this.y + dy * dist)) { this.x += dx * dist; this.y += dy * dist; }
    this.walkTime += 16;
    this.draw();
  }

  /** Hat overlay (art/hats.ts): follows her head in every direction, bobbing 1px on the walk's step frames. */
  private drawHat(scene: Phaser.Scene, px: number, py: number, side: boolean, frame: number) {
    const worn = this.prefix === 'pam' ? hatState.worn : null;
    if (worn === null) { this.hatImg?.setVisible(false); return; }
    makeHatTextures(scene);
    if (!this.hatImg) this.hatImg = scene.add.image(0, 0, `hat-${worn}`).setOrigin(0.5, 1);
    const bob = this.moving && frame % 2 === 0 ? 1 : 0;
    const dx = side ? (this.facing === 'left' ? -1 : 1) : 0;
    this.hatImg.setTexture(`hat-${worn}`).setFlipX(this.facing === 'left')
      .setPosition(px + 8 + dx, py + 3 - bob).setDepth(this.facing === 'up' ? 10.4 : 10.4)
      .setVisible(this.sprite.visible);
  }

  draw() {
    const scene = this.sprite.scene;
    const px = Math.round(this.x), py = Math.round(this.y);
    const side = this.facing === 'left' || this.facing === 'right';
    const swinging = this.swingMs > 0;
    // Idle stands on the passing frame (feet together); walking cycles all 4.
    const frame = this.moving ? Math.floor(this.walkTime / WALK_FRAME_MS) % WALK_FRAMES : 1;
    const pose = this.pose ?? (swinging ? `attack-${side ? 'side' : this.facing}` : `${side ? 'side' : this.facing}-${frame}`);
    this.sprite
      .setTexture(`${this.prefix}-${pose}`)
      .setFlipX(this.facing === 'left')
      .setPosition(px, py - 1) // frames are 16x17 with a row of headroom for the step bob
      .setVisible(this.hurtMs <= 0 || Math.floor(this.hurtMs / 60) % 2 === 0); // flash after a hit
    if (this.hurtMs > 0 && Math.floor(this.hurtMs / 120) % 2 === 0) this.sprite.setTint(0xff9090);
    else this.sprite.clearTint();

    this.drawHat(scene, px, py, side, frame);

    if (swinging && this.whipSwing) {
      this.spoon.setVisible(false); this.trail?.setVisible(false);
      makePamWhipTextures(scene);
      if (!this.whip) this.whip = scene.add.image(0, 0, 'pam-whip-right-0').setDepth(11);
      const t = WHIP.total - this.swingMs;
      const f = Math.min(WHIP_FRAMES - 1, Math.floor((t / WHIP.total) * WHIP_FRAMES * 1.0));
      const [ox, oy] = whipOrigin(this.facing);
      const [hx, hy] = HAND[this.facing];
      this.whip.setTexture(`pam-whip-${this.facing}-${f}`).setOrigin(ox, oy).setDepth(this.facing === 'up' ? 9 : 11)
        .setPosition(px + hx, py + hy).setVisible(this.sprite.visible);
      return;
    }
    this.whip?.setVisible(false);
    const show = swinging && this.sprite.visible;
    this.spoon.setVisible(show);
    this.trail?.setVisible(show);
    if (!show) return;

    const s = swingState(this.facing, SWING.total - this.swingMs);
    const [hx, hy] = HAND[this.facing];
    const depth = this.facing === 'up' ? 9 : 11; // reaching away from the camera goes behind her
    const spoonKey = ensureSpoon(scene, s.angle);
    this.spoon.setTexture(spoonKey).setFlip(false, false).setOrigin(0.5).setDepth(depth).setPosition(px + hx, py + hy);
    if (!this.trail) this.trail = scene.add.image(0, 0, spoonKey).setOrigin(0.5);
    const trailKey = ensureSwoosh(scene, this.facing, s.trailStep, s.fadeStep);
    this.trail.setTexture(trailKey).setVisible(!!trailKey).setDepth(depth - 0.5).setPosition(px + hx, py + hy);
  }

  /**
   * World-space hitbox of the spoon swipe: the whole arc in front of Pam while the
   * spoon is sweeping, else null. Enemies and bosses test overlap against this.
   */
  get swingHitBox(): { x: number; y: number; w: number; h: number } | null {
    if (this.swingMs > 0 && this.whipSwing) {
      const wt = WHIP.total - this.swingMs;
      if (wt < WHIP.hitStart || wt > WHIP.hitEnd) return null;
      const [wx, wy] = HAND[this.facing], px = this.x + wx, py = this.y + wy, r = WHIP_L, th = 3; // thin long line
      switch (this.facing) {
        case 'right': return { x: px, y: py - th, w: r, h: th * 2 };
        case 'left': return { x: px - r, y: py - th, w: r, h: th * 2 };
        case 'down': return { x: px - th, y: py, w: th * 2, h: r };
        case 'up': return { x: px - th, y: py - r, w: th * 2, h: r };
      }
    }
    const t = SWING.total - this.swingMs;
    if (this.swingMs <= 0 || t < SWING.windup || t > SWING.hitEnd) return null;
    const [hx, hy] = HAND[this.facing];
    const cx = this.x + hx, cy = this.y + hy, r = REACH, half = 12;
    switch (this.facing) {
      case 'right': return { x: cx + 1, y: cy - half, w: r, h: half * 2 };
      case 'left': return { x: cx - 1 - r, y: cy - half, w: r, h: half * 2 };
      case 'down': return { x: cx - half, y: cy + 1, w: half * 2, h: r };
      case 'up': return { x: cx - half, y: cy - 1 - r, w: half * 2, h: r };
    }
  }

  get swinging() { return this.swingMs > 0; }
}

// ---------- spoon swipe ----------

const WALK_FRAME_MS = 120;
/** Swing timeline in ms: wind up, sweep the arc, then hold while the swoosh fades. */
const SWING = { total: 280, windup: 50, sweepEnd: 160, hitEnd: 210 };
/** Whip timeline in ms: slower than the spoon (280). The lash is live between hitStart and hitEnd. */
const WHIP = { total: 380, crackAt: 130, hitStart: 120, hitEnd: 230 };
/** The leather whip replaces the spoon once the quest flag is set (always on in open-world mode). */
const hasWhip = () => quest.has('hasWhip') || quest.has('openWorld');
const ARC = 200;  // degrees swept
const REACH = 15; // px from the hand to the far edge of the swoosh
// Where her spoon hand is in each attack pose (body pixels, from the sprite's x, y).
const HAND: Record<Facing, [number, number]> = { right: [13, 10], left: [2, 10], down: [10, 12], up: [11, 4] };
// Screen angles (0 = right, 90 = down). Each swipe goes through the facing direction;
// right and left both cut top-to-bottom, up and down sweep across.
const CENTER: Record<Facing, number> = { right: 0, down: 90, left: 180, up: 270 };
const SPIN: Record<Facing, number> = { right: 1, down: 1, left: -1, up: 1 };
const TRAIL_STEPS = 8, FADE_STEPS = 3, ANGLE_STEP = 15;

function swingState(facing: Facing, t: number) {
  const start = CENTER[facing] - (SPIN[facing] * ARC) / 2;
  let p: number; // 0..1 progress through the sweep
  if (t < SWING.windup) p = -0.08 * (t / SWING.windup); // a little pull back first
  else if (t < SWING.sweepEnd) { const k = (t - SWING.windup) / (SWING.sweepEnd - SWING.windup); p = 1 - (1 - k) * (1 - k); }
  else p = 1;
  const angle = start + SPIN[facing] * ARC * p;
  const trailStep = p <= 0 ? 0 : Math.max(1, Math.round(p * TRAIL_STEPS));
  const fadeStep = t < SWING.sweepEnd ? 0 : Math.min(FADE_STEPS, 1 + Math.floor(((t - SWING.sweepEnd) / (SWING.total - SWING.sweepEnd)) * FADE_STEPS));
  return { angle, trailStep, fadeStep };
}

/** Spoon textures are drawn on demand at 15-degree steps and shared by every player. */
function ensureSpoon(scene: Phaser.Scene, angle: number) {
  const deg = (((Math.round(angle / ANGLE_STEP) * ANGLE_STEP) % 360) + 360) % 360;
  const key = `spoon-swing-${deg}`;
  if (!scene.textures.exists(key)) makePixelTexture(scene, key, spoonArt(deg));
  return key;
}

function ensureSwoosh(scene: Phaser.Scene, facing: Facing, step: number, fade: number) {
  if (step === 0 || fade >= FADE_STEPS) return '';
  const key = `swoosh-${facing}-${step}-${fade}`;
  if (!scene.textures.exists(key)) {
    const start = CENTER[facing] - (SPIN[facing] * ARC) / 2;
    const end = start + SPIN[facing] * ARC * (step / TRAIL_STEPS);
    const tex = scene.textures.createCanvas(key, SWING_TEX, SWING_TEX)!;
    const ctx = tex.getContext();
    for (const px of swooshPixels(start, end, fade / FADE_STEPS)) { ctx.fillStyle = px.color; ctx.fillRect(px.x, px.y, 1, 1); }
    tex.refresh();
  }
  return key;
}
