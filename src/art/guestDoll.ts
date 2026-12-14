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
  mouth: BASE.map(r => r.replace('RR', 'kk')),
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
  let holdTilt = 0, t = 0, nextMama = 30000 + Math.random() * 4000, mamaAt = -1;
  const x0 = GUEST_DOLL_SPOT.px, y0 = GUEST_DOLL_SPOT.py;
  // every ~30s: lean, jitter, say "ma-ma" with the mouth moving, settle back (angle keyframes in degrees by ms)
  const ANG: [number, number][] = [[0, 0], [400, -3], [800, 3], [1200, -5], [1600, 5], [2000, 2], [2600, 0]];
  const angleAt = (m: number) => { for (let i = 1; i < ANG.length; i++) if (m <= ANG[i][0]) { const [a0, v0] = ANG[i - 1], [a1, v1] = ANG[i]; return v0 + (v1 - v0) * (m - a0) / (a1 - a0); } return 0; };
  let said = false;
  // Only act while Pam is inside the guest bedroom (tiles x33-46, y34-42): no mama through the walls.
  const inRoom = () => {
    const f = (scene as any).pam?.feet as { x: number; y: number } | undefined;
    return !!f && f.x >= 33 * 16 && f.x < 47 * 16 && f.y >= 34 * 16 && f.y < 43 * 16;
  };
  scene.time.addEvent({ delay: 50, loop: true, callback: () => {
    if (!inRoom()) {
      if (mamaAt >= 0) { mamaAt = -1; nextMama = t + 8000 + Math.random() * 4000; img.setAngle(0).setPosition(x0, y0); }
      return;
    }
    t += 50;
    if (mamaAt < 0 && t >= nextMama) { mamaAt = t; said = false; }
    if (mamaAt >= 0) {
      const m = t - mamaAt;
      if (!said && m >= 600) {
        said = true;
        const pam = (scene as any).pam?.feet as { x: number; y: number } | undefined;
        const d = pam ? Math.hypot(pam.x - x0, pam.y - y0) : 0;
        playSfx('dollMama', { volume: Math.max(0.1, 0.9 - d / 380) });
      }
      const talking = (m >= 620 && m < 940) || (m >= 1080 && m < 1700);
      img.setTexture(`guestdoll-${talking ? 'mouth' : m > 1850 && m < 1990 ? 'blink' : 'tilt'}`);
      img.setAngle(angleAt(m));
      const jit = m > 700 && m < 1800;
      img.setPosition(x0 + (jit ? Math.round(Math.random() * 2 - 1) : 0), y0);
      if (m >= 2600) { mamaAt = -1; nextMama = t + 28000 + Math.random() * 5000; img.setAngle(0).setPosition(x0, y0); }
      return;
    }
    const blink = t % 3700 < 140;
    const tilt = t % 9000 > 7400 || t < holdTilt;
    img.setTexture(`guestdoll-${tilt ? 'tilt' : blink ? 'blink' : 'open'}`);
  } });
  let n = 0;
  api.interactables.add({
    center: () => ({ x: GUEST_DOLL_SPOT.px, y: GUEST_DOLL_SPOT.py }), reach: 56,
    onInteract: () => { holdTilt = t + 1500; playSfx('pantryCreak', { volume: 0.25 }); api.dialog.open(DOLL_LINES[n++ % DOLL_LINES.length]); },
  });
}
