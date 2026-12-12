import Phaser from 'phaser';

// Joe's propane flamethrower backpack (really a weed-burner torch): twin red tanks with
// brass valves, a black hose and a steel wand. Rich colors, not limited to the NES palette.

const PALETTE: Record<string, string> = {
  R: '#d0262f', // tank red
  L: '#f2675a', // tank highlight
  r: '#8e121c', // tank shadow
  d: '#560a12', // tank deep edge
  y: '#e8b040', // brass
  Y: '#fff0a0', // brass glint
  o: '#9a6a1c', // brass shadow
  c: '#d8dee6', // chrome
  s: '#8a929c', // steel
  S: '#4c535c', // dark steel
  k: '#1c1c22', // hose / black strap
  b: '#7a4a24', // leather strap
  B: '#a8703c', // strap highlight
  w: '#fff6d8', // label white
  f: '#ff9a1a', // pilot flame orange
  F: '#fff27a', // pilot flame yellow
};

// The pickup as it lies in the grass (16x16).
export const PACK_ITEM = [
  '.....F..........',
  '...yYy..yYy..fF.',
  '...kok..kok..Fc.',
  '..dLRRrdLRRr.cs.',
  '..dLRRrdLRRr.sS.',
  '.bdLwwrdLwwrbsS.',
  '.bdLRRrdLRRrbs..',
  '.BkkkkkkkkkkBs..',
  '.bdLRRrdLRRrb.s.',
  '.bdLRRrdLRRrbs..',
  '..dLRRrdLRRr.S..',
  '..dLRRrdLRRrkk..',
  '..drRrrdrRrrk...',
  '...dddd.dddk....',
  '....ss..kkk.....',
  '................',
];

// Strapped to Pam's back, seen from behind (10x10). Drawn over her when she faces up.
export const PACK_BACK = [
  '.yY....yY.',
  '.ko....ko.',
  'dLRr..dLRr',
  'dLRrbbdLRr',
  'dLRr..dLRr',
  'kkkkkkkkkk',
  'dLRr..dLRr',
  'dLRr..dLRr',
  'drrr..drrr',
  '.dd....dd.',
];

// Seen from the side (4x10), sticking out behind her back when she faces left or right.
export const PACK_SIDE = [
  '.yY.',
  '.ko.',
  'dLRr',
  'dLRr',
  'dLRr',
  'kkkk',
  'dLRr',
  'dLRr',
  'drrr',
  '.dd.',
];

// The wand in her hands, pointing right (9x4), with a little pilot flame at the tip.
export const WAND_RIGHT = [
  '.......fF',
  'kkyscccsF',
  'kkyssssS.',
  '.k.......',
];

/** Item box icon for the HUD (the pickup art, 16x16). */
export const PACK_ICON = PACK_ITEM;

export function makeFlameArt(scene: Phaser.Scene) {
  paint(scene, 'flamer-item', PACK_ITEM);
  paint(scene, 'flamer-back', PACK_BACK);
  paint(scene, 'flamer-side', PACK_SIDE);
  paint(scene, 'flamer-wand-right', WAND_RIGHT);
  paint(scene, 'flamer-wand-up', rotateCCW(WAND_RIGHT));
  makeFlamePuffs(scene);
}

function paint(scene: Phaser.Scene, key: string, art: string[], pal = PALETTE) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, art[0].length, art.length)!;
  const ctx = tex.getContext();
  art.forEach((row, y) => [...row].forEach((ch, x) => {
    if (pal[ch]) { ctx.fillStyle = pal[ch]; ctx.fillRect(x, y, 1, 1); }
  }));
  tex.refresh();
}

/** Rotate 90 degrees counter-clockwise (right-pointing art becomes up-pointing). */
function rotateCCW(art: string[]): string[] {
  const h = art.length, w = art[0].length;
  return Array.from({ length: w }, (_, y) => Array.from({ length: h }, (_, x) => art[x][w - 1 - y]).join(''));
}

// Flame puffs: hand-placed pixel blobs, one per stage of a puff's life.
const FLAME_PAL: Record<string, string> = {
  W: '#ffffff', Y: '#fff27a', y: '#ffd23a', O: '#ff9a1a', o: '#f06414',
  R: '#d8301c', r: '#9a1c14', g: '#6a625c', G: '#9a928a', h: '#4a4440',
};
const PUFFS: Record<string, string[]> = {
  'flame-0': [ // hot core, just out of the nozzle
    '.Y.',
    'YWY',
    '.Y.',
  ],
  'flame-1': [
    '..y..',
    '.yYy.',
    'yYWYy',
    '.yYy.',
    '..O..',
  ],
  'flame-2': [
    '..O.O..',
    '.OyYyO.',
    'OyYWYyO',
    'OyYYYyo',
    '.oyyyo.',
    '..oOo..',
    '...o...',
  ],
  'flame-3': [
    '.o..R..',
    '..RoOo.',
    'RoOyOoR',
    'oOyyyOo',
    '.RoOoR.',
    '..rRr..',
    '.r...r.',
  ],
  'flame-4': [
    '...r...',
    '.r.R.r.',
    '..RoR..',
    'rRoOoRr',
    '.rRoRr.',
    '..r.r..',
  ],
  'smoke': [
    '..gG..',
    '.gGGg.',
    'gGGhGg',
    'gGhhGg',
    '.ghhg.',
    '..gg..',
  ],
};

function makeFlamePuffs(scene: Phaser.Scene) {
  for (const [key, art] of Object.entries(PUFFS)) paint(scene, key, art, FLAME_PAL);

  // Soft round glow that lights the grass around the flame (drawn additive).
  if (!scene.textures.exists('flame-glow')) {
    const n = 40;
    const tex = scene.textures.createCanvas('flame-glow', n, n)!;
    const ctx = tex.getContext();
    const g = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    g.addColorStop(0, 'rgba(255,180,60,0.55)');
    g.addColorStop(0.5, 'rgba(255,110,20,0.22)');
    g.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, n, n);
    tex.refresh();
  }
}
