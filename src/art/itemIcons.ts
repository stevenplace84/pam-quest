// Small item icons (12x12) used by celebrateItem. Keys: item-<name>. Add new icons to ICONS.
const PAL: Record<string, string> = {
  o: '#2b1712', b: '#8a5a2b', B: '#b9803f', l: '#dba865', c: '#5a3a1a', g: '#4e8a2e', t: '#d9b98a', w: '#6b4a2a', y: '#f0cc3a', Y: '#a47a14', s: '#c8ccd2', S: '#7a808a',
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
    '....oyooooso',
    '....oyoosSso',
    '.....oo..ooo',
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
