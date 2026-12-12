import Phaser from 'phaser';
import { TILE, SCREEN_COLS, SCREEN_ROWS } from '../config';
import type { Block } from '../map/blocks';
import type { Interactables } from '../interact';

// Living room, BOTTOM screen (house screen (2,1): tiles x32..47, y11..21). Painted from Steve's photos
// (walnut paneling, beige carpet, cream leather sofa, dark brown sectional, mid-century coffee table).
// Local tile coords (lx,ly) are relative to the screen; floor is lx0..14, ly0..9; east wall lx15, south wall ly10.
const SX = 2 * SCREEN_COLS, SY = 1 * SCREEN_ROWS;
const W = SCREEN_COLS * TILE, H = SCREEN_ROWS * TILE;

const fb = (lx: number, ly: number, w: number, h: number, color: string): Block => ({ x: SX + lx, y: SY + ly, w, h, color, painted: true });
export const LIVING_BOTTOM_BLOCKS: Block[] = [
  // Rows ly8-9 are the foyer: tile floor lx9-14, front door in the east wall (lx15), console + coat rack on the south wall.
  fb(11, 9, 2, 1, '#3a2a1e'),  // foyer console table
  fb(10, 9, 1, 1, '#2a1d14'),   // coat rack
  fb(1, 6, 2, 1, '#3a2a1e'),   // record player console
  fb(4, 6, 1, 1, '#efece4'),   // white-topped side table (tissue box, mug)
  fb(5, 5, 6, 2, '#ece1c3'),   // large white Italian leather sofa (4-seater)
  fb(2, 2, 2, 2, '#ece1c3'),   // matching single-seat leather chair
  fb(4, 3, 1, 1, '#ece1c3'),   // ottoman
  fb(6, 2, 3, 2, '#7a4f2e'),   // mid-century coffee table
  fb(14, 3, 1, 1, '#efe3bd'),  // table lamp (SE)
];
/** Reserved spot (global tile rect) for the future record player; Steve will add the music swap. */
export const RECORD_PLAYER_SPOT = { tx: SX + 1, ty: SY + 6, w: 2, h: 1 };

const px = (lx: number, ly: number) => ({ x: (SX + lx) * TILE + TILE / 2, y: (SY + ly) * TILE + TILE / 2 });

/** Paints the screen into a texture and registers the E interactions. `say` opens a dialog box. */
export function decorateLivingBottom(scene: Phaser.Scene, interactables: Interactables, say: (t: string) => void) {
  const key = 'living-bottom';
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, W, H)!;
  const c = tex.getContext();
  const R = (x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Carpet (warm beige, speckled) over the whole screen, then walls.
  R(0, 0, W, H, '#c8bc9c');
  for (let i = 0; i < 900; i++) R(Math.floor(rnd() * W), Math.floor(rnd() * H), 1, 1, rnd() < 0.5 ? '#bbb08f' : '#d4c9aa');
  const paneled = (x: number, y: number, w: number, h: number) => {
    R(x, y, w, h, '#5b3a25');
    for (let xx = x; xx < x + w; xx += 4) { R(xx, y, 1, h, '#472b1a'); R(xx + 2, y, 1, h, '#6a4630'); }
  };
  paneled(15 * TILE, 0, TILE, H);       // east wall
  paneled(0, 10 * TILE, W, TILE);       // south wall
  R(0, 10 * TILE, W, 2, '#2f1c10');     // baseboard shadow
  R(15 * TILE, 0, 2, 10 * TILE, '#2f1c10');

  // East window (royal-blue curtains, white blinds), rows 1..4.
  R(15 * TILE + 3, TILE + 2, 11, 4 * TILE - 4, '#f1f1ec');
  for (let y = TILE + 4; y < 5 * TILE - 4; y += 3) R(15 * TILE + 3, y, 11, 1, '#cfcfc8');
  R(15 * TILE + 1, TILE, 4, 4 * TILE, '#1f3a8a'); R(15 * TILE + 12, TILE, 4, 4 * TILE, '#1f3a8a');
  R(15 * TILE + 2, TILE, 1, 4 * TILE, '#2d4fb0'); R(15 * TILE + 13, TILE, 1, 4 * TILE, '#2d4fb0');
  // South wall framed dark abstract art (two frames) between/over the seating.
  const frame = (x: number, w: number, a: string, b: string) => {
    R(x, 10 * TILE + 2, w, 12, '#17100b'); R(x + 2, 10 * TILE + 4, w - 4, 8, a);
    R(x + 4, 10 * TILE + 6, w / 2, 4, b); R(x + w / 2 + 3, 10 * TILE + 5, 4, 6, '#9a3a22');
  };
  frame(5 * TILE, 28, '#2a2d3a', '#41506a'); frame(10 * TILE, 36, '#2b2622', '#5a6a8a');

  // Record player console (lx1-2, ly7): dark wood, turntable top.
  const cx = 1 * TILE, cy = 6 * TILE;
  R(cx, cy, 2 * TILE, TILE, '#3a2a1e'); R(cx, cy, 2 * TILE, 2, '#5a4130');
  R(cx + 3, cy + 3, 12, 9, '#14100c'); R(cx + 5, cy + 4, 8, 7, '#1d1d1f'); R(cx + 8, cy + 7, 2, 2, '#c9a24a');
  R(cx + 18, cy + 4, 10, 6, '#7a6a52');

  // Side table (white top, tissue box, black mug) lx4 ly7.
  const tx = 4 * TILE, ty = 6 * TILE;
  R(tx, ty, TILE, TILE, '#efece4'); R(tx, ty + 14, TILE, 2, '#3a2a1e');
  R(tx + 2, ty + 3, 7, 5, '#d8c4cc'); R(tx + 3, ty + 2, 5, 1, '#f4f4f0'); R(tx + 10, ty + 7, 4, 5, '#161616'); R(tx + 10, ty + 7, 4, 1, '#444');

  // White Italian leather pieces. Sofa: lx5-10, ly6-7, back toward the south, facing north.
  const BODY = '#efe5c7', SHADE = '#cfc29e', ARM = '#e2d6b4';
  const sx = 5 * TILE, sy = 5 * TILE, sw = 6 * TILE, sh = 2 * TILE;
  R(sx, sy, sw, sh, SHADE); R(sx + 1, sy + 17, sw - 2, 14, '#f5ecd0'); R(sx + 1, sy + 17, sw - 2, 1, '#fff9e6'); // back (south side)
  R(sx + 8, sy + 2, sw - 16, 15, BODY);                                       // seat
  for (let i = 1; i < 4; i++) R(sx + 8 + i * ((sw - 16) / 4) | 0, sy + 2, 1, 15, SHADE); // 4 cushions
  R(sx, sy, 8, sh, ARM); R(sx + sw - 8, sy, 8, sh, ARM); R(sx, sy, 8, 1, '#fff6dc'); R(sx + sw - 8, sy, 8, 1, '#fff6dc');
  R(sx + sw - 7, sy + 8, 5, 2, '#222'); R(sx + sw - 6, sy + 8, 1, 1, '#c33'); // TV remote on the arm
  // Matching single chair lx2-3, ly3-4 (faces east) + ottoman lx4 ly4.
  const ex = 2 * TILE, ey = 2 * TILE;
  R(ex, ey, 2 * TILE, 2 * TILE, SHADE); R(ex + 1, ey + 1, 9, 2 * TILE - 2, '#f5ecd0'); R(ex + 10, ey + 5, 20, 22, BODY);
  R(ex + 10, ey, 20, 5, ARM); R(ex + 10, ey + 27, 20, 5, ARM);
  const ox = 4 * TILE, oy = 3 * TILE;
  R(ox + 1, oy + 2, 14, 13, SHADE); R(ox + 2, oy + 2, 12, 11, BODY); R(ox + 3, oy + 3, 10, 1, '#fff9e6');

  // Foyer (lx9-14, ly8-9): cream/gray tile checker, coir mat, purple front door in the east wall.
  const fy = 8 * TILE;
  const foyerCell = (lx: number, ly: number) => lx >= 10 && lx <= 14 && (ly >= 8 || (ly === 7 && lx <= 12));
  for (let ly = 7; ly <= 9; ly++) for (let lx = 10; lx <= 14; lx++) if (foyerCell(lx, ly))
    for (let yy = 0; yy < TILE; yy += 8) for (let xx = 0; xx < TILE; xx += 8)
      R(lx * TILE + xx, ly * TILE + yy, 8, 8, ((lx * 2 + ly * 2 + xx / 8 + yy / 8) % 2) ? '#c9c4b6' : '#e6e1d2');
  // Walls around the foyer: a partition on its west side (lx9) and a short return by the door (lx13-14, ly7),
  // so the entry is a little vestibule and the kitchen is not in plain view from the front door.
  paneled(9 * TILE, 7 * TILE, TILE, 3 * TILE); R(9 * TILE + 14, 7 * TILE, 2, 3 * TILE, '#2f1c10');
  paneled(13 * TILE, 7 * TILE, 2 * TILE, TILE); R(13 * TILE, 7 * TILE + 14, 2 * TILE, 2, '#2f1c10');
  R(9 * TILE, 7 * TILE, TILE, 2, '#8a6a48'); R(13 * TILE, 7 * TILE, 2 * TILE, 2, '#8a6a48');
  const mx = 13 * TILE + 3, my = fy + 4; R(mx, my, 24, 24, '#4a3a26');
  for (let yy = 0; yy < 24; yy += 2) R(mx, my + yy, 24, 1, '#5e4a31'); R(mx, my, 24, 1, '#2f2417'); R(mx, my + 23, 24, 1, '#2f2417');
  const dx = 15 * TILE, dy = 8 * TILE;                      // front door (top-down in the wall column)
  R(dx, dy, TILE, 2 * TILE, '#efe6cc'); R(dx, dy, TILE, 1, '#b8ad8c'); R(dx, dy + 2 * TILE - 1, TILE, 1, '#b8ad8c');
  R(dx + 3, dy + 2, 11, 2 * TILE - 4, '#4b1f6e'); R(dx + 3, dy + 2, 2, 2 * TILE - 4, '#6a3a92'); R(dx + 12, dy + 2, 2, 2 * TILE - 4, '#2f1146');
  R(dx + 6, dy + 8, 5, 16, '#cfe0e8'); R(dx + 6, dy + 8, 5, 2, '#fff'); R(dx + 8, dy + 8, 1, 16, '#6a3a92');   // window
  R(dx + 5, dy + 15, 2, 2, '#c9a24a');                                                                      // brass knob
  // Console table (lx11-12, ly9): dark wood, brass key bowl, keys, little lamp.
  const cox = 11 * TILE, coy = 9 * TILE;
  R(cox, coy, 2 * TILE, TILE, '#3a2a1e'); R(cox, coy, 2 * TILE, 2, '#5a4130'); R(cox, coy + 14, 2 * TILE, 2, '#241810');
  R(cox + 4, coy + 5, 9, 6, '#b8923a'); R(cox + 5, coy + 5, 7, 2, '#e0c060'); R(cox + 6, coy + 7, 2, 1, '#cfcfcf'); R(cox + 9, coy + 7, 2, 1, '#cfcfcf');
  R(cox + 20, coy + 7, 6, 5, '#efe3bd'); R(cox + 21, coy + 3, 4, 4, '#3a2a1e');
  // Coat rack (lx9, ly9) from above: pole, hooks, a coat and a sun hat.
  const crx = 10 * TILE, cry = 9 * TILE;
  R(crx + 6, cry + 6, 4, 4, '#1a120b'); R(crx + 7, cry + 7, 2, 2, '#4a3220'); R(crx + 3, cry + 7, 3, 2, '#1a120b'); R(crx + 10, cry + 7, 3, 2, '#1a120b');
  R(crx + 1, cry + 2, 6, 8, '#5a6a7a'); R(crx + 11, cry + 3, 4, 6, '#a8603a'); R(crx + 2, cry + 3, 4, 2, '#7c8c9c');

  // Coffee table (mid-century wood) lx6-8, ly3-4: vase of orange/yellow/purple flowers + a stack of books.
  const kx = 6 * TILE, ky = 2 * TILE;
  R(kx + 1, ky + 3, 3 * TILE - 2, 2 * TILE - 6, '#7a4f2e'); R(kx + 2, ky + 4, 3 * TILE - 4, 2 * TILE - 8, '#8c5d38');
  R(kx + 1, ky + 2 * TILE - 4, 3 * TILE - 2, 2, '#4a2e1b');
  R(kx + 6, ky + 12, 12, 4, '#2d4a6a'); R(kx + 6, ky + 15, 12, 3, '#9a3a22'); R(kx + 7, ky + 13, 10, 1, '#e8e0cc'); // books
  R(kx + 28, ky + 10, 8, 12, '#cfe0e0'); R(kx + 29, ky + 12, 6, 8, '#a9c4c8');                                     // vase
  for (const [fx, fy, col] of [[24, 2, '#e8812a'], [30, 0, '#f2c230'], [35, 3, '#8a5aa8'], [27, 6, '#f2c230'], [33, 7, '#e8812a'], [23, 8, '#8a5aa8']] as [number, number, string][])
    R(kx + fx, ky + fy, 6, 5, col);
  R(kx + 31, ky + 6, 2, 5, '#4a7a3a');

  // Table lamp (cream shade) on a little stand, lx14 ly3, SE.
  const lx = 14 * TILE, ly = 3 * TILE;
  R(lx + 3, ly + 10, 10, 5, '#3a2a1e'); R(lx + 7, ly + 6, 2, 5, '#2a1d14'); R(lx + 2, ly + 1, 12, 7, '#efe3bd'); R(lx + 3, ly + 2, 10, 2, '#fff6d8');
  tex.refresh();

  const img = scene.add.image(SX * TILE, SY * TILE, key).setOrigin(0).setDepth(1);
  void img;

  const rot = (lines: string[]) => { let i = 0; return () => say(lines[i++ % lines.length]); };
  const add = (lx: number, ly: number, reach: number, onInteract: () => void) => {
    const p = px(lx, ly); interactables.add({ center: () => p, reach, onInteract });
  };
  add(8, 6, 36, rot(['A big white Italian leather sofa. The remote is perched on the arm.', 'Pam is on a quest. No naps. Maybe one tiny nap.']));
  add(3, 3, 26, rot(['A matching leather chair. Joe claims it is his.', 'The ottoman is the perfect footrest. Quest paused. Briefly.']));
  add(7.5, 2.5, 30, rot(['Orange, yellow and purple flowers. They smell lovely.', 'A little stack of books sits by the vase. Cozy reading.']));
  add(12, 9, 28, rot(['A little brass bowl for keys. Pam\'s keys are, of course, missing.', 'Mail, a mint, and one lonely car key. Quest supplies!']));
  add(10, 9, 22, () => say('The coat rack wears a jacket and a hat. Looks like a tiny, very still Joe.'));
  const rp = px(2, 6.5); interactables.add({ center: () => ({ x: rp.x - 8, y: rp.y }), reach: 30, onInteract: () => say('The record player is silent for now.') });
}
