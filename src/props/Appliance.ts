import Phaser from 'phaser';

/** True while any appliance animation runs; scenes skip Pam's input/movement (InteriorScene.update). */
export const applianceState = { busy: false };

export interface ApplianceOpts {
  /** World px of the sprite's top-left; frames are drawn on a w x h canvas over the painted art. */
  x: number; y: number; w: number; h: number;
  /** Key prefix for the canvas textures (removed/recreated on each setup, so re-entering the room is safe). */
  key: string;
  /** Draws frame i (0..frames-1) onto the cleared canvas context. */
  draw(c: CanvasRenderingContext2D, i: number): void;
  frames: number;
  /** ms per frame while opening/closing. */
  frameMs?: number;
  /** World-px point Pam must face and be within `reach` of. */
  center: { x: number; y: number }; reach?: number;
  /** Rotating dialog lines (<=28 chars x 3 lines). */
  lines: string[];
  /** Sfx at open start, at fully open, and at close end. */
  sfxOpen?: () => void; sfxHold?: () => void; sfxClose?: () => void;
  /** Story hook at fully open: return true to run a custom scene instead of the dialog line; call finish() when done to close. */
  onHold?: (finish: () => void) => boolean;
  depth?: number;
}

/**
 * Reusable E-interact appliance: plays frames 0..n-1 on a sprite over the painted art, shows a dialog line,
 * waits for it to close, plays the frames backwards, locks Pam via applianceState.busy, cleans up on shutdown.
 * Use inside an Interior.setup hook: `addAppliance(scene, api, opts)`.
 */
export function addAppliance(scene: Phaser.Scene, api: { interactables: { add(i: any): any }; dialog: any }, o: ApplianceOpts) {
  applianceState.busy = false; // fresh room entry: never inherit a stuck lock
  const keys: string[] = [];
  for (let i = 0; i < o.frames; i++) {
    const k = `${o.key}-${i}`;
    if (scene.textures.exists(k)) scene.textures.remove(k); // re-entry: createCanvas returns null if the key exists
    const tex = scene.textures.createCanvas(k, o.w, o.h);
    if (!tex) continue;
    o.draw(tex.getContext(), i); tex.refresh(); keys.push(k);
  }
  const sprite = scene.add.image(o.x, o.y, keys[0]).setOrigin(0).setDepth(o.depth ?? 6).setVisible(false);
  let n = 0;
  const ms = o.frameMs ?? 90;
  scene.events.once('shutdown', () => { applianceState.busy = false; });

  const step = (i: number, dir: 1 | -1, done: () => void) => {
    sprite.setTexture(keys[i]);
    const next = i + dir;
    if (next < 0 || next >= keys.length) { scene.time.delayedCall(ms, done); return; }
    scene.time.delayedCall(ms, () => step(next, dir, done));
  };
  const run = () => {
    applianceState.busy = true; sprite.setVisible(true); o.sfxOpen?.();
    step(0, 1, () => {
      o.sfxHold?.();
      const closeUp = () => step(keys.length - 1, -1, () => { sprite.setVisible(false); o.sfxClose?.(); applianceState.busy = false; });
      if (o.onHold?.(closeUp)) return;
      api.dialog.open(o.lines[n++ % o.lines.length]);
      const t0 = scene.time.now;
      const wait = scene.time.addEvent({ delay: 100, loop: true, callback: () => {
        if (api.dialog.isOpen || scene.time.now - t0 < 900) return;
        wait.remove();
        step(keys.length - 1, -1, () => { sprite.setVisible(false); o.sfxClose?.(); applianceState.busy = false; });
      } });
    });
  };
  api.interactables.add({ center: () => o.center, reach: o.reach ?? 26, onInteract: () => { if (!applianceState.busy) run(); } });
  return sprite;
}
