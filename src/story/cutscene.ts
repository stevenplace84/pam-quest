/** Cutscene runner: locks Pam's input, runs a list of steps, and ALWAYS releases the lock (done, error or abort).
 *  Pure logic (no Phaser import): a scene supplies a CutsceneHost (see sceneHost.ts); tests supply a fake one. */
import { quest, FlagValue } from './quest';

export type Dir = 'up' | 'down' | 'left' | 'right';
/** Anything with a position the host can move/animate (Joe, Murray, a squirrel sprite...). */
export interface Actor { x: number; y: number; face?(dir: Dir): void; play?(anim: string): void }

export interface CutsceneHost {
  /** Open a dialog box and resolve when the player closes it. */
  say(text: string, top?: boolean): Promise<void>;
  wait(ms: number): Promise<void>;
  /** Move the actor to pixel x,y at `speed` px/s. */
  moveTo(actor: Actor, x: number, y: number, speed: number): Promise<void>;
  sfx(name: string): void;
  /** Hide (on=true) or restore (on=false) enemies, Murray, Joe and Ashley outdoors. */
  clearOutdoor(on: boolean): void;
}

export type Step =
  | { say: string | string[]; top?: boolean }
  | { wait: number }
  | { move: Actor; to: { x?: number; y?: number; tx?: number; ty?: number }; speed?: number }
  | { face: Actor; dir: Dir }
  | { anim: Actor; key: string }
  | { sfx: string }
  | { flag: string; value?: FlagValue }
  | { clearOutdoor: boolean; keep?: boolean } // keep: don't auto-restore when the cutscene ends
  | { run: () => void | Promise<void> };      // escape hatch for custom steps

/** True while a cutscene owns the input. Scenes skip Pam's input/movement when set (after the dialog block). */
export const cutsceneState = { locked: false, running: 0 };

const TILE_PX = 16;

export interface CutsceneHandle { done: Promise<void>; abort(): void }

export function runCutscene(host: CutsceneHost, steps: Step[]): CutsceneHandle {
  let aborted = false;
  let wake: () => void = () => {};
  const abortSignal = new Promise<void>(r => { wake = r; });
  const race = <T>(p: Promise<T>) => Promise.race([p, abortSignal]);
  let cleared = false;

  cutsceneState.running++;
  cutsceneState.locked = true;

  const done = (async () => {
    try {
      for (const s of steps) {
        if (aborted) break;
        if ('say' in s) for (const line of Array.isArray(s.say) ? s.say : [s.say]) { if (aborted) break; await race(host.say(line, s.top)); }
        else if ('wait' in s) await race(host.wait(s.wait));
        else if ('move' in s) {
          const t = s.to;
          await race(host.moveTo(s.move, t.tx !== undefined ? t.tx * TILE_PX : t.x ?? s.move.x, t.ty !== undefined ? t.ty * TILE_PX : t.y ?? s.move.y, s.speed ?? 60));
        }
        else if ('face' in s) s.face.face?.(s.dir);
        else if ('anim' in s) s.anim.play?.(s.key);
        else if ('sfx' in s) host.sfx(s.sfx);
        else if ('flag' in s) quest.set(s.flag, s.value ?? true);
        else if ('clearOutdoor' in s) { host.clearOutdoor(s.clearOutdoor); cleared = s.clearOutdoor && !s.keep; }
        else if ('run' in s) await race(Promise.resolve(s.run()));
      }
    } finally {
      if (cleared) { try { host.clearOutdoor(false); } catch { /* keep releasing */ } }
      cutsceneState.running = Math.max(0, cutsceneState.running - 1);
      if (cutsceneState.running === 0) cutsceneState.locked = false;
    }
  })();

  return { done, abort() { aborted = true; wake(); } };
}

/** Fresh scene start: never inherit a stuck lock (same idea as applianceState.busy in addAppliance). */
export function resetCutsceneState() { cutsceneState.locked = false; cutsceneState.running = 0; }
