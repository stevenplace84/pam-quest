import Phaser from 'phaser';
import { playSfx } from '../audio/sfx';
import { GridWalker, EnemyWorld } from './Enemy';
import { DIRS, Facing } from '../Player';
import { TILE } from '../config';

const SLITHER = 28;  // px/s while wandering
const LUNGE = 75;    // px/s when it spots Pam
const SPOT_TILES = 4; // only notices Pam this close
const LUNGE_TILES = 3; // lunge stops after this many tiles
const COIL_MS = 260; // pulls back before striking, so Pam gets a split second to react

/**
 * Corn snake. Slithers slowly at random, but the moment Pam crosses its row or column
 * it turns and lunges at her in a straight line until it hits something (like a Rope).
 * One spoon hit.
 */
export class Snake extends GridWalker {
  hp = 1;
  private lunging = false;
  private coilMs = 0;
  private lungeLeft = 0;
  private cool = 0;
  private rest = Phaser.Math.Between(0, 600);

  constructor(scene: Phaser.Scene, tx: number, ty: number) { super(scene, tx, ty, 'snake'); }

  protected think(dtMs: number, w: EnemyWorld) {
    if (this.coilMs > 0) {
      this.coilMs -= dtMs;
      if (this.coilMs <= 0) {
        if (this.tryStep(this.facing, w.bounds)) { playSfx('hiss', { volume: 0.7 }); this.lunging = true; this.lungeLeft = LUNGE_TILES - 1; }
      }
      return;
    }
    if (!this.walk(dtMs, this.lunging ? LUNGE : SLITHER)) return;

    // On a tile.
    if (this.lunging) {
      if (this.lungeLeft > 0 && this.tryStep(this.facing, w.bounds)) { this.lungeLeft--; return; }
      this.lunging = false; // hit a wall or ran out of lunge: stop and catch its breath
      this.rest = 600; this.cool = 1800; // recovery: no new lunge for a while
      return;
    }
    if (this.cool > 0) this.cool -= dtMs;
    const spot = this.cool > 0 ? null : this.spot(w.pam);
    if (spot) { this.facing = spot; this.coilMs = COIL_MS; return; }
    if (this.rest > 0) { this.rest -= dtMs; return; }
    if (Math.random() < 0.15) { this.rest = Phaser.Math.Between(300, 900); return; } // coil and wait
    this.wander(w.bounds, 0.5);
  }

  /** Pam in this snake's row or column, with no wall in between. */
  private spot(p: { x: number; y: number }): Facing | null {
    const c = this.center, dx = p.x - c.x, dy = p.y - c.y;
    let dir: Facing | null = null;
    if (Math.abs(dy) < 8) dir = dx > 0 ? 'right' : 'left';
    else if (Math.abs(dx) < 8) dir = dy > 0 ? 'down' : 'up';
    if (!dir) return null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > SPOT_TILES * TILE) return null;
    const [sx, sy] = DIRS[dir];
    const tiles = Math.floor(Math.max(Math.abs(dx), Math.abs(dy)) / TILE);
    for (let i = 1; i <= tiles; i++) {
      const x = this.x + sx * i * TILE, y = this.y + sy * i * TILE;
      if (!this.canStand(x, y, { x: -1e6, y: -1e6, w: 2e6, h: 2e6 })) return null;
    }
    return dir;
  }

  protected interrupt() { this.lunging = false; this.coilMs = 0; }

  protected frameKey() {
    if (this.coilMs > 0) return `snake-coil-${this.view}`;
    if (this.lunging) return `snake-lunge-${this.view}-${Math.floor(this.walkTime / 70) % 2}`; // jaws open
    return `snake-${this.view}-${Math.floor(this.walkTime / 160) % 4}`;
  }
}
