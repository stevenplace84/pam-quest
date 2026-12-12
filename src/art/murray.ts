// Murray, Ari's dog: half corgi, half Australian shepherd. Blue-merle black coat with
// white face blaze, chest and stubby legs, big corgi ears. Drawn from Steve's backyard
// photo (12/2026). 16x16 frames, 2-frame walk in 3 views; "side" faces right, flip for left.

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

const SIDE_TOP = [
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
];
const FRONT = [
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
];
const BACK = [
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
];
const SIDE_LEGS = [
  ['.KWWKKKKKKWWK...', '.KWwK....KWwK...', '..KK......KK....'],
  ['KWWKKKKKKKKWWK..', 'KWwK......KWwK..', '.KK........KK...'],
];
const FRONT_LEGS = [
  ['...KWWK..KWWK...', '...KKKK..KKKK...'],
  ['...KWWK..KKKK...', '...KKKK.........'],
];
const BACK_LEGS = [
  ['..KWWK....KWWK..', '..KKKK....KKKK..'],
  ['..KWWK....KKKK..', '..KKKK..........'],
];

export const MURRAY_FRAMES: Record<string, string[]> = {};
for (const f of [0, 1]) {
  MURRAY_FRAMES[`side-${f}`] = [...SIDE_TOP, ...SIDE_LEGS[f]];
  MURRAY_FRAMES[`down-${f}`] = [...FRONT, ...FRONT_LEGS[f]];
  MURRAY_FRAMES[`up-${f}`] = [...BACK, ...BACK_LEGS[f]];
}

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
