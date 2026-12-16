// Zelda-style "item get" moment: Pam holds the item overhead, bounces, fanfare, optional dialog line.
// Usage: const cel = new Celebrate(scene, pam, dialog); cel.start('nuts', { text }); each frame: if (cel.busy) { cel.update(dt, pressed); return; }
import type { Player } from '../Player';
import type { DialogBox } from '../ui/DialogBox';
import { makePamCelebrateTextures } from '../art/pamCelebrate';
import { makeItemIcon } from '../art/itemIcons';
import { playSfx } from '../audio/sfx';

export interface CelebrateOpts { text?: string; ms?: number }

export class Celebrate {
  busy = false;
  private t = 0;
  private total = 2200;
  private text?: string;
  private icon?: Phaser.GameObjects.Image;
  private talking = false;
  constructor(private scene: Phaser.Scene, private pam: Player, private dialog: DialogBox) { makePamCelebrateTextures(scene); }

  /** item: an icon name from art/itemIcons.ts or an existing texture key. */
  start(item: string, opts: CelebrateOpts = {}) {
    if (this.busy) return;
    const key = this.scene.textures.exists(item) ? item : makeItemIcon(this.scene, item);
    this.pam.facing = 'down';
    this.icon = this.scene.add.image(0, 0, key).setDepth(150).setScale(1);
    this.busy = true; this.t = 0; this.talking = false; this.text = opts.text; this.total = opts.ms ?? 2200;
    playSfx('itemGet', { volume: 0.9 });
    this.pose();
  }
  private pose() {
    const f = Math.floor(this.t / 180) % 2 === 0 ? 0 : (Math.floor(this.t / 180) % 4 === 1 ? 1 : 2);
    this.pam.pose = `celebrate-${f === 1 ? 1 : f}`;
    this.pam.draw();
    const bob = Math.sin(this.t / 120) * 1.5;
    this.icon?.setPosition(Math.round(this.pam.x + 8), Math.round(this.pam.y - 9 + bob));
  }
  /** pressed: interact/attack edge, closes the dialog line. */
  update(dtMs: number, pressed = false) {
    if (!this.busy) return;
    if (this.talking) { if (pressed) this.finish(); return; }
    this.t += dtMs;
    this.pose();
    if (this.t >= this.total) {
      if (this.text) { this.talking = true; this.dialog.open(this.text); } else this.finish();
    }
  }
  private finish() {
    if (this.dialog.isOpen) this.dialog.close();
    this.icon?.destroy(); this.icon = undefined;
    this.pam.pose = null; this.pam.draw(); this.busy = false;
  }
}

/** Convenience wrapper matching the planned API. */
export function celebrateItem(c: Celebrate, item: string, opts?: CelebrateOpts) { c.start(item, opts); }
