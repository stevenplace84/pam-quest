// Small item icons (12x12) used by celebrateItem. Keys: item-<name>. Add new icons to ICONS.
const PAL: Record<string, string> = {
  o: '#2b1712', b: '#8a5a2b', B: '#b9803f', l: '#dba865', c: '#5a3a1a', g: '#4e8a2e', t: '#d9b98a', w: '#6b4a2a',
  e: '#f3ead6', E: '#c9b99a', f: '#f4f1e8', F: '#c7c3b8', s: '#9aa0a8', S: '#d6dade', d: '#d9a35e', D: '#8f5f2d', k: '#3a3a40', y: '#f0cc3a', Y: '#a47a14', n: '#c8ccd2', N: '#7a808a',
};
export const ICONS: Record<string, string[]> = {
  // a pair of acorns and a walnut: "the nuts"
  nuts: [
    '............',
    '..occo.occo.',
    '.occcco.ccco',
    '.obBBBo.oBBo',
    '.obBlBo.obBo',
    '.obBBBo.obBo',
    '..obbo...oo.',
    '...oo..owwwo',
    '.....owtwtwo',
    '.....owwtwwo',
    '.....owtwtwo',
    '......owwwo.',
  ],
  // coiled leather whip with a handle
  whip: [
    '............',
    '...occccco..',
    '..ocbbbbbco.',
    '.ocb.oooobco',
    '.ocb.o..obco',
    '.ocbbo..ocbo',
    '..occo.ocbo.',
    '....o.obbco.',
    '..owwoobco..',
    '.owttwoo....',
    '.owwwwo.....',
    '..oooo......',
  ],
  // a ring of keys
  keys: [
    '............',
    '...oyyyo....',
    '..oyoooyo...',
    '..oyo.oyo...',
    '..oyyyyyo...',
    '....oYo.....',
    '....oyoyyo..',
    '....oyoYyo..',
    '....oYoyyo.o',
    '....oyoooono',
    '....oyoonNno',
    '.....oo..ooo',
  ],
  egg: [
    '............',
    '.....oo.....',
    '....oeeo....',
    '...oeeeEo...',
    '...oeeeEo...',
    '..oeeeeeEo..',
    '..oeeeeeEo..',
    '..oeeeeEEo..',
    '...oeeEEo...',
    '....oEEo....',
    '.....oo.....',
    '............',
  ],
  flour: [
    '............',
    '...oooooo...',
    '..offfffFo..',
    '.offfffffFo.',
    '.offoooofFo.',
    '.offfffffFo.',
    '.offo..ofFo.',
    '.offoooofFo.',
    '.offfffffFo.',
    '.oFFFFFFFFo.',
    '..oooooooo..',
    '............',
  ],
  bowl: [
    '............',
    '............',
    '.oooooooooo.',
    'oSSSSSSSSSSo',
    'osSSSSSSSssо'.replace('о','o'),
    'osSSSSSSSsso',
    '.osSSSSSsso.',
    '.osssssssso.',
    '..ossssssso.',
    '...oooooooo.',
    '............',
    '............',
  ],
  dough: [
    '............',
    '............',
    '...oooooo...',
    '..oddddddo..',
    '.odddddddDo.',
    'oddddddddDDo',
    'oddddddddDDo',
    '.oddddddDDo.',
    '..oDDDDDDo..',
    '...oooooo...',
    '............',
    '............',
  ],
  tray: [
    '............',
    '............',
    '............',
    '.oooooooooo.',
    'oSSSSSSSSSSo',
    'osddsddsddso',
    'osdDsdDsdDso',
    'osddsddsddso',
    'osssssssssso',
    '.oooooooooo.',
    '............',
    '............',
  ],
};
export function makeItemIcon(scene: Phaser.Scene, name: string): string {
  const key = `item-${name}`;
  const art = ICONS[name];
  if (!art || scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, art[0].length, art.length)!;
  const ctx = tex.getContext();
  art.forEach((row, y) => [...row].forEach((ch, x) => {
    const col = PAL[ch]; if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }
  }));
  tex.refresh();
  return key;
}
