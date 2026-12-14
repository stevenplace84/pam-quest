import Phaser from 'phaser';
import { addAppliance } from '../props/Appliance';
import { playSfx } from '../audio/sfx';

const FRAMES = 6;
const W = 24, H = 48;
const circ = (c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const bubble = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  circ(c, x, y, r, 'rgba(190,230,255,0.75)'); circ(c, x, y, r - 1, 'rgba(235,248,255,0.55)'); circ(c, x - r / 3, y - r / 3, 1, '#fff');
};

/** Sink overlay (16px wide counter at tile x0, 3 tiles tall; canvas extends 8px east for rising bubbles). */
function drawSink(c: CanvasRenderingContext2D, i: number) {
  c.clearRect(0, 0, W, H);
  // faucet stream into the lower basin (spout at x~3,y~26)
  const len = Math.min(i + 1, 3) * 4;
  c.fillStyle = '#8fd4ff'; c.fillRect(4, 25, 2, 2 + len); c.fillStyle = '#d8f2ff'; c.fillRect(4, 25, 1, 2 + len);
  if (i >= 2) { c.fillStyle = 'rgba(160,215,255,0.8)'; c.fillRect(3, 36, 7, 7); c.fillStyle = '#e6f6ff'; c.fillRect(4 + (i % 2) * 2, 38, 2, 1); }
  if (i >= 1) { // splash droplets
    c.fillStyle = '#bfe8ff'; c.fillRect(2 + (i % 3), 33 - (i % 2), 1, 1); c.fillRect(8 - (i % 3), 34, 1, 1);
  }
  // soap bubbles drifting up and east, bigger as the frames go on
  if (i >= 2) bubble(c, 11, 24 - (i - 2) * 4, 2);
  if (i >= 3) bubble(c, 15, 18 - (i - 3) * 4, 3);
  if (i >= 4) bubble(c, 19, 9 - (i - 4) * 3, 2);
  if (i === 5) { c.fillStyle = '#fff'; c.fillRect(19, 2, 1, 1); c.fillRect(17, 4, 1, 1); c.fillRect(21, 4, 1, 1); } // pop sparkle
}

/** Dishwasher overlay (tile x0,y5): door drops open toward Pam, sparkly clean dishes inside. */
function drawDish(c: CanvasRenderingContext2D, i: number) {
  c.clearRect(0, 0, 24, 16);
  const o = Math.min(i, 3); // 0..3 how far open
  c.fillStyle = '#33373d'; c.fillRect(1, 1, 12, 14); // dark cavity
  c.fillStyle = '#c9ced4'; c.fillRect(2, 3, 10, 1); c.fillRect(2, 8, 10, 1); // rack lines
  c.fillStyle = '#f4f4f0'; for (let k = 0; k < 4; k++) c.fillRect(3 + k * 2, 4, 1, 4); // plates standing
  c.fillStyle = '#e8d49a'; c.fillRect(4, 10, 3, 3); c.fillStyle = '#cfe6ee'; c.fillRect(8, 10, 3, 3); // mug, glass
  // door (stainless): swings down toward the east
  const dw = 4 + o * 4, dh = 14 - o * 3;
  c.fillStyle = '#b9bcc2'; c.fillRect(13, 1 + o * 3, Math.min(dw, 10), dh); c.fillStyle = '#dfe2e6'; c.fillRect(13, 1 + o * 3, Math.min(dw, 10), 1);
  if (i >= 3) { // sparkles
    const f = i === 4 ? 1 : 0;
    c.fillStyle = '#fff';
    [[4 + f, 3], [10 - f, 9], [7, 5 + f], [11, 3]].forEach(([x, y]) => { c.fillRect(x, y, 1, 1); c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3); });
  }
}

const SINK_LINES = [
  'Pam turns the tap. A\nbubble floats off and\nwinks at her.',
  'Whoosh! The sink sings\na little song. Joe\nhums along.',
  'Clean hands, happy\nPam. The soap bubble\nis not so sure.',
  'The faucet drips. Joe\nsays he will fix it.\nBy 2031.',
];
const DISH_LINES = [
  'The dishwasher is\nsparkling! Who loaded\nit? Not Joe.',
  'Every plate is shiny.\nThe mug is smug about\nit.',
  'It hums a happy tune.\nA lone spoon waves\nhello.',
];

type Api = { interactables: { add(i: any): any }; dialog: any };

/** Kitchen sink (tile x0,y6-8) and dishwasher (x0,y5): E facing west from x1. kx,ky = kitchen origin in tiles. */
export function setupSink(scene: Phaser.Scene, api: Api, kx: number, ky: number) {
  addAppliance(scene, api, {
    x: kx * 16, y: (ky + 6) * 16, w: W, h: H, key: 'sink-anim', frames: FRAMES, draw: drawSink,
    center: { x: kx * 16 + 20, y: (ky + 7) * 16 + 8 }, reach: 20, lines: SINK_LINES, frameMs: 130,
    sfxOpen: () => playSfx('sinkRun'), sfxHold: () => playSfx('bubblePop'), sfxClose: () => playSfx('sinkOff'),
  });
  addAppliance(scene, api, {
    x: kx * 16, y: (ky + 5) * 16, w: 24, h: 16, key: 'dish-anim', frames: 5, draw: drawDish,
    center: { x: kx * 16 + 20, y: (ky + 5) * 16 + 8 }, reach: 16, lines: DISH_LINES, frameMs: 110,
    sfxOpen: () => playSfx('dishDrop'), sfxHold: () => playSfx('sparkle'), sfxClose: () => playSfx('dishDrop'),
  });
}
