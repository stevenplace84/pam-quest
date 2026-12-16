import Phaser from 'phaser';

// Five small hats Pam can wear (drawn as an overlay above her head, see Player.draw). 16 px wide, anchored bottom-centre.
// Keys: hat-0..4. Palette is per hat; '.' is transparent, 'k' dark outline.
interface HatDef { name: string; pal: Record<string, string>; art: string[] }

export const HATS: HatDef[] = [
  { name: 'sun hat', pal: { k: '#5a3d1e', y: '#e8cb7e', Y: '#c9a24f', p: '#e8708f' }, art: [
    '................',
    '.....kkkkkk.....',
    '....kyyyyyyk....',
    '....kyyyyyyk....',
    '...kppppppppk...',
    '..kkyyyyyyyykk..',
    '.kyyyyyyyyyyyyk.',
    'kYyyyyyyyyyyyyYk',
    '.kkkkkkkkkkkkkk.',
  ] },
  { name: 'cowboy hat', pal: { k: '#2c1a0e', b: '#9a6232', B: '#7a4a24', d: '#d8b45a' }, art: [
    '................',
    '....kk....kk....',
    '...kbbkkkkbbk...',
    '...kbbbbbbbbk...',
    '...kddddddddk...',
    '..kBbbbbbbbbbk..',
    '.kbbkkkkkkkkbbk.',
    'kbbk........kbbk',
    '.kk..........kk.',
  ] },
  { name: 'Derby fascinator', pal: { k: '#40222c', p: '#f0a0c0', P: '#d8688f', w: '#ffffff', W: '#cfd8ff', r: '#e0305a' }, art: [
    '..........kw....',
    '.........kwWwk..',
    '..kk.....kWwk...',
    '.krrk...kwWk....',
    '.krPrkkkkkk.....',
    '..kkpppppppk....',
    '...kppppppppk...',
    '....kPPPPPPk....',
    '.....kkkkkk.....',
  ] },
  { name: 'beanie', pal: { k: '#1c2a44', b: '#3f78c8', B: '#2c5aa0', w: '#f4f4f4', g: '#d0d0d0' }, art: [
    '.......kk.......',
    '......kwwk......',
    '......kwgk......',
    '....kkkkkkkk....',
    '...kbbbbbbbbk...',
    '...kwwwwwwwwk...',
    '...kbbbBbbbbk...',
    '..kkkkkkkkkkkk..',
    '..kwgwgwgwgwgk..',
    '..kkkkkkkkkkkk..',
  ] },
  { name: 'wizard hat', pal: { k: '#2a1346', p: '#7a46c8', P: '#5a2fa0', y: '#ffe060', d: '#e8b030' }, art: [
    '.......kk.......',
    '......kppk......',
    '......kpPk......',
    '.....kpypk......',
    '.....kppPk......',
    '....kpppppk.....',
    '....kpypppk.....',
    '...kpppppyPk....',
    '...kddddddddk...',
    '.kkpPpppppPppkk.',
    'kpPkkkkkkkkkkPpk',
    '.kk..........kk.',
  ] },
];

/** Which hat Pam wears (index into HATS) and which one the boxes hand out next. Shared by every room. */
export const hatState = { worn: null as number | null, next: 0 };

export function makeHatTextures(scene: Phaser.Scene) {
  HATS.forEach((h, i) => {
    const key = `hat-${i}`;
    if (scene.textures.exists(key)) return;
    const tex = scene.textures.createCanvas(key, 16, h.art.length)!;
    const c = tex.getContext();
    h.art.forEach((row, y) => [...row.padEnd(16, '.')].forEach((ch, x) => {
      const col = h.pal[ch]; if (col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); }
    }));
    tex.refresh();
  });
}
