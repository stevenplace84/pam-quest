import Phaser from 'phaser';
import { playSfx } from '../audio/sfx';
import { TILE, SCREEN_COLS, SCREEN_ROWS } from '../config';
import { rectHitsWall } from '../map/overworld';
import { CRITTER_ART, CRITTER_PALETTE } from '../art/critters';
import { DIRS, Facing, Player, Rect } from '../Player';
import { Enemy, EnemyWorld, overlaps } from './Enemy';
import { Raccoon } from './Raccoon';
import { Snake } from './Snake';
import { Squirrel } from './Squirrel';
import { SQUIRREL_ART, SQUIRREL_PALETTE } from '../art/squirrel';

type Kind = 'raccoon' | 'snake' | 'squirrel';
const MAKERS: Record<Kind, new (s: Phaser.Scene, tx: number, ty: number) => Enemy> = { raccoon: Raccoon, snake: Snake, squirrel: Squirrel };

/**
 * Who lives on each screen, by "screenX,screenY". Like Zelda 1, a screen's enemies
 * come back every time Pam walks onto it. The screen Pam starts on (by the mailbox) is safe.
 * Snakes like the woods along the back; raccoons raid the yard near the house and garage.
 */
const SPAWNS: Record<string, Kind[]> = {
  '0,0': ['snake', 'snake'], '1,0': ['snake', 'raccoon'], '2,0': ['snake', 'snake'], '3,0': ['snake', 'raccoon'],
  '0,1': ['raccoon', 'snake'], '1,1': ['raccoon', 'raccoon'], '2,1': ['raccoon'],
  '0,2': ['raccoon', 'snake'], '1,2': ['raccoon'], '2,2': ['raccoon', 'snake'], '3,2': ['snake', 'raccoon'],
  '0,3': ['snake', 'snake', 'raccoon'], '1,3': ['raccoon', 'snake'], '2,3': ['snake', 'snake'], '3,3': ['raccoon', 'snake'],
};

const SPAWN_MS = 500;       // smoke puff before an enemy appears
const CORE_SPEED = 110;     // apple core px/s
const HEART_DROP = 0.3;     // chance a beaten enemy leaves a heart
const HEART_DROP_LOW = 0.8; // chance when Pam is down to her last heart (2 half-hearts or fewer)
const HEART_LIFE = 8000;

interface Shot { img: Phaser.GameObjects.Image; dir: [number, number] }
interface Pickup { img: Phaser.GameObjects.Image; life: number }

/** Spawns, runs and clears the enemies on the current screen, and settles hits with Pam. */
export class EnemyManager {
  private enemies: Enemy[] = [];
  private pending: { kind: Kind; tx: number; ty: number; ms: number; puff: Phaser.GameObjects.Image }[] = [];
  private shots: Shot[] = [];
  private pickups: Pickup[] = [];
  private bounds: Rect = { x: 0, y: 0, w: 0, h: 0 };
  /** Story cutscenes set this to keep the yard empty (nothing spawns, current enemies vanish). */
  suppressed = false;

  constructor(private scene: Phaser.Scene) {
    for (const [key, art] of Object.entries(CRITTER_ART)) makeTexture(scene, key, art);
    for (const [key, art] of Object.entries(SQUIRREL_ART)) makeTexture(scene, key, art, SQUIRREL_PALETTE);
  }

  /** Fill a screen with its enemies, puffing in at random open tiles away from Pam. */
  enterScreen(sx: number, sy: number, pam: Player) {
    this.clear();
    if (this.suppressed) return;
    const x0 = sx * SCREEN_COLS, y0 = sy * SCREEN_ROWS;
    this.bounds = { x: x0 * TILE, y: y0 * TILE, w: SCREEN_COLS * TILE, h: SCREEN_ROWS * TILE };
    const kinds = SPAWNS[`${sx},${sy}`] ?? [];
    const f = pam.feet;
    const open: { tx: number; ty: number }[] = [];
    for (let ty = y0 + 1; ty < y0 + SCREEN_ROWS - 1; ty++)
      for (let tx = x0 + 1; tx < x0 + SCREEN_COLS - 1; tx++) {
        if (rectHitsWall(tx * TILE + 1, ty * TILE + 1, TILE - 2, TILE - 2)) continue;
        if (Math.hypot(tx * TILE + 8 - f.x, ty * TILE + 8 - f.y) < 4 * TILE) continue;
        open.push({ tx, ty });
      }
    Phaser.Utils.Array.Shuffle(open);
    kinds.forEach((kind, i) => {
      const spot = open[i];
      if (!spot) return;
      const puff = this.scene.add.image(spot.tx * TILE, spot.ty * TILE, 'puff-0').setOrigin(0).setDepth(12);
      this.pending.push({ kind, ...spot, ms: SPAWN_MS + i * 120, puff });
    });
  }

  /** Remove everything (on a screen change or when Pam faints). */
  clear() {
    this.enemies.forEach(e => e.destroy());
    this.pending.forEach(p => p.puff.destroy());
    this.shots.forEach(s => s.img.destroy());
    this.pickups.forEach(p => p.img.destroy());
    this.enemies = []; this.pending = []; this.shots = []; this.pickups = [];
  }

  private pamHp = 6;
  update(dtMs: number, pam: Player) {
    this.pamHp = pam.hp;
    // Puffs turn into enemies.
    for (const p of [...this.pending]) {
      p.ms -= dtMs;
      p.puff.setTexture(p.ms > SPAWN_MS / 2 ? 'puff-0' : 'puff-1');
      if (p.ms <= 0) {
        p.puff.destroy();
        this.pending.splice(this.pending.indexOf(p), 1);
        this.enemies.push(new MAKERS[p.kind](this.scene, p.tx, p.ty));
      }
    }

    const world: EnemyWorld = {
      pam: pam.feet,
      bounds: this.bounds,
      shoot: (x, y, dir) => this.shoot(x, y, dir),
    };
    const spoon = pam.spoonBox;
    const body = pam.hitBox;
    for (const e of [...this.enemies]) {
      e.update(dtMs, world);
      e.sprite.setDepth(e.y > pam.y ? 10.5 : 9.5); // lower on screen draws in front
      if (spoon && overlaps(spoon, e.box) && e.hit(pam.feet.x, pam.feet.y)) { playSfx('thwack', { pitchVar: 0.15 }); if (e.dead) this.defeat(e); }
      else if (!e.dead && !e.stunned && overlaps(body, e.box)) pam.hurt(e.contactDamage, e.center.x, e.center.y);
    }

    // Apple cores fly straight until they leave the screen or hit a wall; the spoon swats them.
    for (const s of [...this.shots]) {
      const d = (CORE_SPEED * dtMs) / 1000;
      s.img.x += s.dir[0] * d; s.img.y += s.dir[1] * d;
      s.img.rotation += dtMs / 60;
      const r = { x: s.img.x - 3, y: s.img.y - 3, w: 6, h: 6 };
      const b = this.bounds;
      let gone = r.x < b.x || r.y < b.y || r.x > b.x + b.w || r.y > b.y + b.h || rectHitsWall(r.x + 1, r.y + 1, 4, 4);
      if (!gone && spoon && overlaps(spoon, r)) { gone = true; playSfx('thwack', { volume: 0.5 }); }
      if (!gone && overlaps(body, r) && pam.hurt(1, s.img.x, s.img.y)) gone = true;
      if (gone) { if (!(spoon && overlaps(spoon, r))) playSfx('splat', { volume: 0.7 }); s.img.destroy(); this.shots.splice(this.shots.indexOf(s), 1); }
    }

    // Hearts: walk over to heal one heart; they blink, then fade away.
    for (const p of [...this.pickups]) {
      p.life -= dtMs;
      p.img.setVisible(p.life > 2000 || Math.floor(p.life / 100) % 2 === 0);
      const r = { x: p.img.x, y: p.img.y, w: 8, h: 7 };
      if (overlaps(body, r) && pam.hp < pam.maxHp) { pam.heal(2); p.life = 0; playSfx('heart'); }
      if (p.life <= 0) { p.img.destroy(); this.pickups.splice(this.pickups.indexOf(p), 1); }
    }
  }

  private shoot(x: number, y: number, dir: Facing) {
    playSfx('throw');
    const img = this.scene.add.image(x, y, 'apple-core').setDepth(11);
    this.shots.push({ img, dir: DIRS[dir] });
  }

  private defeat(e: Enemy) {
    const { x, y } = e;
    e.destroy();
    playSfx('poof');
    this.enemies.splice(this.enemies.indexOf(e), 1);
    // Zelda-style sparkle burst: 3 frames.
    const poof = this.scene.add.image(x, y, 'poof-0').setOrigin(0).setDepth(12);
    this.scene.time.delayedCall(80, () => poof.setTexture('poof-1'));
    this.scene.time.delayedCall(170, () => poof.setTexture('poof-2'));
    this.scene.time.delayedCall(280, () => poof.destroy());
    if (Math.random() < (this.pamHp <= 2 ? HEART_DROP_LOW : HEART_DROP)) {
      this.pickups.push({ img: this.scene.add.image(x + 4, y + 5, 'heart').setOrigin(0).setDepth(9), life: HEART_LIFE });
    }
  }
}

function makeTexture(scene: Phaser.Scene, key: string, art: string[], pal: Record<string, string> = CRITTER_PALETTE) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, art[0].length, art.length)!;
  const ctx = tex.getContext();
  art.forEach((row, y) => [...row].forEach((c, x) => {
    const col = pal[c];
    if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }
  }));
  tex.refresh();
}
