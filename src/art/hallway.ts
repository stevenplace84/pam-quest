// Hallway art, painted from Steve's photos (reference/interior/hallway-*.jpg): warm tan carpet, off-white walls
// with dark-wood trim and baseboards, cream tile at the kitchen end, framed paintings (cow with cigar, monkey
// painter, blue forest canvases), 4 stacked brown croc-leather suitcases at the dead end, and a gray 6-panel
// closet door on the east wall between the office and guest-bedroom doors.
// One canvas ('hall-art') over global tiles x24-31, y22-43 (hall column = x26-29; side corridors x24-25 / x30-31).
import Phaser from 'phaser';
import { addAppliance } from '../props/Appliance';
import type { Block } from '../map/blocks';

const T = 16;
export const HALL_X0 = 24, HALL_Y0 = 22, HALL_COLS = 8, HALL_ROWS = 22;
/** Closet door on the east wall (tile x30), 1 wide x 2 tall, between the office (y26-27) and guest bed (y39-40) doors. */
export const CLOSET = { tx: 30, ty: 33 };
/** Dead-end suitcase stack (solid, x27-28, y41-42), under the antique wall clock at (27.5, 43). */
export const SUITCASE_BLOCKS: Block[] = [{ x: 27, y: 41, w: 2, h: 2, color: '#4a2c1c', painted: true }];

let seed = 11;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
type Ctx = CanvasRenderingContext2D;
const R = (c: Ctx, col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };

/** Closet door, 16x32 px. Frame `i` is a hook: today only 0 (closed). TODO(Steve's animation): add frames 1..n
 *  (door swings open revealing coats/shelves), bump CLOSET_FRAMES; setupHallCloset already plays 0..n-1 then back. */
export const CLOSET_FRAMES = 1;
export function drawClosetDoor(c: Ctx, _i: number) {
  R(c, '#2e1a0e', 0, 0, 16, 32); R(c, '#4a2c18', 1, 1, 14, 30);            // dark-wood jamb + trim
  R(c, '#b7b9bb', 2, 2, 12, 28); R(c, '#cfd1d2', 2, 2, 12, 1);             // gray door
  for (const py of [4, 12, 21]) for (const px of [3, 9]) {                  // six raised panels
    const h = py === 12 ? 7 : 6;
    R(c, '#9a9c9f', px, py, 5, h); R(c, '#c4c6c8', px + 1, py + 1, 3, h - 2);
  }
  R(c, '#c9a64a', 3, 15, 1, 2); R(c, '#c9a64a', 12, 16, 2, 2); R(c, '#8a6e28', 12, 18, 2, 1); // hinge, brass knob
}

function frame(c: Ctx, x: number, y: number, w: number, h: number, fr: string, fr2: string, art: (ax: number, ay: number, aw: number, ah: number) => void) {
  R(c, fr2, x, y, w, h); R(c, fr, x + 1, y + 1, w - 2, h - 2);
  art(x + 2, y + 2, w - 4, h - 4);
}
const cow = (c: Ctx) => (x: number, y: number, w: number, h: number) => {
  R(c, '#7fa4c8', x, y, w, h); R(c, '#e8e4d4', x, y, w, 3);               // sky
  R(c, '#b8602a', x + 1, y + 3, w - 2, h - 5); R(c, '#f0e6d0', x + 3, y + 4, w - 6, h - 9); // face + white blaze
  R(c, '#e8c860', x, y + 2, 2, 2); R(c, '#e8c860', x + w - 2, y + 2, 2, 2); // horns
  R(c, '#d98a8a', x + 2, y + h - 8, w - 4, 3); R(c, '#2a1810', x + 3, y + 6, 1, 1); R(c, '#2a1810', x + w - 4, y + 6, 1, 1); // snout, eyes
  R(c, '#d070a0', x + 1, y + h - 3, w - 2, 2); R(c, '#e8e0d0', x + w / 2 - 1, y + h - 5, 2, 1); // pink bow tie, cigar
};
const monkey = (c: Ctx) => (x: number, y: number, w: number, h: number) => {
  R(c, '#4f8a58', x, y, w, h); R(c, '#2e5a38', x, y + h - 6, w, 6);
  R(c, '#a85a28', x + 1, y + 3, w - 2, h - 8); R(c, '#d9a070', x + 3, y + 5, w - 6, 4);
  R(c, '#2a1810', x + 3, y + 5, 1, 1); R(c, '#2a1810', x + w - 4, y + 5, 1, 1);
  R(c, '#e8e0d0', x + 1, y + h - 8, w - 2, 5); R(c, '#c83030', x + 2, y + 10, w - 4, 1); // shirt, brush
};
const forest = (c: Ctx) => (x: number, y: number, w: number, h: number) => {
  R(c, '#1c3a8a', x, y, w, h); R(c, '#4a78d8', x + 1, y + 2, w - 2, h - 6);
  for (let i = 0; i < w; i += 3) R(c, '#0a0e1e', x + i, y, 1 + (i % 2), h);   // trunks
  R(c, '#0a0e1e', x, y + h - 3, w, 3);
};

/** Paint the hallway into one canvas texture (rows = interior grid). Safe to call again on room re-entry. */
export function paintHallway(scene: Phaser.Scene, rows: string[]): void {
  if (scene.textures.exists('hall-art')) scene.textures.remove('hall-art');
  const tex = scene.textures.createCanvas('hall-art', HALL_COLS * T, HALL_ROWS * T);
  if (!tex) return;
  const c = tex.getContext();
  const at = (tx: number, ty: number) => rows[ty]?.[tx];
  for (let ty = HALL_Y0; ty < HALL_Y0 + HALL_ROWS; ty++) for (let tx = HALL_X0; tx < HALL_X0 + HALL_COLS; tx++) {
    const px = (tx - HALL_X0) * T, py = (ty - HALL_Y0) * T, ch = at(tx, ty);
    if (ch === '.') {
      if (ty <= 23 && tx >= 26 && tx <= 29) {            // cream tile at the kitchen end
        R(c, (tx + ty) % 2 ? '#e4d9bf' : '#e8dec6', px, py, T, T);
        R(c, '#cbbd9d', px, py + T - 1, T, 1); R(c, '#cbbd9d', px + T - 1, py, 1, T);
      } else {
        R(c, '#9c8460', px, py, T, T);                   // warm tan carpet
        for (let k = 0; k < 14; k++) R(c, rnd() < 0.5 ? '#8a7350' : '#ad9672', px + rnd() * 15, py + rnd() * 15, 1, 1);
      }
    } else if (ch === '#' && (tx === 25 || tx === 30 || ty === 43) && tx >= 25 && tx <= 30) {
      R(c, '#e9e4da', px, py, T, T);                     // off-white textured wall
      for (let k = 0; k < 5; k++) R(c, '#d9d3c5', px + rnd() * 15, py + rnd() * 15, 1, 1);
      if (tx === 25) R(c, '#3b2416', px + 13, py, 3, T);   // dark-wood baseboard on the hall side
      else if (tx === 30) R(c, '#3b2416', px, py, 3, T);
      else R(c, '#3b2416', px, py, T, 3);
      if (tx !== 25 && tx !== 30) continue;
      if (at(tx, ty - 1) === '.') R(c, '#3a2214', px, py, T, 2);        // door-frame trim at doorway edges
      if (at(tx, ty + 1) === '.') R(c, '#3a2214', px, py + T - 2, T, 2);
    }
  }
  const L = (ty: number) => (ty - HALL_Y0) * T;
  const px = (tx: number) => (tx - HALL_X0) * T;
  // West wall (x25): cow, forest canvas. East wall (x30): forest, monkey painter, forest.
  frame(c, px(25) + 1, L(28) + 2, 12, 28, '#e8dcc0', '#1a1410', cow(c));
  frame(c, px(25) + 2, L(34) + 2, 11, 28, '#14161c', '#0a0a0e', forest(c));
  frame(c, px(30) + 3, L(23) + 2, 11, 28, '#14161c', '#0a0a0e', forest(c));
  frame(c, px(30) + 2, L(29) + 2, 12, 28, '#e0b83c', '#1a1410', monkey(c));
  frame(c, px(30) + 3, L(37) + 2, 11, 28, '#14161c', '#0a0a0e', forest(c));
  // Closet door (closed look) on the east wall.
  c.save(); c.translate(px(CLOSET.tx), L(CLOSET.ty)); drawClosetDoor(c, 0); c.restore();
  // Dead end: four stacked brown croc-leather suitcases (x27-28, y41-42).
  const sx = px(27), sy = L(41);
  const case_ = (x: number, y: number, w: number, h: number) => {
    R(c, '#2a1810', sx + x, sy + y, w, h); R(c, '#5a3424', sx + x + 1, sy + y + 1, w - 2, h - 2);
    for (let k = 0; k < w * h / 6; k++) R(c, rnd() < 0.5 ? '#3e2418' : '#6e4430', sx + x + 1 + rnd() * (w - 3), sy + y + 1 + rnd() * (h - 3), 1, 1);
    R(c, '#2a1810', sx + x + 1, sy + y + h / 2, w - 2, 1); R(c, '#c9a64a', sx + x + w / 2 - 1, sy + y + h / 2 - 1, 2, 2); // seam, clasp
  };
  case_(1, 14, 30, 16);  // big trunk
  case_(3, 7, 24, 8);    // large case
  case_(18, 8, 12, 7);   // small case beside it
  case_(8, 1, 16, 7);    // small case on top
  tex.refresh();
  scene.add.image(HALL_X0 * T, HALL_Y0 * T, 'hall-art').setOrigin(0).setDepth(5);
}

/** Closet door interactable (E from the west, facing east). Uses the Appliance helper; only the closed look exists so far. */
export function setupHallCloset(scene: Phaser.Scene, api: { interactables: { add(i: any): any }; dialog: any }) {
  addAppliance(scene, api, {
    x: CLOSET.tx * T, y: CLOSET.ty * T, w: 16, h: 32, key: 'hall-closet', frames: CLOSET_FRAMES, draw: drawClosetDoor,
    center: { x: CLOSET.tx * T + 8, y: (CLOSET.ty + 1) * T }, reach: 26, frameMs: 90,
    lines: ['The hall closet. Coats,\na vacuum, and one\nmystery box.', 'Joe says the door\nsticks. Joe says a lot\nof things.'],
  });
}
