// Garage interior art (2 screens = 32x11 tiles; walls row 0/10, col 0/31; floor rows 1-9, cols 1-30).
// First pass from Steve's photos (reference/interior/garage-1, -2-north-wall, -3-bar-north-wall).
// Modular: one function per furnishing, so new photos extend the lists below.
//   LEFT screen: black cabinets, butcher-block workbench, Texaco pump, Bridgeport mill, tool chest, lathe, band saw,
//                round table + 4 tan stools, 'Joe Dunn Arts' sign. RIGHT screen: wood bar + stools, red barn doors,
//                Mobilgas pump, Texaco barrel, red Craftsman chest, vintage signs.
import type Phaser from 'phaser';
import type { Block } from '../map/blocks';

const T = 16;
const hex = (s: string) => parseInt(s.slice(1), 16);
const b = (x: number, y: number, w: number, h: number, color: string): Block => ({ x, y, w, h, color, painted: true });

export const GARAGE_BLOCKS: Block[] = [
  // left screen, north wall (rows 1-2)
  b(1, 1, 4, 2, '#1c1c1f'),   // black cabinets
  b(5, 1, 4, 1, '#c9904e'),   // butcher-block workbench (with keyboard)
  b(9, 1, 1, 2, '#c8201e'),   // Texaco Ethyl pump
  b(12, 1, 2, 2, '#7a7e82'),  // Bridgeport mill
  b(14, 1, 2, 2, '#5a3a26'),  // wooden machinist chest
  // left screen, west wall + middle
  b(1, 4, 2, 2, '#8a9096'),   // lathe
  b(1, 7, 2, 3, '#5a6068'),   // antique band saw + drill press + oil can (south wall, left tile)
  b(6, 8, 1, 2, '#8a9096'),   // gray metal drawer cabinet
  b(7, 9, 1, 1, '#222'),      // black box fan
  b(7, 5, 3, 3, '#6a4a30'),   // round table + 4 stools
  // right screen
  b(17, 1, 1, 2, '#e8c040'),  // Mobilgas pump
  b(19, 3, 1, 1, '#d02820'),  // Texaco barrel
  b(21, 1, 8, 2, '#c07a30'),  // wood bar
  b(22, 3, 1, 1, '#222'), b(24, 3, 1, 1, '#222'), b(26, 3, 1, 1, '#222'), // stools
  b(29, 1, 2, 2, '#b82020'),  // red Craftsman chest
];

export function paintGarage(scene: Phaser.Scene) {
  const g = scene.add.graphics().setDepth(1);
  const r = (x: number, y: number, w: number, h: number, c: string, a = 1) => { g.fillStyle(hex(c), a).fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const gx = (t: number) => t * T;
  const WALL = '#7b7d82', WALL2 = '#6a6c71', BLACK = '#1c1c1f', RED = '#c8201e', RED2 = '#e0382c', WOOD = '#c9904e', WOOD2 = '#a8703a', IRON = '#26272a', STEEL = '#8a9096', STEEL2 = '#5a6068';

  // Speckled gray/black epoxy floor (seeded so it never shimmers).
  r(gx(1), gx(1), 30 * T, 9 * T, '#6c6e73');
  let s = 12345; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 900; i++) r(gx(1) + rnd() * 30 * T, gx(1) + rnd() * 9 * T, 1, 1, ['#2a2b2e', '#9a9ca2', '#4a4c50', '#b8bac0'][i & 3]);
  r(gx(12) + 4, gx(4), 44, 26, '#222326'); r(gx(12) + 6, gx(4) + 2, 40, 22, '#2c2d30'); // anti-fatigue mat by the mill

  // Walls (gray, white baseboard shadow) + fluorescent tubes.
  r(0, 0, 32 * T, T, WALL); r(0, T - 3, 32 * T, 3, WALL2); r(0, 0, T, 11 * T, WALL); r(31 * T, 0, T, 11 * T, WALL);
  r(0, 10 * T, 32 * T, T, WALL); r(0, 10 * T, 32 * T, 3, WALL2);
  for (const x of [3, 9, 19, 25]) { r(gx(x), 1, 48, 3, '#f4f6f8'); r(gx(x), 4, 48, 2, '#f4f6f8', 0.25); }

  // South exits: the white side doors at x4-5 and x26-27.
  for (const x of [4, 26]) { r(gx(x), 10 * T, 2 * T, T, '#f0f0ec'); r(gx(x) + 2, 10 * T + 2, 12, 12, '#e0e0da'); r(gx(x) + 18, 10 * T + 2, 12, 12, '#e0e0da'); r(gx(x) + 14, 10 * T + 8, 2, 2, '#c9a030'); }

  // ---- LEFT SCREEN north wall ----
  // Joe Dunn Arts oval sign hung over the cabinets/table (cream oval, gold rim, dark brown field).
  r(gx(6) + 2, 1, 60, 13, '#3a2a1c'); r(gx(6) + 4, 3, 56, 9, '#2a1c12'); r(gx(6) + 6, 2, 52, 1, '#c8a45a');
  const sign = scene.add.text(gx(6) + 32, 8, 'Joe Dunn Arts', { fontFamily: 'Georgia, serif', fontSize: '7px', color: '#f0e4c8' }).setOrigin(0.5).setDepth(2).setResolution(2);
  void sign;
  // Black glass-front cabinets + shelf of electronics, over the cabinet block.
  r(gx(1), T, 4 * T, 2 * T, BLACK); r(gx(1) + 3, T + 3, 26, 14, '#2a3036'); r(gx(3) + 3, T + 3, 26, 14, '#2a3036');
  r(gx(1) + 4, T + 20, 56, 3, '#3a3a3e'); r(gx(1) + 8, T + 14, 10, 4, '#e8e8e8');           // console on the shelf
  // Butcher-block workbench with keyboard + monitor.
  r(gx(5), T + 8, 4 * T, 12, WOOD); r(gx(5), T + 8, 4 * T, 2, '#e2b070'); r(gx(5), T + 20, 4 * T, 8, BLACK);
  r(gx(5) + 6, T + 12, 18, 6, '#1a1a1c'); r(gx(7) + 6, T - 4, 14, 10, '#111');
  // Texaco 'Ethyl' pump: red body, white face, black stripe, star globe.
  r(gx(9) + 2, T + 4, 12, 26, RED); r(gx(9) + 4, T + 8, 8, 7, '#f4f0e0'); r(gx(9) + 3, T + 18, 10, 3, '#f4f0e0'); r(gx(9) + 5, T + 22, 6, 6, '#f4f0e0'); r(gx(9) + 7, T + 24, 2, 2, RED);
  r(gx(9) + 2, 4, 12, 11, '#f4f0e0'); r(gx(9) + 4, 6, 8, 7, RED); r(gx(9) + 7, 8, 2, 3, '#f4f0e0');
  // Round signs on the wall: Sinclair Dino (white/green) + Shell oil; window blind.
  r(gx(7) - 10, 2, 0, 0, WALL); r(gx(10) + 2, 3, 12, 11, '#f0f0ec'); r(gx(10) + 6, 7, 5, 4, '#2a6a4a');
  r(gx(10) + 14, 3, 14, 12, '#f4f4f0'); r(gx(10) + 14, 3, 14, 1, '#c8c8c4'); // white window blind
  // Bridgeport vertical mill: gray column, head, table, handwheel, lamp + readout.
  r(gx(12) + 6, T + 2, 8, 12, STEEL); r(gx(12) + 4, T + 4, 12, 5, '#b0b4ba'); r(gx(12) + 8, T + 12, 4, 6, STEEL2);
  r(gx(12), T + 16, 28, 4, STEEL); r(gx(12) + 4, T + 20, 14, 10, STEEL2); r(gx(12) + 20, T + 4, 8, 6, '#c8c8c4'); r(gx(13) + 8, 3, 2, 8, '#d8d8d4'); // lamp
  // Wooden machinist tool chest (many drawers) + digital readout.
  r(gx(14), T + 6, 2 * T, 26, '#5a3a26'); for (let y = 0; y < 4; y++) { r(gx(14) + 2, T + 8 + y * 6, 28, 4, '#7a5436'); r(gx(14) + 13, T + 10 + y * 6, 6, 1, '#c8c8c4'); }
  r(gx(14) + 2, T + 2, 14, 5, '#d8d8d4');
  // Wall clock + round fans + framed photo on the left wall.
  r(gx(12) - 14, 4, 10, 10, '#e8e4d8'); r(gx(12) - 10, 8, 2, 2, IRON);
  r(gx(4) + 4, 2, 0, 0, WALL);

  // ---- LEFT SCREEN floor furniture ----
  // Lathe (gray bed with headstock + chuck) on the west wall.
  r(gx(1), gx(4), 2 * T, 2 * T, STEEL); r(gx(1), gx(4) + 4, 2 * T, 5, '#aab0b6'); r(gx(1) + 2, gx(4) + 10, 12, 10, STEEL2); r(gx(1) + 20, gx(4) + 14, 8, 14, STEEL2); r(gx(1), gx(5) + 8, 2 * T, 3, BLACK);
  // Antique band saw (gray wheel housing, red badge, table) + drill press column + red oil can with cardboard box, SW corner.
  r(gx(1) + 8, gx(7) + 2, 14, 22, '#9aa0a6'); r(gx(1) + 12, gx(7) + 8, 6, 5, RED); r(gx(1) + 4, gx(7) + 24, 26, 4, '#6a6e72'); r(gx(1) + 10, gx(7) + 28, 12, 14, '#8a9096');
  r(gx(2) + 12, gx(7), 3, 36, '#6a6e72'); r(gx(2) + 6, gx(7) + 6, 12, 5, '#b0b4ba'); r(gx(2) + 6, gx(7) - 4, 10, 5, '#e8e8e4'); // drill press + white lamp
  r(gx(1) + 2, gx(9) + 2, 12, 12, '#b8202a'); r(gx(1), gx(8) + 6, 16, 10, '#c8a070');
  // Gray metal file cabinet, black box fan, yellow vinyl stool.
  r(gx(6), gx(8), T, 2 * T, '#9aa0a6'); for (let i = 0; i < 6; i++) r(gx(6) + 2, gx(8) + 2 + i * 5, 12, 3, '#7a8086');
  r(gx(7) + 1, gx(9) + 1, 14, 14, '#202124'); r(gx(7) + 4, gx(9) + 4, 8, 8, '#3a3b3e'); r(gx(8) + 2, gx(8) + 2, 10, 8, '#e0c060');
  // South wall (row 10): Goodyear sign, framed photos, Starrett chart, 'Mechanic on duty' banner, red door panel on the far left.
  r(gx(1) + 2, 10 * T + 1, 14, 14, '#202124'); r(gx(1) + 4, 10 * T + 3, 10, 6, '#e8c020');
  r(gx(2) + 6, 10 * T + 2, 10, 12, '#26272a'); r(gx(2) + 8, 10 * T + 4, 6, 8, '#d0d0cc');
  r(gx(6) + 2, 10 * T + 2, 14, 12, '#d8d4c8'); r(gx(6) + 4, 10 * T + 4, 10, 8, '#c8503a');
  r(gx(8) + 4, 10 * T + 1, 6, 14, '#2a4a8a'); r(gx(8) + 5, 10 * T + 3, 4, 9, '#e8e8e4');
  // Round wood table with four leather tan stools.
  r(gx(8), gx(6) + 2, 20, 20, WOOD2, 0); g.fillStyle(hex('#6a4a30')).fillCircle(gx(8) + 8, gx(6) + 8, 10); g.fillStyle(hex('#8a6240')).fillCircle(gx(8) + 8, gx(6) + 7, 9);
  for (const [sx, sy] of [[7, 6], [9, 6], [8, 5], [8, 7]] as const) { g.fillStyle(hex('#b8743a')).fillCircle(gx(sx) + 8, gx(sy) + 8, 6); g.fillStyle(hex('#d08a4a')).fillCircle(gx(sx) + 8, gx(sy) + 7, 5); }
  r(gx(8) + 6, gx(6) + 6, 4, 3, '#e8e0cc'); // something on the table

  // ---- RIGHT SCREEN ----
  // Red barn-door panel behind the Mobilgas pump (north wall) with black iron track above.
  r(gx(16), 0, 4 * T, T, RED); r(gx(16), 0, 4 * T, 2, IRON); r(gx(16) + 2, T - 2, 4 * T - 4, 2, '#9a1814');
  r(gx(16) + 4, 3, 4, 6, IRON); r(gx(19) + 4, 3, 4, 6, IRON);
  // Mobilgas pump: red base, tall glass globe glowing yellow.
  r(gx(17) + 2, T + 14, 12, 18, RED2); r(gx(17) + 4, T + 18, 8, 6, '#f4f0e0'); r(gx(17) + 3, T + 2, 10, 12, '#f4e8a0'); r(gx(17) + 5, T + 4, 6, 8, '#e8c040'); r(gx(17) + 2, T - 2, 12, 4, '#2a6ab8');
  // Red Texaco barrel with star.
  g.fillStyle(hex('#b81818')).fillEllipse(gx(19) + 8, gx(3) + 9, 14, 14); r(gx(19) + 2, gx(3) + 4, 12, 10, '#d02820'); r(gx(19) + 2, gx(3) + 3, 12, 2, '#f0f0ec'); r(gx(19) + 7, gx(3) + 7, 3, 3, '#f4f0e0');
  // Wood bar: orange-brown top, dark front with mountain/elk logo, black bar shelf + neon + framed B&W photos above.
  r(gx(21), T + 4, 8 * T, 10, WOOD); r(gx(21), T + 4, 8 * T, 2, '#e2b070'); r(gx(21), T + 14, 8 * T, 18, '#7a4a26'); r(gx(21), T + 14, 8 * T, 2, '#5a3418');
  r(gx(24) + 2, T + 17, 28, 11, '#e8b040'); r(gx(24) + 4, T + 19, 24, 7, '#3a6a8a'); r(gx(24) + 10, T + 21, 10, 5, '#f0e4c0');
  // Black-framed stools with wide wood seats.
  for (const x of [22, 24, 26]) { r(gx(x), gx(3) + 2, 16, 5, WOOD); r(gx(x), gx(3) + 2, 16, 1, '#e2b070'); r(gx(x) + 1, gx(3) + 7, 2, 9, IRON); r(gx(x) + 13, gx(3) + 7, 2, 9, IRON); r(gx(x) + 1, gx(3) + 11, 14, 1, IRON); }
  // Wall: neon sign, framed photos, round vintage signs (Pennzoil yellow, Corvette), traffic light.
  r(gx(21) + 4, 3, 22, 8, '#101012'); r(gx(21) + 6, 5, 18, 4, '#ff4a3a');
  for (let k = 0; k < 4; k++) { r(gx(24) + 20 + k * 14, 2, 11, 12, IRON); r(gx(24) + 22 + k * 14, 4, 7, 8, '#d8d8d4'); }
  g.fillStyle(hex('#f0c020')).fillCircle(gx(20) + 8, 8, 6); g.fillStyle(hex('#c82018')).fillCircle(gx(20) + 8, 8, 3);
  r(gx(28) + 8, 3, 8, 12, '#1a1a1c'); r(gx(28) + 10, 4, 4, 3, '#d02820'); r(gx(28) + 10, 8, 4, 3, '#e8c020'); r(gx(28) + 10, 12, 4, 2, '#20a8a0');
  // Red Craftsman rolling tool chest.
  r(gx(29), T + 6, 2 * T, 26, '#b82020'); for (let y = 0; y < 4; y++) { r(gx(29) + 2, T + 8 + y * 6, 28, 4, '#d02a28'); r(gx(29) + 13, T + 10 + y * 6, 6, 1, '#e8e8e8'); } r(gx(29), T + 3, 2 * T, 4, '#2a2a2c');

  // East wall: big white paneled sectional garage door (the closed Barrier 'garage-door', tiles y3-7) in steel tracks, springs above.
  r(31 * T, gx(2) + 4, T, gx(6) - 4, '#4a4c50');
  r(31 * T + 2, gx(3), T - 2, 5 * T, '#eceae4');
  for (let i = 0; i < 5; i++) { const y = gx(3) + i * T; r(31 * T + 2, y, T - 2, 1, '#b8b6b0'); r(31 * T + 4, y + 3, T - 7, T - 7, '#f6f4ee'); r(31 * T + 4, y + 3, T - 7, 1, '#d4d2cc'); }
  r(31 * T, gx(3), 2, 5 * T, '#2a2b2e'); r(31 * T + 2, gx(2) + 6, T - 2, 4, '#7a6a30'); // track + spring
  // Red sliding-door divider between the left and right screens (x16, rows 1-3 and 7-9; open gap rows 4-6): black track + red panels.
  for (const [y0, y1] of [[1, 3], [7, 9]] as const) {
    r(gx(16), gx(y0), T, (y1 - y0 + 1) * T, RED); r(gx(16), gx(y0), 2, (y1 - y0 + 1) * T, '#9a1814'); r(gx(16) + 5, gx(y0) + 2, 2, (y1 - y0 + 1) * T - 4, RED2);
    r(gx(16), gx(y0), T, 3, IRON); r(gx(16), gx(y1) + 13, T, 3, IRON);
    r(gx(16) + 8, gx(y0) + 20, 3, 8, IRON); r(gx(16) + 2, gx(y0) + 5, 12, 3, IRON);
  }
  r(gx(16) + 6, gx(4), 4, 3 * T, IRON, 0.35); // track shadow in the doorway
  // Hanging plants (pothos + fiddle-leaf) at the left tile.
  for (const [px, py] of [[2, 1], [5, 3], [14, 8]] as const) { g.fillStyle(hex('#2f7a3a')).fillCircle(gx(px) + 8, gx(py) + 8, 7); g.fillStyle(hex('#4aa04a')).fillCircle(gx(px) + 6, gx(py) + 6, 4); }
}
