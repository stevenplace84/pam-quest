import Phaser from 'phaser';
import { addAppliance } from '../props/Appliance';
import { playSfx } from '../audio/sfx';

type Api = { interactables: { add(i: any): any }; dialog: any };
const R = (c: CanvasRenderingContext2D, col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(x, y, w, h); };

// ---- Coffee maker: west run, local tile (0,5). Canvas 16x24 starting 8px above the tile so steam can rise. ----
const COFFEE_FRAMES = 6;
function drawCoffee(c: CanvasRenderingContext2D, i: number) {
  const oy = 8; // tile top inside canvas
  R(c, '#b9bcc2', 0, oy, 16, 16); // counter top under it (covers painted maker)
  R(c, '#a58a63', 0, oy, 16, 3);
  R(c, '#26262a', 2, oy + 2, 7, 6); R(c, '#4a4a50', 2, oy + 2, 7, 1); // body
  R(c, i % 2 ? '#ff4a3a' : '#7a1a14', 7, oy + 3, 1, 1); // blinking power light
  R(c, '#9fb4bd', 3, oy + 9, 5, 5); // glass carafe
  const fill = Math.min(5, i); R(c, '#3b2418', 3, oy + 14 - fill, 5, fill); // coffee level rising
  R(c, '#e8e6e0', 3, oy + 9, 5, 1);
  if (i % 2 === 0) R(c, '#5a3a22', 5, oy + 8, 1, 1); else R(c, '#5a3a22', 5, oy + 9, 1, 1); // drip
  R(c, '#26262a', 9, oy + 5, 2, 3);
  // steam wisps rising from the carafe
  if (i >= 2) {
    c.fillStyle = 'rgba(255,255,255,0.55)';
    for (let k = 0; k < 3; k++) { const y = oy + 6 - k * 3 - (i % 3); c.fillRect(4 + ((k + i) % 2) * 2, y, 1, 2); }
  }
}

// ---- Microwave: SW corner, local tile (0,9). ----
const MICRO_FRAMES = 7;
function drawMicro(c: CanvasRenderingContext2D, i: number) {
  R(c, '#a58a63', 0, 0, 16, 16); R(c, '#cdb98f', 0, 0, 16, 2);
  R(c, '#1b1b1e', 1, 2, 12, 11);
  const open = i < 3, lit = i >= 1;
  if (open) { // door swinging open: window narrows, door edge sticks out west
    const w = [6, 4, 2][i];
    R(c, lit ? '#fff3b0' : '#2c3a40', 2, 3, 7, 9);
    R(c, '#3a3a40', 2, 3, 7 - Math.min(7, 7 - w), 9);
    R(c, '#3a3a40', 2 + w, 3, 7 - w, 9);
  } else {
    R(c, '#ffe58a', 2, 3, 7, 9); R(c, '#fff8d0', 2, 3, 7, 1); // lit window
    const a = (i - 3) * (Math.PI / 2), px = 5 + Math.round(Math.cos(a) * 2), py = 8 + Math.round(Math.sin(a));
    R(c, '#e8e6e0', 3, 9, 5, 1); // plate edge
    R(c, '#c83a2c', px, py, 2, 2); // spinning tomato-soup mug
  }
  R(c, '#3a3a40', 10, 4, 2, 7); R(c, i >= 3 ? '#7cff9a' : '#7ec6ff', 11, 5, 1, 1);
}

/** Dialog-only spot at the center of tile (tx,ty) (global tiles). */
function spot(api: Api, tx: number, ty: number, lines: string[], reach = 26) {
  let n = 0;
  api.interactables.add({ center: () => ({ x: (tx + 0.5) * 16, y: (ty + 0.5) * 16 }), reach, onInteract: () => api.dialog.open(lines[n++ % lines.length]) });
}

/** Kitchen item gags. kx,ky = kitchen origin tile (global). */
export function setupKitchenGags(scene: Phaser.Scene, api: Api, kx: number, ky: number) {
  addAppliance(scene, api, {
    x: kx * 16, y: (ky + 5) * 16 - 8, w: 16, h: 24, key: 'coffee-anim', frames: COFFEE_FRAMES, draw: drawCoffee, frameMs: 450,
    center: { x: kx * 16 + 8, y: (ky + 5) * 16 + 8 }, reach: 26,
    lines: [
      'Brewing... gloop, gloop.\nThe smell alone wakes\nPam right up.',
      'Joe asks for decaf.\nPam pretends not to\nhear him.',
      'Fresh coffee! Pam sips\nit and feels ready to\nbattle raccoons.',
    ],
    sfxOpen: () => playSfx('coffeeBrew'), sfxHold: () => playSfx('coffeeGurgle'), sfxClose: () => playSfx('blip'),
  });
  addAppliance(scene, api, {
    x: kx * 16, y: (ky + 9) * 16, w: 16, h: 16, key: 'micro-anim', frames: MICRO_FRAMES, draw: drawMicro, frameMs: 260,
    center: { x: kx * 16 + 8, y: (ky + 9) * 16 + 8 }, reach: 28,
    lines: [
      'Ding! Soup is hot.\nPam burned her tongue.\nAgain.',
      'Leftover pizza spins\naround. It looks proud.',
      'Pam reheats her coffee.\nFor the third time\ntoday.',
    ],
    sfxOpen: () => playSfx('microHum'), sfxHold: () => playSfx('microBeep'), sfxClose: () => playSfx('door'),
  });
  // Small one-liners on painted details (counter mug/bowl, glass-front cabinet, pot filler).
  // (tile 1,9 left free so the microwave in the corner is reachable from (1,8))
  spot(api, kx + 3, ky + 9, ['A wooden bowl. Pam hid\na cookie in it. Gone.', 'A mug that says\n"World\'s Okayest Cook".\nSounds right.']);
  spot(api, kx + 0, ky + 10, ['Fancy dishes behind glass.\nOnly for holidays. And\nfor the dog. Just kidding.', 'The good china. Do not\nbreathe on it.'], 30);
  spot(api, kx + 6, ky + 10, ['A pot filler faucet.\nPam fills a pot and\nfeels like a chef.', 'Splash! Pam wonders why\nthe pot needs filling\nwhere the stove is. Magic.'], 30);
}
