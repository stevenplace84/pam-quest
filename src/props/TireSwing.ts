import Phaser from 'phaser';
import type { Rect } from '../Player';

const W = 16, H = 40; // rope top at y=0, tire at the bottom

function makeTexture(scene: Phaser.Scene) {
  if (scene.textures.exists('tire-swing')) return;
  const t = scene.textures.createCanvas('tire-swing', W, H)!, g = t.getContext();
  const R = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  R(5, 0, 1, 30, '#c8b890'); R(11, 0, 1, 30, '#c8b890'); R(6, 0, 1, 30, '#a89870'); R(12, 0, 1, 30, '#a89870');
  g.fillStyle = '#1c1c1e'; g.beginPath(); g.ellipse(8, 33, 7.5, 4.5, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#4a7a3a'; g.beginPath(); g.ellipse(8, 33, 3, 2, 0, 0, Math.PI * 2); g.fill();
  R(3, 30, 4, 1, '#3c3c40');
  t.refresh();
}

/** The front-yard tire swing: a spoon hit sets it swaying a little, then it settles back. */
export class TireSwing {
  private sprite: Phaser.GameObjects.Image;
  private ms = 0;
  private hitCooldown = 0;
  private static readonly DUR = 1100;
  /** (x, y) = top-left of the painted tile; the rope hangs from 26px above it. */
  constructor(scene: Phaser.Scene, x: number, y: number) {
    makeTexture(scene);
    this.sprite = scene.add.image(x + 3, y - 26, 'tire-swing').setOrigin(0, 0).setDepth(20);
    this.sprite.setOrigin(5 / W, 0); this.sprite.setPosition(x + 5, y - 26);
  }
  get hitBox(): Rect { return { x: this.sprite.x - 8, y: this.sprite.y + 20, w: 16, h: 16 }; }
  update(dtMs: number, spoon: Rect | null) {
    this.hitCooldown -= dtMs;
    if (spoon && this.hitCooldown <= 0) {
      const b = this.hitBox;
      if (spoon.x < b.x + b.w && spoon.x + spoon.w > b.x && spoon.y < b.y + b.h && spoon.y + spoon.h > b.y) {
        this.ms = TireSwing.DUR; this.hitCooldown = 400;
      }
    }
    if (this.ms > 0) {
      this.ms = Math.max(0, this.ms - dtMs);
      const k = this.ms / TireSwing.DUR; // 1 -> 0
      this.sprite.setRotation(Math.sin((1 - k) * Math.PI * 4) * 0.35 * k);
    } else this.sprite.setRotation(0);
  }
}
