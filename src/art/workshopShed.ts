// Dungeon shed interior (sage-green shed, white X doors): a woodworking + leatherworking workshop.
// One 16x11 screen, painted from Steve's photos (reference/interior/shed-workshop-*.png). Original art, no people.
// Door = south wall tiles x7-8 (unchanged). Big workbench sits on the NORTH wall, opposite the door.
import Phaser from 'phaser';
import type { Block } from '../map/blocks';
import { playSfx } from '../audio/sfx';

const wb = (x: number, y: number, w: number, h: number): Block => ({ x, y, w, h, color: '#000', painted: true });
export const WORKSHOP_BLOCKS: Block[] = [
  wb(3, 1, 10, 3),  // long butcher-block workbench + plywood stacks under it
  wb(1, 1, 2, 2),   // red Craftsman rolling tool chest
  wb(13, 3, 2, 5),  // miter-saw bench along the east wall
  wb(1, 5, 2, 3),   // plywood bench with tabletop CNC
  wb(5, 4, 1, 1),   // red stool with orange legs
];

export function paintWorkshopShed(scene: Phaser.Scene) {
  const g = scene.add.graphics().setDepth(1);
  const r = (x: number, y: number, w: number, h: number, c: string, a = 1) => { g.fillStyle(parseInt(c.slice(1), 16), a).fillRect(x, y, w, h); };
  const dot = (x: number, y: number, rad: number, c: string) => { g.fillStyle(parseInt(c.slice(1), 16), 1).fillCircle(x, y, rad); };
  const W = 256, H = 176;
  let s = 11; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

  // plank floor, warm brown, worn
  r(0, 0, W, H, '#8a6238');
  for (let y = 0; y < H; y += 12) {
    r(0, y, W, 1, '#5e3f22');
    const off = (y / 12) % 2 ? 40 : 0;
    for (let x = off; x < W; x += 80) r(x, y, 1, 12, '#5e3f22');
    for (let x = 0; x < W; x += 16) if (rnd() < 0.4) r(x, y + 1, 16, 11, rnd() < 0.5 ? '#946a3d' : '#7e5832', 0.6);
  }
  for (let i = 0; i < 260; i++) r(Math.floor(rnd() * W), Math.floor(rnd() * H), 2, 1, '#6a4626', 0.7);
  r(112, 150, 32, 10, '#5a5048', 0.55); // gray mat by the door

  // wood plank walls (north 0-20, west x0-16, east x240-256, south y160-176)
  const wall = (x: number, y: number, w: number, h: number) => {
    r(x, y, w, h, '#a2733f');
    for (let i = 0; i < w; i += 8) r(x + i, y, 1, h, '#6e4a26');
    for (let j = 0; j < h; j += 8) r(x, y + j, w, 1, '#6e4a26', 0.4);
    for (let i = 0; i < 40; i++) r(x + Math.floor(rnd() * w), y + Math.floor(rnd() * h), 2, 1, '#8a5f31');
  };
  wall(0, 0, W, 22); wall(0, 0, 16, H); wall(240, 0, 16, H); wall(0, 160, W, 16);
  r(0, 22, W, 2, '#4a3018'); r(16, 22, 0, 0, '#000'); // wall shadow line
  r(16, 24, W - 32, 3, '#4a3018', 0.35); // shade under the north wall

  // south door: bright daylight gap with white trim (x7-8) + doormat
  r(112, 160, 32, 16, '#cfe3c8'); r(110, 158, 2, 18, '#f2f0e6'); r(144, 158, 2, 18, '#f2f0e6'); r(110, 158, 36, 2, '#f2f0e6');
  r(120, 162, 16, 14, '#9db79a'); r(127, 162, 2, 14, '#f2f0e6');

  // ---- north wall decor ----
  // framed Italian river painting
  r(20, 3, 28, 15, '#2a1a10'); r(22, 5, 24, 11, '#8fb3cf'); r(22, 5, 24, 4, '#c9d6dd');
  r(22, 9, 24, 3, '#5f8aa5'); r(23, 8, 5, 4, '#d9a05a'); r(30, 7, 4, 5, '#b8603a'); r(36, 8, 6, 4, '#e2c27a'); r(22, 12, 24, 4, '#3f6a85');
  r(26, 10, 1, 3, '#f2e6c0'); r(40, 10, 1, 3, '#f2e6c0');
  // hanging hearing protectors
  r(52, 2, 1, 5, '#222'); r(50, 6, 6, 5, '#e6a82a'); r(56, 6, 6, 5, '#e6a82a'); r(52, 5, 8, 1, '#222');
  // window with white blinds
  r(110, 2, 36, 19, '#e8e8e0'); r(112, 4, 32, 15, '#f4f4f0');
  for (let y = 4; y < 19; y += 3) r(112, y, 32, 1, '#c9ccd2');
  r(110, 20, 36, 2, '#f2f0e6');
  // shelf with paint cans, glue + oil bottles
  r(150, 15, 60, 2, '#3a2814');
  const cans: [number, number, string][] = [[152, 5, '#d8a52a'], [158, 6, '#d8d4c4'], [164, 5, '#c8b24a'], [170, 7, '#e8e4d0'], [190, 4, '#4a7ab8'], [196, 5, '#d8a52a']];
  for (const [x, h, c] of cans) { r(x, 15 - h - 3, 5, h + 3, c); r(x, 15 - h - 3, 5, 1, '#555'); r(x + 1, 15 - h - 1, 3, 2, '#fff', 0.5); }
  r(178, 6, 4, 9, '#e8e8e8'); r(179, 4, 2, 2, '#e8e8e8'); r(184, 8, 4, 7, '#7ec35a'); // bottles
  // saw blade on the wall + brushes/saws hanging
  dot(224, 11, 7, '#b8bcc2'); dot(224, 11, 2, '#6a6e74');
  for (let a = 0; a < 12; a++) r(224 + Math.round(Math.cos(a / 12 * 6.28) * 7), 11 + Math.round(Math.sin(a / 12 * 6.28) * 7), 1, 1, '#555');
  r(66, 2, 3, 9, '#7a5030'); r(66, 8, 3, 6, '#d8d0b0'); r(72, 2, 3, 9, '#7a5030'); r(72, 8, 3, 6, '#3a3a3a');
  r(80, 3, 16, 3, '#aaaeb4'); r(80, 6, 10, 1, '#7a7e84'); // hand saw

  // ---- NORTH WORKBENCH (x48-208, y16-64): butcher-block top, shelf below, plywood stacks ----
  r(48, 24, 160, 16, '#c8924e'); r(48, 24, 160, 1, '#e0b070'); r(48, 39, 160, 2, '#8a5a2a');
  for (let x = 52; x < 206; x += 14) r(x, 25, 1, 14, '#b07c3c', 0.7);
  r(48, 41, 160, 3, '#5a3c1c');                             // apron
  r(50, 44, 3, 20, '#6a4624'); r(203, 44, 3, 20, '#6a4624'); r(127, 44, 3, 20, '#6a4624'); // legs
  r(53, 50, 150, 2, '#6a4624');                              // lower shelf
  r(54, 44, 72, 6, '#1a1a1a', 0.35); r(131, 44, 72, 6, '#1a1a1a', 0.35);
  // boots / tins / blue bin under the bench
  r(58, 53, 10, 9, '#1c1c1c'); r(70, 55, 8, 7, '#2a2a2a'); r(84, 52, 13, 10, '#2f6fb0'); r(84, 52, 13, 2, '#1d4a7a'); r(88, 56, 6, 3, '#e8e8e8');
  // plywood stacks (right half)
  for (let i = 0; i < 4; i++) { r(136, 52 + i * 3, 64, 3, i % 2 ? '#d8b078' : '#caa066'); r(136, 54 + i * 3, 64, 1, '#8a6a3a'); }
  r(142, 53, 22, 8, '#d9a14a'); r(146, 56, 14, 2, '#5a3a1a');
  // leather-stamping setup on the bench
  r(58, 28, 40, 9, '#1a1a1a'); r(60, 22, 3, 6, '#d8a52a'); r(65, 23, 3, 5, '#6a3a1a'); r(70, 23, 3, 5, '#c8a040'); r(75, 22, 3, 6, '#5a3a1a'); r(80, 23, 3, 5, '#d8a52a'); r(85, 22, 3, 6, '#6a3a1a'); r(90, 23, 3, 5, '#c8a040'); // dye bottles in black tray
  r(104, 28, 36, 8, '#b8793e'); r(104, 28, 36, 1, '#d09258');                  // wooden stamp rack
  for (let x = 106; x < 138; x += 3) { r(x, 24, 1, 5, '#c9ccd2'); r(x - 1, 23, 3, 1, '#e8eaee'); } // metal stamps
  r(146, 26, 26, 11, '#f0efe8'); r(146, 36, 26, 1, '#c8c6b8');                  // white cutting board
  r(150, 29, 20, 4, '#b8703a'); for (let x = 152; x < 168; x += 4) r(x, 30, 2, 2, '#7a4a22'); // leather strip with pattern
  r(176, 24, 4, 12, '#9a6a32'); r(172, 22, 12, 5, '#caa064');                  // wood mallet
  r(190, 30, 10, 7, '#8a6a3a'); r(192, 31, 6, 5, '#a88858');                    // stamping block
  // small multi-drawer parts cabinets on the bench
  r(52, 8, 22, 16, '#2a2622'); for (let y = 10; y < 23; y += 3) for (let x = 54; x < 73; x += 5) { r(x, y, 4, 2, '#6a645a'); r(x + 1, y, 2, 1, '#a8a294'); }
  r(184, 10, 14, 14, '#8a6a3a'); for (let y = 12; y < 23; y += 4) { r(186, y, 10, 3, '#caa064'); r(190, y + 1, 2, 1, '#555'); }

  // ---- red Craftsman tool chest (x16-48, y16-48) ----
  r(16, 20, 32, 28, '#b01c1c'); r(16, 20, 32, 4, '#d83a3a'); r(16, 22, 32, 1, '#e8e8e8', 0.4);
  for (let y = 26; y < 46; y += 5) { r(18, y, 28, 4, '#8a1414'); r(28, y + 1, 8, 1, '#c0c4ca'); }
  r(18, 44, 28, 2, '#222'); r(20, 14, 14, 6, '#d8d4c4'); r(22, 15, 10, 4, '#a8a496'); // box on top
  r(21, 48, 5, 2, '#222'); r(38, 48, 5, 2, '#222');

  // ---- WEST: clamp wall (x0-16) ----
  r(5, 30, 6, 120, '#c8a064'); // pegboard strip
  const cl: [number, string][] = [[34, '#2f5fc0'], [42, '#2f5fc0'], [50, '#222'], [58, '#e0b820'], [66, '#222'], [74, '#2f5fc0'], [82, '#e0b820']];
  for (const [y, c] of cl) { r(1, y, 14, 3, '#9aa0a6'); r(1, y - 1, 5, 5, c); r(12, y - 1, 3, 5, '#555'); }
  for (const y of [94, 102, 110]) { r(2, y, 12, 2, '#3a3a3a'); r(2, y - 3, 3, 8, '#3a3a3a'); }

  // ---- WEST plywood bench w/ tabletop CNC (x16-48, y80-128) ----
  r(16, 84, 32, 44, '#d4a868'); r(16, 84, 32, 2, '#ecc890'); r(16, 126, 32, 2, '#8a6a3a');
  r(18, 96, 28, 26, '#e2bc80'); r(18, 96, 28, 1, '#c09858'); for (let y = 98; y < 122; y += 6) r(18, y, 28, 1, '#c8a468', 0.6); // plywood sheet
  r(24, 86, 16, 12, '#e8e8ea'); r(24, 86, 16, 2, '#b8bcc2'); r(27, 89, 10, 6, '#3a8ec0'); r(29, 91, 6, 2, '#8ad0f0'); // CNC body + screen
  r(30, 98, 4, 6, '#2a2a2a'); r(31, 104, 2, 3, '#aaa'); // spindle
  r(18, 128, 4, 5, '#6a4624'); r(42, 128, 4, 5, '#6a4624');

  // ---- red stool with orange legs (x80-96, y64-80) ----
  r(80, 66, 16, 6, '#c0281c'); r(80, 66, 16, 1, '#e65a4a'); r(80, 72, 16, 2, '#8a1a12');
  r(82, 74, 2, 8, '#e8782a'); r(92, 74, 2, 8, '#e8782a'); r(82, 78, 12, 1, '#e8782a');

  // ---- EAST: miter-saw bench (x208-240, y48-128), cord reel, paper roll ----
  r(208, 52, 32, 76, '#c89050'); r(208, 52, 2, 76, '#e0b070'); r(208, 126, 32, 2, '#6a4624');
  r(212, 60, 24, 14, '#d8d8dc'); r(214, 62, 20, 8, '#9aa0a8'); dot(224, 66, 7, '#c8ccd2'); dot(224, 66, 2, '#555'); r(220, 74, 8, 8, '#444'); // miter saw
  r(212, 78, 24, 5, '#3a3a3a'); // fence/rail
  r(214, 86, 14, 10, '#e0e0e0'); r(214, 86, 14, 2, '#b0b0b0'); r(230, 88, 6, 8, '#d8a52a'); // case + parts
  r(212, 102, 8, 10, '#d8c8a0'); r(224, 104, 10, 8, '#555'); // misc
  r(216, 40, 18, 2, '#aaa'); r(214, 41, 3, 12, '#444'); r(228, 38, 6, 8, '#f0e8c8'); r(220, 40, 6, 3, '#f0e8c8'); // lamp arm + shade
  // paper roll dispenser + orange extension cord reel on east wall
  r(242, 30, 12, 8, '#e8e0c8'); r(242, 28, 12, 2, '#aaa'); r(242, 38, 12, 1, '#c8c0a0');
  dot(248, 62, 6, '#e8781a'); dot(248, 62, 3, '#a85010'); dot(248, 62, 1, '#e8e8e8'); r(244, 68, 2, 12, '#e8781a'); r(250, 68, 2, 8, '#e8781a');

  // stack of paint cans & clutter in the SE corner, bucket in the SW
  r(200, 140, 10, 10, '#d8a52a'); r(212, 142, 9, 8, '#4a7ab8'); r(202, 134, 8, 6, '#e8e4d0');
  r(20, 142, 12, 12, '#2f6fb0'); r(20, 142, 12, 2, '#1d4a7a'); r(34, 146, 8, 8, '#555');
  g.setDepth(1);
}

type Api = { interactables: { add(i: any): any }; dialog: { open(t: string, top?: boolean): void } };

/** Whimsical E-interactions for the workshop items. Each spot cycles through its actions (small animation + sfx + dialog line). */
export function setupWorkshopShed(scene: Phaser.Scene, api: Api) {
  const col = (c: string) => parseInt(c.slice(1), 16);
  // temp graphic drawn relative to (x,y); returns it for tweening, destroyed after `life` ms
  const gfx = (x: number, y: number, draw: (r: (x: number, y: number, w: number, h: number, c: string) => void) => void, life = 1200) => {
    const g = scene.add.graphics().setPosition(x, y).setDepth(3);
    draw((rx, ry, w, h, c) => g.fillStyle(col(c), 1).fillRect(rx, ry, w, h));
    scene.time.delayedCall(life, () => g.destroy());
    return g;
  };
  const star = (x: number, y: number, c = '#fff6a0') => {
    const g = gfx(x, y, r => { r(-1, -3, 2, 6, c); r(-3, -1, 6, 2, c); }, 600);
    scene.tweens.add({ targets: g, alpha: 0, y: y - 6, angle: 90, duration: 600 });
  };
  const shake = (g: Phaser.GameObjects.Graphics, amp = 1.5, n = 6) =>
    scene.tweens.add({ targets: g, x: g.x + amp, duration: 50, yoyo: true, repeat: n });
  const hop = (g: Phaser.GameObjects.Graphics, dy = 5) => scene.tweens.add({ targets: g, y: g.y - dy, duration: 150, yoyo: true });
  const seq = (steps: [number, () => void][]) => steps.forEach(([ms, f]) => scene.time.delayedCall(ms, f));

  const spot = (x: number, y: number, reach: number, actions: { line: string; run: () => void }[]) => {
    let n = 0;
    api.interactables.add({ center: () => ({ x, y }), reach, onInteract: () => { const a = actions[n++ % actions.length]; a.run(); api.dialog.open(a.line); } });
  };

  // ----- dye bottles + parts cabinet (left of bench) -----
  spot(80, 58, 28, [
    { line: 'The dye bottles all lean in to gossip.', run: () => { for (const x of [60, 65, 70, 75, 80, 85, 90]) { const g = gfx(x, 22, r => r(0, 0, 3, 6, '#e6c040'), 900); hop(g, 3 + (x % 3)); } playSfx('tick'); } },
    { line: 'A tiny drawer pops out. Just one lonely washer.', run: () => { const g = gfx(54, 10, r => { r(0, 0, 4, 2, '#a8a294'); r(1, 0, 2, 1, '#e8e8e8'); }, 1200); scene.tweens.add({ targets: g, y: 17, duration: 200, yoyo: true, hold: 700 }); playSfx('pantryCreak', { volume: 0.2 }); } },
  ]);
  // ----- bench middle: blinds, hanging tools -----
  spot(128, 58, 30, [
    { line: 'Clack-clack! The blinds do a little wave.', run: () => { for (let i = 0; i < 5; i++) { const g = gfx(112, 5 + i * 3, r => r(0, 0, 32, 1, '#9aa0a8'), 900); scene.tweens.add({ targets: g, y: g.y + 5, duration: 120, delay: i * 70, yoyo: true }); } seq([[0, () => playSfx('tick')], [150, () => playSfx('tick')], [300, () => playSfx('tick')]]); } },
    { line: 'The hanging brushes sway like they are dancing.', run: () => { for (const x of [66, 72]) { const g = scene.add.graphics().setPosition(x + 1, 2).setDepth(3); g.fillStyle(col('#d8d0b0'), 1).fillRect(-1, 0, 3, 12); scene.tweens.add({ targets: g, angle: 14, duration: 180, yoyo: true, repeat: 3 }); scene.time.delayedCall(1500, () => g.destroy()); } playSfx('swipe', { volume: 0.2 }); } },
    { line: 'The ear protectors say: shh, listen.', run: () => { const g = scene.add.graphics().setPosition(55, 2).setDepth(3); g.fillStyle(col('#e6a82a'), 1).fillRect(-5, 4, 6, 5).fillRect(1, 4, 6, 5); scene.tweens.add({ targets: g, angle: -12, duration: 220, yoyo: true, repeat: 3 }); scene.time.delayedCall(1500, () => g.destroy()); playSfx('blip', { volume: 0.2 }); } },
  ]);
  // ----- leather stamping -----
  spot(158, 58, 28, [
    { line: 'THUNK! Pam stamps a star into the leather.', run: () => {
      const m = scene.add.graphics().setPosition(184, 24).setDepth(3); m.fillStyle(col('#9a6a32'), 1).fillRect(-2, 0, 4, 12).fillStyle(col('#caa064'), 1).fillRect(-6, -2, 12, 5);
      scene.tweens.add({ targets: m, angle: -50, duration: 200, yoyo: true, hold: 60, onYoyo: () => { playSfx('thwack', { volume: 0.5 }); star(160, 31); gfx(158, 30, r => r(0, 0, 4, 2, '#5a3a1a'), 3000); } });
      scene.time.delayedCall(700, () => m.destroy());
    } },
    { line: 'The wooden mallet is her favorite. She named it Doug.', run: () => { const m = scene.add.graphics().setPosition(176, 26).setDepth(3); m.fillStyle(col('#9a6a32'), 1).fillRect(-2, 0, 4, 10).fillStyle(col('#caa064'), 1).fillRect(-6, -3, 12, 5); scene.tweens.add({ targets: m, angle: 360, duration: 600 }); scene.time.delayedCall(700, () => m.destroy()); playSfx('swipe', { volume: 0.3 }); } },
  ]);
  // ----- right bench: shelf cans, plywood, parts drawer -----
  spot(196, 58, 28, [
    { line: 'The paint cans do the wave. Ta-da!', run: () => { [152, 158, 164, 170, 190, 196].forEach((x, i) => { const g = gfx(x, 8, r => r(0, 0, 5, 7, ['#d8a52a', '#d8d4c4', '#c8b24a', '#e8e4d0', '#4a7ab8', '#d8a52a'][i]), 1000); scene.tweens.add({ targets: g, y: 3, duration: 130, delay: i * 90, yoyo: true }); }); playSfx('blip', { volume: 0.2 }); } },
    { line: 'Plywood sheets. Pam gives them a polite pat.', run: () => { star(150, 56); star(180, 58); playSfx('thwack', { volume: 0.25 }); } },
    { line: 'A drawer slides out. Inside: a single sock.', run: () => { const g = gfx(186, 12, r => { r(0, 0, 10, 3, '#caa064'); r(4, 1, 2, 1, '#555'); }, 1300); scene.tweens.add({ targets: g, y: 19, duration: 200, yoyo: true, hold: 800 }); playSfx('pantryCreak', { volume: 0.2 }); } },
  ]);
  // ----- red tool chest + river painting -----
  spot(32, 58, 28, [
    { line: 'The drawer opens. A rubber duck! Squeak!', run: () => { const d = gfx(26, 28, r => { r(0, 0, 14, 4, '#6a0e0e'); }, 1400); scene.tweens.add({ targets: d, y: 36, duration: 220, yoyo: true, hold: 900 }); const duck = gfx(30, 32, r => { r(0, 2, 8, 5, '#f4d030'); r(5, 0, 4, 4, '#f4d030'); r(8, 1, 3, 1, '#e8801a'); r(7, 1, 1, 1, '#222'); }, 1300); scene.tweens.add({ targets: duck, y: 24, duration: 260, delay: 250, yoyo: true, hold: 500 }); playSfx('pantryCreak', { volume: 0.2 }); seq([[350, () => playSfx('blip', { volume: 0.5 })]]); } },
    { line: 'The river painting: gelato not included.', run: () => { star(24, 6); star(44, 12); star(34, 8, '#ffffff'); playSfx('heart', { volume: 0.3 }); } },
  ]);
  // ----- clamp wall -----
  spot(8, 62, 26, [
    { line: 'Clamp clamp clamp! They hold hands.', run: () => { [34, 42, 50, 58, 66, 74, 82].forEach((y, i) => scene.time.delayedCall(i * 90, () => { const g = gfx(1, y, r => r(0, -1, 5, 5, '#fff6a0'), 160); g.setAlpha(0.8); playSfx('tick', { volume: 0.35 }); })); } },
    { line: 'A yellow clamp winks at Pam.', run: () => { const g = gfx(1, 58, r => { r(0, -1, 5, 5, '#e0b820'); r(1, 0, 1, 1, '#222'); }, 900); shake(g, 1, 4); playSfx('blip', { volume: 0.25 }); } },
  ]);
  // ----- CNC -----
  spot(32, 120, 28, [
    { line: 'The CNC screen shows a smiley. Aww.', run: () => { const s = gfx(27, 89, r => { r(0, 0, 10, 6, '#8ad0f0'); r(2, 1, 1, 2, '#103050'); r(7, 1, 1, 2, '#103050'); r(2, 4, 6, 1, '#103050'); }, 1500); scene.tweens.add({ targets: s, alpha: 0.4, duration: 180, yoyo: true, repeat: 3 }); seq([[0, () => playSfx('blip')], [200, () => playSfx('blip', { pitchVar: 0.3 })]]); } },
    { line: 'Bzzzt! It carves a tiny heart in the plywood.', run: () => { const g = gfx(28, 106, r => { r(0, 0, 3, 2, '#b01c1c'); r(5, 0, 3, 2, '#b01c1c'); r(0, 2, 8, 2, '#b01c1c'); r(2, 4, 4, 1, '#b01c1c'); }, 4000); g.setAlpha(0); scene.tweens.add({ targets: g, alpha: 1, duration: 900 }); const sp = gfx(30, 98, r => r(0, 0, 4, 6, '#2a2a2a'), 1000); scene.tweens.add({ targets: sp, y: 104, duration: 450, yoyo: true }); playSfx('hiss', { volume: 0.4 }); } },
  ]);
  // ----- red stool -----
  spot(88, 76, 22, [
    { line: 'Wheee! The stool spins. Squeak squeak.', run: () => { const g = gfx(88, 66, r => r(-8, 0, 16, 6, '#e0402c'), 900); scene.tweens.add({ targets: g, scaleX: 0.15, duration: 120, yoyo: true, repeat: 3 }); seq([[0, () => playSfx('blip', { volume: 0.3 })], [200, () => playSfx('blip', { volume: 0.3, pitchVar: 0.4 })], [400, () => playSfx('blip', { volume: 0.3 })]]); } },
  ]);
  // ----- miter saw -----
  spot(212, 72, 28, [
    { line: 'WHIRRR! Pam wisely keeps all ten fingers.', run: () => { const b = scene.add.graphics().setPosition(224, 66).setDepth(3); b.fillStyle(col('#c8ccd2'), 1).fillCircle(0, 0, 7); b.fillStyle(col('#555'), 1).fillRect(-1, -7, 2, 3).fillRect(-1, 4, 2, 3).fillRect(-7, -1, 3, 2).fillRect(4, -1, 3, 2); scene.tweens.add({ targets: b, angle: 720, duration: 900 }); scene.time.delayedCall(950, () => b.destroy()); playSfx('hiss', { volume: 0.5 }); const lamp = gfx(228, 38, r => r(0, 0, 6, 8, '#fff6a0'), 700); scene.tweens.add({ targets: lamp, alpha: 0.2, duration: 100, yoyo: true, repeat: 3 }); } },
  ]);
  // ----- east wall: paper roll, cord reel, saw blade -----
  spot(244, 46, 24, [
    { line: 'Pam tears off a paper towel. Very tidy.', run: () => { const g = gfx(243, 38, r => r(0, 0, 9, 8, '#f6f2e0'), 1200); g.setScale(1, 0.1); scene.tweens.add({ targets: g, scaleY: 1, duration: 300, yoyo: true, hold: 500 }); playSfx('swipe', { volume: 0.4 }); } },
    { line: 'The orange cord reel unspools itself. Zzzzip!', run: () => { const g = scene.add.graphics().setPosition(248, 62).setDepth(3); g.fillStyle(col('#ffa030'), 1).fillCircle(0, 0, 3); g.fillStyle(col('#e8e8e8'), 1).fillRect(-1, -1, 2, 2); scene.tweens.add({ targets: g, angle: 1080, duration: 800 }); scene.time.delayedCall(900, () => g.destroy()); seq([0, 100, 200, 300, 400, 500].map(m => [m, () => playSfx('tick', { volume: 0.3 })] as [number, () => void])); } },
    { line: 'The saw blade gleams. Ooh, shiny.', run: () => { star(220, 7, '#ffffff'); star(228, 15, '#ffffff'); playSfx('heart', { volume: 0.3 }); } },
  ]);
}
