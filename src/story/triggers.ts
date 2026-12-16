import type Phaser from 'phaser';
import type { DialogBox } from '../ui/DialogBox';
import { runCutscene, cutsceneState, Step, CutsceneHandle } from './cutscene';
import { makeSceneHost } from './sceneHost';
import { quest, Requires, meets, triggersEnabled } from './quest';

export interface Trigger {
  id: string;
  /** 'overworld' or an interior id (e.g. 'house', 'garage'). */
  where: string;
  /** Tile rect (inclusive-exclusive); omit to fire on entering the scene/room. */
  rect?: { x: number; y: number; w: number; h: number };
  /** Flags that must match. */
  requires?: Requires;
  /** Run only once (default true): sets flag `done.<id>`; reset with quest.reset(). */
  once?: boolean;
  steps: (() => Step[]) | Step[];
}

const triggers: Trigger[] = [];
export function addTrigger(t: Trigger) { triggers.push(t); }
export function clearTriggers() { triggers.length = 0; }

export function triggerReady(t: Trigger, where: string, tx?: number, ty?: number): boolean {
  if (!triggersEnabled() || t.where !== where) return false;
  if ((t.once ?? true) && quest.has(`done.${t.id}`)) return false;
  if (!meets(t.requires)) return false;
  if (t.rect) {
    if (tx === undefined || ty === undefined) return false;
    if (tx < t.rect.x || tx >= t.rect.x + t.rect.w || ty < t.rect.y || ty >= t.rect.y + t.rect.h) return false;
  } else if (tx !== undefined) return false; // enter-only triggers fire from enter(), not per-tile ticks
  return true;
}

/** Pick the first ready trigger (and not while another cutscene runs). */
export function findTrigger(where: string, tx?: number, ty?: number): Trigger | undefined {
  if (cutsceneState.locked) return undefined;
  return triggers.find(t => triggerReady(t, where, tx, ty));
}

/** Call from a scene: on create/wake with no tile (enter triggers), and from update with Pam's tile (tile triggers).
 *  The cutscene is aborted automatically if the scene shuts down or sleeps. */
export function fireTriggers(scene: Phaser.Scene, dialog: DialogBox, where: string, tx?: number, ty?: number): CutsceneHandle | undefined {
  const t = findTrigger(where, tx, ty);
  if (!t) return undefined;
  if (t.once ?? true) quest.set(`done.${t.id}`, true);
  const h = runCutscene(makeSceneHost(scene, dialog), typeof t.steps === 'function' ? t.steps() : t.steps);
  const stop = () => h.abort();
  scene.events.once('shutdown', stop); scene.events.once('sleep', stop);
  h.done.catch(e => console.error('cutscene failed', t.id, e)).finally(() => { scene.events.off('shutdown', stop); scene.events.off('sleep', stop); });
  return h;
}
