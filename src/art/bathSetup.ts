import Phaser from 'phaser';
import { addAppliance } from '../props/Appliance';
import { playSfx } from '../audio/sfx';
import { toiletOnHold, resetToiletGag, ToiletGagSpot } from '../story/toiletGag';

type Api = { interactables: { add(i: any): any }; dialog: any };
const T = 16;

/** Toilet overlay: frame 0 lid up, 1-3 swirling flush water. `tankRight` = tank on the right edge of the overlay. */
function drawToilet(c: CanvasRenderingContext2D, i: number, w: number, h: number, tankRight: boolean) {
  c.clearRect(0, 0, w, h);
  const cx = tankRight ? 5 : w - 5, cy = Math.floor(h / 2);
  // dark hole in the white bowl
  c.fillStyle = '#f4f4f2'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#d4d8da'; c.fillRect(cx - 4, cy - 5, 9, 10);
  c.fillStyle = i === 0 ? '#3a4a58' : '#6fb6dc'; c.fillRect(cx - 3, cy - 4, 7, 8);
  // lid standing up against the tank
  const lx = tankRight ? w - 3 : 0;
  c.fillStyle = '#ffffff'; c.fillRect(lx, 0, 3, h); c.fillStyle = '#c8ccd0'; c.fillRect(tankRight ? lx : lx + 2, 0, 1, h);
  if (i > 0) { // swirl: rotating arc pixels + sparkles
    c.fillStyle = '#e8f6ff';
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 1.6 + i * 1.3, rr = 3.2 - k * 0.3;
      c.fillRect(Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr), 1, 1);
    }
    c.fillStyle = '#ffffff'; c.fillRect(cx, cy - 6 + (i % 2) * 2, 1, 1); c.fillRect(cx + 3, cy - 5, 1, 1);
  }
}

/** Shower overlay: steam puffs rise, curtain shimmers, drops spill below the hem. */
function drawShower(c: CanvasRenderingContext2D, i: number, w: number, h: number, hemY: number) {
  c.clearRect(0, 0, w, h);
  for (let x = 4 + (i % 2) * 3; x < w - 3; x += 6) { // shimmering water streaks on curtain
    c.fillStyle = 'rgba(210,235,255,0.55)'; c.fillRect(x, (i * 5 + x) % Math.max(1, hemY - 8) + 2, 1, 6);
  }
  c.fillStyle = 'rgba(255,255,255,0.65)';
  for (let k = 0; k < 4; k++) { const sx = 6 + k * Math.floor(w / 4) + (i % 2) * 2, sy = 6 - ((i * 3 + k * 5) % 14); c.fillRect(sx, Math.max(0, sy), 4, 2); c.fillRect(sx + 1, Math.max(0, sy) - 1, 2, 1); }
  c.fillStyle = '#8fd0f0';
  for (let x = 6; x < w - 4; x += 7) { const dy = hemY + ((i * 4 + x * 3) % 10); if (dy < h - 1) c.fillRect(x, dy, 1, 2); }
  c.fillStyle = 'rgba(120,190,230,0.6)'; c.fillRect(4, h - 2, w - 8, 2); // puddle
}

const TOILET_LINES = [
  'Flush! A tiny whirlpool\nsweeps away the evidence.',
  'The lid goes up. Joe\nswears it is always\nleft down. Always.',
  'Whoosh! Somewhere a\nsmall boat sails off\nto sea.',
];
const SHOWER_LINES = [
  'Warm steam! Pam hums\na song, then remembers\nshe is not in there.',
  'The curtain sways.\nSomething is singing\nin the plumbing.',
  'Ooh, the water is hot.\nHot as a Mobile\nAugust day.',
];

function item(api: Api, tx: number, ty: number, reach: number, lines: string[]) {
  let n = 0;
  api.interactables.add({ center: () => ({ x: tx * T, y: ty * T }), reach, onInteract: () => api.dialog.open(lines[n++ % lines.length]) });
}

export function setupBaths(scene: Phaser.Scene, api: Api) {
  const sfxToilet = () => playSfx('flush');
  const sfxShower = () => playSfx('shower');
  resetToiletGag(); // a new room entry breaks the flush streak
  const masterSpot: ToiletGagSpot = { id: 'master', bowl: { x: 6 * T - 2, y: 27.5 * T + 2 }, stand: { x: 5 * T, y: 28 * T }, door: { x: 3 * T, y: 33 * T }, via: { x: 3 * T, y: 28 * T } };
  const guestSpot: ToiletGagSpot = { id: 'guest', bowl: { x: 10 * T + 2, y: 26 * T + 2 }, stand: { x: 11.5 * T, y: 26.5 * T + 8 }, door: { x: 16 * T, y: 26.5 * T + 8 } };
  // Master bath: toilet (x6,y27, tank east), shower (x4-6,y23-24).
  addAppliance(scene, api, { x: 6 * T + 1, y: 27 * T + 3, w: 10, h: 10, key: 'bath-toilet-m', frames: 4, frameMs: 220,
    draw: (c, i) => drawToilet(c, i, 10, 10, true), center: { x: 6.5 * T, y: 27.5 * T }, reach: 18,
    lines: TOILET_LINES, sfxHold: sfxToilet, onHold: f => toiletOnHold(scene, api, masterSpot, f) });
  addAppliance(scene, api, { x: 4 * T, y: 23 * T + 3, w: 3 * T, h: 2 * T - 4, key: 'bath-shower-m', frames: 4, frameMs: 200,
    draw: (c, i) => drawShower(c, i, 3 * T, 2 * T - 4, 2 * T - 14), center: { x: 5.5 * T, y: 24 * T }, reach: 26,
    lines: SHOWER_LINES, sfxOpen: sfxShower });
  // Guest bath: toilet (x9,y25-26, tank west), tub curtain (x10-14,y30-31).
  addAppliance(scene, api, { x: 9 * T + 5, y: 25 * T + 3, w: 10, h: 10, key: 'bath-toilet-g', frames: 4, frameMs: 220,
    draw: (c, i) => drawToilet(c, i, 10, 10, false), center: { x: 9.5 * T, y: 26 * T }, reach: 18,
    lines: TOILET_LINES, sfxHold: sfxToilet, onHold: f => toiletOnHold(scene, api, guestSpot, f) });
  addAppliance(scene, api, { x: 10 * T, y: 30 * T - 4, w: 5 * T, h: 2 * T + 2, key: 'bath-shower-g', frames: 4, frameMs: 200,
    draw: (c, i) => drawShower(c, i, 5 * T, 2 * T + 2, 2 * T - 6), center: { x: 12.5 * T, y: 30.5 * T }, reach: 36,
    lines: SHOWER_LINES, sfxOpen: sfxShower, depth: 7 });
  // One-liners.
  item(api, 9.5, 28.5, 16, ['The little faucet drips.\nPlink. Plink. Plink.\nA tiny waterfall.', 'Pam washes her hands\nfor a full two rounds\nof Happy Birthday.']);
  item(api, 9.5, 27.5, 16, ['A magazine rack. The\ntop issue is from\nlast spring.']);
  item(api, 8.5, 28.5, 16, ['Mirror mirror: Pam\nlooks great. Spoon\nin hand, too.']);
  item(api, 15.5, 29.5, 16, ['An olive towel. Soft\nas a baby deer.']);
  item(api, 6.5, 31, 22, ['The royal blue vanity.\nPam fixes her hair\nto face the grandkids.', 'Hammered silver\nmirror. Even the\nmirror sparkles.']);
  item(api, 6.5, 26, 16, ['A ladder shelf of\nplants and towels.\nVery fancy.']);
}
