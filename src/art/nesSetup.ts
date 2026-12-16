import Phaser from 'phaser';
import { applianceState } from '../props/Appliance';
import { playSfx } from '../audio/sfx';

type Api = { interactables: { add(i: any): any }; dialog: any };
const T = 16;
export const NES_TILE = { x: 33, y: 24 }; // small side table, upper-left of the office

const LINES = [
  'Hey... this game\nlooks awfully\nfamiliar.',
  'A sword in a cave?\n"It\'s dangerous to\ngo alone!"',
  'There is a princess\nand she is NOT\nthe one in the box.',
  'Green hat. Pointy\nears. Suspiciously\nhandsome.',
  'Please blow on the\ncartridge. It is\nthe law.',
  'Pam: "Back in my\nday we only had\nONE button."',
];

/** Original-NES-style boxed console on a little table: E plays the secret jingle, then a line. */
export function setupNes(scene: Phaser.Scene, api: Api) {
  const px = NES_TILE.x * T, py = NES_TILE.y * T;
  const g = scene.add.graphics().setDepth(2);
  const r = (x: number, y: number, w: number, h: number, c: number) => { g.fillStyle(c, 1).fillRect(px + x, py + y, w, h); };
  r(1, 8, 14, 8, 0x5a3a24); r(1, 8, 14, 1, 0x7a5236); r(2, 15, 2, 1, 0x2a1a10); r(12, 15, 2, 1, 0x2a1a10); // table
  r(1, 1, 14, 8, 0xc9cbcd); r(1, 1, 14, 1, 0xe6e8ea); r(1, 8, 14, 1, 0x8e9094);  // gray box + highlight/shadow
  r(2, 2, 12, 2, 0x111114); r(2, 2, 3, 2, 0xd01818);                              // black band, red corner
  r(5, 2, 6, 2, 0xd01818); r(6, 3, 4, 1, 0xf4f4f4);                              // red label with white wordmark
  r(2, 5, 7, 3, 0x3a3a40); r(2, 5, 7, 1, 0x55555c);                               // console window on box art
  r(10, 5, 4, 3, 0x8a8c90); r(11, 6, 2, 1, 0xd01818);                             // controller panel
  r(3, 9, 10, 1, 0x1a1a1a);
  let n = 0;
  api.interactables.add({
    center: () => ({ x: px + 8, y: py + 6 }), reach: 28,
    onInteract: () => {
      if (applianceState.busy) return;
      applianceState.busy = true; playSfx('zeldaJingle', { pitchVar: 0 });
      scene.time.delayedCall(1100, () => {
        api.dialog.open(LINES[n === 0 ? 0 : 1 + ((n - 1) % (LINES.length - 1))]); n++;
        const t0 = scene.time.now;
        const ev = scene.time.addEvent({ delay: 100, loop: true, callback: () => {
          if (api.dialog.isOpen || scene.time.now - t0 < 600) return;
          ev.remove(); applianceState.busy = false;
        } });
      });
    },
  });
}
