// Murray, Ari's dog: half corgi, half Australian shepherd. Blue-merle black coat with
// white face blaze, chest and stubby legs, big corgi ears. Drawn from Steve's backyard
// photo (12/2026). 16x16 frames, 4-frame walk in 3 views; "side" faces right, flip for left.

import Phaser from 'phaser';

const PALETTE: Record<string, string> = {
  K: '#121216', // outline
  k: '#26282f', // black fur
  j: '#3d414c', // black fur highlight
  m: '#6b7482', // merle gray
  M: '#a6afbb', // merle light
  W: '#f6f4ee', // white
  w: '#c8c4ba', // white shadow
  N: '#050505', // nose, eyes
  P: '#e3768a', // tongue
};

// Walk cycle: 4 frames per view (frames 1 and 3 lift the body a pixel for a trotting bob),
// plus a standing "idle" frame.
export const MURRAY_FRAMES: Record<string, string[]> = {
  'side-idle': [
    '................',
    '................',
    '.........K..K...',
    '........KjKKmK..',
    '........KkjKmmK.',
    '........KkkkkkK.',
    '.......KkkWNWWWK',
    '.KKKKKKKkkkWWWWN',
    'KkjmkkMmkkWWwwK.',
    'KkmMmkkjmkWWK...',
    'KMkmkkMmkkkWWK..',
    'KkkmMkkkmkkWWK..',
    '.KkkkkkkkkWWWK..',
    '.KWWKKKKKKWWK...',
    '.KWwK....KWwK...',
    '..KK......KK....',
  ],
  'side-0': [
    '................',
    '................',
    '.........K..K...',
    '........KjKKmK..',
    '........KkjKmmK.',
    '........KkkkkkK.',
    '.......KkkWNWWWK',
    '.KKKKKKKkkkWWWWN',
    'KkjmkkMmkkWWwwK.',
    'KkmMmkkjmkWWK...',
    'KMkmkkMmkkkWWK..',
    'KkkmMkkkmkkWWK..',
    '.KkkkkkkkkWWWK..',
    'KWWKKKKKKKKWWK..',
    'KWwK......KWwK..',
    '.KK........KK...',
  ],
  'side-1': [
    '................',
    '.........K..K...',
    '........KjKKmK..',
    '........KkjKmmK.',
    '........KkkkkkK.',
    '.......KkkWNWWWK',
    '.KKKKKKKkkkWWWWN',
    'KkjmkkMmkkWWwwK.',
    'KkmMmkkjmkWWK...',
    'KMkmkkMmkkkWWK..',
    'KkkmMkkkmkkWWK..',
    '.KkkkkkkkkWWWK..',
    '.KWWKKKKKKWWK...',
    '.KWwK....KWwK...',
    '.KWwK....KWwK...',
    '..KK......KK....',
  ],
  'side-2': [
    '................',
    '................',
    '.........K..K...',
    '........KjKKmK..',
    '........KkjKmmK.',
    '........KkkkkkK.',
    '.......KkkWNWWWK',
    '.KKKKKKKkkkWWWWN',
    'KkjmkkMmkkWWwwK.',
    'KkmMmkkjmkWWK...',
    'KMkmkkMmkkkWWK..',
    'KkkmMkkkmkkWWK..',
    '.KkkkkkkkkWWWK..',
    '.KKWWKKKKWWKK...',
    '..KWwK..KWwK....',
    '...KK....KK.....',
  ],
  'side-3': [
    '................',
    '.........K..K...',
    '........KjKKmK..',
    '........KkjKmmK.',
    '........KkkkkkK.',
    '.......KkkWNWWWK',
    '.KKKKKKKkkkWWWWN',
    'KkjmkkMmkkWWwwK.',
    'KkmMmkkjmkWWK...',
    'KMkmkkMmkkkWWK..',
    'KkkmMkkkmkkWWK..',
    '.KkkkkkkkkWWWK..',
    '.KWWKKKKKKWWK...',
    '.KWwK....KWwK...',
    '.KWwK....KWwK...',
    '..KK......KK....',
  ],
  'down-idle': [
    '................',
    '...K........K...',
    '...KK......KK...',
    '...KmK....KmK...',
    '...KmjK..KjmK...',
    '...KkkkkkkkkK...',
    '...KkkkWWkkkK...',
    '..KWkNWWWWNkkK..',
    '..KWWWWWWWWWkK..',
    '...KwWWNNWWwK...',
    '....KwWPPWwK....',
    '...KkWWWWWWkK...',
    '..KkmWWWWWWMkK..',
    '..KKWWKwwKWWKK..',
    '...KWWK..KWWK...',
    '...KKKK..KKKK...',
  ],
  'down-0': [
    '................',
    '...K........K...',
    '...KK......KK...',
    '...KmK....KmK...',
    '...KmjK..KjmK...',
    '...KkkkkkkkkK...',
    '...KkkkWWkkkK...',
    '..KWkNWWWWNkkK..',
    '..KWWWWWWWWWkK..',
    '...KwWWNNWWwK...',
    '....KwWPPWwK....',
    '...KkWWWWWWkK...',
    '..KkmWWWWWWMkK..',
    '..KKWWKwwKWWKK..',
    '...KWWK..KWWK...',
    '...KKKK..KKKK...',
  ],
  'down-1': [
    '...K........K...',
    '...KK......KK...',
    '...KmK....KmK...',
    '...KmjK..KjmK...',
    '...KkkkkkkkkK...',
    '...KkkkWWkkkK...',
    '..KWkNWWWWNkkK..',
    '..KWWWWWWWWWkK..',
    '...KwWWNNWWwK...',
    '....KwWPPWwK....',
    '...KkWWWWWWkK...',
    '..KkmWWWWWWMkK..',
    '..KKWWKwwKWWKK..',
    '...KWWK..KWWK...',
    '...KKKK..KWWK...',
    '.........KKKK...',
  ],
  'down-2': [
    '................',
    '...K........K...',
    '...KK......KK...',
    '...KmK....KmK...',
    '...KmjK..KjmK...',
    '...KkkkkkkkkK...',
    '...KkkkWWkkkK...',
    '..KWkNWWWWNkkK..',
    '..KWWWWWWWWWkK..',
    '...KwWWNNWWwK...',
    '....KwWPPWwK....',
    '...KkWWWWWWkK...',
    '..KkmWWWWWWMkK..',
    '..KKWWKwwKWWKK..',
    '...KWWK..KWWK...',
    '...KKKK..KKKK...',
  ],
  'down-3': [
    '...K........K...',
    '...KK......KK...',
    '...KmK....KmK...',
    '...KmjK..KjmK...',
    '...KkkkkkkkkK...',
    '...KkkkWWkkkK...',
    '..KWkNWWWWNkkK..',
    '..KWWWWWWWWWkK..',
    '...KwWWNNWWwK...',
    '....KwWPPWwK....',
    '...KkWWWWWWkK...',
    '..KkmWWWWWWMkK..',
    '..KKWWKwwKWWKK..',
    '...KWWK..KWWK...',
    '...KWWK..KKKK...',
    '...KKKK.........',
  ],
  'up-idle': [
    '................',
    '................',
    '...K........K...',
    '...KkK....KkK...',
    '...KkkK..KkkK...',
    '...KkkkkkkkkK...',
    '...KkkjkkjkkK...',
    '...KkkkkkkkkK...',
    '..KKkkkkkkkkKK..',
    '..KkmkkMkkmkkK..',
    '..KkMmkkkmMkkK..',
    '..KkkmkkMkkmkK..',
    '..KkkkkWWkkkkK..',
    '..KWWKwWWwKWWK..',
    '..KWWK....KWWK..',
    '..KKKK....KKKK..',
  ],
  'up-0': [
    '................',
    '................',
    '...K........K...',
    '...KkK....KkK...',
    '...KkkK..KkkK...',
    '...KkkkkkkkkK...',
    '...KkkjkkjkkK...',
    '...KkkkkkkkkK...',
    '..KKkkkkkkkkKK..',
    '..KkmkkMkkmkkK..',
    '..KkMmkkkmMkkK..',
    '..KkkmkkMkkmkK..',
    '..KkkkkWWkkkkK..',
    '..KWWKwWWwKWWK..',
    '..KWWK....KWWK..',
    '..KKKK....KKKK..',
  ],
  'up-1': [
    '................',
    '...K........K...',
    '...KkK....KkK...',
    '...KkkK..KkkK...',
    '...KkkkkkkkkK...',
    '...KkkjkkjkkK...',
    '...KkkkkkkkkK...',
    '..KKkkkkkkkkKK..',
    '..KkmkkMkkmkkK..',
    '..KkMmkkkmMkkK..',
    '..KkkmkkMkkmkK..',
    '..KkkkkWWkkkkK..',
    '..KWWKwWWwKWWK..',
    '..KWWK....KWWK..',
    '..KKKK....KWWK..',
    '..........KKKK..',
  ],
  'up-2': [
    '................',
    '................',
    '...K........K...',
    '...KkK....KkK...',
    '...KkkK..KkkK...',
    '...KkkkkkkkkK...',
    '...KkkjkkjkkK...',
    '...KkkkkkkkkK...',
    '..KKkkkkkkkkKK..',
    '..KkmkkMkkmkkK..',
    '..KkMmkkkmMkkK..',
    '..KkkmkkMkkmkK..',
    '..KkkkkWWkkkkK..',
    '..KWWKwWWwKWWK..',
    '..KWWK....KWWK..',
    '..KKKK....KKKK..',
  ],
  'up-3': [
    '................',
    '...K........K...',
    '...KkK....KkK...',
    '...KkkK..KkkK...',
    '...KkkkkkkkkK...',
    '...KkkjkkjkkK...',
    '...KkkkkkkkkK...',
    '..KKkkkkkkkkKK..',
    '..KkmkkMkkmkkK..',
    '..KkMmkkkmMkkK..',
    '..KkkmkkMkkmkK..',
    '..KkkkkWWkkkkK..',
    '..KWWKwWWwKWWK..',
    '..KWWK....KWWK..',
    '..KWWK....KKKK..',
    '..KKKK..........',
  ],
};

/** Registers murray-<view>-<frame> textures. */
export function makeMurrayTextures(scene: Phaser.Scene) {
  for (const [name, art] of Object.entries(MURRAY_FRAMES)) {
    const key = `murray-${name}`;
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, art[0].length, art.length)!;
    const ctx = tex.getContext();
    art.forEach((row, y) => [...row].forEach((c, x) => {
      if (PALETTE[c]) { ctx.fillStyle = PALETTE[c]; ctx.fillRect(x, y, 1, 1); }
    }));
    tex.refresh();
  }
}

/** Rare gag: side-view squat frames (tail up) derived from the idle frame, plus a small pile. */
export function makeMurrayPooTextures(scene: Phaser.Scene) {
  const base = MURRAY_FRAMES['side-idle'];
  const w = base[0].length;
  const blank = '.'.repeat(w);
  const squat = (drop: number, tail: boolean) => {
    const rows = [...Array(drop).fill(blank), ...base.slice(0, base.length - drop)];
    // Re-plant the paws on the bottom row so only the body sinks.
    rows[base.length - 1] = base[base.length - 1];
    rows[base.length - 2] = base[base.length - 2];
    if (tail) { rows[6 + drop] = 'K' + rows[6 + drop].slice(1); rows[5 + drop] = 'K' + rows[5 + drop].slice(1); }
    return rows;
  };
  const frames: Record<string, string[]> = { 'poo-0': squat(1, false), 'poo-1': squat(2, true) };
  for (const [name, art] of Object.entries(frames)) {
    const key = `murray-${name}`;
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, w, art.length)!;
    const ctx = tex.getContext();
    art.forEach((row, y) => [...row].forEach((c, x) => {
      if (PALETTE[c]) { ctx.fillStyle = PALETTE[c]; ctx.fillRect(x, y, 1, 1); }
    }));
    tex.refresh();
  }
  if (!scene.textures.exists('murray-pile')) {
    const pile = ['..BB..', '.BbBB.', 'BbBBbB', 'BBBBBB'];
    const col: Record<string, string> = { B: '#5a3a1e', b: '#7a5230' };
    const tex = scene.textures.createCanvas('murray-pile', 6, 4)!;
    const ctx = tex.getContext();
    pile.forEach((row, y) => [...row].forEach((c, x) => { if (col[c]) { ctx.fillStyle = col[c]; ctx.fillRect(x, y, 1, 1); } }));
    tex.refresh();
  }
}
