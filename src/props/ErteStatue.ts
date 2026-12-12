import { ERTE_ART, ERTE_PALETTE } from '../art/erte';
import { TILE } from '../config';
import type { Interactable } from '../interact';

const LINES = [
  'The statue seems to be\nwatching you.',
  'Erte says nothing.\nSomehow that feels rude.',
  'Was it facing the other way\nthis morning?',
];

/** Inert scenery: Erté on the kitchen island. Only front-facing art exists, so it uses the front pose. Scaled to fit the island top. */
export class ErteStatue implements Interactable {
  private n = 0;
  readonly sprite: Phaser.GameObjects.Image;
  private cx: number; private cy: number;
  reach = 26;

  constructor(scene: Phaser.Scene, tx: number, ty: number, private say: (text: string) => void) {
    const key = 'erte-prop';
    if (!scene.textures.exists(key)) {
      const art = ERTE_ART['erte-nomasks-0'] ?? ERTE_ART['erte-full-0'];
      const tex = scene.textures.createCanvas(key, art[0].length, art.length)!;
      const ctx = tex.getContext();
      art.forEach((row, y) => [...row].forEach((c, x) => {
        if (ERTE_PALETTE[c]) { ctx.fillStyle = ERTE_PALETTE[c]; ctx.fillRect(x, y, 1, 1); }
      }));
      tex.refresh();
    }
    this.cx = tx * TILE + TILE / 2;
    this.cy = (ty + 1) * TILE + 10; // island is 2 rows deep and sits against the north wall: stand near its front so 32px fits on screen
    // 48x64 -> 24x32: two tiles tall, rising over the island north edge; depth just above the island, below Pam when she is south of it.
    this.sprite = scene.add.image(this.cx, this.cy, key).setOrigin(0.5, 1).setScale(0.5).setDepth(5);
  }

  center() { return { x: this.cx, y: this.cy - 12 }; }
  onInteract() { this.say(LINES[this.n++ % LINES.length]); }
}
