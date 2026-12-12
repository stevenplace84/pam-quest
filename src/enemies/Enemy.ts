import Phaser from 'phaser';
import { TILE } from '../config';
import { rectHitsWall } from '../map/overworld';
import { DIRS, Facing, Rect } from '../Player';

export const FACINGS: Facing[] = ['up', 'down', 'left', 'right'];

/** What an enemy can see of the world each frame. */
export interface EnemyWorld {
  /** Pam's feet (center of her collision box). */
  pam: { x: number; y: number };
  /** The screen the enemy lives on, in world pixels. Enemies never leave it, like Zelda 1. */
  bounds: Rect;
  /** Throw something (the raccoon's apple cores). */
  shoot(x: number, y: number, dir: Facing): void;
}

export function overlaps(a: Rect, b: Rect) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

const HIT_MS = 300; // knockback + flash after a spoon hit

/**
 * A 16x16 overworld enemy that walks on the tile grid. Subclasses pick where to go
 * (think()) and how fast; this class handles walls, spoon hits and drawing.
 */
export abstract class Enemy {
  /** Set each frame by the scene when an NPC (Joe) is around: enemies stay r px from this point. */
  static keepOut: { x: number; y: number; r: number } | null = null;
  x: number; // sprite top-left, world pixels
  y: number;
  facing: Facing = 'down';
  abstract hp: number;
  /** Half hearts Pam loses on contact. */
  contactDamage = 1;
  sprite: Phaser.GameObjects.Image;
  protected walkTime = 0;
  private hitMs = 0;
  private hitDir: [number, number] = [0, 0];

  constructor(scene: Phaser.Scene, tileX: number, tileY: number, protected prefix: string) {
    this.x = tileX * TILE;
    this.y = tileY * TILE;
    this.sprite = scene.add.image(0, 0, `${prefix}-down-0`).setOrigin(0).setDepth(9.5);
  }

  get center() { return { x: this.x + 8, y: this.y + 10 }; }
  /** Body box: a little inside the 16x16 sprite so hits feel fair. */
  get box(): Rect { return { x: this.x + 2, y: this.y + 4, w: 12, h: 12 }; }
  get dead() { return this.hp <= 0; }
  get stunned() { return this.hitMs > 0; }

  /** Is this tile-aligned spot free of walls and inside the screen? */
  canStand(x: number, y: number, b: Rect) {
    const k = Enemy.keepOut; // NPC (Joe) keep-away: no stepping closer than k.r, but moving away is always fine
    if (k) {
      const nd = Math.hypot(x + TILE / 2 - k.x, y + TILE / 2 - k.y);
      if (nd < k.r && nd <= Math.hypot(this.x + TILE / 2 - k.x, this.y + TILE / 2 - k.y)) return false;
    }
    if (x < b.x || y < b.y || x + TILE > b.x + b.w || y + TILE > b.y + b.h) return false;
    return !rectHitsWall(x + 1, y + 1, TILE - 2, TILE - 2);
  }

  /** Hit by the spoon from (fromX, fromY). Returns true if it landed. */
  hit(fromX: number, fromY: number): boolean {
    if (this.hitMs > 0 || this.dead) return false;
    this.hp--;
    this.hitMs = HIT_MS;
    const dx = this.center.x - fromX, dy = this.center.y - fromY;
    this.hitDir = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dy) || 1];
    return true;
  }

  update(dtMs: number, world: EnemyWorld) {
    if (this.hitMs > 0) {
      this.hitMs -= dtMs;
      // Slide back, stopping at walls. Snap to the grid afterwards so tile walking stays clean.
      const d = (160 * dtMs) / 1000;
      const nx = this.x + this.hitDir[0] * d, ny = this.y + this.hitDir[1] * d;
      const b = world.bounds;
      if (nx >= b.x && ny >= b.y && nx + TILE <= b.x + b.w && ny + TILE <= b.y + b.h &&
          !rectHitsWall(nx + 1, ny + 1, TILE - 2, TILE - 2)) { this.x = nx; this.y = ny; }
      if (this.hitMs <= 0) this.snapToGrid(world.bounds);
    } else {
      this.think(dtMs, world);
    }
    this.draw();
  }

  /** Round to the nearest standable tile after a knockback. */
  private snapToGrid(b: Rect) {
    const tx = Math.round(this.x / TILE) * TILE, ty = Math.round(this.y / TILE) * TILE;
    if (this.canStand(tx, ty, b)) { this.x = tx; this.y = ty; return; }
    for (const [dx, dy] of Object.values(DIRS)) {
      if (this.canStand(tx + dx * TILE, ty + dy * TILE, b)) { this.x = tx + dx * TILE; this.y = ty + dy * TILE; return; }
    }
    this.x = Math.floor(this.x / TILE) * TILE; this.y = Math.floor(this.y / TILE) * TILE;
  }

  protected abstract think(dtMs: number, world: EnemyWorld): void;

  /** 'side' for left/right (side art faces right and is flipped for left), else the facing. */
  protected get view() { return this.facing === 'left' || this.facing === 'right' ? 'side' : this.facing; }

  /** 4-frame walk cycle. */
  protected frameKey() {
    const f = Math.floor(this.walkTime / 130) % 4;
    return `${this.prefix}-${this.view}-${f}`;
  }

  draw() {
    this.sprite
      .setTexture(this.frameKey())
      .setFlipX(this.facing === 'left')
      .setPosition(Math.round(this.x), Math.round(this.y));
    if (this.hitMs > 0) this.sprite.setTintFill(Math.floor(this.hitMs / 50) % 2 ? 0xffffff : 0xd82800);
    else this.sprite.clearTint();
  }

  destroy() { this.sprite.destroy(); }
}

/**
 * Walks one tile at a time. At each tile it asks pickDir() where to go next;
 * returns true while still between tiles.
 */
export abstract class GridWalker extends Enemy {
  protected target: { x: number; y: number } | null = null;

  /** A hit interrupts whatever it was doing; it picks a fresh tile after the knockback. */
  hit(fromX: number, fromY: number): boolean {
    if (!super.hit(fromX, fromY)) return false;
    this.target = null;
    this.interrupt();
    return true;
  }

  protected interrupt() {}

  /** Move toward the current target tile at `speed` px/s. Returns true when standing on a tile. */
  protected walk(dtMs: number, speed: number): boolean {
    if (!this.target) return true;
    const step = (speed * dtMs) / 1000;
    const dx = this.target.x - this.x, dy = this.target.y - this.y;
    const dist = Math.abs(dx) + Math.abs(dy);
    this.walkTime += dtMs;
    if (dist <= step) { this.x = this.target.x; this.y = this.target.y; this.target = null; return true; }
    this.x += Math.sign(dx) * Math.min(step, Math.abs(dx));
    this.y += Math.sign(dy) * Math.min(step, Math.abs(dy));
    return false;
  }

  /** Try to start walking one tile in dir. */
  protected tryStep(dir: Facing, b: Rect): boolean {
    const [dx, dy] = DIRS[dir];
    const nx = this.x + dx * TILE, ny = this.y + dy * TILE;
    this.facing = dir;
    if (!this.canStand(nx, ny, b)) return false;
    this.target = { x: nx, y: ny };
    return true;
  }

  /** Pick a new direction: usually keep going, sometimes turn, never into a wall if avoidable. */
  protected wander(b: Rect, turnChance: number) {
    const options = Phaser.Utils.Array.Shuffle([...FACINGS]);
    if (Math.random() > turnChance) options.unshift(this.facing);
    for (const d of options) if (this.tryStep(d, b)) return;
  }
}
