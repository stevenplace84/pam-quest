// Living room, TOP screen (house screen (2,0): global tiles x32-47, y0-10). Painted from Steve's photos
// (reference/interior/living-from-dining-*.jpg). Collision comes from LIVING_TOP_BLOCKS (hidden blocks).
import type { Block } from '../map/blocks';
import type { Interior } from '../map/interiors';

const TILE = 16, OX = 32, OY = 0; // screen origin in tiles
const lb = (x: number, y: number, w: number, h: number): Block => ({ x: OX + x, y: OY + y, w, h, color: '#000', painted: true });
export const LIVING_TOP_BLOCKS: Block[] = [
  lb(0, 1, 3, 1),   // record player cabinet + record stack
  lb(6, 1, 4, 1),   // brick hearth
  lb(5, 1, 1, 1),   // mantel clock on the floor beside the hearth
  lb(3, 2, 2, 2),   // wooden-armed lounge chair
  lb(11, 1, 3, 1),  // TV / media console
  lb(14, 1, 1, 2),  // chest of drawers + flowers
  lb(12, 3, 2, 2),  // tufted leather armchair
  lb(12, 5, 1, 1),  // ottoman
];

export function paintLivingTop(scene: Phaser.Scene) {
  const tex = scene.textures.createCanvas('living-top', 256, 176)!;
  const c = tex.getContext();
  const R = (col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  // carpet, warm beige with speckle
  R('#b6a889', 0, 0, 256, 176);
  let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 900; i++) R(rnd() < 0.5 ? '#a99b7c' : '#c4b799', Math.floor(rnd() * 256), 16 + Math.floor(rnd() * 160), 1, 1);
  // north wall: walnut vertical paneling
  R('#4b2f1c', 0, 0, 256, 16);
  for (let x = 0; x < 256; x += 6) { R('#392213', x, 0, 1, 16); R('#5a3822', x + 3, 0, 1, 16); }
  R('#2a180d', 0, 15, 256, 1);
  // east wall (x240-255)
  R('#4b2f1c', 240, 0, 16, 176);
  for (let y = 0; y < 176; y += 6) R('#392213', 240, y, 16, 1);
  // landscape painting on the north wall (green hills, dark frame)
  R('#161210', 8, 1, 38, 13); R('#5f7d3a', 10, 3, 34, 9); R('#8aa04a', 10, 3, 34, 3);
  R('#3f5a2a', 14, 7, 18, 5); R('#c9b06a', 34, 6, 8, 3); R('#9a5a2a', 36, 9, 6, 2);
  // brick chimney + fireplace
  R('#8a4a3a', 88, 0, 72, 16);
  for (let y = 0; y < 16; y += 4) for (let x = (y / 4) % 2 ? 90 : 88; x < 160; x += 8) { R('#b9a58f', x, y + 3, 8, 1); R('#b9a58f', x, y, 1, 4); }
  R('#1a1210', 112, 5, 24, 11); R('#3a2a22', 114, 7, 20, 9); R('#c06a2a', 120, 12, 8, 3);
  // hearth (raised brick) at tile row 1
  R('#7b4538', 96, 16, 64, 16); R('#a8927c', 96, 31, 64, 1);
  for (let x = 96; x < 160; x += 8) { R('#b9a58f', x, 23, 1, 8); R('#b9a58f', x + 4, 16, 1, 7); }
  R('#b9a58f', 96, 23, 64, 1);
  // dark wood mantel + objects
  R('#2b170c', 84, 12, 80, 4); R('#4a2c1a', 84, 12, 80, 1);
  R('#6a4a2a', 92, 7, 5, 5); R('#c88a3a', 93, 8, 3, 3); R('#d86a2a', 120, 8, 4, 4); R('#2e6a4a', 140, 8, 5, 4);
  // arched mantel clock on the floor beside the hearth
  R('#3a2012', 82, 18, 12, 12); R('#3a2012', 84, 16, 8, 2); R('#e9dfc4', 84, 20, 8, 7); R('#2a1a10', 87, 21, 1, 4); R('#2a1a10', 87, 24, 3, 1);
  // TV on wall + console
  R('#14161c', 176, 2, 44, 12); R('#3a7ab0', 178, 3, 40, 10); R('#d86a4a', 190, 5, 10, 6); R('#e8d8a8', 202, 6, 6, 5);
  R('#3b2416', 176, 16, 48, 16); R('#2a180d', 176, 24, 48, 1); R('#2a180d', 199, 16, 1, 16); R('#c4a070', 186, 20, 3, 1); R('#c4a070', 209, 20, 3, 1);
  // east windows (white blinds) with royal-blue curtains: y32-64 and y96-128
  for (const wy of [32, 96]) {
    R('#e8eef2', 240, wy, 16, 32); R('#c7d0d6', 240, wy, 16, 1);
    for (let y = wy + 3; y < wy + 32; y += 4) R('#c7d0d6', 240, y, 16, 1);
    R('#1d3a8a', 240, wy - 2, 6, 36); R('#2d4ea8', 242, wy - 2, 1, 36); R('#142a66', 245, wy - 2, 1, 36);
    R('#1d3a8a', 250, wy - 2, 6, 36); R('#2d4ea8', 252, wy - 2, 1, 36); R('#142a66', 250, wy - 2, 1, 36);
  }
  // colorful framed painting between the windows
  R('#161210', 241, 70, 14, 22); R('#d8c8a0', 243, 72, 10, 18); R('#3a6ab0', 243, 72, 10, 6); R('#c8402a', 245, 80, 5, 5); R('#4a8a3a', 243, 85, 10, 5);
  // chest of drawers + vase of flowers (tile 14, rows 1-2)
  R('#4a2c1b', 224, 16, 16, 32); R('#2a180d', 224, 25, 16, 1); R('#2a180d', 224, 34, 16, 1); R('#2a180d', 224, 43, 16, 1);
  for (const y of [20, 29, 38]) R('#c4a070', 231, y, 2, 1);
  R('#cfe0e8', 229, 10, 4, 6); R('#3a7a3a', 228, 8, 6, 3); R('#8a3a9a', 228, 5, 2, 3); R('#e8782a', 231, 4, 2, 3); R('#c04a6a', 233, 6, 2, 2);
  // tufted leather armchair (tiles 12-13, rows 3-4) + ottoman (12,5)
  R('#1c2630', 192, 48, 32, 32); R('#2a3844', 196, 52, 24, 24);
  for (const [x, y] of [[200, 56], [208, 56], [216, 56], [204, 64], [212, 64], [200, 70], [208, 70], [216, 70]]) R('#0e141a', x, y, 2, 2);
  R('#1c2630', 192, 82, 16, 14); R('#2a3844', 194, 84, 12, 10);
  // wooden-armed lounge chair w/ blue cushion (tiles 3-4, rows 2-3)
  R('#8a5a32', 48, 32, 32, 32); R('#5a3a1e', 48, 32, 32, 2); R('#3b3b3a', 52, 36, 24, 24); R('#2e4a8c', 54, 38, 14, 14); R('#3d5fb0', 56, 40, 6, 5);
  // record player on a walnut cabinet (tiles 0-2, row 1): bright red base, platter + vinyl, tonearm, stack of records
  R('#3b2416', 0, 21, 48, 11); R('#5a3822', 0, 21, 48, 2); R('#2a180d', 0, 31, 48, 1); R('#2a180d', 23, 23, 1, 8);
  R('#c4a070', 10, 26, 3, 1); R('#c4a070', 34, 26, 3, 1);
  R('#8a0e12', 3, 12, 25, 10); R('#e0242a', 3, 12, 25, 8); R('#ff5a4a', 4, 12, 23, 1); R('#5a0608', 3, 20, 25, 2);
  R('#111114', 6, 13, 15, 6); R('#1d1d22', 8, 13, 11, 5); R('#2c2c34', 10, 14, 7, 3); R('#e8c23a', 12, 15, 3, 1); R('#c02a2a', 13, 14, 1, 3);
  R('#cfcfd4', 24, 13, 2, 2); R('#9a9aa2', 23, 15, 1, 1); R('#cfcfd4', 20, 16, 3, 1); R('#8a8a92', 19, 17, 2, 1); R('#2a2a2a', 18, 17, 1, 1);
  R('#f2e6a0', 24, 19, 2, 1); R('#2a2a2a', 4, 18, 2, 1);
  const rec = ['#2e6ab0', '#e8a02a', '#c8402a', '#3a8a4a', '#8a3a9a', '#e8e0c8', '#d86a2a'];
  for (let i = 0; i < 6; i++) { const y = 20 - i * 2; R(rec[i], 31 + (i % 2), y, 14, 2); R('#111114', 31 + (i % 2), y + 1, 14, 1); R('#ffffff', 33 + (i % 3) * 3, y, 2, 1); }
  R('#e8e0c8', 40, 6, 5, 8); R('#c8402a', 41, 7, 3, 3); R('#161210', 40, 13, 5, 1); // album leaning on the wall
  tex.refresh();
}

/** Interior.setup hook: draws the art over the flat tiles and registers the E-interactions. */
export function setupLivingTop(scene: Phaser.Scene, api: { interactables: { add(i: any): any }; dialog: { open(t: string, top?: boolean): void } }) {
  if (!scene.textures.exists('living-top')) paintLivingTop(scene);
  scene.add.image(OX * TILE, OY * TILE, 'living-top').setOrigin(0).setDepth(0.5);
  const spot = (tx: number, ty: number, w = 1, h = 1) => ({ x: (OX + tx + w / 2) * TILE, y: (OY + ty + h / 2) * TILE });
  let n = 0;
  const clock = ['The clock says it is tea time. It always says that.', 'Tick, tock. Pam wonders who winds it. (Joe.)', 'Tick. Tock. Is that a squirrel in the chimney?'];
  api.interactables.add({ center: () => spot(5, 1), reach: 26, onInteract: () => api.dialog.open(clock[n++ % clock.length], false) });
  const oldies = ['Pam: some oldies... Joe, is this the Eagles?', 'The red record player hums. Nobody dares touch the needle.'];
  let m = 0;
  api.interactables.add({ center: () => spot(0, 1, 3, 1), reach: 28, onInteract: () => api.dialog.open(oldies[m++ % oldies.length], false) });
  api.interactables.add({ center: () => spot(12, 3, 2, 2), reach: 30, onInteract: () => api.dialog.open('A tufted leather chair. Very fancy. Nobody dares sit.', false) });
}


