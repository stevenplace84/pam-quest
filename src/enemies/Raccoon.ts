import Phaser from 'phaser';
import { GridWalker, EnemyWorld } from './Enemy';
import { DIRS, Facing } from '../Player';

const SPEED = 36;         // px/s, a waddle
const THROW_PAUSE = 450;  // stands still winding up, then throws
const THROW_COOLDOWN = [1400, 2600];

/**
 * Trash-bandit raccoon. Waddles around the yard tile by tile (like a Moblin) and lobs
 * apple cores from the garbage. It throws when Pam lines up with it, and now and then
 * at random in whatever direction it faces. Takes 2 spoon hits.
 */
export class Raccoon extends GridWalker {
  hp = 2;
  private cooldown = Phaser.Math.Between(800, 1600);
  private windup = 0;

  constructor(scene: Phaser.Scene, tx: number, ty: number) { super(scene, tx, ty, 'raccoon'); }

  protected think(dtMs: number, w: EnemyWorld) {
    this.cooldown -= dtMs;
    if (this.windup > 0) {
      this.windup -= dtMs;
      if (this.windup <= 0) {
        const [dx, dy] = DIRS[this.facing];
        w.shoot(this.center.x + dx * 8, this.center.y - 2 + dy * 8, this.facing);
        this.cooldown = Phaser.Math.Between(THROW_COOLDOWN[0], THROW_COOLDOWN[1]);
      }
      return;
    }
    if (!this.walk(dtMs, SPEED)) return;

    // On a tile: throw if Pam is in line (or on a whim), else keep waddling.
    if (this.cooldown <= 0) {
      const aim = this.lineUp(w.pam);
      if (aim || Math.random() < 0.25) {
        if (aim) this.facing = aim;
        this.windup = THROW_PAUSE;
        return;
      }
    }
    this.wander(w.bounds, 0.3);
  }

  /** The direction Pam is in if she's roughly in this raccoon's row or column. */
  private lineUp(p: { x: number; y: number }): Facing | null {
    const c = this.center, dx = p.x - c.x, dy = p.y - c.y;
    if (Math.abs(dy) < 10 && Math.abs(dx) < 140) return dx > 0 ? 'right' : 'left';
    if (Math.abs(dx) < 10 && Math.abs(dy) < 120) return dy > 0 ? 'down' : 'up';
    return null;
  }

  protected frameKey() {
    // Rear up on the back legs (frame 1, held) while winding up a throw.
    if (this.windup > 0) return super.frameKey().replace(/-\d$/, '-1');
    return super.frameKey();
  }
}
