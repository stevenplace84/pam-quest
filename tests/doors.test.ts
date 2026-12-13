import { describe, it, expect } from 'vitest';
import { DOORS, doorAt } from '../src/map/doors';
import { INTERIORS, INTERIOR_LEGEND } from '../src/map/interiors';
import { isSolidTile } from '../src/map/overworld';

// Static door/connector validation (no browser). Interior walkability = floor/exit char, not in a solid
// block, not a plant. Pam's collision box is smaller than a tile, so tile-level BFS is the rule.
type Pt = { x: number; y: number };
const key = (p: Pt) => `${p.x},${p.y}`;

function walkable(it: (typeof INTERIORS)[string], x: number, y: number): boolean {
  const c = it.rows[y]?.[x];
  if (c === undefined || INTERIOR_LEGEND[c]?.solid !== false) return false;
  if (it.blocks?.some(b => b.solid !== false && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)) return false;
  if (it.plants?.some(p => p.x === x && p.y === y)) return false;
  return true;
}

/** Tiles reachable from `from`; 'E' tiles are reached but not walked through (they leave the room). */
function reach(it: (typeof INTERIORS)[string], from: Pt): Set<string> {
  const seen = new Set([key(from)]);
  const q = [from];
  while (q.length) {
    const p = q.shift()!;
    if (it.rows[p.y][p.x] === 'E') continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = { x: p.x + dx, y: p.y + dy };
      if (!seen.has(key(n)) && walkable(it, n.x, n.y)) { seen.add(key(n)); q.push(n); }
    }
  }
  return seen;
}

const exitTiles = (it: (typeof INTERIORS)[string]) => {
  const out: Pt[] = [];
  it.rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'E') out.push({ x, y }); }));
  return out;
};
/** Door id an exit tile returns to (entry-door fallback when the room has no exitAt). */
const exitDoor = (it: (typeof INTERIORS)[string], t: Pt, entry: string) => it.exitAt?.(t.x, t.y) ?? entry;

describe.each(DOORS.map(d => [d.id, d] as const))('door %s', (_id, d) => {
  const it = INTERIORS[d.to];
  it_('destination interior exists', () => expect(it, `no interior "${d.to}"`).toBeDefined());
  it_('door tiles are walkable outside', () => {
    for (let y = d.y; y < d.y + d.h; y++) for (let x = d.x; x < d.x + d.w; x++) expect(isSolidTile(x, y), `door tile ${x},${y}`).toBe(false);
  });
  it_('exit tile is walkable, outside the door, and adjacent to it', () => {
    expect(isSolidTile(d.exit.x, d.exit.y)).toBe(false);
    expect(doorAt(d.exit.x, d.exit.y), 'exit tile is itself a door (re-entry loop)').toBeUndefined();
    const adj = Math.min(...Array.from({ length: d.w * d.h }, (_, i) => {
      const dx = d.x + (i % d.w), dy = d.y + Math.floor(i / d.w);
      return Math.abs(dx - d.exit.x) + Math.abs(dy - d.exit.y);
    }));
    expect(adj, 'exit tile not next to the door').toBeLessThanOrEqual(1);
  });
  it_('arrival tile is open floor (not wall, block, plant or exit)', () => {
    const s = d.spawn ?? it.spawn;
    expect(walkable(it, s.x, s.y) && it.rows[s.y][s.x] !== 'E', `spawn ${s.x},${s.y} = "${it.rows[s.y]?.[s.x]}"`).toBe(true);
  });
  it_('a return exit tile for this door exists and is reachable from arrival', () => {
    const s = d.spawn ?? it.spawn;
    const seen = reach(it, s);
    const back = exitTiles(it).filter(t => exitDoor(it, t, d.id) === d.id);
    expect(back.length, 'no E tile returns to this door').toBeGreaterThan(0);
    expect(back.some(t => seen.has(key(t))), 'no return exit reachable from arrival tile').toBe(true);
  });
});

describe.each(Object.entries(INTERIORS))('interior %s', (id, it) => {
  const doors = DOORS.filter(d => d.to === id);
  it_('has rows matching its screen size', () => {
    expect(it.rows.length).toBe(it.screensY * 11);
    it.rows.forEach(r => expect(r.length).toBe(it.screensX * 16));
  });
  it_('is entered by at least one door', () => expect(doors.length).toBeGreaterThan(0));
  it_('every exit tile maps to a real door of this interior', () => {
    for (const t of exitTiles(it)) {
      const dd = it.exitAt?.(t.x, t.y);
      if (dd) expect(doors.some(d => d.id === dd), `E ${t.x},${t.y} -> "${dd}"`).toBe(true);
    }
  });
  it_('all arrival tiles and exit tiles are mutually reachable (incl. across screen flips)', () => {
    const starts = [...new Set(doors.map(d => key(d.spawn ?? it.spawn)))].map(s => { const [x, y] = s.split(',').map(Number); return { x, y }; });
    const base = reach(it, starts[0]);
    for (const s of starts) expect(base.has(key(s)), `arrival ${key(s)} cut off from ${key(starts[0])}`).toBe(true);
    for (const t of exitTiles(it)) expect(base.has(key(t)), `exit ${key(t)} unreachable`).toBe(true);
  });
});

function it_(name: string, fn: () => void) { it(name, fn); }
