// Overworld doors: walking onto any tile of the rectangle (x,y,w,h, in overworld tiles) enters the
// interior `to` (see map/interiors.ts). The interior's 'E' exit tiles bring Pam back to `exit`
// (an overworld tile just outside this door). Door tiles must be walkable in the overworld map.
// Not yet enterable: she-shed by the hot tub (Steve: not for now), dungeon shed, gray shed, house
// (those need a walkable door tile in the map source first).
import { HOUSE_DOORS } from './house';

export interface Door {
  id: string;
  to: string;
  x: number; y: number; w: number; h: number;
  exit: { x: number; y: number };
  spawn?: { x: number; y: number }; // interior tile to appear on (default: interior spawn)
}

export const DOORS: Door[] = [
  // Garage rolling door: the dark opening row on the patio side.
  { id: 'garage', to: 'garage', x: 20, y: 13, w: 6, h: 1, exit: { x: 22, y: 14 } },
  // Test door on the stone patio.
  ...HOUSE_DOORS, // house doors (map/house.ts)
  { id: 'test', to: 'test-room', x: 19, y: 18, w: 1, h: 1, exit: { x: 19, y: 19 } },
];

export function doorAt(tx: number, ty: number): Door | undefined {
  return DOORS.find(d => tx >= d.x && tx < d.x + d.w && ty >= d.y && ty < d.y + d.h);
}
