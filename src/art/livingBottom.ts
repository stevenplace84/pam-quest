import Phaser from 'phaser';
import { TILE, SCREEN_COLS, SCREEN_ROWS } from '../config';
import type { Block } from '../map/blocks';
import type { Interactables } from '../interact';

// Living room, BOTTOM screen (house screen (2,1): tiles x32..47, y11..21). Painted from Steve's photos
// (walnut paneling, beige carpet, cream leather sofa, dark brown sectional, mid-century coffee table).
// Local tile coords (lx,ly) are relative to the screen; floor is lx0..14, ly0..9; east wall lx15, south wall ly10.
const SX = 2 * SCREEN_COLS, SY = 1 * SCREEN_ROWS;
const W = SCREEN_COLS * TILE, H = SCREEN_ROWS * TILE;

const fb = (lx: number, ly: number, w: number, h: number, color: string): Block => ({ x: SX + lx, y: SY + ly, w, h, color });
export const LIVING_BOTTOM_BLOCKS: Block[] = [
  fb(1, 9, 2, 1, '#3a2a1e'),   // record player console (south wall)
  fb(3, 9, 1, 1, '#efece4'),   // white-topped side table (tissue box, mug)
  fb(4, 8, 4, 2, '#ece1c3'),   // cream leather sofa
  fb(8, 8, 7, 2, '#4a3a30'),   // dark brown sectional (south run)
  fb(13, 6, 2, 2, '#4a3a30'),  // sectional return along the east side
  fb(6, 5, 3, 2, '#7a4f2e'),   // mid-century coffee table
  fb(14, 5, 1, 1, '#efe3bd'),  // table lamp (SE)
];
/** Reserved spot (global tile rect) for the future record player; Steve will add the music swap. */
export const RECORD_PLAYER_SPOT = { tx: SX + 1, ty: SY + 9, w: 2, h: 1 };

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

  // Record player console (south wall, lx1-2): dark wood, turntable top.
  const cx = 1 * TILE, cy = 9 * TILE;
  R(cx, cy, 2 * TILE, TILE, '#3a2a1e'); R(cx, cy, 2 * TILE, 2, '#5a4130');
  R(cx + 3, cy + 3, 12, 9, '#14100c'); R(cx + 5, cy + 4, 8, 7, '#1d1d1f'); R(cx + 8, cy + 7, 2, 2, '#c9a24a');
  R(cx + 18, cy + 4, 10, 6, '#7a6a52');

  // Side table (white top, tissue box, black mug) lx3 ly9.
  const tx = 3 * TILE, ty = 9 * TILE;
  R(tx, ty, TILE, TILE, '#efece4'); R(tx, ty + 14, TILE, 2, '#3a2a1e');
  R(tx + 2, ty + 3, 7, 5, '#d8c4cc'); R(tx + 3, ty + 2, 5, 1, '#f4f4f0'); R(tx + 10, ty + 7, 4, 5, '#161616'); R(tx + 10, ty + 7, 4, 1, '#444');

  // Cream leather sofa lx4-7, ly8-9 (back along the south wall), remote on its east arm.
  const sofa = (x: number, y: number, w: number, h: number, body: string, shade: string, arm: string) => {
    R(x, y, w, h, shade); R(x + 1, y + 1, w - 2, 12, body);               // back
    R(x + 8, y + 14, w - 16, h - 16, body); R(x + 8, y + 14, w - 16, 1, shade); // seat
    R(x, y, 8, h, arm); R(x + w - 8, y, 8, h, arm);                        // arms
    R(x + 1, y + 1, 6, 1, '#fff6dc');
  };
  sofa(4 * TILE, 8 * TILE, 4 * TILE, 2 * TILE, '#efe5c7', '#cfc29e', '#e2d6b4');
  R(7 * TILE + 3, 8 * TILE + 10, 5, 2, '#222'); R(7 * TILE + 4, 8 * TILE + 10, 1, 1, '#c33'); // remote
  R(5 * TILE + 2, 8 * TILE + 3, 12, 7, '#b6b8b6'); R(5 * TILE + 3, 8 * TILE + 4, 10, 1, '#cfd0cc'); // pillow

  // Dark brown sectional: south run lx8-14 + return lx13-14 ly6-7, with gray throw pillows.
  const BR = '#4a3a30', BD = '#32261f', BL = '#5e4a3d';
  R(8 * TILE, 8 * TILE, 7 * TILE, 2 * TILE, BD); R(8 * TILE + 1, 8 * TILE + 1, 7 * TILE - 2, 12, BL);
  R(8 * TILE + 6, 8 * TILE + 14, 7 * TILE - 12, 2 * TILE - 16, BR);
  R(13 * TILE, 6 * TILE, 2 * TILE, 2 * TILE, BR); R(14 * TILE + 8, 6 * TILE, 8, 2 * TILE, BD); R(13 * TILE, 6 * TILE, 2 * TILE, 3, BL);
  for (const [qx, qy] of [[9 * TILE + 4, 8 * TILE + 3], [12 * TILE + 2, 8 * TILE + 3]]) { R(qx, qy, 13, 8, '#a9aaa8'); R(qx + 1, qy + 1, 11, 1, '#c6c7c3'); }
  R(13 * TILE + 1, 6 * TILE + 6, 6, 12, '#a9aaa8');

  // Coffee table (mid-century wood) lx6-8, ly5-6: vase of orange/yellow/purple flowers + a stack of books.
  const kx = 6 * TILE, ky = 5 * TILE;
  R(kx + 1, ky + 3, 3 * TILE - 2, 2 * TILE - 6, '#7a4f2e'); R(kx + 2, ky + 4, 3 * TILE - 4, 2 * TILE - 8, '#8c5d38');
  R(kx + 1, ky + 2 * TILE - 4, 3 * TILE - 2, 2, '#4a2e1b');
  R(kx + 6, ky + 12, 12, 4, '#2d4a6a'); R(kx + 6, ky + 15, 12, 3, '#9a3a22'); R(kx + 7, ky + 13, 10, 1, '#e8e0cc'); // books
  R(kx + 28, ky + 10, 8, 12, '#cfe0e0'); R(kx + 29, ky + 12, 6, 8, '#a9c4c8');                                     // vase
  for (const [fx, fy, col] of [[24, 2, '#e8812a'], [30, 0, '#f2c230'], [35, 3, '#8a5aa8'], [27, 6, '#f2c230'], [33, 7, '#e8812a'], [23, 8, '#8a5aa8']] as [number, number, string][])
    R(kx + fx, ky + fy, 6, 5, col);
  R(kx + 31, ky + 6, 2, 5, '#4a7a3a');

  // Table lamp (cream shade) on a little stand, lx14 ly5, SE.
  const lx = 14 * TILE, ly = 5 * TILE;
  R(lx + 3, ly + 10, 10, 5, '#3a2a1e'); R(lx + 7, ly + 6, 2, 5, '#2a1d14'); R(lx + 2, ly + 1, 12, 7, '#efe3bd'); R(lx + 3, ly + 2, 10, 2, '#fff6d8');
  tex.refresh();

  const img = scene.add.image(SX * TILE, SY * TILE, key).setOrigin(0).setDepth(1);
  void img;

  const rot = (lines: string[]) => { let i = 0; return () => say(lines[i++ % lines.length]); };
  const add = (lx: number, ly: number, reach: number, onInteract: () => void) => {
    const p = px(lx, ly); interactables.add({ center: () => p, reach, onInteract });
  };
  add(6, 9, 34, rot(['A plush cream leather sofa. The remote is perched on the arm.', 'Pam is on a quest. No naps. Maybe one tiny nap.']));
  add(11, 8.5, 34, rot(['The big brown sectional. Gray pillows, extra fluffy.', 'Somewhere in these cushions are three remotes and a quarter.']));
  add(7.5, 5.5, 30, rot(['Orange, yellow and purple flowers. They smell lovely.', 'A little stack of books sits by the vase. Cozy reading.']));
  const rp = px(2, 9.5); interactables.add({ center: () => ({ x: rp.x - 8, y: rp.y }), reach: 30, onInteract: () => say('The record player is silent for now.') });
}
