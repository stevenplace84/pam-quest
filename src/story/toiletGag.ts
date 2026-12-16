/** Side quest part 1: flush the same toilet 3 times in a row and Joe comes to fix it... and gets sucked in.
 *  Flag 'joe.flushed' (once per playthrough; repeatable when the openWorld flag is on). Hooks into bathSetup's toilets
 *  through Appliance `onHold` (see `toiletOnHold`). The fight itself is `startSepticFight` (stub for the later side-view scene). */
import type Phaser from 'phaser';
import { runCutscene, Step } from './cutscene';
import { makeSceneHost } from './sceneHost';
import { quest, } from './quest';
import { playSfx } from '../audio/sfx';
import { makeJoeTextures } from '../art/joe';

const WINDOW_MS = 20000;
let last = { id: '', n: 0, t: 0 };
/** Call on room entry (leaving the room resets the streak). */
export function resetToiletGag() { last = { id: '', n: 0, t: 0 }; }

export interface ToiletGagSpot {
  id: string;
  /** Centre of the bowl (world px) where Joe is sucked in. */
  bowl: { x: number; y: number };
  /** Where Joe stands to inspect it, the bathroom door he enters from, and an optional corner to walk via. */
  stand: { x: number; y: number };
  door: { x: number; y: number };
  via?: { x: number; y: number };
}

/** Stub for the later Joe-only side-view fight vs the septic tank boss. */
export function startSepticFight(scene: Phaser.Scene, dialog?: { open(t: string): void }) {
  console.log('[toiletGag] TODO: start septic tank side-view fight');
  dialog?.open('TODO fight:\nJoe vs the septic tank!');
  void scene;
}

/** Returns true when flush #3 took over (the appliance then waits for `finish`). */
export function toiletOnHold(scene: Phaser.Scene, api: { dialog: any }, spot: ToiletGagSpot, finish: () => void): boolean {
  const now = Date.now();
  const same = last.id === spot.id && now - last.t < WINDOW_MS;
  last = { id: spot.id, n: same ? last.n + 1 : 1, t: now };
  if (last.n < 3) return false;
  last.n = 0;
  if (quest.has('joe.flushed') && !quest.has('openWorld')) return false;

  if (!scene.textures.exists('joe-down-0')) makeJoeTextures(scene);
  const joe = scene.add.image(spot.door.x, spot.door.y, 'joe-side-0').setOrigin(0.5, 1).setDepth(9);
  const npc = (scene as any).joe; // the wandering Joe of this room steps out of the way
  npc?.sprite?.setVisible(false); if (npc) npc.paused = true;
  let walking = false, f = 0;
  const walkTimer = scene.time.addEvent({ delay: 120, loop: true, callback: () => { if (walking) { f++; joe.setTexture(`joe-side-${f % 4}`); } } });
  const cleanup = () => { walkTimer.remove(); joe.destroy(); };
  scene.events.once('shutdown', cleanup);
  const walk = (x: number, y: number): Step => ({ run: () => new Promise<void>(res => {
    walking = true; joe.setFlipX(x < joe.x);
    if (Math.abs(y - joe.y) > Math.abs(x - joe.x)) joe.setTexture(y < joe.y ? 'joe-up-0' : 'joe-down-0');
    scene.tweens.add({ targets: joe, x, y, duration: Math.hypot(x - joe.x, y - joe.y) / 55 * 1000, onComplete: () => { walking = false; res(); } });
  }) });

  const steps: Step[] = [
    { say: "The toilet's not working...\nHey Joe! Come fix this!" },
    { wait: 400 }, { sfx: 'door' },
    ...(spot.via ? [walk(spot.via.x, spot.via.y)] : []),
    walk(spot.stand.x, spot.stand.y),
    { run: () => { walking = false; joe.setTexture('joe-down-0').setFlipX(false); } },
    { wait: 300 },
    { say: 'Hmm, let me take\na look...' },
    // lean over the bowl
    { run: () => new Promise<void>(res => scene.tweens.add({ targets: joe, x: spot.bowl.x, y: spot.bowl.y + 5, angle: spot.bowl.x < spot.stand.x ? -25 : 25, duration: 500, onComplete: () => res() })) },
    { wait: 300 }, { sfx: 'toiletSuck' },
    // whirlpool: spin, shrink and swirl down the bowl
    { run: () => new Promise<void>(res => {
      const t0 = scene.time.now, d = 1400, sx = joe.x, sy = joe.y;
      const ev = scene.time.addEvent({ delay: 16, loop: true, callback: () => {
        const p = Math.min(1, (scene.time.now - t0) / d), a = p * Math.PI * 6, r = (1 - p) * 4;
        joe.x = sx + (spot.bowl.x - sx) * p + Math.cos(a) * r; joe.y = sy + (spot.bowl.y - sy) * p + Math.sin(a) * r * 0.6;
        joe.setAngle(p * 1080).setScale(1 - p * 0.97).setAlpha(1 - p * p);
        if (p >= 1) { ev.remove(); joe.setVisible(false); res(); }
      } });
    }) },
    { wait: 600 },
    { say: 'JOE?!' },
    { flag: 'joe.flushed' },
    { run: () => startSepticFight(scene, api.dialog) },
    { wait: 100 },
  ];
  const host = makeSceneHost(scene, api.dialog);
  runCutscene(host, steps).done.catch(e => console.error('[toiletGag]', e)).finally(() => {
    // dialog 'TODO fight' is still open: wait for it, then release the appliance lock
    const ev = scene.time.addEvent({ delay: 100, loop: true, callback: () => { if (!api.dialog.isOpen) { ev.remove(); cleanup(); finish(); } } });
  });
  return true;
}
