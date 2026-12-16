import { makeErteTexture } from '../art/erte';
import { registerKitchenStatue, erteAwake } from '../story/erteArena';
import { TILE } from '../config';
import type { Interactable } from '../interact';

const LINES = [
  'The statue seems to be\nwatching you.',
  'Erte says nothing.\nSomehow that feels rude.',
  'Was it facing the other way\nthis morning?',
];

/** Inert scenery: Erté on the kitchen island. West-facing profile. Scaled to fit the island top. */
export class ErteStatue implements Interactable {
  private n = 0;
  readonly sprite: Phaser.GameObjects.Image;
  private cx: number; private cy: number;
  reach = 26;
  enabled() { return !erteAwake(); }

  constructor(scene: Phaser.Scene, tx: number, ty: number, private say: (text: string) => void) {
    const key = 'erte-west';
    makeErteTexture(scene, key);
    this.cx = tx * TILE + TILE - 12; // right edge flush with the tile (24px wide) so it never overlaps the fridge to the east
    this.cy = (ty + 1) * TILE + 7; // island is 2 rows deep and sits against the north wall: feet on the counter top; the head spills into the dining screen above
    // 48x64 -> 24x32: two tiles tall, rising over the island north edge; depth 6 so it draws above the kitchen-art layer (depth 5), below Pam when she is south of it.
    this.sprite = scene.add.image(this.cx, this.cy, key).setOrigin(0.5, 1).setScale(0.5).setDepth(6);
    registerKitchenStatue(this.sprite);
  }

  center() { return { x: this.cx, y: this.cy - 12 }; }
  onInteract() { this.say(LINES[this.n++ % LINES.length]); }
}
