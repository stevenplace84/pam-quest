import Phaser from 'phaser';
import type { Player } from '../Player';
import type { Interactables } from '../interact';
import { makePamWaterTextures } from '../art/pamWater';
import { playSfx } from '../audio/sfx';

/** Seconds a watered plant stays perky/green. */
const PERK_MS = 60000;

/** 16x16 potted plant for interiors (terracotta pot, leafy top). */
function ensurePotTexture(scene: Phaser.Scene) {
  if (scene.textures.exists('plant-pot')) return;
  const tex = scene.textures.createCanvas('plant-pot', 16, 16)!;
  const c = tex.getContext();
  const R = (col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  R('#7a4a2a', 4, 10, 8, 6); R('#b8683c', 4, 10, 8, 5); R('#d08a58', 4, 10, 8, 1); R('#8a4a28', 5, 15, 6, 1);
  R('#3a2a1a', 5, 10, 6, 1);
  R('#2f6a34', 7, 4, 2, 6);
  for (const [x, y, w, h] of [[3, 5, 4, 3], [9, 4, 4, 3], [5, 2, 3, 3], [8, 1, 3, 3], [2, 8, 4, 2], [10, 7, 4, 2]]) { R('#4f9a46', x, y, w, h); R('#74bc62', x, y, w, 1); }
  tex.refresh();
}

/** A waterable plant. The painted overworld planters pass no sprite; interior pots get one. */
export class Plant {
  readonly sprite?: Phaser.GameObjects.Image;
  private glow: Phaser.GameObjects.Ellipse;
  constructor(private scene: Phaser.Scene, readonly cx: number, readonly cy: number, makeSprite: boolean) {
    if (makeSprite) {
      ensurePotTexture(scene);
      this.sprite = scene.add.image(cx, cy + 8, 'plant-pot').setOrigin(0.5, 1).setDepth(9);
    }
    this.glow = scene.add.ellipse(cx, cy, 14, 12, 0x6adf5a, 0).setDepth(12);
  }
  /** Droplets landing on the plant. */
  drip() {
    for (let i = 0; i < 3; i++) {
      const d = this.scene.add.rectangle(this.cx - 4 + Math.random() * 8, this.cy - 14, 1, 2, 0x8fd0ff).setDepth(12);
      this.scene.tweens.add({ targets: d, y: this.cy - 2 + Math.random() * 3, alpha: 0.2, duration: 220, delay: i * 60, onComplete: () => d.destroy() });
    }
  }
  /** Happy bounce, sparkles, and a green tint that fades over about a minute. */
  perk() {
    playSfx('plantPerk');
    const s = this.scene;
    if (this.sprite) {
      s.tweens.add({ targets: this.sprite, scaleY: 1.18, scaleX: 0.92, duration: 110, yoyo: true, repeat: 1 });
      this.sprite.setTint(0xb8ffb0);
      s.tweens.addCounter({ from: 0, to: 1, duration: PERK_MS, onUpdate: t => {
        const k = t.getValue() ?? 1, v = Math.round(0xb8 + (0xff - 0xb8) * k), r = Math.round(0xb0 + (0xff - 0xb0) * k);
        this.sprite?.setTint(Phaser.Display.Color.GetColor(r, 0xff, r)); void v;
      }, onComplete: () => this.sprite?.clearTint() });
    }
    this.glow.setAlpha(0.35);
    s.tweens.add({ targets: this.glow, alpha: 0, duration: PERK_MS });
    s.tweens.add({ targets: this.glow, scaleX: 1.25, scaleY: 1.25, duration: 120, yoyo: true, repeat: 1 });
    for (let i = 0; i < 4; i++) {
      const sp = s.add.rectangle(this.cx - 6 + i * 4, this.cy - 4, 2, 2, 0xfff6a0).setDepth(13);
      s.tweens.add({ targets: sp, y: this.cy - 16 - i * 2, alpha: 0, duration: 600, delay: i * 70, onComplete: () => sp.destroy() });
    }
  }
}

const STEPS: { pose: string; ms: number }[] = [
  { pose: '0', ms: 140 }, { pose: '1', ms: 140 }, { pose: '2', ms: 280 }, { pose: '3', ms: 280 }, { pose: '4', ms: 280 }, { pose: '5', ms: 200 },
];

/** Runs Pam's watering sequence. While `busy`, the scene should skip input/pam.update and call update(). */
export class Watering {
  busy = false;
  private t = 0;
  private step = -1;
  private plant?: Plant;
  constructor(scene: Phaser.Scene, private pam: Player) { makePamWaterTextures(scene); }

  start(plant: Plant) {
    this.plant = plant; this.busy = true; this.t = 0; this.step = -1;
    this.show(0);
  }
  private show(i: number) {
    this.step = i;
    const side = this.pam.facing === 'left' || this.pam.facing === 'right';
    this.pam.pose = `water-${side ? 'side' : this.pam.facing}-${STEPS[i].pose}`;
    this.pam.draw();
    if (i >= 2 && i <= 4) { playSfx('waterPour', { volume: 0.8, pitchVar: 0.1 }); this.plant?.drip(); }
  }
  update(dtMs: number) {
    if (!this.busy) return;
    this.t += dtMs;
    while (this.step < STEPS.length && this.t >= STEPS[this.step].ms) {
      this.t -= STEPS[this.step].ms;
      if (this.step + 1 >= STEPS.length) {
        this.busy = false; this.pam.pose = null; this.pam.draw(); this.plant?.perk(); return;
      }
      this.show(this.step + 1);
    }
  }
}

/** Create a plant and register it as an Interactable that starts the watering sequence. */
export function addPlant(scene: Phaser.Scene, list: Interactables, watering: Watering, cx: number, cy: number, makeSprite: boolean) {
  const plant = new Plant(scene, cx, cy, makeSprite);
  list.add({ center: () => ({ x: cx, y: cy }), reach: 22, onInteract: () => { if (!watering.busy) watering.start(plant); } });
  return plant;
}
