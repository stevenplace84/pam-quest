// Dining room north + west walls, painted from Steve's photos (cream walls, dark-brown trim, slate curtains,
// dark-wood grandfather clock, orange sunset + castle paintings). Drawn once into a Graphics; furniture
// collision comes from the matching DINING_BLOCKS in map/house.ts. Global interior tiles (dining = x17-31, y1-10).
import type Phaser from 'phaser';
import type { Block } from '../map/blocks';

const T = 16;
const hex = (s: string) => parseInt(s.slice(1), 16);
export const DINING = { x0: 17, x1: 31, y0: 1, y1: 10 };
export const CLOCK_TILE = { x: 18, y: 0 };

export const DINING_BLOCKS: Block[] = [
  { x: 18, y: 1, w: 1, h: 1, color: '#5a2c1c' },   // grandfather clock base (hood is on the wall row above)
  { x: 29, y: 1, w: 2, h: 1, color: '#6a4228' },   // small wooden mantel table under the east-end clock
  { x: 17, y: 2, w: 1, h: 4, color: '#e8782a' },   // sunset painting (west wall)
  { x: 17, y: 6, w: 1, h: 2, color: '#d5651c' },   // tall castle painting
  { x: 17, y: 8, w: 1, h: 2, color: '#4a2f20' },   // dark-framed doorway with white door
];

export const DINING_CLOCK_LINES = [
  'DONG... DONG... The old\nclock chimes. Is it that\nlate already?',
  'Pam: The clock says time\nfor pie. The clock is\nusually right.',
  'It runs ten minutes slow.\nJoe says that gives us\nten bonus minutes.',
];

export function paintDining(scene: Phaser.Scene) {
  const g = scene.add.graphics().setDepth(1);
  const r = (x: number, y: number, w: number, h: number, c: string, a = 1) => { g.fillStyle(hex(c), a).fillRect(x, y, w, h); };
  const CREAM = '#e6dcc6', CREAM2 = '#d8cdb4', TRIM = '#4a2f20', TRIM2 = '#6a4228';

  // Floor: off-white diagonal tile (matches the kitchen side).
  const fx = DINING.x0 * T, fy = DINING.y0 * T, fw = (DINING.x1 - DINING.x0 + 1) * T, fh = (DINING.y1 - DINING.y0 + 1) * T;
  r(fx, fy, fw, fh, '#e4dfd2');
  g.fillStyle(hex('#cdc6b4'), 1);
  for (let k = -fh; k < fw; k += 12) for (let i = 0; i < fh; i++) {
    const x1 = fx + k + i, x2 = fx + k + fh - i;
    if (x1 >= fx && x1 < fx + fw) g.fillRect(x1, fy + i, 1, 1);
    if (x2 >= fx && x2 < fx + fw) g.fillRect(x2, fy + i, 1, 1);
  }

  // North wall (row 0, x16-31): crown trim, cream body, chair-rail trim.
  const nx = 16 * T, nw = 16 * T;
  r(nx, 0, nw, T, CREAM); r(nx, 0, nw, 2, TRIM); r(nx, 2, nw, 1, CREAM2); r(nx, T - 3, nw, 3, TRIM2); r(nx, T - 1, nw, 1, TRIM);
  for (let x = 17 * T; x < 32 * T; x += 40) r(x, 4, 1, 9, CREAM2, 0.6);

  // West wall (column x16, y0-10) and the strip of wall face at x17 that carries the pictures.
  r(16 * T, 0, T, 11 * T, CREAM); r(16 * T + T - 3, 0, 3, 11 * T, TRIM2); r(16 * T + T - 1, 0, 1, 11 * T, TRIM);

  // Recessed ceiling lights.
  for (const lx of [20, 27]) { r(lx * T + 4, 3, 8, 1, '#fff7d8', 0.9); }

  // Grandfather clock: x18, rows 0-1.
  const cx = 18 * T;
  r(cx + 2, 0, 12, 2 * T - 1, '#4e2417'); r(cx + 3, 1, 10, 2 * T - 3, '#6b3724');
  r(cx + 1, 0, 14, 3, '#3b1a10');                                        // hood cap
  r(cx + 4, 4, 8, 8, '#e9e0c2'); r(cx + 4, 4, 8, 1, '#c8a45a'); r(cx + 4, 11, 8, 1, '#c8a45a'); // dial
  r(cx + 8, 5, 1, 4, '#222'); r(cx + 8, 8, 3, 1, '#222');                // hands
  r(cx + 5, 14, 6, 11, '#2b150d'); r(cx + 6, 15, 4, 9, '#3a2a22');       // pendulum window
  r(cx + 7, 20, 2, 2, '#d4a840');                                        // brass pendulum bob
  r(cx + 2, 2 * T - 4, 12, 3, '#3b1a10');                                // base

  // Window with white blind + slate curtains: x20-22.
  const wx = 20 * T;
  r(wx, 0, 3 * T, T - 3, '#4a2f20'); r(wx + 2, 2, 3 * T - 4, T - 6, '#f0f2f2');
  for (let y = 3; y < T - 5; y += 2) r(wx + 2, y, 3 * T - 4, 1, '#c9d2d8');       // blind slats
  r(wx + 2, 1, 3 * T - 4, 1, '#222');                                              // rod
  for (const [x0, w] of [[wx - 2, 10], [wx + 3 * T - 8, 10]] as const) {          // curtains
    r(x0, 1, w, T - 3, '#656d7a');
    for (let i = 1; i < w; i += 3) r(x0 + i, 2, 1, T - 5, '#4d5560');
    for (let i = 2; i < w; i += 3) r(x0 + i, 2, 1, T - 5, '#7c8593');
  }
  r(wx - 1, T - 3, 3 * T + 2, 3, '#efe9da');                                      // sill

  // Framed print right of the window: x25-26 (dark frame, cream mat, red-orange art).
  const px = 25 * T;
  r(px, 2, 2 * T, T - 6, '#3b2a20'); r(px + 2, 4, 2 * T - 4, T - 10, '#efe6d0');
  r(px + 6, 5, 2 * T - 12, T - 12, '#b8442a'); r(px + 10, 6, 6, 4, '#e8b04a'); r(px + 8, 8, 3, 2, '#2a2420');

  // East-end small wooden mantel clock: x29-30 (clock on the wall, table below in row 1).
  const mx = 29 * T;
  r(mx + 6, 2, 8, 9, '#5a3220'); r(mx + 8, 4, 4, 4, '#e9e0c2'); r(mx + 9, 5, 1, 2, '#222');
  r(mx, T + 1, 2 * T, T - 2, '#6a4228'); r(mx, T + 1, 2 * T, 2, '#8a5a38'); r(mx + 2, T + 4, 2 * T - 4, T - 8, '#5a3820');

  // West wall paintings (x17 strip): sunset 3 tiles, castle 2 tiles, doorway 2 tiles.
  const wx2 = 17 * T;
  r(wx2 + 1, 2 * T, T - 2, 4 * T, '#2a1a12'); r(wx2 + 3, 2 * T + 2, T - 6, 4 * T - 4, '#e8782a'); // sunset
  r(wx2 + 3, 2 * T + 2, T - 6, 14, '#f2b24a'); r(wx2 + 3, 3 * T + 2, T - 6, 10, '#e8782a'); r(wx2 + 3, 4 * T, T - 6, 12, '#a8451c');
  r(wx2 + 4, 4 * T + 6, 4, 14, '#3a1a10'); r(wx2 + 9, 4 * T + 10, 3, 12, '#4a2418');          // silhouetted trees
  r(wx2 + 5, 2 * T + 8, 5, 5, '#fbe28a');                                                        // sun
  r(wx2 + 1, 6 * T, T - 2, 2 * T, '#2a1a12'); r(wx2 + 3, 6 * T + 2, T - 6, 2 * T - 4, '#d5651c'); // castle
  r(wx2 + 5, 6 * T + 8, 6, 14, '#1c1410'); r(wx2 + 4, 6 * T + 5, 3, 5, '#1c1410'); r(wx2 + 9, 6 * T + 5, 3, 5, '#1c1410');
  r(wx2 + 7, 6 * T + 14, 2, 3, '#f2b24a');
  r(wx2, 8 * T, T, 2 * T, '#4a2f20'); r(wx2 + 3, 8 * T + 2, T - 6, 2 * T - 2, '#f3f1ea'); r(wx2 + 4, 8 * T + 4, T - 8, 2 * T - 6, '#e4e2da'); // doorway + white door
  r(wx2 + T - 6, 9 * T, 2, 2, '#c8a45a');
}
