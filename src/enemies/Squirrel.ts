import Phaser from 'phaser';
import { GridWalker, EnemyWorld } from './Enemy';
import { Facing } from '../Player';

const SCURRY = 52;      // px/s while wandering
const CHASE = 78;       // px/s once it notices Pam
const NOTICE = 6 * 16;  // px
const BITE_RANGE = 20;  // px: starts the nip animation this close
const BITE_MS = 320;

/** Grey squirrel. Scurries about, charges at Pam when she gets close and nips. One spoon hit. */
export class Squirrel extends GridWalker {
  hp = 1;
  private biteMs = 0;
  private cooldown = 0;
  private running = false;

  constructor(scene: Phaser.Scene, tx: number, ty: number) { super(scene, tx, ty, 'squirrel'); }

  protected think(dtMs: number, w: EnemyWorld) {
    if (this.cooldown > 0) this.cooldown -= dtMs;
    if (this.biteMs > 0) { this.biteMs -= dtMs; return; }
    const c = this.center, dx = w.pam.x - c.x, dy = w.pam.y - c.y;
    const dist = Math.hypot(dx, dy);
    const chasing = dist < NOTICE;
    this.running = chasing;
    if (!this.walk(dtMs, chasing ? CHASE : SCURRY)) return;
    if (chasing && dist < BITE_RANGE && this.cooldown <= 0) {
      this.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      this.biteMs = BITE_MS; this.cooldown = 900;
      return;
    }
    if (chasing) {
      const horiz: Facing = dx > 0 ? 'right' : 'left', vert: Facing = dy > 0 ? 'down' : 'up';
      const order = Math.abs(dx) > Math.abs(dy) ? [horiz, vert] : [vert, horiz];
      for (const d of order) if (this.tryStep(d, w.bounds)) return;
    }
    this.wander(w.bounds, 0.6);
  }

  protected interrupt() { this.biteMs = 0; }

  protected frameKey() {
    if (this.biteMs > 0) return `squirrel-attack-${this.view}-${this.biteMs > BITE_MS / 2 ? 0 : 1}`;
    if (this.running) return `squirrel-run-${this.view}-${Math.floor(this.walkTime / 70) % 4}`;
    return `squirrel-${this.view}-${Math.floor(this.walkTime / 90) % 4}`;
  }
}
