import Phaser from 'phaser';
import { HOT_TUB, makeHotTubTextures } from '../art/hotTub';
import { playSfx } from '../audio/sfx';
import type { Interactable } from '../interact';

type Step = { at: number; run: () => void };

/** Hot tub gag: E near the tub -> cover folds back, bubbles, snorkeler peeks up ~0.5s, sinks, cover closes. */
export class HotTub implements Interactable {
  busy = false;
  reach = 34;
  private cover: Phaser.GameObjects.Image;
  private water: Phaser.GameObjects.Image;
  private head: Phaser.GameObjects.Image;
  private timers: Phaser.Time.TimerEvent[] = [];

  constructor(private scene: Phaser.Scene) {
    makeHotTubTextures(scene);
    const { coverX: x, coverY: y } = HOT_TUB;
    this.cover = scene.add.image(x, y, 'hottub-cover-0').setOrigin(0).setDepth(5);
    this.water = scene.add.image(x, y, 'hottub-water-0').setOrigin(0).setDepth(4).setVisible(false);
    this.head = scene.add.image(x + HOT_TUB.coverW / 2 - 8, y + 4, 'hottub-snorkel-0').setOrigin(0).setDepth(6).setVisible(false);
  }

  center() { return { x: HOT_TUB.x + HOT_TUB.w / 2, y: HOT_TUB.y + HOT_TUB.h / 2 }; }

  onInteract() {
    if (this.busy) return;
    this.busy = true;
    const s = this.scene;
    const cover = (n: number) => this.cover.setTexture(`hottub-cover-${n}`);
    const bub = s.time.addEvent({ delay: 140, loop: true, paused: true, callback: () => this.water.setTexture(`hottub-water-${Math.floor(s.time.now / 140) % 3}`) });
    const steps: Step[] = [
      { at: 0, run: () => { cover(1); playSfx('coverThump'); } },
      { at: 350, run: () => { cover(2); playSfx('coverThump', { volume: 0.6 }); } },
      { at: 600, run: () => { this.water.setVisible(true); bub.paused = false; playSfx('bubbles'); } },
      { at: 1300, run: () => playSfx('bubbles') },
      { at: 2100, run: () => { this.head.setVisible(true).setTexture('hottub-snorkel-0'); playSfx('splash'); } },
      { at: 2300, run: () => { this.head.setTexture('hottub-snorkel-1'); playSfx('snorkelSpurt'); } },
      { at: 2600, run: () => { this.head.setTexture('hottub-snorkel-2'); playSfx('splash', { volume: 0.5 }); } },
      { at: 2800, run: () => { this.head.setVisible(false); playSfx('bubbles', { volume: 0.7 }); } },
      { at: 3300, run: () => { bub.remove(); this.water.setVisible(false); cover(2); } },
      { at: 3350, run: () => { cover(3); playSfx('coverThump', { volume: 0.6 }); } },
      { at: 3700, run: () => { cover(0); playSfx('coverThump'); this.busy = false; } },
    ];
    for (const st of steps) this.timers.push(s.time.delayedCall(st.at, st.run));
  }
}
