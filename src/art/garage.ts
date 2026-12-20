// Garage interior art (2 screens = 32x11 tiles; walls row 0/10, col 0/31; floor rows 1-9, cols 1-30).
// First pass from Steve's photos (reference/interior/garage-1, -2-north-wall, -3-bar-north-wall).
// Modular: one function per furnishing, so new photos extend the lists below.
//   LEFT screen: black cabinets, butcher-block workbench, Texaco pump, Bridgeport mill, tool chest, lathe, band saw,
//                round table + 4 tan stools, 'Joe Dunn Arts' sign. RIGHT screen: wood bar + stools, red barn doors,
//                Mobilgas pump, Texaco barrel, red Craftsman chest, vintage signs.
import type Phaser from 'phaser';
import type { Block } from '../map/blocks';
import { SPEAKER_BLOCKS } from './garageSpeakers';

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
  b(21, 2, 8, 2, '#c07a30'),  // wood bar (row 1 behind it is walkable, entered from x20)
  b(27, 1, 1, 1, '#d8d8d8'), // mini fridge behind the bar
  b(22, 4, 1, 1, '#222'), b(24, 4, 1, 1, '#222'), b(26, 4, 1, 1, '#222'), // stools
  b(29, 1, 2, 2, '#b82020'),  // red Craftsman chest
  ...SPEAKER_BLOCKS,          // Joe's giant estate-sale speakers
];

export const MINI_W = 16, MINI_H = 22, MINI_FRAMES = 3;
/** Mini fridge: frame 0 closed, 1 door ajar, 2 open with a Coors can. Draws on a canvas ctx, or (ctx null) on a Graphics at x,y for the closed painted art. */
export function drawMiniFridge(c: CanvasRenderingContext2D | null, i: number, g?: Phaser.GameObjects.Graphics, ox = 0, oy = 0) {
  const R = (x: number, y: number, w: number, h: number, col: string) => { if (c) { c.fillStyle = col; c.fillRect(x, y, w, h); } else g!.fillStyle(hex(col)).fillRect(ox + x, oy + y, w, h); };
  R(0, 0, 16, 22, '#3a3c40'); // body outline
  if (i === 0) { R(1, 1, 14, 20, '#d8dadc'); R(1, 1, 14, 1, '#f4f4f4'); R(1, 10, 14, 1, '#9a9ca0'); R(12, 3, 2, 5, '#6a6c70'); R(12, 13, 2, 6, '#6a6c70'); R(3, 4, 5, 3, '#c8201e'); R(3, 5, 5, 1, '#f4f4f4'); }
  else { R(1, 1, 14, 20, i === 2 ? '#e8f4ff' : '#9fb4c4'); R(2, 6, 12, 1, '#b0b4b8'); R(2, 13, 12, 1, '#b0b4b8'); if (i === 1) R(1, 1, 5, 20, '#d8dadc');
    else { R(0, 0, 3, 22, '#c0c2c6'); R(6, 8, 4, 5, '#8ec8f0'); R(6, 8, 4, 1, '#c0c4c8'); R(7, 10, 2, 2, '#fff'); } }
}

export function paintGarage(scene: Phaser.Scene) {
  const g = scene.add.graphics().setDepth(1);
  const r = (x: number, y: number, w: number, h: number, c: string, a = 1) => { g.fillStyle(hex(c), a).fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const gx = (t: number) => t * T;
  const WALL = '#7b7d82', WALL2 = '#6a6c71', BLACK = '#1c1c1f', RED = '#c8201e', RED2 = '#e0382c', WOOD = '#c9904e', WOOD2 = '#a8703a', IRON = '#26272a', STEEL = '#8a9096', STEEL2 = '#5a6068';

  // Reusable bits: gas pump (globe + body + dial + hose), round enamel sign, framed B&W photo.
  const pump = (x: number, y: number, body: string, white: string, cap: string) => {
    r(x + 6, y + 10, 4, 5, '#2a2b2e'); r(x + 5, y + 8, 6, 2, cap);                                   // neck
    g.fillStyle(hex('#2a2b2e')).fillCircle(x + 8, y + 6, 7); g.fillStyle(hex(white)).fillCircle(x + 8, y + 6, 6); g.fillStyle(hex(body)).fillCircle(x + 8, y + 6, 3); r(x + 7, y + 3, 2, 6, white); r(x + 5, y + 5, 6, 2, white); // globe + star/wing
    r(x + 2, y + 14, 12, 30, body); r(x + 2, y + 14, 12, 2, '#000000', 0.25); r(x + 2, y + 14, 1, 30, '#ffffff', 0.2); r(x + 13, y + 14, 1, 30, '#000000', 0.2);
    r(x + 4, y + 17, 8, 9, white); r(x + 5, y + 18, 6, 3, '#1a1a1c'); for (let i = 0; i < 3; i++) r(x + 5 + i * 2, y + 23, 1, 2, '#1a1a1c');   // dial window
    r(x + 3, y + 28, 10, 4, white); r(x + 4, y + 29, 8, 1, body); r(x + 4, y + 31, 8, 1, '#7a7a76');  // ETHYL/brand band
    g.fillStyle(hex(white)).fillCircle(x + 8, y + 37, 4); g.fillStyle(hex(body)).fillCircle(x + 8, y + 37, 2); r(x + 1, y + 43, 14, 3, '#1a1a1c'); // roundel + base
    r(x + 14, y + 20, 1, 15, '#111'); r(x + 15, y + 32, 3, 5, '#111'); r(x + 15, y + 30, 2, 3, '#444'); // hose + nozzle
  };
  const roundSign = (cx: number, cy: number, rad: number, bg: string, fg: string, kind = '') => {
    g.fillStyle(hex('#2a2b2e')).fillCircle(cx, cy, rad + 1); g.fillStyle(hex(bg)).fillCircle(cx, cy, rad); g.fillStyle(hex(fg)).fillCircle(cx, cy, rad - 3);
    if (kind === 'dino') { g.fillStyle(hex('#1a3a2a')); r(cx - 4, cy - 1, 8, 3, '#1a3a2a'); r(cx + 2, cy - 4, 2, 4, '#1a3a2a'); r(cx - 4, cy + 2, 2, 2, '#1a3a2a'); r(cx + 1, cy + 2, 2, 2, '#1a3a2a'); r(cx - 6, cy, 2, 1, '#1a3a2a'); }
  };
  const photo = (x: number, y: number, w: number, h: number, k: number) => {
    r(x, y, w, h, '#1a1a1c'); r(x + 1, y + 1, w - 2, h - 2, '#e8e6e0'); r(x + 2, y + 2, w - 4, h - 4, ['#8a8c90', '#6a6c70', '#a0a2a6', '#7a7c80'][k % 4]);
    if (k % 2 === 0) { r(x + 3, y + h - 6, w - 6, 3, '#2a2b2e'); r(x + 5, y + h - 8, w - 10, 2, '#2a2b2e'); r(x + 4, y + h - 4, 2, 2, '#e0e0e0'); r(x + w - 6, y + h - 4, 2, 2, '#e0e0e0'); } // classic car
    else { r(x + 3, y + 3, w - 6, 3, '#c8c8c4'); r(x + w / 2 - 1, y + 5, 2, h - 9, '#2a2b2e'); }       // figure / pole
  };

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
  g.fillStyle(hex('#c8a45a')).fillEllipse(gx(6) + 24, 8, 64, 16); g.fillStyle(hex('#2a1a10')).fillEllipse(gx(6) + 24, 8, 60, 13);
  const sign = scene.add.text(gx(6) + 24, 8, 'Joe Dunn Arts', { fontFamily: 'Georgia, serif', fontStyle: 'bold italic', fontSize: '8px', color: '#fff4d0', stroke: '#000', strokeThickness: 2 }).setOrigin(0.5).setDepth(2).setResolution(3);
  void sign;
  // Black glass-front cabinets + shelf of electronics, over the cabinet block.
  r(gx(1), T, 4 * T, 2 * T, BLACK); r(gx(1) + 3, T + 3, 26, 14, '#2a3036'); r(gx(3) + 3, T + 3, 26, 14, '#2a3036');
  r(gx(1) + 4, T + 20, 56, 3, '#3a3a3e'); r(gx(1) + 8, T + 14, 10, 4, '#e8e8e8');           // console on the shelf
  // Butcher-block workbench with keyboard + monitor.
  r(gx(5), T + 8, 4 * T, 12, WOOD); r(gx(5), T + 8, 4 * T, 2, '#e2b070'); r(gx(5), T + 20, 4 * T, 8, BLACK);
  r(gx(5) + 6, T + 12, 18, 6, '#1a1a1c'); r(gx(7) + 6, T - 4, 14, 10, '#111');
  // Texaco 'Ethyl' pump: red body, white face, black stripe, star globe.
  pump(gx(9), 2, '#d8281e', '#f4f4f0', '#d8281e'); // Texaco Ethyl pump
  // Round signs on the wall: Sinclair Dino (white/green) + Shell oil; window blind.
  roundSign(gx(10) + 8, 9, 6, '#f4f4f0', '#2a6a4a', 'dino'); // Sinclair Dino
  for (let k = 0; k < 4; k++) r(gx(10) + 18, 3 + k * 3, 10, 1, '#d0d0cc'); r(gx(10) + 17, 2, 12, 12, '#f4f4f0', 0.25); r(gx(10) + 17, 2, 12, 1, '#a8a8a4'); r(gx(10) + 17, 13, 12, 1, '#a8a8a4'); // white window blind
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
  // Lathe on a bench against the west wall: dark cabinet, wood top, gray bed, headstock + chuck, carriage + tool post, tailstock, handwheel.
  const lx = gx(1), ly = gx(4);
  r(lx, ly + 22, 2 * T, 10, '#2a2b2e'); r(lx + 2, ly + 24, 12, 7, '#3a3b3e'); r(lx + 18, ly + 24, 12, 7, '#3a3b3e'); r(lx, ly + 20, 2 * T, 3, '#c9904e'); r(lx, ly + 20, 2 * T, 1, '#e2b070');
  r(lx + 1, ly + 15, 30, 5, '#6a6e72'); r(lx + 1, ly + 15, 30, 1, '#b0b4ba');                         // bed
  r(lx + 1, ly + 3, 10, 13, '#8a9096'); r(lx + 1, ly + 3, 10, 2, '#b0b4ba'); r(lx + 3, ly + 7, 5, 4, '#3a3d42'); r(lx + 3, ly + 5, 4, 1, '#c8201e');   // headstock + gearbox
  r(lx + 11, ly + 6, 4, 8, '#3a3d42'); r(lx + 15, ly + 8, 5, 3, '#c8ccd0');                          // chuck + workpiece
  r(lx + 17, ly + 11, 6, 5, '#7a7e84'); r(lx + 19, ly + 8, 2, 4, '#2a2b2e'); r(lx + 18, ly + 17, 3, 3, '#c8201e'); // carriage, tool post, handwheel
  r(lx + 25, ly + 8, 6, 8, '#8a9096'); r(lx + 22, ly + 10, 3, 3, '#c8ccd0');                           // tailstock + quill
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
  pump(gx(17), 2, '#d8281e', '#f4f4f0', '#2a6ab8'); // Mobilgas pump: red body, white globe with red Pegasus, blue cap
  // Red Texaco barrel with star.
  g.fillStyle(hex('#b81818')).fillEllipse(gx(19) + 8, gx(3) + 9, 14, 14); r(gx(19) + 2, gx(3) + 4, 12, 10, '#d02820'); r(gx(19) + 2, gx(3) + 3, 12, 2, '#f0f0ec'); r(gx(19) + 7, gx(3) + 7, 3, 3, '#f4f0e0');
  // Wood bar: orange-brown top, dark front with mountain/elk logo, black bar shelf + neon + framed B&W photos above.
  r(gx(21), 2 * T + 4, 8 * T, 10, WOOD); r(gx(21), 2 * T + 4, 8 * T, 2, '#e2b070'); r(gx(21), 2 * T + 14, 8 * T, 18, '#7a4a26'); r(gx(21), 2 * T + 14, 8 * T, 2, '#5a3418');
  r(gx(24) + 2, 2 * T + 17, 28, 11, '#e8b040'); r(gx(24) + 4, 2 * T + 19, 24, 7, '#3a6a8a'); r(gx(24) + 10, 2 * T + 21, 10, 5, '#f0e4c0');
  drawMiniFridge(null, 0, g, gx(27), 14);
  // Black-framed stools with wide wood seats.
  for (const x of [22, 24, 26]) { r(gx(x), gx(4) + 2, 16, 5, WOOD); r(gx(x), gx(4) + 2, 16, 1, '#e2b070'); r(gx(x) + 1, gx(4) + 7, 2, 9, IRON); r(gx(x) + 13, gx(4) + 7, 2, 9, IRON); r(gx(x) + 1, gx(4) + 11, 14, 1, IRON); }
  // Wall: neon sign, framed photos, round vintage signs (Pennzoil yellow, Corvette), traffic light.
  r(gx(21) + 4, 3, 22, 8, '#101012'); r(gx(21) + 6, 5, 18, 4, '#ff4a3a');
  for (let k = 0; k < 4; k++) photo(gx(24) + 18 + k * 14, 2, 12, 12, k);
  roundSign(gx(20) + 8, 8, 6, '#f0c020', '#c82018'); // Pennzoil-style yellow round sign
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
}
