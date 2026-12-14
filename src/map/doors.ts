// Overworld doors: walking onto any tile of the rectangle (x,y,w,h, in overworld tiles) enters the
// interior `to` (see map/interiors.ts). The interior's 'E' exit tiles bring Pam back to `exit`
// (an overworld tile just outside this door). Door tiles must be walkable in the overworld map.
// Door tiles are walkable even if the map char is solid (see isSolidTile), so the painted art is unchanged.
// She-shed by the hot tub is entered from the west (lawn). House: see map/house.ts.
import { HOUSE_DOORS } from './house';

export interface Door {
  id: string;
  to: string;
  x: number; y: number; w: number; h: number;
  exit: { x: number; y: number };
  spawn?: { x: number; y: number }; // interior tile to appear on (default: interior spawn)
}

export const DOORS: Door[] = [
  // Garage: the glass rolling doors stay solid; entrances are the two white side doors.
  { id: 'garage-left', to: 'garage', x: 18, y: 13, w: 1, h: 1, exit: { x: 18, y: 14 }, spawn: { x: 4, y: 9 } },
  { id: 'garage-right', to: 'garage', x: 28, y: 13, w: 1, h: 1, exit: { x: 28, y: 14 }, spawn: { x: 27, y: 9 } },
  // Sage-green dungeon shed (white X doors), entered from the south.
  { id: 'shed-dungeon', to: 'shed-dungeon', x: 10, y: 14, w: 3, h: 1, exit: { x: 11, y: 15 } },
  // Joe's gray shed: painted white door is on the south face (tile 5), entered walking north.
  { id: 'shed-gray', to: 'shed-gray', x: 5, y: 16, w: 1, h: 1, exit: { x: 5, y: 17 } },
  // She-shed (small green shed by the hot tub, tiles x21-25 y29-31): doorway on the west end, entered walking east.
  { id: 'she-shed', to: 'she-shed', x: 21, y: 30, w: 1, h: 2, exit: { x: 20, y: 30 } },
  ...HOUSE_DOORS, // house doors (map/house.ts)
];

export function doorAt(tx: number, ty: number): Door | undefined {
  return DOORS.find(d => tx >= d.x && tx < d.x + d.w && ty >= d.y && ty < d.y + d.h);
}
