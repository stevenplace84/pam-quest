import { setupGuestDoll } from '../art/guestDoll';
import { setupRoomProps } from '../props/RoomProps';
import { paintGuestBed, GUEST_BED_BLOCKS } from '../art/guestBed';
import { SCREEN_COLS as SC, SCREEN_ROWS as SR } from '../config';
import type { Interior } from './interiors';
import type { Block } from './blocks';
import { paintKitchen } from '../art/kitchen';
import type { Door } from './doors';
import { setupFridge } from '../art/fridgeSetup';
import { setupPantry } from '../art/pantrySetup';
import { setupKitchenGags } from '../art/kitchenGags';
import { setupSink } from '../art/sinkSetup';
import { setupStove } from '../art/stoveSetup';
import { setupCookies } from '../story/cookies';
import { setupErteArena } from '../story/erteArena';
import { LIVING_TOP_BLOCKS, setupLivingTop } from '../art/livingTop';
import { LIVING_BOTTOM_BLOCKS, decorateLivingBottom } from '../art/livingBottom';
import { paintWallClock, type ClockStyle } from '../art/wallClocks';
import { ANTIQUE_CLOCKS, ANTIQUE_BLOCKS, setupAntiqueClocks } from '../art/antiqueClocks';
import { LAUNDRY_BLOCKS, LAUNDRY_RUG, paintLaundry, setupLaundry } from '../art/laundry';
import { MASTER_BLOCKS, paintMasterBed } from '../art/masterBed';
import { MASTER_BATH_BLOCKS, paintMasterBath } from '../art/masterBath';
import { setupBaths } from '../art/bathSetup';
import { GUEST_BATH_BLOCKS, paintGuestBath } from '../art/guestBath';
import { OFFICE_BLOCKS, paintOffice } from '../art/office';
import { setupOffice } from '../art/officeSetup';
import { paintHallway, setupHallCloset, SUITCASE_BLOCKS } from '../art/hallway';
import { playSfx } from '../audio/sfx';
import { DINING_BLOCKS, DINING_CLOCK_LINES, CLOCK_TILE, paintDining, setupDiningClocks } from '../art/dining';

// Pam's house interior (skeleton, generic rooms; Steve's layout). Screens 16x11 on a 3x4 grid:
//   row0:  [black]     dining       living (top)
//   row1:  laundry     kitchen      living (bottom)     (living = one room across (2,0)+(2,1))
//   row2:  baths       hallway      office
//   row3:  master bed  hallway      guest bed
// Laundry + hallway are skinny (walls/black elsewhere). Kitchen<->dining<->living are open (no wall).
// (0,2) is split: master bath (left, reached from the master bedroom's north wall) + guest bath (right).
// Exits: laundry top/bottom, master bedroom west wall. They return Pam to the DOORS entries below.

const ERTE_LOCAL = { x: 12, y: 0 };
const W = 3 * SC, H = 4 * SR;
const grid: string[][] = Array.from({ length: H }, () => Array(W).fill('#'));
const room: string[][] = Array.from({ length: H }, () => Array(W).fill(''));

/** Fill local tile rect (x0,y0)-(x1,y1) of screen (sx,sy) with `ch`, tagging floor with a room id. */
function S(sx: number, sy: number, x0: number, y0: number, x1: number, y1: number, id: string, ch = '.') {
  for (let y = sy * SR + y0; y <= sy * SR + y1; y++)
    for (let x = sx * SC + x0; x <= sx * SC + x1; x++) { grid[y][x] = ch; if (ch === '.' || ch === 'E') room[y][x] = id; }
}

S(0, 0, 0, 0, 15, 10, '', '0');           // unused corner screen: blacked out
S(0, 1, 0, 0, 4, 10, '', '0');            // laundry is skinny: black out its left side
// Laundry floor is x5-10, y5-13 (spans the top screen + the first rows of the kitchen screen) so its SE corner lines up with the kitchen's NW opening.
const G = (x0: number, y0: number, x1: number, y1: number, id: string, ch = '.') => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { grid[y][x] = ch; room[y][x] = id; } };
G(5, 5, 10, 13, 'laundry');
S(0, 1, 11, 1, 15, 2, 'laundry');         // straight tile path EAST from the laundry (global y12-13) into the kitchen's west wall, north end
G(7, 4, 8, 4, 'laundry', 'E');            G(7, 14, 8, 14, 'laundry', 'E'); // north / south exits
S(1, 1, 0, 0, 15, 9, 'kitchen');          S(1, 1, 11, 10, 13, 10, 'kitchen');     // + way south into hallway
S(1, 0, 1, 1, 15, 10, 'dining');
for (let y = 0; y <= 9; y++) if (y < 8) grid[SR + y][2 * SC - 1] = '#'; // kitchen east wall; living entrance = rows 8-9 (bottom)
S(2, 0, 0, 1, 14, 10, 'living');          S(2, 1, 0, 0, 14, 9, 'living');
S(2, 1, 10, 7, 12, 7, 'foyer');           S(2, 1, 10, 8, 14, 9, 'foyer');
for (const [x, y] of [[9, 7], [9, 8], [9, 9], [13, 7], [14, 7]]) { grid[SR + y][2 * SC + x] = '#'; room[SR + y][2 * SC + x] = ''; } // foyer partition walls
            S(2, 1, 15, 8, 15, 9, 'foyer', 'E'); // foyer: tile floor + front door in the east wall
S(1, 2, 10, 0, 13, 10, 'hall');          // hall column (x10-13) sits directly under the kitchen's south opening (x11-13)
S(1, 3, 10, 0, 13, 9, 'hall');
S(1, 2, 0, 4, 9, 5, 'hall');              S(1, 2, 14, 4, 15, 5, 'hall');        // to baths / office
S(1, 3, 0, 3, 9, 4, 'hall');              S(1, 3, 14, 6, 15, 7, 'hall');        // to master bed / guest bed
S(2, 2, 0, 1, 14, 9, 'office');           S(2, 2, 0, 4, 0, 5, 'hall');
S(2, 3, 1, 1, 14, 9, 'guest-bed');        S(2, 3, 0, 6, 0, 7, 'hall');
S(0, 3, 1, 1, 14, 9, 'master-bed');       S(0, 3, 15, 3, 15, 4, 'hall');
S(0, 3, 0, 4, 0, 5, 'master-bed', 'E');   // west door to outside
S(0, 3, 2, 0, 3, 0, 'master-bed');        // north-wall door (left side) up to the master bath
S(0, 2, 1, 1, 6, 10, 'master-bath');
S(0, 2, 9, 1, 14, 9, 'guest-bath');       S(0, 2, 15, 4, 15, 5, 'hall');

// Kitchen furniture (screen (1,1): origin KX,KY). Placeholder blocks; real art comes later.
const KX = SC, KY = SR;
const kb = (x: number, y: number, w: number, h: number, color: string, label?: string): Block => ({ x: KX + x, y: KY + y, w, h, color, label, painted: true });
const GR = '#a58a63';
const KITCHEN_BLOCKS: Block[] = [
  // West wall run, south to north: microwave (SW corner), sink, dishwasher, coffee (one block extended north).
  kb(0, 9, 1, 1, '#9aa0a8', 'MICRO'), kb(0, 6, 1, 3, GR, 'SINK'), kb(0, 5, 1, 1, '#b9bcc2', 'DISH+COFFEE'), kb(0, 4, 1, 1, GR, 'COUNTER'),
  // South wall, left to right: counter, stove, a little counter, pantry (abuts the hall opening x11-13). Living entrance (east, rows 8-9) stays open.
  kb(1, 9, 4, 1, GR), kb(5, 9, 3, 1, '#9aa0a8', 'STOVE'), kb(8, 9, 1, 1, GR), kb(9, 9, 2, 1, '#5a3b26', 'PANTRY'),
  kb(13, 0, 2, 2, '#c9ced4', 'FRIDGE'),                              // doors open south: row 2 stays clear
  kb(8, 0, 4, 2, GR, 'ISLAND'),                                      // wide island along the north, ends at the fridge; Erté on top
  kb(ERTE_LOCAL.x, ERTE_LOCAL.y, 1, 2, '#8c7a9e', 'ERTE'),
];
export const ERTE_SPOT = { tx: KX + ERTE_LOCAL.x, ty: KY + ERTE_LOCAL.y, facing: 'west' as const };

const ROOMS: Record<string, { name: string; color: string; spawn: [number, number, number] }> = {
  'laundry':     { name: 'LAUNDRY',      color: '#7d8fa8', spawn: [0, 1, 0] },
  'kitchen':     { name: 'KITCHEN',      color: '#b08a4a', spawn: [1, 1, 0] },
  'dining':      { name: 'DINING ROOM',  color: '#8a5a52', spawn: [1, 0, 0] },
  'living':      { name: 'LIVING ROOM',  color: '#6f8a5a', spawn: [2, 0, 0] },
  'foyer':       { name: 'FOYER',       color: '#c9c4b6', spawn: [2, 1, 0] },
  'hall':        { name: 'HALLWAY',      color: '#8f8576', spawn: [1, 2, 0] },
  'office':      { name: 'OFFICE',       color: '#6a6f9a', spawn: [2, 2, 0] },
  'guest-bed':   { name: 'GUEST BEDROOM', color: '#a0708f', spawn: [2, 3, 0] },
  'guest-bath':  { name: 'GUEST BATH',   color: '#6fa4a0', spawn: [0, 2, 0] },
  'master-bed':  { name: 'MASTER BEDROOM', color: '#9a6a3a', spawn: [0, 3, 0] },
  'master-bath': { name: 'MASTER BATH',  color: '#5f8fb8', spawn: [0, 2, 0] },
};
// Debug spawn tile (global) per room for ?room=house-<id>
const SPAWN_TILES: Record<string, [number, number]> = {
  laundry: [8, 9], kitchen: [24, 16], dining: [24, 5], living: [40, 10], foyer: [45, 19], hall: [28, 26],
  office: [40, 28], 'guest-bed': [40, 38], 'guest-bath': [11, 28], 'master-bed': [8, 38], 'master-bath': [3, 26],
};

// Wall clocks (global wall tiles) + what Pam says. Hallway and dining/living clocks live elsewhere.
const WALL_CLOCKS: { tx: number; ty: number; style: ClockStyle; lines: string[] }[] = [
  { tx: 31, ty: 14, style: 'round',  lines: ['The kitchen clock says\nsnack time. Again.', 'Tick, tick. Dinner is\nstill 3 hours away.'] },
  { tx: 10, ty: 4, style: 'wood',   lines: ['The laundry clock is\nfive minutes fast, so\nthe socks never match.', 'Tick. Tock. The dryer\nis done. It has been\ndone for a while.'] },
  { tx: 40, ty: 22, style: 'modern', lines: ['A very serious clock.\nIt has never seen fun.', 'Office clock: 4:59.\nIt is always 4:59.'] },
  { tx: 40, ty: 33, style: 'wood',   lines: ['The guest room clock\nticks softly. Sleep\ntight, guests.', 'Tick. Tock. Checkout\nis at noon. Just kidding.'] },
  { tx: 8,  ty: 33, style: 'round',  lines: ['The bedroom clock says\nit is nap o\'clock.', 'Tick, tock. Joe set it\nthree minutes fast.'] },
  { tx: 47, ty: 18, style: 'modern', lines: ['The foyer clock greets\nyou. Right on time!', 'Tick. Tock. Wipe your\nfeet, please.'] },
];

export const HOUSE: Interior = {
  id: 'house', name: 'HOUSE', screensX: 3, screensY: 4,
  rows: grid.map(r => r.join('')),
  // Striped kitchen rug (local x1-3, y5-8) sounds like carpet.
  surfaceAt: (tx, ty) => (tx >= KX + 1 && tx <= KX + 3 && ty >= KY + 5 && ty <= KY + 8) || (tx === LAUNDRY_RUG.x && ty >= LAUNDRY_RUG.y && ty < LAUNDRY_RUG.y + LAUNDRY_RUG.h) ? 'carpet' : undefined,
  blocks: [...GUEST_BED_BLOCKS, ...KITCHEN_BLOCKS, ...DINING_BLOCKS, ...LIVING_TOP_BLOCKS, ...LIVING_BOTTOM_BLOCKS, ...ANTIQUE_BLOCKS, ...SUITCASE_BLOCKS, ...MASTER_BLOCKS, ...MASTER_BATH_BLOCKS, ...GUEST_BATH_BLOCKS, ...OFFICE_BLOCKS, ...LAUNDRY_BLOCKS],
  // One hook for all room art + interactions (paint, E-talk spots).
  setup: (scene, api) => {
    paintLaundry(scene, grid.map(r => r.join('')));
    setupLaundry(api);
    paintKitchen(scene, grid.map(r => r.join('')), KX, KY);
    setupCookies(scene, api, KX, KY); // before the appliances so story steps win ties
    setupFridge(scene, api, (KX + 13) * 16, KY * 16);
    setupPantry(scene, api, (KX + 9) * 16, (KY + 9) * 16);
    setupKitchenGags(scene, api, KX, KY);
    setupSink(scene, api, KX, KY);
    setupStove(scene, api, (KX + 5) * 16, (KY + 9) * 16);
    paintDining(scene);
    paintMasterBed(scene);
    paintMasterBath(scene);
    paintGuestBath(scene);
    setupBaths(scene, api);
    paintOffice(scene);
    setupOffice(scene, api);
    paintGuestBed(scene);
    setupGuestDoll(scene, api);
    setupRoomProps(scene, api);
    setupLivingTop(scene, api);
    setupErteArena(scene, api);
    decorateLivingBottom(scene, api.interactables as any, (t) => api.dialog.open(t));
    for (const c of WALL_CLOCKS) {
      paintWallClock(scene, c.tx, c.ty, c.style);
      let k = 0;
      api.interactables.add({
        center: () => ({ x: (c.tx + 0.5) * 16, y: (c.ty + 0.5) * 16 }), reach: 30,
        onInteract: () => api.dialog.open(c.lines[k++ % c.lines.length]),
      });
    }
    paintHallway(scene, grid.map(r => r.join('')));
    setupHallCloset(scene, api);
    setupAntiqueClocks(scene, () => (scene as any).pam?.feet);
    setupDiningClocks(scene, () => (scene as any).pam?.feet);
    for (const a of ANTIQUE_CLOCKS) {
      if (!a.lines) continue;
      let j = 0;
      api.interactables.add({
        center: () => ({ x: (a.tx + 0.5) * 16, y: (a.ty + (a.kind === 'grandfather' ? 1 : 0.5)) * 16 }), reach: 30,
        onInteract: () => { if (a.kind === 'cuckoo') playSfx('cuckoo', { volume: 0.8 }); api.dialog.open(a.lines![j++ % a.lines!.length]); },
      });
    }
    const clock = { x: CLOCK_TILE.x, y: CLOCK_TILE.y, h: 3 };
    let n = 0;
    api.interactables.add({
      center: () => ({ x: (clock.x + 0.5) * 16, y: (clock.y + clock.h / 2) * 16 }),
      reach: 30,
      onInteract: () => api.dialog.open(DINING_CLOCK_LINES[n++ % DINING_CLOCK_LINES.length]),
    });
  },
  spawn: { x: SPAWN_TILES.laundry[0], y: SPAWN_TILES.laundry[1] },
  plants: [{ x: 17, y: 12 }, { x: 45, y: 2 }], // kitchen corner, living room corner
  colorAt: (tx, ty) => ROOMS[room[ty]?.[tx]]?.color,
  nameAt: (tx, ty) => ROOMS[room[ty]?.[tx]]?.name,
  exitAt: (tx, ty) => (tx === 3 * SC - 1 ? 'house-front' : tx === 0 ? 'house-master-west' : ty < 9 ? 'house-laundry-north' : 'house-laundry-south'),
};

/** Debug: ?room=house-kitchen starts inside the house there. */
export const HOUSE_SPAWNS: Record<string, { x: number; y: number }> = Object.fromEntries(
  Object.entries(SPAWN_TILES).map(([k, [x, y]]) => [`house-${k}`, { x, y }]));

// Real overworld door tiles on the house (walkable via doorAt in isSolidTile). `exit` = tile just
// outside; `spawn` = interior tile Pam appears on. Ids are the ones exitAt() returns above.
export const HOUSE_DOORS: Door[] = [
  // North wall by the driveway side of the lawn -> laundry north exit.
  { id: 'house-laundry-north', to: 'house', x: 32, y: 20, w: 2, h: 1, exit: { x: 32, y: 19 }, spawn: { x: 7, y: 5 } },
  // West wall door nearest the wooden gate -> laundry south exit.
  { id: 'house-laundry-south', to: 'house', x: 31, y: 22, w: 1, h: 2, exit: { x: 30, y: 22 }, spawn: { x: 7, y: 13 } },
  // West wall, lower door by the hot tub -> master bedroom west exit.
  { id: 'house-master-west',   to: 'house', x: 31, y: 28, w: 1, h: 2, exit: { x: 30, y: 28 }, spawn: { x: 2, y: 37 } },
  // Front door on the east porch (painted purple door at (44,26)): walk west onto it to enter the foyer.
  { id: 'house-front',       to: 'house', x: 44, y: 26, w: 1, h: 1, exit: { x: 45, y: 26 }, spawn: { x: 46, y: 19 } },
];
