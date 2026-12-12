import Phaser from 'phaser';
import { TILE } from '../config';
import { rectHitsWall, nearestOpenTile } from '../map/overworld';
import { makeMurrayTextures, makeMurrayPooTextures } from '../art/murray';
import type { Facing } from '../Player';

const DIRS: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const BOX = { x: 2, y: 9, w: 12, h: 7 }; // his feet/body, lower part of the 16x16 frame
const SPEED = 38; // px/s, a lazy trot (Pam walks 80)

// Where Murray hangs out: the backyard lawn inside the back fence, in tiles.
// He starts near the hot tub and she-shed, like in Steve's photo.
const HOME = { x: 14, y: 30 };
const BOUNDS = { x0: 2, y0: 20, x1: 29, y1: 31 };

const LINES = [
  'Woof! Woof!\n(Murray wiggles his whole back end.)',
  'Murray flops over for a belly rub.',
  'Murray sniffs the wooden spoon.\nHe thinks it smells like gravy.',
  'Murray is guarding the yard from squirrels. Very seriously.',
  'Murray stares at the hot tub.\nHe is not allowed in the hot tub.',
  'Murray tilts his head.\nHis big corgi ears swivel like satellite dishes.',
  'Murray drops a soggy tennis ball at your feet.\nIt is a gift.',
  'Murray does three happy spins and forgets why.',
  'Murray sneezes, surprising himself.',
  'Murray leans against your leg.\nWorld\'s best leaning.',
  '"Ari says hi!" Murray did not say that.\nBut he is thinking it.',
  'Murray sniffs the grass very carefully.\nIt is the most important grass.',
  'Murray yawns a huge yawn.\nYou can see all his teeth and one tiny tongue.',
  'Murray hears a distant crinkle and bolts upright.\nFalse alarm. Probably cheese.',
  'Murray does a play bow.\nHis little legs are so short!',
  'Murray lies down on your foot.\nYou are not going anywhere now.',
  'Murray carries a stick that is bigger than he is.\nHe is very proud.',
  'Murray gives a tiny "boof".\nThat means "good job, Pam".',
  'Murray rolls in something. You decide not to look.',
  'Murray stares deeply at your pocket.\nDo you have a treat? He is certain.',
  'Murray wags so hard he walks sideways.',
];

/** Ari's dog. Wanders the backyard, stops to sniff, and has something to say when Pam talks to him. */
export class Murray {
  x: number; // sprite top-left, world pixels
  y: number;
  facing: Facing = 'down';
  sprite: Phaser.GameObjects.Image;
  private walkTime = 0;
  private walkMs = 0;  // >0 while trotting somewhere
  private idleMs = 1200;
  private lineIdx = 0;
  paused = false;
  private scene: Phaser.Scene;
  private pooMs = 0; // >0 while doing his business (rare gag)
  /** After Pam's first chat he tags along, staying within ~2 tiles of her (outdoors only). */
  companion = false;
  private indoors = false;
  private follow?: { x: number; y: number };

  /** Call when Pam enters/leaves an interior: Murray stays put outside and resumes on return. */
  setIndoors(v: boolean) { this.indoors = v; this.sprite.setVisible(!v); }

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    makeMurrayTextures(scene);
    makeMurrayPooTextures(scene);
    const t = nearestOpenTile(HOME.x, HOME.y);
    this.x = t.x * TILE;
    this.y = t.y * TILE;
    this.sprite = scene.add.image(0, 0, 'murray-down-idle').setOrigin(0).setDepth(10);
    this.draw();
  }

  get center() { return { x: this.x + BOX.x + BOX.w / 2, y: this.y + BOX.y + BOX.h / 2 }; }

  /** Next thing Murray "says" when Pam talks to him. */
  nextLine() { this.companion = true; return LINES[this.lineIdx++ % LINES.length]; }

  /** Turn toward a point (Pam) and stop. */
  lookAt(px: number, py: number) {
    const dx = px - this.center.x, dy = py - this.center.y;
    this.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    this.walkMs = 0;
    this.idleMs = 1500;
    this.draw();
  }

  private blocked(x: number, y: number, avoid?: { x: number; y: number; w: number; h: number }) {
    const bx = x + BOX.x, by = y + BOX.y;
    if (!this.companion && (bx < BOUNDS.x0 * TILE || by < BOUNDS.y0 * TILE || bx + BOX.w > (BOUNDS.x1 + 1) * TILE || by + BOX.h > (BOUNDS.y1 + 1) * TILE)) return true;
    if (avoid && bx < avoid.x + avoid.w && bx + BOX.w > avoid.x && by < avoid.y + avoid.h && by + BOX.h > avoid.y) return true;
    return rectHitsWall(bx, by, BOX.w, BOX.h);
  }

  /** avoid: a box (Pam's) Murray won't walk into. */
  update(dtMs: number, avoid?: { x: number; y: number; w: number; h: number }, follow?: { x: number; y: number }) {
    if (this.paused || this.indoors) return;
    this.follow = follow;
    if (this.pooMs > 0) {
      const before = this.pooMs;
      this.pooMs -= dtMs;
      const side = this.facing === 'left' || this.facing === 'right';
      if (!side) this.facing = 'right';
      const frame = this.pooMs > 1100 ? 0 : this.pooMs > 300 ? 1 : 0;
      if (before > 1100 && this.pooMs <= 1100) this.dropPile();
      this.sprite.setTexture(`murray-poo-${frame}`).setFlipX(this.facing === 'left')
        .setPosition(Math.round(this.x), Math.round(this.y));
      return;
    }
    if (this.walkMs > 0) {
      this.walkMs -= dtMs;
      this.walkTime += dtMs;
      const [dx, dy] = DIRS[this.facing];
      const d = (SPEED * dtMs) / 1000;
      const nx = this.x + dx * d, ny = this.y + dy * d;
      if (this.blocked(nx, ny, avoid)) { this.walkMs = 0; this.idleMs = 300; }
      else { this.x = nx; this.y = ny; }
      if (this.walkMs <= 0) this.idleMs = Phaser.Math.Between(700, 2600);
    } else {
      this.idleMs -= dtMs;
      if (this.idleMs <= 0) this.pickWalk();
    }
    this.draw();
  }

  private dropPile() {
    const px = this.x + (this.facing === 'left' ? 13 : 0) - 1, py = this.y + 13;
    const pile = this.scene.add.image(Math.round(px), Math.round(py), 'murray-pile').setOrigin(0).setDepth(5);
    this.scene.tweens.add({ targets: pile, alpha: 0, delay: Phaser.Math.Between(20000, 30000), duration: 3000, onComplete: () => pile.destroy() });
  }

  private pickWalk() {
    // Rare gag: roughly once every 2-4 minutes of wandering.
    if (Math.random() < 0.012) { this.pooMs = 1900; return; }
    const home = { x: HOME.x * TILE + 8, y: HOME.y * TILE + 8 };
    const c = this.center;
    const far = !this.companion && Math.hypot(c.x - home.x, c.y - home.y) > 6 * TILE;
    const dirs: Facing[] = ['up', 'down', 'left', 'right'];
    if (this.companion && this.follow) {
      const dx = this.follow.x - c.x, dy = this.follow.y - c.y;
      if (Math.hypot(dx, dy) > 2 * TILE) {
        // Too far from Pam: trot toward her along the longer axis.
        this.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
        this.walkMs = Phaser.Math.Between(500, 1200);
        return;
      }
      this.facing = dirs[Phaser.Math.Between(0, 3)];
      this.walkMs = Phaser.Math.Between(300, 900);
      return;
    }
    if (far && Math.random() < 0.6) {
      // Drift back toward his favorite spot.
      const dx = home.x - c.x, dy = home.y - c.y;
      this.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    } else {
      this.facing = dirs[Phaser.Math.Between(0, 3)];
    }
    this.walkMs = Phaser.Math.Between(400, 1500);
  }

  draw() {
    const moving = this.walkMs > 0;
    const frame = moving ? Math.floor(this.walkTime / 110) % 4 : 'idle';
    const side = this.facing === 'left' || this.facing === 'right';
    this.sprite
      .setTexture(`murray-${side ? 'side' : this.facing}-${frame}`)
      .setFlipX(this.facing === 'left')
      .setPosition(Math.round(this.x), Math.round(this.y));
  }
}
