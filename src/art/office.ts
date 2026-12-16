// Office (global tiles x32-46, y23-31; walls row 22/32, col 31/47), painted from Steve's photos:
// blue-gray walls with a charcoal accent wall behind a long walnut desk, tan carpet, orange leather chairs,
// floating shelves, gold drum photo, orange-valance window, glider rocker, oak secretary desk with mantel clock.
import type Phaser from 'phaser';
import type { Block } from '../map/blocks';

const T = 16;
const hex = (s: string) => parseInt(s.slice(1), 16);

export const OFFICE_BLOCKS: Block[] = [
  { x: 33, y: 23, w: 10, h: 1, color: '#4a2f20', painted: true },   // long walnut desk on the black wall
  { x: 43, y: 23, w: 2, h: 1, color: '#1c1c1e', painted: true },    // black file drawers + printer
  { x: 45, y: 23, w: 1, h: 1, color: '#e07a1f', painted: true },    // orange waste bin
  { x: 37, y: 24, w: 1, h: 1, color: '#e07a1f', painted: true },    // orange chair
  { x: 40, y: 24, w: 1, h: 1, color: '#1c1c1e', painted: true },    // black chair
  { x: 46, y: 24, w: 1, h: 2, color: '#8a5a34', painted: true },    // oak drop-front secretary desk
  { x: 33, y: 24, w: 1, h: 1, color: '#5a3a24', painted: true },    // NES side table
  { x: 45, y: 29, w: 2, h: 2, color: '#c8a878', painted: true },    // tufted glider rocker
];

export function paintOffice(scene: Phaser.Scene) {
  const g = scene.add.graphics().setDepth(1);
  const r = (x: number, y: number, w: number, h: number, c: string, a = 1) => { g.fillStyle(hex(c), a).fillRect(x, y, w, h); };
  const gx = (t: number) => t * T, gy = (t: number) => t * T;
  const WALL = '#aebccb', WALL2 = '#9aabbd', TRIM = '#3a2216', TRIM2 = '#5a3a24', BLACK = '#26272a', OR = '#e07a1f', OR2 = '#f0954a', GOLD = '#c8a030';

  // Tan carpet with clear chair mats under the two chairs.
  r(gx(32), gy(23), 15 * T, 9 * T, '#c4ad82');
  for (let y = gy(23); y < gy(32); y += 3) r(gx(32), y, 15 * T, 1, '#b89f74', 0.6);
  r(gx(36) + 4, gy(24) - 2, 56, 30, '#e8f0f4', 0.35);

  // Walls: north = charcoal accent wall; others blue-gray; dark trim.
  r(gx(31), gy(22), 17 * T, T, BLACK); r(gx(31), gy(22), 17 * T, 2, '#f4f4f2'); r(gx(31), gy(23) - 3, 17 * T, 3, TRIM2); r(gx(31), gy(23) - 1, 17 * T, 1, TRIM);
  r(gx(31), gy(22), T, 11 * T, WALL); r(gx(31) + T - 3, gy(22), 3, 11 * T, TRIM2);
  r(gx(47), gy(22), T, 11 * T, WALL); r(gx(47), gy(22), 3, 11 * T, TRIM2);
  r(gx(31), gy(32), 17 * T, T, WALL); r(gx(31), gy(32) + T - 3, 17 * T, 3, TRIM2);
  for (let x = gx(32); x < gx(47); x += 32) r(x, gy(32) + 2, 1, 9, WALL2, 0.6);

  // Open white 6-panel hallway door (west wall, rows 26-27): frame + the door leaf swung open.
  r(gx(31), gy(26) - 2, 4, 2 * T + 4, TRIM); r(gx(31) + 4, gy(26) - 2, 3, 2 * T + 2, '#f2f2ee'); r(gx(31) + 5, gy(26) + 3, 1, 8, '#d8d8d4'); r(gx(31) + 5, gy(26) + 19, 1, 8, '#d8d8d4');

  // Floating dark shelves on the black wall, with books, frames, vases, church model, camera, speaker.
  for (const [sx, sw] of [[33, 3], [37, 2], [41, 3]] as const) {
    r(gx(sx), gy(22) + 10, sw * T, 3, '#4a2f20'); r(gx(sx), gy(22) + 13, sw * T, 1, '#2a1a10');
    for (let k = 0; k < sw * 2; k++) r(gx(sx) + 2 + k * 8, gy(22) + 3, 3 + (k % 2), 7, ['#8a3a2a', '#3a5a7a', '#c8a45a', '#e8e0d0'][k % 4]);   // books/frames
  }
  r(gx(35) + 4, gy(22) + 2, 6, 8, '#d8d0bc'); r(gx(35) + 6, gy(22), 2, 3, '#a85a3a');                // church model
  r(gx(37) + 18, gy(22) + 3, 6, 7, '#2f8f94');                                                      // vase
  r(gx(41) + 30, gy(22) + 4, 14, 6, '#1a1a1a'); r(gx(41) + 34, gy(22) + 5, 4, 4, '#888');            // Marshall speaker / camera
  // Gold-framed 'Treme' drum photo + orange-leafed tree painting on the south wall, sunset pier panorama, Degas print.
  const frame = (x: number, y: number, w: number, h: number, fc: string, art: string) => { r(x, y, w, h, fc); r(x + 2, y + 2, w - 4, h - 4, art); };
  frame(gx(34), gy(32) + 1, 26, 14, GOLD, '#3a2a22'); r(gx(34) + 10, gy(32) + 5, 6, 6, '#c8a45a');
  frame(gx(37) + 4, gy(32) + 2, 12, 12, TRIM2, '#f0e8d4'); r(gx(37) + 8, gy(32) + 6, 4, 4, OR);
  frame(gx(40), gy(32) + 2, 40, 11, BLACK, '#e8a060'); r(gx(40) + 2, gy(32) + 9, 36, 2, '#4a5a7a');
  frame(gx(43) + 4, gy(32) + 1, 14, 14, '#c9a878', '#d8c4b0'); r(gx(43) + 8, gy(32) + 6, 5, 6, '#f4f0ec');
  // Wood-framed print on the west wall above the door.
  frame(gx(31) + 2, gy(24) - 2, 10, 12, TRIM2, '#c8d0d8');

  // Window (east wall, rows 26-28) with white roman shade + orange/gray wavy valance.
  r(gx(47) + 3, gy(26), 10, 3 * T, '#4a2f20'); r(gx(47) + 5, gy(26) + 2, 7, 3 * T - 4, '#f4f4f2');
  for (let y = gy(26) + 6; y < gy(29) - 3; y += 6) r(gx(47) + 5, y, 7, 1, '#d4d8da');
  for (let y = gy(26) - 2; y < gy(26) + 9; y += 2) r(gx(47) + 2, y, 12, 2, (y >> 2) % 2 ? OR : '#8a8d93');

  // Long walnut desk with monitors; chairs; printer + file drawers; orange bin.
  r(gx(33), gy(23) + 2, 10 * T, 13, '#4a2f20'); r(gx(33), gy(23) + 2, 10 * T, 2, '#6a4228'); r(gx(33), gy(23) + 13, 10 * T, 2, '#2a1a10');
  for (const mx of [35, 38, 41]) { r(gx(mx) + 2, gy(23) + 2, 20, 11, '#14161a'); r(gx(mx) + 4, gy(23) + 4, 16, 7, '#3a6a9a'); r(gx(mx) + 11, gy(23) + 13, 3, 2, '#888'); }
  r(gx(43) + 1, gy(23) + 2, 2 * T - 2, 14, '#1c1c1e'); r(gx(43) + 3, gy(23) + 4, 12, 5, '#5a5a5e'); r(gx(43) + 3, gy(23) + 11, 12, 1, '#c0c0c0'); // printer on black drawers
  r(gx(45) + 3, gy(23) + 4, 10, 11, OR); r(gx(45) + 3, gy(23) + 4, 10, 2, OR2); r(gx(45) + 5, gy(23) + 7, 6, 6, '#c26012');
  for (const [cx, col] of [[37, OR], [40, '#1c1c1e']] as const) {
    r(gx(cx) + 2, gy(24) + 2, 12, 11, col); r(gx(cx) + 3, gy(24) + 3, 10, 5, col === OR ? OR2 : '#3a3a3e'); r(gx(cx) + 5, gy(24) + 13, 6, 2, '#c0c4c8'); r(gx(cx) + 1, gy(24) + 6, 2, 6, '#c0c4c8'); r(gx(cx) + 13, gy(24) + 6, 2, 6, '#c0c4c8');
  }

  // Oak drop-front secretary desk (east wall, rows 24-25) with mantel clock + green vases.
  r(gx(46) + 1, gy(24), 15, 2 * T, '#8a5a34'); r(gx(46) + 3, gy(24) + 2, 11, 2 * T - 6, '#a67442'); r(gx(46) + 3, gy(24) + 14, 11, 8, '#7a4a28');
  r(gx(46) + 5, gy(24) + 16, 7, 1, '#c8a45a'); r(gx(46) + 5, gy(24) + 25, 7, 1, '#c8a45a');
  r(gx(46) + 5, gy(24) - 7, 7, 9, '#3a2216'); r(gx(46) + 6, gy(24) - 6, 5, 5, '#eadfc0'); r(gx(46) + 8, gy(24) - 5, 1, 3, '#222');
  r(gx(46) + 2, gy(24) + 3, 3, 5, '#3a8a5a'); r(gx(46) + 12, gy(24) + 3, 3, 5, '#2a7a4a');

  // Tufted wooden glider rocker with a black laptop bag (SE corner).
  r(gx(45), gy(29) + 2, 2 * T, 2 * T - 4, '#7a5a34'); r(gx(45) + 2, gy(29) + 4, 2 * T - 4, 2 * T - 10, '#d0b890');
  for (let y = 7; y < 22; y += 5) for (let x = 5; x < 28; x += 6) r(gx(45) + x, gy(29) + y, 1, 1, '#a88a60');
  r(gx(46) + 2, gy(29) + 18, 11, 9, '#1a1a1c'); r(gx(46) + 4, gy(29) + 16, 7, 3, '#2a2a2e');
}
