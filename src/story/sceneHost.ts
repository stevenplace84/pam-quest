import type Phaser from 'phaser';
import { playSfx } from '../audio/sfx';
import type { DialogBox } from '../ui/DialogBox';
import { Actor, CutsceneHost } from './cutscene';

/** Things hidden by clearOutdoor(true). The overworld registers Murray, Joe/Ashley and the enemy manager. */
export interface Hideable { hide(): void; show(): void }
const outdoor = new Set<Hideable>();
export function registerOutdoorEntity(h: Hideable) { outdoor.add(h); }
export function unregisterOutdoorEntity(h: Hideable) { outdoor.delete(h); }
export const outdoorState = { cleared: false };

/** Host backed by a Phaser scene + its DialogBox (the scene's update loop closes the dialog on E/spoon). */
export function makeSceneHost(scene: Phaser.Scene, dialog: DialogBox): CutsceneHost {
  return {
    say: text => new Promise<void>(res => {
      dialog.open(text);
      const ev = scene.time.addEvent({ delay: 50, loop: true, callback: () => { if (!dialog.isOpen) { ev.remove(); res(); } } });
    }),
    wait: ms => new Promise<void>(res => { scene.time.delayedCall(ms, () => res()); }),
    moveTo: (a: Actor, x, y, speed) => new Promise<void>(res => {
      const d = Math.hypot(x - a.x, y - a.y);
      if (d < 0.5) { res(); return; }
      scene.tweens.add({ targets: a, x, y, duration: (d / speed) * 1000, onComplete: () => res() });
    }),
    sfx: n => playSfx(n),
    clearOutdoor: on => {
      outdoorState.cleared = on;
      outdoor.forEach(h => (on ? h.hide() : h.show()));
    },
  };
}
