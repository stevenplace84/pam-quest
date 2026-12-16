import Phaser from 'phaser';
import { TILE } from '../config';
import { makeJoeTextures } from '../art/joe';
import type { Facing } from '../Player';

const DIRS: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const BOX = { x: 3, y: 9, w: 10, h: 7 };
const SPEED = 30;
/** Enemies keep this far from Joe (px between centers) so sprites never overlap. */
export const JOE_KEEP_AWAY = 2 * TILE;

const LINES = [
  'Nice hat, huh?\nI own 14 more.\nPam says that\'s "a problem".',
  'That raccoon gave me a look.\nLike he owns the place.',
  'A squirrel stole my tomato\nAND my dignity. I want the\ndignity back.',
  'Coffee? I\'m on cup four.\nThe first three were\njust warming up.',
  'Pam is the boss.\nI just work here.\nThe pay is great: I stay.',
  'I want a Shelby Cobra.\nPam says we have one:\nit\'s the garden hose.',
  'Why did the scarecrow win?\nOutstanding in his field.\nLike me. In this yard.',
  'I read a book on\nanti-gravity. Couldn\'t put\nit down.',
  'Blazer, tee, jeans.\nBusiness up top,\nbackyard down below.',
  'I told the snake to leave.\nHe said "sssorry, no".\nRude.',
  'Don\'t tell Pam, but a\nsecond car fits in the\ngarage. If I lose the hats.',
  'A Cobra does 0 to 60 in\n4 seconds. Me off the\ncouch? About 4 minutes.',
  'I used to be indecisive.\nNow I\'m not so sure.',
  'The hot tub is not\na pool. Murray needs\nto hear that.',
  'Pam wanted a husband who\nlistens. So I got her\na hat.',
  'Raccoons throw cores at me.\nI call it composting\nwith attitude.',
  'I\'m on a seafood diet.\nI see food and I eat it.\nPam says that\'s not it.',
  'Hat tip! See? A real tip.\nI keep a dollar\nin the brim.',
  'I fixed the sprinkler.\nMostly. Now it only waters\nwhoever walks by.',
  'Car that\'s also a snake?\nA Shelby Cobra.\nWishful thinking.',
  'Yes dear. ...Oh, it\'s you.\nHabit. I say that to\nthe dog now.',
  'The hat store is closing!\nEverything must go. Into\nmy car. Which I lack.',
];

export interface JoeOpts {
  /** Collision test in world pixels (walls, plus anything else Joe can't enter). */
  hitsWall: (x: number, y: number, w: number, h: number) => boolean;
  /** Walkable region in tiles, inclusive. Default: anywhere that isn't a wall. */
  bounds?: { x0: number; y0: number; x1: number; y1: number };
  /** Start tile (top-left of sprite). */
  tx: number; ty: number;
  /** Texture prefix + maker for other look-alike NPCs (Ashley). Default Joe. */
  prefix?: string;
  make?: (scene: Phaser.Scene) => void;
}

/**
 * Pam's husband. A wandering NPC for any scene (overworld backyard or an interior): give it a collision
 * test and a region. Talk with E; the spoon does nothing to him. Enemies keep JOE_KEEP_AWAY from him.
 */
export class Joe {
  x: number;
  y: number;
  facing: Facing = 'down';
  sprite: Phaser.GameObjects.Image;
  paused = false;
  private walkTime = 0;
  private walkMs = 0;
  private idleMs = 1000;
  private lineIdx = Phaser.Math.Between(0, LINES.length - 1);
  private lastLine = -1;
  private pre: string;

  constructor(scene: Phaser.Scene, private o: JoeOpts) {
    (o.make ?? makeJoeTextures)(scene);
    this.pre = o.prefix ?? 'joe';
    this.x = o.tx * TILE;
    this.y = o.ty * TILE;
    this.sprite = scene.add.image(0, 0, `${this.pre}-idle-0`).setOrigin(0).setDepth(10);
    this.draw();
  }

  get center() { return { x: this.x + BOX.x + BOX.w / 2, y: this.y + BOX.y + BOX.h / 2 }; }

  /** Next joke; shuffled so the same one never plays twice in a row. */
  nextLine() {
    let i = this.lineIdx;
    do { i = Phaser.Math.Between(0, LINES.length - 1); } while (i === this.lastLine);
    this.lastLine = i;
    return LINES[i];
  }

  lookAt(px: number, py: number) {
    const dx = px - this.center.x, dy = py - this.center.y;
    this.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    this.walkMs = 0;
    this.idleMs = 1500;
    this.draw();
  }

  private blocked(x: number, y: number, avoid?: { x: number; y: number; w: number; h: number }) {
    const bx = x + BOX.x, by = y + BOX.y;
    const b = this.o.bounds;
    if (b && (bx < b.x0 * TILE || by < b.y0 * TILE || bx + BOX.w > (b.x1 + 1) * TILE || by + BOX.h > (b.y1 + 1) * TILE)) return true;
    if (avoid && bx < avoid.x + avoid.w && bx + BOX.w > avoid.x && by < avoid.y + avoid.h && by + BOX.h > avoid.y) return true;
    return this.o.hitsWall(bx, by, BOX.w, BOX.h);
  }

  /** avoid: Pam's box, which Joe won't walk into. */
  update(dtMs: number, avoid?: { x: number; y: number; w: number; h: number }) {
    if (this.paused) return;
    if (this.walkMs > 0) {
      this.walkMs -= dtMs;
      this.walkTime += dtMs;
      const [dx, dy] = DIRS[this.facing];
      const d = (SPEED * dtMs) / 1000;
      const nx = this.x + dx * d, ny = this.y + dy * d;
      if (this.blocked(nx, ny, avoid)) { this.walkMs = 0; this.idleMs = 400; }
      else { this.x = nx; this.y = ny; }
      if (this.walkMs <= 0) this.idleMs = Phaser.Math.Between(900, 3200);
    } else {
      this.idleMs -= dtMs;
      if (this.idleMs <= 0) {
        const dirs: Facing[] = ['up', 'down', 'left', 'right'];
        this.facing = dirs[Phaser.Math.Between(0, 3)];
        if (Math.random() < 0.35) this.idleMs = Phaser.Math.Between(600, 1600); // just look around
        else this.walkMs = (Phaser.Math.Between(2, 5) * TILE / SPEED) * 1000;    // stroll 2-5 tiles
      }
    }
    this.draw();
  }

  private draw() {
    const moving = this.walkMs > 0;
    const side = this.facing === 'left' || this.facing === 'right';
    const key = moving ? `${this.pre}-${side ? 'side' : this.facing}-${Math.floor(this.walkTime / 140) % 4}`
      : this.facing === 'down' ? `${this.pre}-idle-${Math.floor(this.sprite.scene.time.now / 900) % 2}`
      : `${this.pre}-${side ? 'side' : this.facing}-0`;
    this.sprite.setTexture(key).setFlipX(this.facing === 'left').setPosition(Math.round(this.x), Math.round(this.y));
  }
}
