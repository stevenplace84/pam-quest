// Guest bedroom art (house screen (2,3): room tiles x33-46, y34-42; wall rows/cols around it).
// Painted from Steve's photos (reference/interior/guest-*.jpg). Collision = GUEST_BED_BLOCKS (hidden).
import Phaser from 'phaser';
import type { Block } from '../map/blocks';

const T = 16, RX = 33, RY = 34; // room origin tile
const OX = RX * T, OY = RY * T;

/** Where the antique baby doll sits on the bed (pillow end). guestDoll.ts draws it here. Tile + pixel centre. */
export const GUEST_DOLL_SPOT = { tx: RX + 4, ty: RY + 7, px: (RX + 4) * T + 8, py: (RY + 7) * T + 12 };

const gb = (x: number, y: number, w: number, h: number): Block => ({ x: RX + x, y: RY + y, w, h, color: '#000', painted: true });
export const GUEST_BED_BLOCKS: Block[] = [
  gb(3, 5, 3, 4),   // brass-and-iron bed
  gb(6, 8, 1, 1),   // bedside bookcase + lamp
  gb(13, 0, 1, 4),  // hat-box tower + oak dresser (east wall)
  gb(0, 1, 1, 3),   // quilt ladder (west wall)
  gb(0, 7, 1, 2),   // blue bin + wrapping paper by the door
];

export function paintGuestBed(scene: Phaser.Scene) {
  const g = scene.add.graphics().setDepth(1);
  const r = (x: number, y: number, w: number, h: number, c: string, a = 1) => { g.fillStyle(parseInt(c.slice(1), 16), a).fillRect(OX + x, OY + y, w, h); };
  const dot = (x: number, y: number, rad: number, c: string) => { g.fillStyle(parseInt(c.slice(1), 16), 1).fillCircle(OX + x, OY + y, rad); };
  const W = 224, H = 144, CREAM = '#e6dac0', CREAM2 = '#d4c7a8', TRIM = '#4a2f1c';

  // olive/khaki carpet with speckle
  r(0, 0, W, H, '#7b7248');
  let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 420; i++) r(Math.floor(rnd() * W), Math.floor(rnd() * H), 1, 1, rnd() < 0.5 ? '#6a6240' : '#8c8456');

  // north wall (row y33), west wall (col x32, except the door rows), east wall (col x47)
  r(0, -16, W, 16, CREAM); r(0, -3, W, 3, TRIM); r(0, -16, W, 1, CREAM2);
  r(-16, 0, 16, H, CREAM); r(-3, 0, 3, H, TRIM); r(-16, 80, 16, 32, '#7b7248'); // door gap shows hall floor
  r(-16, -16, 16, 16, CREAM); r(-4, 78, 4, 2, '#3a2414'); r(-4, 112, 4, 2, '#3a2414');
  r(W, -16, 16, H + 16, CREAM); r(W, 0, 3, H, TRIM);
  for (let x = 0; x < W; x += 44) r(x, -14, 1, 9, CREAM2, 0.6);

  // Van Gogh Irises above the bed
  r(50, -14, 44, 11, '#b88a3a'); r(52, -13, 40, 9, '#4a7a2a'); r(52, -13, 40, 3, '#7a9a3a');
  for (const [x, y] of [[56, -9], [62, -11], [68, -8], [74, -10], [80, -7], [86, -11], [60, -6], [78, -5]]) { r(x, y, 4, 3, '#2a3f9a'); r(x + 1, y - 1, 2, 1, '#5a6ac0'); }
  // stormy seascape
  r(98, -13, 14, 9, '#2a2418'); r(99, -12, 12, 7, '#7a8794'); r(99, -8, 12, 3, '#2f4d5c'); r(101, -9, 4, 1, '#d8e0e4');
  // (wall clock is painted by house.ts at local x7)
  // baby-announcement sampler + baby portrait
  r(144, -14, 16, 11, '#6a4a2a'); r(145, -13, 14, 9, '#efe4c6'); r(148, -11, 8, 1, '#a04a4a'); r(148, -9, 8, 1, '#4a6a9a'); r(150, -7, 4, 1, '#8a7a5a');
  dot(176, -9, 6, '#6a4a2a'); dot(176, -9, 5, '#d8c8a0'); dot(176, -10, 2, '#e8b898');
  r(194, -13, 12, 9, '#3a3a3a'); r(195, -12, 10, 7, '#b0a58a'); r(198, -10, 4, 4, '#6a5a4a');

  const rb = (x: number, y: number, w: number, h: number, c: string, al = 1) => r(x, 80 + 64 - (y + h), w, h, c, al); // bed flipped: headboard on the south wall
  // bed: brass + black iron, brown/slate-blue embroidered comforter
  rb(48, 0, 48, 64, '#3a2a20'); rb(49, 10, 46, 54, '#4a3326');
  rb(52, 20, 40, 30, '#4f5f78'); rb(52, 20, 40, 1, '#6a7a94');
  for (const [x, y] of [[62, 44], [70, 40], [76, 36], [66, 30], [58, 26]]) { rb(x, y, 1, 6, '#e0dccb'); rb(x - 2, y + 1, 2, 1, '#e0dccb'); rb(x + 1, y + 2, 2, 1, '#e0dccb'); }
  rb(48, 0, 48, 3, '#1c1a1a'); rb(48, 0, 2, 64, '#1c1a1a'); rb(94, 0, 2, 64, '#1c1a1a');
  for (let x = 52; x < 94; x += 6) rb(x, 0, 1, 3, '#b88a3a');
  rb(48, 62, 48, 3, '#b88a3a'); rb(47, 60, 4, 5, '#d8aa4a'); rb(93, 60, 4, 5, '#d8aa4a'); rb(49, 65, 2, 3, '#1c1a1a'); rb(93, 65, 2, 3, '#1c1a1a');
  // pillows: slate, red shag, needlepoint, orange
  rb(52, 4, 20, 10, '#3f4a60'); rb(72, 4, 20, 10, '#56637c'); rb(52, 5, 8, 9, '#b0202c'); for (let i = 0; i < 12; i++) rb(52 + (i * 5) % 8, 5 + (i * 3) % 9, 1, 1, '#d84048');
  rb(74, 3, 8, 8, '#c9804a'); rb(62, 12, 22, 9, '#d9c49a'); rb(62, 12, 22, 1, '#8a5a3a'); rb(62, 20, 22, 1, '#8a5a3a');
  for (let i = 0; i < 4; i++) rb(65, 14 + i * 2, 16 - (i % 2) * 4, 1, '#6a4428');
  // "Find smiles inside" photo-canvas boxes at the foot
  rb(54, 44, 36, 14, '#d4d0c4'); rb(54, 38, 36, 12, '#f1efe8'); rb(54, 38, 36, 1, '#ffffff'); rb(60, 42, 24, 1, '#5a6a7a'); rb(64, 45, 16, 1, '#5a6a7a');
  // (the antique doll is drawn by guestDoll.ts at GUEST_DOLL_SPOT)

  const rk = (x: number, y: number, w: number, h: number, c: string) => r(x, y + 128, w, h, c);
  // bedside bookcase (gray-blue) with lamp + cross-stitch
  rk(96, 0, 16, 16, '#6f8296'); rk(97, 2, 14, 13, '#56687a');
  for (const y of [5, 9, 13]) rk(97, y, 14, 1, '#8aa0b4');
  for (let i = 0; i < 6; i++) { rk(98 + i * 2, 6, 2, 3, ['#a04a3a', '#d8b84a', '#3a6a8a'][i % 3]); rk(98 + i * 2, 10, 2, 3, ['#4a7a4a', '#c8c0a0', '#8a4a6a'][i % 3]); }
  rk(103, 0, 2, 3, '#444'); rk(100, -5, 8, 6, '#e8d9a8'); rk(100, -5, 8, 1, '#fff3c8');

  // hat-box tower (east wall, back corner) topped with hats
  const boxes: [number, string, string][] = [[2, '#c9708a', '#e8c0a0'], [-6, '#8ab0a0', '#d8e0c0'], [-14, '#d8b890', '#a04a5a'], [-22, '#c9708a', '#e8d8b0']];
  boxes.forEach(([y, a, b]) => { r(210, y + 2, 12, 12, a); for (let i = 0; i < 12; i += 3) r(210 + i, y + 2, 1, 12, b); r(210, y + 2, 12, 1, '#ffffff', 0.3); });
  r(209, -30, 14, 3, '#e8e8e8'); r(213, -36, 8, 6, '#b0202c'); dot(216, -28, 3, '#6a9a5a'); r(211, -29, 12, 2, '#f0e0c8');

  // oak dresser with tilt mirror, photos, plate
  r(204, 16, 20, 48, '#7a4a22'); r(204, 16, 4, 48, '#5a3416'); r(208, 16, 16, 48, '#a5703a');
  r(206, 18, 4, 14, '#3a2a20'); r(207, 19, 2, 12, '#6a5a50');
  for (const y of [34, 44, 54]) { r(208, y, 16, 1, '#7a4a22'); r(214, y + 4, 4, 1, '#d8aa4a'); }
  r(210, 36, 8, 6, '#3a2a20'); r(211, 37, 6, 4, '#c0b090'); dot(218, 22, 4, '#e8d9b0');
  r(210, 26, 6, 5, '#e8d9a8'); r(212, 27, 2, 3, '#7a5a3a');

  // wall frames on east wall + west-wall gallery (marriage certificate + b/w photos) + closet door
  for (const [y, h] of [[24, 14], [50, 12]] as [number, number][]) { r(W + 4, y, 8, h, '#c9a24a'); r(W + 5, y + 1, 6, h - 2, '#6a6a60'); }
  r(-13, 22, 11, 16, '#c9a24a'); r(-12, 23, 9, 14, '#efe6cc'); r(-10, 26, 5, 1, '#6a3a3a'); r(-10, 29, 5, 1, '#6a6a6a'); r(-10, 32, 5, 1, '#6a6a6a');
  for (const y of [42, 52, 62, 72]) { r(-11, y, 7, 7, '#2a2a2a'); r(-10, y + 1, 5, 5, y % 20 ? '#9a9a90' : '#b0b0a8'); }
  r(-14, 116, 12, 28, '#f1ede0'); for (const y of [118, 132]) { r(-12, y, 8, 11, '#d8d2c0'); r(-11, y + 1, 6, 9, '#f6f2e6'); } r(-4, 130, 1, 3, '#b88a3a');

  // window with gold/olive pleated curtain on the east wall
  r(W + 1, 74, 2, 52, '#2e2e2e'); r(W + 5, 80, 9, 40, '#a9c4d6'); r(W + 5, 80, 1, 40, '#e8f1f6'); r(W + 5, 99, 9, 2, '#e8dcc0');
  for (const y0 of [76, 110]) for (let i = 0; i < 14; i += 2) { r(W + 3, y0 + i, 11, 1, '#a8933f'); r(W + 3, y0 + i + 1, 11, 1, '#8d7e35'); }

  // quilt ladder (west wall, y16-64) with quilts + two teddy bears on top
  r(2, 16, 2, 48, '#6a4426'); r(12, 16, 2, 48, '#6a4426');
  for (let y = 20; y < 64; y += 9) r(2, y, 12, 1, '#8a5e36');
  r(4, 22, 8, 10, '#a82a30'); r(4, 32, 8, 10, '#e8e2d0'); r(4, 42, 8, 11, '#1c2a4a'); r(4, 53, 8, 9, '#c88a3a');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) r(5 + j * 4, 23 + i * 10, 3, 3, '#1c2a4a');
  dot(5, 15, 3, '#8a5a30'); dot(11, 15, 3, '#a8703a'); dot(4, 12, 1.2, '#8a5a30'); dot(12, 12, 1.2, '#a8703a');

  // door-side clutter: blue bin + Christmas wrapping-paper rolls
  r(0, 126, 15, 18, '#2f5fa8'); r(0, 126, 15, 2, '#4a7ac0'); r(2, 128, 11, 1, '#1f3f78');
  for (const [x, c] of [[3, '#b0202c'], [7, '#2e7a3e'], [11, '#b0202c']] as [number, string][]) { r(x, 114, 3, 16, '#f1efe8'); for (let y = 114; y < 130; y += 4) r(x, y, 3, 2, c); }
}
