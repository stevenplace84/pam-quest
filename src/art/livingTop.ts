// Living room, TOP screen (house screen (2,0): global tiles x32-47, y0-10). Painted from Steve's photos
// (reference/interior/living-from-dining-*.jpg). Collision comes from LIVING_TOP_BLOCKS (hidden blocks).
import type { Block } from '../map/blocks';
import type { Interior } from '../map/interiors';

const TILE = 16, OX = 32, OY = 0; // screen origin in tiles
const lb = (x: number, y: number, w: number, h: number): Block => ({ x: OX + x, y: OY + y, w, h, color: '#000', painted: true });
export const LIVING_TOP_BLOCKS: Block[] = [
  lb(6, 1, 4, 1),   // brick hearth
  lb(5, 1, 1, 1),   // mantel clock on the floor beside the hearth
  lb(3, 2, 2, 2),   // wooden-armed lounge chair
  lb(11, 1, 3, 1),  // TV / media console
  lb(14, 1, 1, 2),  // chest of drawers + flowers
  lb(12, 3, 2, 2),  // tufted leather armchair
  lb(12, 5, 1, 1),  // ottoman
];

import { paintLivingCarpet } from './livingCarpet';
import { bindLivingArena, arenaOn } from '../story/erteArena';
/** Loose furniture: becomes walkable (and its art hidden) while the Erté arena is active. */
export const LIVING_TOP_FURNITURE: Block[] = [LIVING_TOP_BLOCKS[2], LIVING_TOP_BLOCKS[4], LIVING_TOP_BLOCKS[5], LIVING_TOP_BLOCKS[6]];
/** arena=true: boss-arena variant (story/erteArena.ts): same room with all loose furniture removed (fireplace, record player, TV, windows stay). */
export function paintLivingTop(scene: Phaser.Scene, arena = false) {
  const tex = scene.textures.createCanvas(arena ? 'living-top-arena' : 'living-top', 256, 176)!;
  const c = tex.getContext();
  const R = (col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  paintLivingCarpet(c, 256, 176);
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
  R('#14161c', 176, 2, 44, 12); R('#2fa84a', 178, 3, 40, 10); R('#6ad06a', 178, 3, 40, 3); R('#1d6a30', 190, 7, 12, 5); R('#e8e0a0', 206, 5, 6, 3);
  // record player under the TV (tiles 11-13, row 1): bright red base, platter + vinyl, tonearm
  R('#8a0e12', 176, 17, 48, 15); R('#e0242a', 176, 17, 48, 12); R('#ff5a4a', 177, 17, 46, 1); R('#5a0608', 176, 29, 48, 3);
  R('#111114', 182, 18, 28, 10); R('#1d1d22', 185, 19, 22, 8); R('#2c2c34', 189, 20, 14, 6); R('#e8c23a', 194, 22, 4, 2); R('#c02a2a', 195, 21, 2, 4);
  R('#cfcfd4', 213, 19, 4, 3); R('#9a9aa2', 212, 22, 1, 5); R('#cfcfd4', 205, 25, 7, 1); R('#2a2a2a', 203, 25, 2, 2);
  R('#e8e0c8', 214, 25, 4, 3); R('#e8e0c8', 183, 29, 3, 2); R('#e8c23a', 190, 29, 3, 2); R('#2a2a2a', 216, 30, 4, 1);
  // east windows (white blinds) with royal-blue curtains: y32-64 and y96-128
  for (const wy of [32, 96]) {
    R('#e8eef2', 240, wy, 16, 32); R('#c7d0d6', 240, wy, 16, 1);
    for (let y = wy + 3; y < wy + 32; y += 4) R('#c7d0d6', 240, y, 16, 1);
    R('#16286a', 240, wy - 2, 6, 36); R('#2d4ea8', 242, wy - 2, 1, 36); R('#142a66', 245, wy - 2, 1, 36);
    R('#16286a', 250, wy - 2, 6, 36); R('#2d4ea8', 252, wy - 2, 1, 36); R('#142a66', 250, wy - 2, 1, 36);
  }
  // colorful framed painting between the windows
  R('#161210', 241, 70, 14, 22); R('#d8c8a0', 243, 72, 10, 18); R('#3a6ab0', 243, 72, 10, 6); R('#c8402a', 245, 80, 5, 5); R('#4a8a3a', 243, 85, 10, 5);
  if (!arena) {
  // record stacks on the floor (tile 14, rows 1-2), albums leaning on the wall
  const rec = ['#2e6ab0', '#e8a02a', '#c8402a', '#3a8a4a', '#8a3a9a', '#e8e0c8', '#d86a2a', '#2a8a8a'];
  R('#e8e0c8', 226, 8, 5, 8); R('#c8402a', 227, 9, 3, 3); R('#2e6ab0', 232, 7, 6, 9); R('#e8a02a', 233, 8, 4, 4);
  for (let i = 0; i < 8; i++) { const y = 46 - i * 3; R(rec[i], 225 + (i % 2), y, 13, 3); R('#111114', 225 + (i % 2), y + 2, 13, 1); R('#fff', 228 + (i % 3) * 3, y, 2, 1); }
  for (let i = 0; i < 5; i++) { const y = 30 - i * 3; R(rec[(i + 3) % 8], 226 + ((i + 1) % 2), y, 11, 3); R('#111114', 226 + ((i + 1) % 2), y + 2, 11, 1); }
  // tufted leather armchair (tiles 12-13, rows 3-4) + ottoman (12,5)
  R('#1c2630', 192, 48, 32, 32); R('#2a3844', 196, 52, 24, 24);
  for (const [x, y] of [[200, 56], [208, 56], [216, 56], [204, 64], [212, 64], [200, 70], [208, 70], [216, 70]]) R('#0e141a', x, y, 2, 2);
  R('#1c2630', 192, 82, 16, 14); R('#2a3844', 194, 84, 12, 10);
  // dark brown Eames lounge chair, black leather cushions (tiles 3-4, rows 2-3)
  R('#3a2012', 50, 33, 28, 28); R('#5a3420', 52, 34, 24, 3); R('#2a180d', 50, 58, 28, 3);
  R('#0c0c0e', 53, 37, 22, 16); R('#26262c', 55, 38, 18, 3); R('#1a1a1e', 54, 41, 20, 10); R('#3a3a42', 58, 39, 6, 1);
  R('#0c0c0e', 53, 53, 22, 6); R('#26262c', 55, 54, 18, 1); R('#3a2012', 49, 40, 3, 16); R('#3a2012', 76, 40, 3, 16);
  R('#9a9aa2', 56, 61, 3, 2); R('#9a9aa2', 69, 61, 3, 2);
  // poinsettia on the floor (tile 14, row 3)
  R('#6a3a22', 228, 60, 8, 5); R('#2f6a3a', 226, 52, 12, 8); R('#c8242c', 227, 50, 4, 4); R('#c8242c', 233, 51, 4, 4); R('#e04048', 230, 53, 4, 4); R('#e8c23a', 231, 54, 2, 2);
  }
  tex.refresh();
}

/** Interior.setup hook: draws the art over the flat tiles and registers the E-interactions. */
export function setupLivingTop(scene: Phaser.Scene, api: { interactables: { add(i: any): any }; dialog: { open(t: string, top?: boolean): void } }) {
  if (!scene.textures.exists('living-top')) paintLivingTop(scene);
  if (!scene.textures.exists('living-top-arena')) paintLivingTop(scene, true);
  const normal = scene.add.image(OX * TILE, OY * TILE, 'living-top').setOrigin(0).setDepth(0.5);
  const arenaImg = scene.add.image(OX * TILE, OY * TILE, 'living-top-arena').setOrigin(0).setDepth(0.5);
  bindLivingArena(scene, normal, arenaImg, LIVING_TOP_FURNITURE);
  const spot = (tx: number, ty: number, w = 1, h = 1) => ({ x: (OX + tx + w / 2) * TILE, y: (OY + ty + h / 2) * TILE });
  let n = 0;
  const clock = ['The clock says it is tea time. It always says that.', 'Tick, tock. Pam wonders who winds it. (Joe.)', 'Tick. Tock. Is that a squirrel in the chimney?'];
  api.interactables.add({ center: () => spot(5, 1), reach: 26, onInteract: () => api.dialog.open(clock[n++ % clock.length], false) });
  const oldies = ['Pam: some oldies... Joe, is this the Eagles?', 'The red record player hums. Nobody dares touch the needle.'];
  let m = 0;
  api.interactables.add({ center: () => spot(11, 1, 3, 1), reach: 28, onInteract: () => api.dialog.open(oldies[m++ % oldies.length], false) });
  api.interactables.add({ center: () => spot(14, 1, 1, 2), reach: 26, enabled: () => !arenaOn(), onInteract: () => api.dialog.open("A tall stack of records. Mostly Joe's. Mostly polka.", false) });
  api.interactables.add({ center: () => spot(3, 2, 2, 2), reach: 28, enabled: () => !arenaOn(), onInteract: () => api.dialog.open("A dark Eames lounge chair, black leather. Joe's throne.", false) });
  api.interactables.add({ center: () => spot(12, 3, 2, 2), reach: 30, enabled: () => !arenaOn(), onInteract: () => api.dialog.open('A tufted leather chair. Very fancy. Nobody dares sit.', false) });
}


