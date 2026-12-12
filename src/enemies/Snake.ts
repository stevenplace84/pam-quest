import Phaser from 'phaser';
import { GridWalker, EnemyWorld } from './Enemy';
import { DIRS, Facing } from '../Player';
import { TILE } from '../config';

const SLITHER = 28;  // px/s while wandering
const LUNGE = 120;   // px/s when it spots Pam

/**
 * Corn snake. Slithers slowly at random, but the moment Pam crosses its row or column
 * it turns and lunges at her in a straight line until it hits something (like a Rope).
 * One spoon hit.
 */
export class Snake extends GridWalker {
  hp = 1;
  private lunging = false;
  private rest = Phaser.Math.Between(0, 600);

  constructor(scene: Phaser.Scene, tx: number, ty: number) { super(scene, tx, ty, 'snake'); }

  protected think(dtMs: number, w: EnemyWorld) {
    if (!this.walk(dtMs, this.lunging ? LUNGE : SLITHER)) return;

    // On a tile.
    if (this.lunging) {
      if (this.tryStep(this.facing, w.bounds)) return;
      this.lunging = false; // hit a wall: stop and catch its breath
      this.rest = 500;
      return;
    }
    const spot = this.spot(w.pam);
    if (spot && this.tryStep(spot, w.bounds)) { this.lunging = true; return; }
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
    const [sx, sy] = DIRS[dir];
    const tiles = Math.floor(Math.max(Math.abs(dx), Math.abs(dy)) / TILE);
    for (let i = 1; i <= tiles; i++) {
      const x = this.x + sx * i * TILE, y = this.y + sy * i * TILE;
      if (!this.canStand(x, y, { x: -1e6, y: -1e6, w: 2e6, h: 2e6 })) return null;
    }
    return dir;
  }

  protected frameKey() {
    // Slithers faster when lunging.
    const side = this.facing === 'left' || this.facing === 'right';
    const f = Math.floor(this.walkTime / (this.lunging ? 80 : 200)) % 2;
    return `snake-${side ? 'side' : this.facing}-${f}`;
  }
}
