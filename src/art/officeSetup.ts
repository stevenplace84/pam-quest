import Phaser from 'phaser';
import { applianceState } from '../props/Appliance';
import { playSfx } from '../audio/sfx';
import { setupNes } from './nesSetup';

type Api = { interactables: { add(i: any): any }; dialog: any };
const T = 16;
const MON_X = [35, 38, 41], MON_Y = 23;
const PS5 = { x: 39 * T + 15, y: MON_Y * T + 2, w: 11, h: 14 }; // desk gap between monitors 2 and 3

const MON_LINES = [
  ['Monitor 1: 47 browser\ntabs open. Pam is\nbrave to look.', 'The screensaver is\nJoe. Just Joe,\nwaving. Forever.'],
  ['Monitor 2 is asleep.\nShhh. Do not wake\nit up.', 'A sticky note says:\n"Password is Murray."'],
  ['Monitor 3 hums softly.\nIt wants to play.\nTry the white box!', 'Spreadsheet of snacks.\nColumn A: cookies.'],
];
const PS5_LINES = [
  'ASTRO\'S PLAYGROUND!\nPam beeps happily.\nBeep boop!',
  'Level 1-1: Cooling\nOff. A tiny robot\nis very proud of you.',
];

/** Office desk: tiny console box between monitors 2 and 3 plus E-interactable monitors. */
export function setupOffice(scene: Phaser.Scene, api: Api) {
  applianceState.busy = false;
  scene.events.once('shutdown', () => { applianceState.busy = false; });
  const g = scene.add.graphics().setDepth(2);
  const r = (x: number, y: number, w: number, h: number, c: number) => { g.fillStyle(c, 1).fillRect(x, y, w, h); };
  const { x, y, w, h } = PS5;
  r(x, y, w, h, 0xf2f4f8); r(x + 3, y, 5, h, 0x1c1c22);          // white shell, black center
  r(x + 1, y, 1, h, 0xd0d6e0); r(x + 9, y, 1, h, 0xd0d6e0);
  r(x + 4, y + 2, 3, 1, 0x4aa0ff); r(x + 5, y + h - 3, 1, 1, 0x70e070); // light bar, power LED
  r(x - 1, y + h, w + 2, 1, 0x1a1008);

  // Astro-style screens (monitors 2 and 3): sky, cloud, grass, tiny white bot.
  const screens = [1, 2].map(i => {
    const s = scene.add.graphics().setDepth(3).setVisible(false);
    const sx = MON_X[i] * T + 4, sy = MON_Y * T + 4;
    s.fillStyle(0x6ec8ff, 1).fillRect(sx, sy, 16, 7);
    s.fillStyle(0xffffff, 1).fillRect(sx + 10, sy + 1, 4, 1).fillRect(sx + 11, sy + 2, 3, 1);
    s.fillStyle(0x4ccf5a, 1).fillRect(sx, sy + 5, 16, 2);
    s.fillStyle(0xfff4d0, 1).fillRect(sx + 4, sy + 1, 1, 1);
    s.fillStyle(0xffffff, 1).fillRect(sx + 6, sy + 1, 4, 3).fillRect(sx + 7, sy + 4, 2, 1);
    s.fillStyle(0x2a6adf, 1).fillRect(sx + 7, sy + 2, 1, 1).fillRect(sx + 9, sy + 2, 1, 1);
    return s;
  });

  const waitClose = (done: () => void) => {
    const t0 = scene.time.now;
    const ev = scene.time.addEvent({ delay: 100, loop: true, callback: () => {
      if (api.dialog.isOpen || scene.time.now - t0 < 600) return;
      ev.remove(); done();
    } });
  };
  let p = 0;
  api.interactables.add({
    center: () => ({ x: x + w / 2, y: y + h / 2 }), reach: 30,
    onInteract: () => {
      if (applianceState.busy) return;
      applianceState.busy = true; playSfx('ps5Chime');
      screens.forEach(s => s.setVisible(true));
      scene.time.delayedCall(500, () => {
        api.dialog.open(PS5_LINES[p++ % PS5_LINES.length]);
        waitClose(() => { screens.forEach(s => s.setVisible(false)); applianceState.busy = false; });
      });
    },
  });
  setupNes(scene, api);
  const idx = [0, 0, 0];
  MON_X.forEach((mx, i) => api.interactables.add({
    center: () => ({ x: mx * T + 12, y: MON_Y * T + 8 }), reach: 28,
    onInteract: () => { if (!applianceState.busy) api.dialog.open(MON_LINES[i][idx[i]++ % MON_LINES[i].length]); },
  }));
}
