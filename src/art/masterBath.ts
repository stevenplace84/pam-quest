// Master bathroom (global tiles x1-6, y23-32; walls row 22, col 0, col 7), painted from Steve's photos:
// lavender-gray walls, travertine-look tan floor, shower with white/blue damask curtain, white toilet,
// distressed royal-blue vanity with quartz top + hammered-silver mirror, wooden ladder shelf, mats.
import type Phaser from 'phaser';
import type { Block } from '../map/blocks';

const T = 16;
const hex = (s: string) => parseInt(s.slice(1), 16);

export const MASTER_BATH_BLOCKS: Block[] = [
  { x: 1, y: 23, w: 3, h: 2, color: '#c9b690', painted: true },   // shower (NW corner)
  { x: 6, y: 23, w: 1, h: 4, color: '#2f55a8', painted: true },   // royal-blue vanity on the east wall
  { x: 1, y: 29, w: 1, h: 1, color: '#f4f4f2', painted: true },   // toilet
  { x: 1, y: 27, w: 1, h: 2, color: '#8a5a34', painted: true },   // wooden ladder shelf
];

export function paintMasterBath(scene: Phaser.Scene) {
  const g = scene.add.graphics().setDepth(1);
  const r = (x: number, y: number, w: number, h: number, c: string, a = 1) => { g.fillStyle(hex(c), a).fillRect(x, y, w, h); };
  const gx = (t: number) => t * T, gy = (t: number) => t * T;
  const WALL = '#cdc8d6', WALL2 = '#bdb8c8', TRIM = '#3a2216', TRIM2 = '#5a3a24', NICK = '#b9bcc0';

  // Travertine tile floor.
  r(gx(1), gy(23), 6 * T, 10 * T, '#d2bf98');
  for (let y = gy(23); y < gy(33); y += 16) r(gx(1), y, 6 * T, 1, '#b9a47c');
  for (let x = gx(1); x < gx(7); x += 16) r(x, gy(23), 1, 10 * T, '#b9a47c');
  for (let i = 0; i < 40; i++) r(gx(1) + (i * 37) % (6 * T), gy(23) + (i * 53) % (10 * T), 3, 1, '#c2ad84');

  // Walls: north row 22, west col 0, east col 7 (lavender-gray, dark trim).
  r(gx(0), gy(22), 8 * T, T, WALL); r(gx(0), gy(22), 8 * T, 2, '#ece9f0'); r(gx(0), gy(23) - 3, 8 * T, 3, TRIM2); r(gx(0), gy(23) - 1, 8 * T, 1, TRIM);
  r(gx(0), gy(22), T, 11 * T, WALL); r(gx(0) + T - 3, gy(22), 3, 11 * T, TRIM2);
  r(gx(7), gy(22), T, 11 * T, WALL); r(gx(7), gy(22), 3, 11 * T, TRIM2);
  r(gx(0), gy(33) - 0, 8 * T, 0, WALL2);

  // Shower (x1-3, y23-24): tan tile walls, white curtain with blue damask border on a nickel rod.
  r(gx(1), gy(23), 3 * T, 2 * T, '#cdb98f'); for (let y = gy(23); y < gy(25); y += 8) r(gx(1), y, 3 * T, 1, '#b5a074');
  r(gx(1), gy(23) + 2, 3 * T, 1, NICK);
  r(gx(1) + 2, gy(23) + 3, 3 * T - 4, 2 * T - 6, '#f6f6f6');
  r(gx(1) + 2, gy(23) + 3, 3 * T - 4, 4, '#3f7f9a'); r(gx(1) + 2, gy(25) - 7, 3 * T - 4, 4, '#3f7f9a');
  for (let x = gx(1) + 4; x < gx(4) - 2; x += 6) { r(x, gy(23) + 4, 2, 2, '#9ad0dc'); r(x, gy(25) - 6, 2, 2, '#9ad0dc'); }
  for (let x = gx(1) + 6; x < gx(4) - 4; x += 12) r(x, gy(23) + 12, 1, 12, '#dfe6ea');
  r(gx(1), gy(25) - 2, 3 * T, 2, '#a8946c');   // tub/shower lip

  // Toilet (x1, y29) facing east, with tank on the west wall; ladder shelf above it (x1, y27-28).
  r(gx(1) + 1, gy(29) + 1, 6, 14, '#f4f4f2'); r(gx(1) + 6, gy(29) + 3, 9, 10, '#fbfbfa'); r(gx(1) + 8, gy(29) + 5, 5, 6, '#e4e6e8');
  r(gx(1) + 2, gy(29) + 2, 4, 1, '#d8dadc');
  r(gx(1) + 2, gy(27), 2, 2 * T, '#8a5a34'); r(gx(1) + 12, gy(27), 2, 2 * T, '#8a5a34');
  for (let k = 0; k < 4; k++) r(gx(1) + 2, gy(27) + 3 + k * 8, 12, 2, '#a06c3e');
  r(gx(1) + 4, gy(27) + 1, 3, 4, '#5a9a5a'); r(gx(1) + 9, gy(27) + 10, 4, 5, '#2f8f94'); r(gx(1) + 4, gy(27) + 19, 8, 4, '#3a9aa0'); // succulent + teal towels

  // Vanity (x6, y23-26): royal blue, distressed; white quartz top; nickel faucet; mirror on the east wall.
  r(gx(6) + 2, gy(23), 14, 4 * T, '#2f55a8'); r(gx(6) + 3, gy(23) + 2, 12, 4 * T - 4, '#3a65bc');
  r(gx(6), gy(23), 4, 4 * T, '#f0f0ee');                                                // quartz top (edge)
  for (let k = 0; k < 4; k++) { r(gx(6) + 6, gy(23) + 5 + k * 15, 8, 8, '#2a4a94'); r(gx(6) + 9, gy(23) + 8 + k * 15, 3, 1, NICK); }
  for (let k = 0; k < 14; k++) r(gx(6) + 3 + (k * 7) % 12, gy(23) + 3 + (k * 11) % 58, 2, 1, '#6f90cc');   // distressing
  r(gx(6) + 1, gy(24) + 4, 5, 8, '#e8eaec'); r(gx(6) + 2, gy(24) + 6, 3, 4, '#c9cdd0');              // sink basin
  r(gx(6) + 1, gy(24) + 7, 2, 2, NICK);                                                    // faucet
  r(gx(7) + 1, gy(23) + 2, 12, 4 * T - 4, '#8a8e94'); r(gx(7) + 3, gy(23) + 4, 8, 4 * T - 8, '#b8d0dc'); r(gx(7) + 3, gy(23) + 4, 8, 3, '#e0eef4'); // hammered-silver frame + glass
  r(gx(6) + 1, gy(22) + 6, 3 * 4, 3, NICK); for (const k of [2, 6, 10]) r(gx(6) + k, gy(22) + 9, 3, 3, '#fff7d8');  // 3-globe light bar
  r(gx(6) + 10, gy(23) + 6, 3, 6, '#2f8f94');                                               // teal towel

  // Small window with a gray valance on the north wall (x4-5).
  r(gx(4), gy(22) + 2, 2 * T, 11, '#dfe9ee'); r(gx(4), gy(22) + 2, 2 * T, 4, '#8a8d93'); r(gx(4) - 1, gy(22) + 1, 2 * T + 2, 1, TRIM);

  // Mats: gray chenille by the vanity, white marble-pattern mat by the shower, glass scale.
  r(gx(4) + 2, gy(25) + 4, 24, 12, '#9a9ca0'); for (let x = gx(4) + 3; x < gx(4) + 26; x += 3) r(x, gy(25) + 5, 1, 10, '#b2b4b8');
  r(gx(2), gy(25) + 6, 28, 12, '#ecebe8'); for (let i = 0; i < 6; i++) r(gx(2) + 2 + i * 4, gy(25) + 8 + (i % 3) * 3, 3, 1, '#b8bcc4');
  r(gx(4) + 4, gy(30) + 4, 9, 9, '#dfeaee'); r(gx(4) + 6, gy(30) + 6, 5, 2, '#556');

  // Door to the bedroom (south wall x2-3 handled by the bedroom art); dark frame hint.
  r(gx(2) - 2, gy(32) + 14, 2 * T + 4, 2, TRIM);
}
