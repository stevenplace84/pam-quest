// Laundry room art, painted procedurally from Steve's photos (reference/interior/laundry-*.jpg):
// gray-blue walls, cream square tile, white exterior doors with blinds + black mats (north = driveway,
// south = backyard), striped runner, white raised-panel cabinets with navy-black granite, black Liberty gun safe,
// stacked silver washer/dryer on the east wall, curios and wall bits. One canvas ('laundry-art') over screen (0,1).
// All coordinates below are GLOBAL house tiles; the room floor is x5-10, y12-20, exits at x7-8 (y11 north, y21 south).
import Phaser from 'phaser';
import type { Block } from '../map/blocks';

const T = 16;
const OX = 0, OY = 11; // top-left tile of the laundry screen
export const LAUNDRY_BLOCKS: Block[] = [
  { x: 5, y: 12, w: 1, h: 8, color: '#ffffff', label: 'cabs', painted: true },   // safe + tall cabinets + counter run (west wall)
  { x: 10, y: 15, w: 1, h: 3, color: '#c3c7cd', label: 'W/D', painted: true },   // shelf + stacked washer/dryer (east wall)
];
/** Paired doorways: laundry east wall (x11,y19-20, south end) <-> kitchen west wall (x15,y12-13, north end). Pam lands one tile inside the other room. */
export const LAUNDRY_KITCHEN_LINKS = [
  { x: 11, y: 19, w: 1, h: 2, to: { x: 16, y: 12 } },
  { x: 15, y: 12, w: 1, h: 2, to: { x: 10, y: 19 } },
];
/** Tiles of the striped runner (footsteps sound like carpet). */
export const LAUNDRY_RUG = { x: 8, y: 14, h: 5 };

let seed = 11;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

const WALL = '#8993ad', WALL_D = '#6f7a96', TRIM = '#4a2a1c', TRIM_L = '#6a3d29';
const WHITE = '#f3f1ea', WHITE_D = '#d4d0c3', WHITE_S = '#b9b5a8';
const GR = '#1f212b';

export function paintLaundry(scene: Phaser.Scene, rows: string[]): void {
  if (scene.textures.exists('laundry-art')) scene.textures.remove('laundry-art');
  const tex = scene.textures.createCanvas('laundry-art', 16 * T, 11 * T);
  if (!tex) return;
  const c = tex.getContext();
  // r(): rect in px relative to global tile (gx,gy)
  const r = (gx: number, gy: number, x: number, y: number, w: number, h: number, col: string) => {
    c.fillStyle = col; c.fillRect(Math.round((gx - OX) * T + x), Math.round((gy - OY) * T + y), w, h);
  };
  const disc = (gx: number, gy: number, cx: number, cy: number, rad: number, col: string) => {
    c.fillStyle = col; c.beginPath(); c.arc((gx - OX) * T + cx, (gy - OY) * T + cy, rad, 0, 7); c.fill();
  };
  const ch = (x: number, y: number) => rows[y]?.[x];
  const isFloor = (x: number, y: number) => ch(x, y) === '.' || ch(x, y) === 'E';

  // Walls + floor for the laundry room and the corridor to the kitchen (x4-15).
  for (let y = 11; y <= 21; y++) for (let x = 4; x <= 15; x++) {
    const k = ch(x, y);
    if (k === '.' ) {
      r(x, y, 0, 0, T, T, (x + y) % 2 ? '#e6dcc6' : '#eadfca');
      r(x, y, T - 1, 0, 1, T, '#c9b99a'); r(x, y, 0, T - 1, T, 1, '#c9b99a'); // beige grout
      if (rnd() < 0.5) r(x, y, 3 + (rnd() * 9 | 0), 3 + (rnd() * 9 | 0), 1, 1, '#d8ccb0');
    } else if (k === '#') {
      if (x < 5 || x > 15 || ![-1,0,1].some(dy => [-1,0,1].some(dx => isFloor(x + dx, y + dy)))) continue;
      r(x, y, 0, 0, T, T, WALL);
      for (let i = 0; i < 6; i++) r(x, y, rnd() * 15 | 0, rnd() * 15 | 0, 1, 1, WALL_D);
      if (isFloor(x, y + 1)) r(x, y, 0, T - 3, T, 3, TRIM);          // baseboards on the side facing the room
      if (isFloor(x, y - 1)) r(x, y, 0, 0, T, 3, TRIM);
      if (isFloor(x + 1, y)) r(x, y, T - 3, 0, 3, T, TRIM);
      if (isFloor(x - 1, y)) r(x, y, 0, 0, 3, T, TRIM);
    }
  }
  r(11, 19, 0, 0, 3, T, TRIM_L); r(11, 20, 0, 0, 3, T, TRIM_L); r(15, 12, T - 3, 0, 3, T, TRIM_L); r(15, 13, T - 3, 0, 3, T, TRIM_L); // door casings on both linked openings

  // Exterior doors (x7-8): dark-wood frame, white door, half window with mini-blinds, knob.
  for (const y of [11, 21]) {
    r(7, y, 0, 0, 2 * T, T, TRIM);
    r(7, y, 2, 1, 2 * T - 4, T - 2, WHITE);
    r(7, y, 8, 3, 16, 9, '#dfe6ec');
    for (let i = 0; i < 9; i += 2) r(7, y, 8, 3 + i, 16, 1, '#c3c9cf');
    r(7, y, 8, 3, 16, 1, WHITE_S); r(7, y, 8, 11, 16, 1, WHITE_S);
    r(7, y, 27, 8, 2, 2, '#b9b9b9');
  }
  // Black doormats inside each exterior door.
  r(7, 12, 2, 1, 28, 9, '#1b1b1e'); r(7, 12, 3, 2, 26, 1, '#2a2a2e');
  r(7, 20, 2, 7, 28, 8, '#1b1b1e'); r(7, 20, 3, 13, 26, 1, '#2a2a2e');
  // Multicolor striped runner (x8, y14-18): red / olive / gold / brown.
  const bands = ['#a8452a', '#7b7b36', '#c9962f', '#5a3a22', '#8d3a22', '#9a8a3a'];
  r(8, 14, 1, 0, 14, 5 * T, '#3a2417');
  for (let y = 0; y < 5 * T; y += 3) r(8, 14, 2, y, 12, 3, bands[(y / 3 | 0) % bands.length]);
  for (let y = 0; y < 5 * T; y += 5) { r(8, 14, 0, y, 1, 2, '#e8d9b0'); r(8, 14, 15, y, 1, 2, '#e8d9b0'); }

  // ---- West wall run (x5, y12-19): safe, tall cabinets, base cabinets + navy granite. Cabinet faces point east.
  const FACE = 5;
  // Liberty gun safe (y12-13): black body, keypad, Statue of Liberty logo.
  r(5, 12, 0, 0, T, 2 * T, '#16171b'); r(5, 12, 1, 1, T - 2, 2 * T - 2, '#202227');
  r(5, 12, T - 6, 0, 6, 2 * T, '#2c2e35'); r(5, 12, T - 6, 0, 1, 2 * T, '#4a4d57');
  r(5, 12, T - 4, 12, 3, 2, '#37e08a'); r(5, 12, T - 4, 20, 2, 5, '#9aa0aa'); // keypad glow + handle
  for (const [x, y, w, h] of [[4, 14, 1, 1], [3, 15, 3, 3], [4, 18, 1, 5], [3, 23, 3, 1], [6, 15, 1, 3], [2, 16, 2, 1]] as number[][]) r(5, 12, x, y, w, h, '#d9dde2'); // tiny lady Liberty
  r(5, 12, 2, 4, 3, 2, '#c33a2a'); r(5, 12, 7, 5, 4, 3, '#c9a874'); // can + bread bag on top
  // Tall pantry-style cabinets (y14-15): white tops crowded with curios.
  r(5, 14, 0, 0, T, 2 * T, WHITE); r(5, 14, 0, 0, T, 1, WHITE_D);
  r(5, 14, T - FACE, 0, FACE, 2 * T, WHITE_D); r(5, 14, T - FACE, 0, 1, 2 * T, WHITE_S);
  r(5, 14, T - 4, T - 1, 2, 3, WHITE_S);
  disc(5, 14, 4, 4, 3, '#c9a23a'); disc(5, 14, 4, 4, 1.4, '#7a5a14');        // brass vase
  disc(5, 14, 8, 8, 2.6, '#d8b24a'); disc(5, 14, 8, 8, 1, '#7a5a14');
  r(5, 14, 1, 10, 6, 5, '#2f8a4a'); r(5, 14, 2, 11, 4, 3, WHITE);            // small green chair
  c.fillStyle = '#1d2a6a'; c.beginPath(); c.moveTo((5 - OX) * T + 2, (15 - OY) * T + 12); c.lineTo((5 - OX) * T + 10, (15 - OY) * T + 6); c.lineTo((5 - OX) * T + 10, (15 - OY) * T + 15); c.fill(); // folded flag case
  r(5, 15, 5, 8, 2, 2, '#ffffff'); r(5, 15, 7, 10, 1, 1, '#ffffff'); r(5, 15, 6, 12, 1, 1, '#c33a2a');
  disc(5, 15, 10, 3, 2.5, '#a8743a'); disc(5, 15, 6, 2, 2, '#8a5a2a');        // baskets
  r(5, 14, 9, 1, 2, 2, '#e07a18'); r(5, 14, 11, 3, 2, 2, '#b8321e'); r(5, 14, 7, 5, 2, 2, '#e8a028'); // fall flowers
  for (let i = 0; i < 2; i++) { r(5, 14 + i, T - FACE + 1, 2, 3, T - 5, WHITE); r(5, 14 + i, T - FACE + 1, 2, 3, 1, WHITE_S); r(5, 14 + i, T - FACE + 1, T - 4, 3, 1, WHITE_S); }
  // Counter run (y16-19): navy-black granite top, white base-cabinet faces.
  r(5, 16, 0, 0, T, 4 * T, GR);
  for (let i = 0; i < 4 * T * 3; i++) r(5, 16, rnd() * (T - FACE) | 0, rnd() * 4 * T | 0, 1, 1, rnd() < 0.5 ? '#5d6178' : '#8a8fa8');
  r(5, 16, T - FACE - 1, 0, 1, 4 * T, '#0c0d12');
  r(5, 16, T - FACE, 0, FACE, 4 * T, WHITE); r(5, 16, T - FACE, 0, 1, 4 * T, WHITE_S);
  for (let i = 0; i < 4; i++) { r(5, 16 + i, T - FACE + 1, 1, 3, T - 2, WHITE_D); r(5, 16 + i, T - 2, 6, 1, 4, '#9aa0a8'); r(5, 16 + i, T - FACE, 0, FACE, 1, WHITE_S); }
  // Counter goods
  r(5, 16, 0, 2, 9, 12, '#1a2142'); r(5, 16, 0, 4, 9, 1, '#2a3566'); r(5, 16, 2, 8, 6, 1, '#10152b'); // navy cloth draped
  r(5, 17, 1, 3, 8, 10, '#3b2415'); r(5, 17, 2, 1, 6, 3, '#4a2e1a'); disc(5, 17, 5, 8, 3.2, '#e8dcb8'); r(5, 17, 5, 5, 1, 3, '#2a1a10'); r(5, 17, 5, 8, 2, 1, '#2a1a10'); // mantel clock
  r(5, 18, 2, 7, 9, 3, '#d02820'); r(5, 18, 4, 5, 4, 3, '#e8402e'); r(5, 18, 5, 4, 2, 2, WHITE); disc(5, 18, 4, 11, 1.3, '#111'); disc(5, 18, 9, 11, 1.3, '#111'); // red Santa car
  r(5, 19, 0, 1, 11, 14, '#7a5a38'); r(5, 19, 1, 2, 9, 12, '#1e2622'); // chalkboard tray
  for (const [x, y, w] of [[2, 4, 5], [4, 7, 6], [2, 10, 4]]) r(5, 19, x, y, w, 1, '#e8e8e0');
  disc(5, 19, 3, 14, 0, '#fff'); r(5, 19, 8, 12, 4, 2, '#cfa86a'); // bowl
  // ---- East wall: shelf (y15) and stacked silver washer/dryer (y16-17), fronts face west.
  r(10, 15, 0, 0, T, T, WHITE); r(10, 15, 0, 0, 1, T, WHITE_S); r(10, 15, 0, T - 2, T, 2, WHITE_D);
  r(10, 15, 3, 3, 3, 8, '#2a6fd0'); r(10, 15, 7, 5, 3, 6, '#f0f4f8'); r(10, 15, 11, 4, 3, 7, '#e8801c'); // detergent bottles
  r(10, 16, 0, 0, T, 2 * T, '#c3c7cd');
  for (let y = 0; y < 2 * T; y++) { r(10, 16, 0, y, T, 1, `rgb(${170 + (y % 9) * 3},${176 + (y % 9) * 3},${186 + (y % 9) * 3})`); }
  r(10, 16, 0, 0, 6, 2 * T, '#8e949b'); r(10, 16, 0, 0, 1, 2 * T, '#e6e9ec');
  for (const cy of [8, 24]) { disc(10, 16, 3, cy, 4, '#5d646c'); disc(10, 16, 3, cy, 3, '#1c2128'); disc(10, 16, 2.2, cy - 1, 1, '#4a5a6a'); }
  r(10, 16, 9, 12, 5, 8, '#6b717a'); r(10, 16, 10, 14, 2, 1, '#37e08a'); r(10, 16, 10, 17, 1, 1, '#ff7a3a'); // control panel
  r(10, 17, 0, 0, T, 1, '#6b717a');

  // ---- Wall bits (north y11 / south y21 / west x4)
  r(6, 11, 3, 4, 10, 6, '#8a5a34'); r(6, 11, 4, 5, 8, 4, '#d8b97a'); r(6, 11, 5, 6, 6, 1, '#5a3a20'); r(6, 11, 6, 8, 4, 1, '#5a3a20'); // 'Welcome' plate
  disc(9, 11, 8, 6, 4.2, '#6b3f22'); disc(9, 11, 8, 6, 3, '#eee6cc'); r(9, 11, 8, 3, 1, 4, '#222'); r(9, 11, 7, 12, 2, 2, '#6b3f22'); // barometer
  r(9, 21, 5, 2, 5, 11, '#c8261c'); r(9, 21, 5, 2, 5, 2, '#222'); r(9, 21, 4, 4, 1, 3, '#222'); // fire extinguisher
  r(10, 21, 5, 2, 3, 3, '#2d7fd6'); r(10, 21, 6, 5, 1, 9, '#444');                              // blue fly swatter on a hook
  r(6, 21, 3, 2, 10, 12, '#4a2a6a'); r(6, 21, 4, 3, 8, 10, '#2f7a3a'); r(6, 21, 7, 4, 2, 8, '#e0b030'); r(6, 21, 5, 6, 6, 2, '#e0b030'); // Mardi Gras fleur-de-lis
  r(5, 21, 1, 3, 14, 10, '#6b4a2a'); r(5, 21, 2, 4, 12, 8, '#a8c4d8'); r(5, 21, 2, 8, 12, 4, '#7a9a4a'); r(5, 21, 8, 6, 3, 4, '#d8b050'); // framed landscape
  r(5, 11, 2, 2, 12, 11, '#a8742e'); r(5, 11, 3, 3, 10, 9, '#3a2a1e'); for (let i = 0; i < 6; i++) r(5, 11, 4 + (i % 3) * 3, 4 + (i / 3 | 0) * 4, 2, 2, ['#e8e0c0', '#4a7ab0', '#c8a040'][i % 3]); // amber curio shadow box

  tex.refresh();
  scene.add.image(OX * T, OY * T, 'laundry-art').setOrigin(0).setDepth(5);
}

interface Api { interactables: { add(i: any): any }; dialog: { open(t: string, top?: boolean): void } }
const SPOTS: { x: number; y: number; lines: string[]; reach?: number }[] = [
  { x: 5.5, y: 13, lines: ['A Liberty gun safe.\nIt is locked. Pam does\nnot know the code.', 'Snacks live on top.\nThe good stuff lives\ninside. Maybe.'] },
  { x: 5.5, y: 17.5, lines: ['An antique mantel clock.\nIt ticks. Mostly\non time.'] },
  { x: 5.5, y: 18.6, lines: ['A little red Santa car.\nIt is only December\nin here.'] },
  { x: 5.5, y: 19.5, lines: ['The chalkboard reads:\nDecember. Christmas\nis the 25th!'] },
  { x: 10.5, y: 16.8, lines: ['Stacked washer and\ndryer. One of them\neats socks.', 'The dryer is done.\nIt has been done\nfor a while.'] },
  { x: 9.5, y: 11.5, lines: ['A barometer. It says\nchange. Sounds right.'] },
  { x: 9.5, y: 21.5, lines: ['Fire extinguisher and\na fly swatter. Pam is\nready for anything.'] },
  { x: 6.5, y: 21.5, lines: ['Mardi Gras fleur-de-lis.\nLaissez les bons\ntemps rouler!'] },
  { x: 6.5, y: 11.5, lines: ['Welcome! Please wipe\nyour feet. Joe\nwill not.'] },
];
export function setupLaundry(api: Api): void {
  for (const s of SPOTS) {
    let k = 0;
    api.interactables.add({
      center: () => ({ x: s.x * T, y: s.y * T }), reach: s.reach ?? 22,
      onInteract: () => api.dialog.open(s.lines[k++ % s.lines.length]),
    });
  }
}
