// Antique porcelain baby doll propped on the guest-bed pillows (photos: reference/interior/guest-*.jpg).
// 16x20 string-art, 3 states (open / blink / head tilt). Spot comes from GUEST_DOLL_SPOT.
import Phaser from 'phaser';
import { GUEST_DOLL_SPOT } from './guestBed';
import { playSfx } from '../audio/sfx';

const PAL: Record<string, string> = {
  B: '#e8dcc0', b: '#c9b890', L: '#f6f1e4', F: '#f0d8c0', f: '#e8a898', k: '#2e1c12', q: '#b89878',
  R: '#b05a5a', G: '#e9d5b2', g: '#c9b08a', P: '#e0909a', p: '#b96a78', r: '#d89aa0',
};
const BASE = [
  '................',
  '......BBBB......',
  '....BBLLLLBB....',
  '...BLLLLLLLLB...',
  '...BLFFFFFFLB...',
  '..bBLFFFFFFLBb..',
  '..bBFFkFFkFFBb..',
  '..bBFFFFFFFFBb..',
  '..bBFfFFFFfFBb..',
  '...bBFFRRFFBb...',
  '...bLBFFFFBLb...',
  '....LLrrrrLL....',
  '...LGGLrrLGGL...',
  '..LGGGGGGGGGGL..',
  '..LGGgGGGGgGGL..',
  '.LGGGGGGGGGGGGL.',
  '.LLGGGGGGGGGGLL.',
  '..LLLLLLLLLLLL..',
  '...PPPP..PPPP...',
  '...pPPp..pPPp...',
];
const FRAMES: Record<string, string[]> = {
  open: BASE,
  blink: BASE.map(r => r.replace(/k/g, 'q')),
  tilt: BASE.map((r, i) => (i >= 1 && i <= 10 ? '.' + r.slice(0, 15) : r)), // head leans a pixel
};

export const DOLL_LINES = [
  'The doll is looking\nat you. It was\nlooking before, too.',
  'Her eyes follow you.\nProbably just the\npainting style.',
  'She is 100 years old\nand has never once\nblinked. Mostly.',
  'Did she move?\nNo. No, of course\nnot. Moving on.',
  'Pam says she is\nvery well behaved.\nThe doll agrees. Hm.',
];

export function setupGuestDoll(scene: Phaser.Scene, api: { interactables: { add(i: any): any }; dialog: { open(t: string): void } }) {
  for (const [k, art] of Object.entries(FRAMES)) {
    const key = `guestdoll-${k}`;
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, 16, 20)!;
    const c = tex.getContext();
    art.forEach((row, y) => [...row].forEach((ch, x) => { if (PAL[ch]) { c.fillStyle = PAL[ch]; c.fillRect(x, y, 1, 1); } }));
    tex.refresh();
  }
  const img = scene.add.image(GUEST_DOLL_SPOT.px, GUEST_DOLL_SPOT.py, 'guestdoll-open').setDepth(2);
  let holdTilt = 0, t = 0;
  scene.time.addEvent({ delay: 100, loop: true, callback: () => {
    t += 100;
    const blink = t % 3700 < 140;
    const tilt = t % 9000 > 7400 || t < holdTilt;
    img.setTexture(`guestdoll-${tilt ? 'tilt' : blink ? 'blink' : 'open'}`);
  } });
  let n = 0;
  api.interactables.add({
    center: () => ({ x: GUEST_DOLL_SPOT.px, y: GUEST_DOLL_SPOT.py }), reach: 48,
    onInteract: () => { holdTilt = t + 1500; playSfx('pantryCreak', { volume: 0.25 }); api.dialog.open(DOLL_LINES[n++ % DOLL_LINES.length]); },
  });
}
