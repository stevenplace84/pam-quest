import type { Facing } from './Player';

/** Something Pam can examine or talk to with the Interact key (E / pad Y). Register it with Interactables. */
export interface Interactable {
  /** World-pixel center to measure reach from. */
  center(): { x: number; y: number };
  /** Max distance from Pam's feet, default 22. */
  reach?: number;
  /** Higher wins over nearer (story steps beat the normal appliance at the same spot). Default 0. */
  priority?: number;
  /** When it returns false the spot is skipped (lets a story step override a normal appliance). */
  enabled?(): boolean;
  /** Called when Pam presses interact while facing it. */
  onInteract(): void;
}

const DIRS: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** Registry of interactables; find() returns the nearest one Pam is facing. */
export class Interactables {
  private list: Interactable[] = [];
  add(i: Interactable) { this.list.push(i); return i; }
  find(feet: { x: number; y: number }, facing: Facing): Interactable | undefined {
    const [fx, fy] = DIRS[facing];
    let best: Interactable | undefined, bd = Infinity, bp = -Infinity;
    for (const i of this.list) {
      const c = i.center(), dx = c.x - feet.x, dy = c.y - feet.y, d = Math.hypot(dx, dy);
      if (i.enabled && !i.enabled()) continue;
      if (d > (i.reach ?? 22) || fx * dx + fy * dy <= 0) continue;
      const p = i.priority ?? 0;
      if (p > bp || (p === bp && d < bd)) { bp = p; bd = d; best = i; }
    }
    return best;
  }
}
