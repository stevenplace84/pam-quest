import { Interior } from './interiors';

/** A toggleable wall in an interior (e.g. the garage door). Tiles start as `char` (solid); open() makes
 *  them floor, close() restores them. Nothing opens the garage door yet. Call from the scene's tick/redraw. */
export class Barrier {
  isOpen = false;
  constructor(private def: Interior, private id: string, private onChange?: () => void) {}
  private spec() { return this.def.barriers!.find(b => b.id === this.id)!; }
  private set(c: string) {
    for (const t of this.spec().tiles) {
      const r = this.def.rows[t.y];
      this.def.rows[t.y] = r.slice(0, t.x) + c + r.slice(t.x + 1);
    }
    this.onChange?.();
  }
  open() { this.isOpen = true; this.set('.'); }
  close() { this.isOpen = false; this.set(this.spec().char); }
}
