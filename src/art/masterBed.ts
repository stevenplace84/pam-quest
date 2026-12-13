// Master bedroom (global tiles x1-14, y34-42; walls row 33/43, col 0), painted from Steve's photos:
// butter-yellow walls, dark-wood trim, medium brown carpet, black lattice bed with yellow floral quilt,
// black nightstands, hat boxes by grommet curtains, black dresser + mirror, hat racks, Paris print gallery.
import type Phaser from 'phaser';
import type { Block } from '../map/blocks';

const T = 16;
const hex = (s: string) => parseInt(s.slice(1), 16);
const X0 = 1, X1 = 14, Y0 = 34, Y1 = 42;

export const MASTER_BLOCKS: Block[] = [
  { x: 7, y: 34, w: 3, h: 4, color: '#1c1c1e', painted: true },    // bed (headboard on north wall)
  { x: 6, y: 34, w: 1, h: 1, color: '#1c1c1e', painted: true },    // nightstand L
  { x: 10, y: 34, w: 1, h: 1, color: '#1c1c1e', painted: true },   // nightstand R
  { x: 14, y: 34, w: 1, h: 2, color: '#e8a8b8', painted: true },   // pink hat box stack by the curtains
  { x: 4, y: 42, w: 4, h: 1, color: '#1c1c1e', painted: true },    // dresser under the mirror
  { x: 10, y: 42, w: 2, h: 1, color: '#1c1c1e', painted: true },   // tall 5-drawer chest
  { x: 7, y: 38, w: 3, h: 1, color: '#26221f', painted: true },    // leather storage ottoman at the foot of the bed
];

export function paintMasterBed(scene: Phaser.Scene) {
  const g = scene.add.graphics().setDepth(1);
  const r = (x: number, y: number, w: number, h: number, c: string, a = 1) => { g.fillStyle(hex(c), a).fillRect(x, y, w, h); };
  const gx = (tx: number) => tx * T, gy = (ty: number) => ty * T;
  const YEL = '#ecd98a', YEL2 = '#dcc673', TRIM = '#3a2216', TRIM2 = '#5a3a24', BLK = '#18181a', BLK2 = '#2c2c30';

  // Carpet with a faint weave.
  r(gx(X0), gy(Y0), (X1 - X0 + 1) * T, (Y1 - Y0 + 1) * T, '#8a6a4a');
  for (let y = gy(Y0); y < gy(Y1 + 1); y += 3) r(gx(X0), y, (X1 - X0 + 1) * T, 1, '#7e6042', 0.7);

  // Walls: north row 33, south row 43, west col 0. Yellow body, dark crown + baseboard.
  r(gx(0), gy(33), 16 * T, T, YEL); r(gx(0), gy(33), 16 * T, 2, '#f4f0e6'); r(gx(0), gy(34) - 3, 16 * T, 3, TRIM2); r(gx(0), gy(34) - 1, 16 * T, 1, TRIM);
  r(gx(0), gy(43), 16 * T, T, YEL); r(gx(0), gy(43) + T - 3, 16 * T, 3, TRIM2);
  r(gx(0), gy(33), T, 11 * T, YEL); r(gx(0) + T - 3, gy(33), 3, 11 * T, TRIM2);
  for (let x = T; x < 15 * T; x += 36) { r(x, gy(33) + 3, 1, 10, YEL2, 0.6); }

  // Bath-side door at the north end of the bath walk-in tiles (x2-3, row 33): dark frame, white door leaf ajar, carpet peek.
  r(gx(2) - 2, gy(33), 2 * T + 4, T, TRIM); r(gx(2), gy(33) + 1, 2 * T, T - 1, '#8a6a4a'); r(gx(2) + 1, gy(33) + 1, 4, T - 1, '#f2f2ee'); r(gx(2) + 2, gy(33) + 3, 2, 10, '#e0e0da');

  // South door to the master bath (x12-13, row 43): white paneled door standing open on a cream-tile peek.
  r(gx(12) - 2, gy(43), 2 * T + 4, T, TRIM); r(gx(12), gy(43) + 1, 2 * T, T - 1, '#e9e3d2');
  r(gx(12), gy(43) + 1, 5, T - 1, '#f4f4f0'); r(gx(12) + 1, gy(43) + 3, 3, 4, '#e2e2dc'); r(gx(12) + 1, gy(43) + 9, 3, 4, '#e2e2dc');
  r(gx(13) + 3, gy(43) + 4, 7, 6, '#ffffff'); r(gx(13) + 3, gy(43) + 4, 7, 1, '#cfd3d8');

  // West exterior door (rows 37-38): white 6-panel door with a blinds window, brass knob, dark frame, curtain panel at its side.
  r(gx(0), gy(37) - 2, T, 2 * T + 4, TRIM);
  r(gx(0) + 2, gy(37), 12, 2 * T, '#f4f4f0');
  for (const [px, py, pw, ph] of [[4, 2, 8, 9], [4, 13, 8, 4], [4, 19, 8, 4], [4, 25, 8, 5]] as const) { r(gx(0) + px, gy(37) + py, pw, ph, '#e4e4de'); r(gx(0) + px + 1, gy(37) + py + 1, pw - 2, ph - 2, '#f9f9f6'); }
  r(gx(0) + 5, gy(37) + 3, 6, 7, '#9fb4c4'); for (let y = gy(37) + 4; y < gy(37) + 10; y += 2) r(gx(0) + 5, y, 6, 1, '#d8dde0');
  r(gx(0) + 11, gy(37) + 17, 2, 2, '#d4a840'); r(gx(0) + 11, gy(37) + 16, 2, 1, '#8a6a20');
  r(gx(0) + 1, gy(37) - 2, 2, 2 * T + 2, '#3a3236', 0.95);

  // Bed: dark lattice headboard against the north wall, yellow floral quilt, gray/cream pillows.
  r(gx(7), gy(34), 3 * T, 22, BLK); r(gx(7) + 2, gy(34) + 3, 3 * T - 4, 17, BLK2);
  for (let i = 0; i < 3 * T; i += 4) { r(gx(7) + i, gy(34) + 3, 1, 17, BLK); }
  for (let j = 3; j < 20; j += 4) r(gx(7) + 2, gy(34) + j, 3 * T - 4, 1, BLK);
  r(gx(7) + 3, gy(34) + 22, 18, 7, '#b9b5ae'); r(gx(7) + 27, gy(34) + 22, 18, 7, '#d9d2c0'); r(gx(7) + 3, gy(34) + 22, 18, 1, '#d0ccc4');
  r(gx(7), gy(34) + 29, 3 * T, 35, '#e8cf5e'); r(gx(7), gy(34) + 29, 3 * T, 2, '#f4e08a'); r(gx(7), gy(34) + 62, 3 * T, 2, BLK);
  for (let y = gy(34) + 33; y < gy(34) + 62; y += 6) for (let x = gx(7) + 3 + ((y >> 1) % 8); x < gx(7) + 46; x += 9) { r(x, y, 3, 3, '#e08a9a'); r(x + 1, y + 1, 1, 1, '#a8c46a'); }
  r(gx(7) - 1, gy(34) + 29, 1, 35, BLK); r(gx(10) , gy(34) + 29, 1, 35, BLK);

  // Nightstands + gray lamps.
  for (const nx of [6, 10]) {
    r(gx(nx), gy(34) + 3, T, 13, BLK); r(gx(nx) + 1, gy(34) + 8, T - 2, 6, BLK2); r(gx(nx) + 6, gy(34) + 10, 4, 1, '#c8a45a');
    r(gx(nx) + 6, gy(34) - 3, 4, 7, '#8a8e94'); r(gx(nx) + 5, gy(34) - 5, 6, 4, '#c9ccd0'); r(gx(nx) + 7, gy(34) + 4, 2, 2, '#444');
  }

  // Window with gray grommet curtains + hat boxes (x11-14 north wall).
  r(gx(11), gy(33) + 2, 3 * T, T - 5, '#f0f2f2'); r(gx(11), gy(33) + 2, 3 * T, 1, '#222');
  r(gx(11) - 3, gy(33) + 1, 7, 14, '#8a8d93'); r(gx(14) - 3, gy(33) + 1, 7, 14, '#8a8d93');
  for (const cx of [gx(11) - 2, gx(14) - 2]) for (let y = gy(33) + 2; y < gy(34) - 2; y += 4) r(cx + 1, y, 1, 2, '#c9ccd0');
  for (let i = 0; i < 4; i++) { const by = gy(36) - 14 - i * 8 + 12; r(gx(14) + 1, by, 14, 8, i % 2 ? '#f0b8c8' : '#e8a0b4'); r(gx(14) + 1, by, 14, 1, '#fbd8e2'); r(gx(14) + 6, by + 3, 3, 2, '#c8506e'); }

  // Dresser with big lattice-frame mirror, marble top, jewelry, hat stands, bird cage.
  r(gx(4), gy(43) + 0, 4 * T, 1, TRIM);
  r(gx(4) + 4, gy(43) - 1, 4 * T - 8, T + 1, BLK); r(gx(4) + 7, gy(43) + 1, 4 * T - 14, T - 5, '#a8c0cc'); r(gx(4) + 7, gy(43) + 1, 4 * T - 14, 3, '#cfe0e8');
  for (let x = gx(4) + 7; x < gx(8) - 7; x += 6) r(x, gy(43) + 1, 1, T - 5, BLK2);
  r(gx(4), gy(42) + 2, 4 * T, 5, '#ece8e2'); r(gx(4), gy(42) + 7, 4 * T, 9, BLK);
  for (let i = 0; i < 3; i++) r(gx(4) + 4 + i * 20, gy(42) + 9, 16, 5, BLK2);
  for (let x = gx(4) + 4; x < gx(8) - 8; x += 7) r(x, gy(42) + 3, 2, 2, ['#e8c04a', '#d96a8a', '#6fb0d0'][(x >> 3) % 3]);
  r(gx(7) + 1, gy(42) - 6, 8, 9, '#c8a45a'); r(gx(7) + 2, gy(42) - 4, 6, 6, '#e8d890');       // bird cage
  r(gx(4) + 28, gy(42) - 5, 2, 8, '#222'); r(gx(4) + 24, gy(42) - 8, 10, 4, '#2a2420'); // hat stand

  // Tall 5-drawer chest (x10-11) with hats on top.
  r(gx(10), gy(42) - 6, 2 * T, T + 6, BLK); r(gx(10) + 1, gy(42) - 5, 2 * T - 2, T + 4, BLK2);
  for (let k = 0; k < 5; k++) { r(gx(10) + 2, gy(42) - 3 + k * 4, 2 * T - 4, 1, BLK); r(gx(10) + 14, gy(42) - 2 + k * 4, 4, 1, '#c8a45a'); }
  r(gx(10) + 2, gy(42) - 11, 12, 5, '#1a1a1a'); r(gx(10) + 5, gy(42) - 9, 2, 6, '#d9d2c0');        // black felt hat + feather
  r(gx(10) + 16, gy(42) - 10, 11, 4, '#1a1a1a');

  // Storage ottoman at the foot of the bed.
  r(gx(7), gy(38) + 1, 3 * T, 14, '#26221f'); r(gx(7) + 1, gy(38) + 2, 3 * T - 2, 3, '#3a3430'); r(gx(7), gy(38) + 12, 3 * T, 3, '#14110f');

  // Hat racks on the west wall (south of the door) + the Paris print gallery on the north/south walls.
  for (const hy of [35, 40]) {
    r(gx(0) + 3, gy(hy) + 2, 9, 3, BLK); r(gx(0) + 2, gy(hy) + 4, 11, 7, '#1c1c1c'); r(gx(0) + 6, gy(hy) + 1, 1, 6, '#d9d2c0');
    r(gx(0) + 3, gy(hy) + 12, 9, 2, BLK);
  }
  const frame = (x: number, y: number, w: number, h: number, fc: string, art: string) => { r(x, y, w, h, fc); r(x + 2, y + 2, w - 4, h - 4, art); };
  frame(gx(4), gy(33) + 2, 12, 10, BLK, '#d8d0bc'); frame(gx(5) + 4, gy(33) + 2, 10, 11, BLK, '#c0c8d0'); frame(gx(13) - 4, gy(33) + 2, 0, 0, BLK, BLK);
  frame(gx(1) + 4, gy(43) + 2, 12, 10, BLK, '#d4cab0'); frame(gx(2) + 6, gy(43) + 2, 10, 11, BLK, '#c4ccd4');
  frame(gx(8) + 4, gy(43) + 1, 14, 14, '#c8a030', '#efe6c8'); r(gx(8) + 10, gy(43) + 5, 1, 4, '#333'); r(gx(8) + 10, gy(43) + 8, 3, 1, '#333'); // gold clock print
  frame(gx(10) + 6, gy(43) + 2, 20, 12, '#c8a030', '#2a2a40'); r(gx(10) + 10, gy(43) + 5, 12, 2, '#e8d890');   // gold Odeon print

  // Recessed ceiling light glow.
  for (const lx of [4, 11]) r(gx(lx) + 4, gy(34) + 18, 8, 1, '#fff7d8', 0.5);
}
