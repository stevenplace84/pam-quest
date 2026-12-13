// Dining room north + west walls, painted from Steve's photos (cream walls, dark-brown trim, slate curtains,
// dark-wood grandfather clock, orange sunset + castle paintings). Drawn once into a Graphics; furniture
// collision comes from the matching DINING_BLOCKS in map/house.ts. Global interior tiles (dining = x17-31, y1-10).
import type Phaser from 'phaser';
import type { Block } from '../map/blocks';
import { playSfx } from '../audio/sfx';

const T = 16;
const hex = (s: string) => parseInt(s.slice(1), 16);
export const DINING = { x0: 17, x1: 31, y0: 1, y1: 10 };
export const CLOCK_TILE = { x: 18, y: 0 };

export const DINING_BLOCKS: Block[] = [
  { x: 18, y: 1, w: 1, h: 2, color: '#5a2c1c', painted: true },   // grandfather clock (3 tiles tall: hood on the wall row)
  { x: 29, y: 1, w: 2, h: 1, color: '#6a4228', painted: true },   // small wooden mantel table under the east-end clock
  { x: 17, y: 3, w: 1, h: 5, color: '#5a3220', painted: true },   // buffet table along the west wall
  { x: 24, y: 10, w: 6, h: 1, color: '#a58a63', painted: true },  // island overflow into the dining room (continues the kitchen island, x24-27)
  { x: 25, y: 9, w: 1, h: 1, color: '#5a3220', painted: true },   // bar stool
  { x: 26, y: 9, w: 1, h: 1, color: '#5a3220', painted: true },   // bar stool
  { x: 30, y: 8, w: 2, h: 3, color: '#4a2a1a', painted: true },   // antique cabinet (lower right), 3 tiles tall to the bottom edge
  { x: 20, y: 3, w: 3, h: 3, color: '#e9e4d6', painted: true },   // round dining table (seats 6), near the window
];

export const DINING_CLOCK_LINES = [
  'DONG... DONG... The old\nclock chimes. Is it that\nlate already?',
  'Pam: The clock says time\nfor pie. The clock is\nusually right.',
  'It runs ten minutes slow.\nJoe says that gives us\nten bonus minutes.',
];

export function paintDining(scene: Phaser.Scene) {
  const g = scene.add.graphics().setDepth(1);
  const r = (x: number, y: number, w: number, h: number, c: string, a = 1) => { g.fillStyle(hex(c), a).fillRect(x, y, w, h); };
  const CREAM = '#e6dcc6', CREAM2 = '#d8cdb4', TRIM = '#4a2f20', TRIM2 = '#6a4228';

  // Floor: off-white diagonal tile (matches the kitchen side).
  const fx = DINING.x0 * T, fy = DINING.y0 * T, fw = (DINING.x1 - DINING.x0 + 1) * T, fh = (DINING.y1 - DINING.y0 + 1) * T;
  r(fx, fy, fw, fh, '#ebe5d6');
  for (let x = fx; x < fx + fw; x += T) r(x, fy, 1, fh, '#c9bea6');   // beige grout, square cream tile
  for (let y = fy; y < fy + fh; y += T) r(fx, y, fw, 1, '#c9bea6');
  for (let y = fy + 3; y < fy + fh; y += T) for (let x = fx + 4; x < fx + fw; x += T) r(x, y, 2, 1, '#f6f1e4');

  // North wall (row 0, x16-31): crown trim, cream body, chair-rail trim.
  const nx = 16 * T, nw = 16 * T;
  r(nx, 0, nw, T, CREAM); r(nx, 0, nw, 2, TRIM); r(nx, 2, nw, 1, CREAM2); r(nx, T - 5, nw, 5, TRIM2); r(nx, T - 5, nw, 1, '#8a5a38'); r(nx, T - 1, nw, 1, TRIM);
  for (let x = 17 * T; x < 32 * T; x += 40) r(x, 4, 1, 9, CREAM2, 0.6);

  // West wall (column x16, y0-10) and the strip of wall face at x17 that carries the pictures.
  r(16 * T, 0, T, 11 * T, CREAM); r(16 * T + T - 3, 0, 3, 11 * T, TRIM2); r(16 * T + T - 1, 0, 1, 11 * T, TRIM);

  // Recessed ceiling lights.
  for (const lx of [20, 27]) { r(lx * T + 4, 3, 8, 1, '#fff7d8', 0.9); }

  // Grandfather clock: x18, rows 0-2 (3 tiles tall).
  const cx = 18 * T, ch = 3 * T;
  r(cx + 2, 0, 12, ch - 1, '#4e2417'); r(cx + 3, 1, 10, ch - 3, '#6b3724');
  r(cx + 1, 0, 14, 3, '#3b1a10');                                        // hood cap
  r(cx + 4, 4, 8, 8, '#e9e0c2'); r(cx + 4, 4, 8, 1, '#c8a45a'); r(cx + 4, 11, 8, 1, '#c8a45a'); // dial
  r(cx + 8, 5, 1, 4, '#222'); r(cx + 8, 8, 3, 1, '#222');                // hands
  r(cx + 5, 15, 6, 22, '#2b150d'); r(cx + 6, 16, 4, 20, '#3a2a22');      // pendulum window
  r(cx + 2, ch - 5, 12, 4, '#3b1a10');                                   // base

  // Window with white blind + slate curtains: x20-22.
  const wx = 20 * T;
  r(wx, 0, 3 * T, T - 3, '#4a2f20'); r(wx + 2, 2, 3 * T - 4, T - 6, '#f0f2f2');
  for (let y = 3; y < T - 5; y += 2) r(wx + 2, y, 3 * T - 4, 1, '#c9d2d8');       // blind slats
  r(wx + 2, 1, 3 * T - 4, 1, '#222');                                              // rod
  for (const [x0, w] of [[wx - 2, 10], [wx + 3 * T - 8, 10]] as const) {          // curtains
    r(x0, 1, w, T - 3, '#656d7a');
    for (let i = 1; i < w; i += 3) r(x0 + i, 2, 1, T - 5, '#4d5560');
    for (let i = 2; i < w; i += 3) r(x0 + i, 2, 1, T - 5, '#7c8593');
  }
  for (const [x0] of [[wx - 2], [wx + 3 * T - 8]] as const) for (let i = 2; i < 10; i += 3) r(x0 + i, 2, 1, 1, '#b8bcc4');   // grommets
  r(wx - 1, T - 3, 3 * T + 2, 3, '#efe9da');                                      // sill

  // Framed print right of the window: x25-26 (dark frame, cream mat, red-orange art).
  const px = 25 * T;
  r(px, 2, 2 * T, T - 6, '#3b2a20'); r(px + 2, 4, 2 * T - 4, T - 10, '#efe6d0');
  r(px + 6, 5, 2 * T - 12, T - 12, '#b8442a'); r(px + 10, 6, 6, 4, '#e8b04a'); r(px + 8, 8, 3, 2, '#2a2420');

  // Two ornate antique wall clocks side by side (x27-28), right of the print.
  for (const ox0 of [27 * T + 1, 28 * T + 2]) {
    r(ox0 + 3, 0, 6, 2, '#3b1a10'); r(ox0 + 1, 2, 10, 10, '#5a2c1c'); r(ox0 + 3, 4, 6, 6, '#e9e0c2'); r(ox0 + 6, 5, 1, 3, '#222'); r(ox0 + 6, 7, 2, 1, '#222');
    r(ox0 + 4, 12, 4, 2, '#3b1a10'); r(ox0 + 5, 14, 2, 2, '#c8a45a');
  }

  // East-end small wooden mantel clock: x29-30 (clock on the wall, table below in row 1).
  const mx = 29 * T;
  r(mx + 6, 2, 8, 9, '#5a3220'); r(mx + 8, 4, 4, 4, '#e9e0c2'); r(mx + 9, 5, 1, 2, '#222');
  r(mx, T + 1, 2 * T, T - 2, '#6a4228'); r(mx, T + 1, 2 * T, 2, '#8a5a38'); r(mx + 2, T + 4, 2 * T - 4, T - 8, '#5a3820');

  // Buffet table along the west wall: x17, rows 3-7 (dark wood, runner, covered dishes).
  const bx = 17 * T, by = 3 * T, bh = 5 * T;
  r(bx + 1, by, T - 2, bh, '#3b2216'); r(bx + 2, by + 1, T - 4, bh - 2, '#6a4228'); r(bx + 2, by + 1, 1, bh - 2, '#7d5232');
  r(bx + 4, by + 3, T - 8, bh - 6, '#efe9da');                                          // runner
  for (const [dy, c] of [[6, '#c9ced4'], [20, '#b8442a'], [34, '#c9ced4'], [48, '#d8b25a'], [62, '#c9ced4']] as const) {
    r(bx + 5, by + dy, 6, 7, '#8a8f96'); r(bx + 6, by + dy + 1, 4, 5, c);                // dishes
  }

  // On the side table: lamp, glass dome clock, yellow + red vases, tapestry runner.
  r(bx + 5, by + 2, 6, 1, '#efe5c8'); r(bx + 6, by + 3, 4, 1, '#d8c8a0'); r(bx + 7, by + 4, 2, 5, '#3b2a1a');                 // lamp
  r(bx + 4, by + 16, 8, 8, '#cfe0e0'); r(bx + 5, by + 17, 6, 6, '#e8d8a8');                                                   // glass dome clock
  r(bx + 4, by + 28, 8, 7, '#e8c82a'); r(bx + 4, by + 38, 8, 8, '#e8c82a'); r(bx + 5, by + 48, 6, 8, '#8a1a22');             // vases
  r(bx + 4, by + 40, 8, 2, '#c8a210'); r(bx + 6, by + 50, 2, 3, '#c0394a');

  // Round dining table (seats six) by the window: center (21.5, 4.5) tiles, radius 25px, six wooden chairs.
  const tcx = 21.5 * T, tcy = 4.5 * T;
  const disc = (cx0: number, cy0: number, rad: number, c: string) => {
    g.fillStyle(hex(c), 1);
    for (let y = -rad; y <= rad; y++) { const w = Math.floor(Math.sqrt(rad * rad - y * y)); g.fillRect(tcx + cx0 - w, tcy + cy0 + y, 2 * w, 1); }
  };
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4, px0 = Math.round(Math.cos(a) * 33), py0 = Math.round(Math.sin(a) * 31);
    r(tcx + px0 - 5, tcy + py0 - 5, 10, 10, '#2a160c'); r(tcx + px0 - 4, tcy + py0 - 4, 8, 8, '#5a3220'); r(tcx + px0 - 4, tcy + py0 - 1, 8, 1, '#2a160c');
  }
  disc(0, 0, 26, '#8a1e24'); disc(0, 0, 24, '#f2ede0'); disc(0, 0, 18, '#e9e2d0');   // holiday cloth: cream with red/green poinsettia border
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; r(tcx + Math.round(Math.cos(a) * 21) - 1, tcy + Math.round(Math.sin(a) * 21) - 1, 3, 3, i % 2 ? '#b8242c' : '#2f6a3a'); }
  disc(0, 0, 6, '#8a2230'); disc(-2, -2, 3, '#c0394a'); r(tcx + 1, tcy - 8, 2, 4, '#3d6a3a'); // cranberry + greenery centerpiece
  for (let i = 0; i < 4; i++) {                                                          // place settings
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    r(tcx + Math.round(Math.cos(a) * 15) - 3, tcy + Math.round(Math.sin(a) * 14) - 3, 6, 6, '#ffffff');
  }

  // Island overflow (x24-27, row 10): same granite, speckle, outline and edge highlight as the kitchen island
  // it continues (art/kitchen.ts), so the two read as one slab. Seam to the island below is left open.
  const ox = 24 * T, oy = 10 * T, GRAN = '#b8966a', GRAN_D = '#8a6c46', GRAN_L = '#d9c29a';
  r(ox, oy, 6 * T, T, GRAN);
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 6 * T * T / 7; i++) r(ox + ((rnd() * 6 * T) | 0), oy + ((rnd() * T) | 0), 1, 1, rnd() < 0.5 ? GRAN_D : GRAN_L);
  r(ox, oy, 6 * T, 1, '#d6bc8c'); // overhang highlight on the dining side
  g.lineStyle(1, 0x1e140a, 0.55); g.beginPath();
  g.moveTo(ox + 0.5, oy + T); g.lineTo(ox + 0.5, oy + 0.5); g.lineTo(ox + 6 * T - 0.5, oy + 0.5); g.lineTo(ox + 6 * T - 0.5, oy + T); g.strokePath();

  // Two bar stools just north of the overflow (x25, x26 at row 9): same round seats as the kitchen's.
  for (const sx of [25.5, 26.5]) {
    const scx = sx * T, scy = 9 * T + 8;
    g.fillStyle(hex('#2a1a10'), 1).fillCircle(scx, scy, 5.5);
    g.fillStyle(hex('#6b4428'), 1).fillCircle(scx, scy, 4);
    g.fillStyle(hex('#8a5a36'), 1).fillCircle(scx - 1, scy - 1, 1.8);
  }

  // Antique cabinet (x30-31, rows 8-9): dark wood, glass-front doors, carved top, brass pulls.
  const kx = 30 * T, ky = 8 * T;
  r(kx, ky, 2 * T, 3 * T, '#2b1a10'); r(kx + 1, ky + 1, 2 * T - 2, 3 * T - 2, '#4a2a1a');
  r(kx + 3, ky + 3, 12, 22, '#2e3a42'); r(kx + 17, ky + 3, 12, 22, '#2e3a42');        // glass doors
  r(kx + 4, ky + 4, 4, 18, '#4a5a66'); r(kx + 18, ky + 4, 4, 18, '#4a5a66');           // glass glints
  r(kx + 3, ky + 28, 26, 17, '#5a3320'); r(kx + 15, ky + 34, 2, 3, '#d4a840');        // lower drawers + pull
  r(kx + 7, ky + 35, 2, 2, '#d4a840'); r(kx + 23, ky + 35, 2, 2, '#d4a840');
  r(kx, ky, 2 * T, 2, '#6a4228');                                                      // carved top edge
}

/** Animate the dining clocks: swinging pendulums, sweeping second hands, a soft tick (louder near Pam), each out of phase. */
export function setupDiningClocks(scene: Phaser.Scene, getPam: () => { x: number; y: number } | undefined) {
  const clocks = [
    { cx: 18 * T + 8, cy: 8, sec: 3, pend: { x: 18 * T + 8, y: 16, len: 15 }, phase: 0 },              // grandfather
    { cx: 27 * T + 7, cy: 7, sec: 2, pend: { x: 27 * T + 7, y: 12, len: 3 }, phase: 330 },             // wall clock 1
    { cx: 28 * T + 8, cy: 7, sec: 2, pend: { x: 28 * T + 8, y: 12, len: 3 }, phase: 710 },             // wall clock 2
    { cx: 29 * T + 10, cy: 6, sec: 1.5, phase: 520 },                                                  // mantel clock
  ];
  for (const k of clocks) {
    const hand = scene.add.graphics({ x: k.cx, y: k.cy }).setDepth(7);
    hand.fillStyle(0xb8242c, 1).fillRect(0, -k.sec, 1, k.sec);
    let rod: Phaser.GameObjects.Graphics | undefined;
    if (k.pend) {
      rod = scene.add.graphics({ x: k.pend.x, y: k.pend.y }).setDepth(7);
      rod.fillStyle(0xd4a840, 1).fillRect(0, 0, 1, k.pend.len).fillCircle(0.5, k.pend.len, k.pend.len > 5 ? 2 : 1.2);
    }
    let n = 0;
    scene.time.delayedCall(k.phase, () => scene.time.addEvent({ delay: 1000, loop: true, callback: () => {
      n++;
      hand.angle = (n % 60) * 6;
      if (rod) scene.tweens.add({ targets: rod, angle: (n % 2 ? 1 : -1) * 14, duration: 900, ease: 'Sine.easeInOut' });
      const p = getPam();
      if (!p) return;
      const d = Math.hypot(p.x - k.cx, p.y - k.cy);
      if (d < 150) playSfx('tick', { volume: 0.5 * Math.pow(1 - d / 150, 1.6), pitchVar: 0.05 });
    } }));
  }
}
