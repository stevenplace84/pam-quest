import Phaser from 'phaser';

/**
 * TEMPORARY Joe art (hat, blazer, tee, jeans) until src/art/joe.ts lands.
 * Registers the same texture keys the real art will: joe-{down,up,side}-0..3 and joe-idle-0..1.
 * Swap: in Joe.ts change the import to `makeJoeTextures` from '../art/joe'.
 */
export function makeJoeTextures(scene: Phaser.Scene) {
  if (scene.textures.exists('joe-down-0')) return;
  const draw = (key: string, dir: 'down' | 'up' | 'side', step: number, blink = false) => {
    const c = scene.textures.createCanvas(key, 16, 16)!;
    const g = c.getContext();
    const r = (col: string, x: number, y: number, w: number, h: number) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const bob = step === 1 || step === 3 ? 1 : 0;
    const legA = step === 1 ? 1 : step === 3 ? -1 : 0;
    r('#1e2a44', 4 + legA, 12, 3, 4 - 0); r('#1e2a44', 9 - legA, 12, 3, 4); // jeans
    r('#2b3556', 4, 7 - bob, 8, 5);                                         // blazer
    if (dir === 'down') r('#e8e8e8', 7, 7 - bob, 2, 5);                     // tee
    r('#2b3556', 3, 8 - bob, 1, 4); r('#2b3556', 12, 8 - bob, 1, 4);        // arms
    r('#e8c4a0', 5, 3 - bob, 6, 4);                                         // face
    if (dir === 'up') r('#d8d8d8', 5, 3 - bob, 6, 3);                       // gray hair from behind
    if (dir === 'down') { r('#222', 6, 4 - bob, 1, blink ? 0 : 1); r('#222', 9, 4 - bob, 1, blink ? 0 : 1); }
    if (dir === 'side') r('#222', 9, 4 - bob, 1, 1);
    r('#6b4a2a', 3, 2 - bob, 10, 2); r('#5a3c20', 5, 0 - bob, 6, 3);        // brown hat
    c.refresh();
  };
  for (const d of ['down', 'up', 'side'] as const) for (let i = 0; i < 4; i++) draw(`joe-${d}-${i}`, d, i);
  draw('joe-idle-0', 'down', 0); draw('joe-idle-1', 'down', 0, true);
}
