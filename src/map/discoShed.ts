import Phaser from 'phaser';
import type { Block } from './blocks';
import { FONT, TILE } from '../config';
import { setAreaSong } from '../audio/music';
import { playSfx } from '../audio/sfx';
import { addDiscoJoe, DISCO_JOE_BLOCK } from '../props/DiscoJoe';

// Joe's gray shed, renovated into a disco (Steve: no interior photos were sent, so it's a joke).
// Tiles (room is 16x11): jukebox x3-4 y1-2, punch table x10-12 y1-2, speakers in the corners,
// dance floor x3-12 y4-8, disco ball hangs over the middle, neon sign on the north wall.
export const DISCO_BLOCKS: Block[] = [
  { x: 3, y: 1, w: 2, h: 2, color: '#a02060', label: 'JUKEBOX', painted: true },
  { x: 10, y: 1, w: 3, h: 2, color: '#6a4a8a', label: 'PUNCH', painted: true },
  { x: 1, y: 1, w: 1, h: 2, color: '#111', painted: true },
  { x: 14, y: 1, w: 1, h: 2, color: '#111', painted: true },
  { x: 1, y: 8, w: 1, h: 2, color: '#111', painted: true },
  { x: 14, y: 8, w: 1, h: 2, color: '#111', painted: true },
  { ...DISCO_JOE_BLOCK, color: '#fff', painted: true },   // Joe dancing
];

const SEEN_KEY = 'pamelot.discoSeen';
let seen = false;
const PALETTE = [0xff2d95, 0x2de2ff, 0xffe23d, 0x7cff3a, 0xb05cff, 0xff7a1a];
const SONGS = [
  { id: 'disco', name: 'Punch Bowl Stomp' },
  { id: 'disco2', name: 'Boogie Shed Fever' },
];
const JUKE_LINES = [
  'Jukebox: now playing "%s". Joe loaded it himself!',
  'Jukebox: "%s". Pam can feel her hips unlocking.',
  'Jukebox: "%s". Somebody put a quarter in.',
];
const PUNCH_LINES = [
  'The punch is bright pink. It smells like fruit and mystery.',
  'A ladle floats in the punch. Pam has questions about the cups.',
  'Pam sips some punch. Fruity! Possibly Joe\'s secret recipe.',
  'Sign: "PUNCH IS FOR DANCERS ONLY." Pam is sort of a dancer.',
  'The punch bowl sparkles. Is that glitter or is that Joe?',
];

/** Interior.setup hook: paints and animates the disco, adds the jukebox and punch bowl. */
export function setupDiscoShed(scene: Phaser.Scene, api: { interactables: { add(i: any): any }; dialog: { open(t: string, top?: boolean): void } }) {
  try { seen = seen || localStorage.getItem(SEEN_KEY) === '1'; } catch { /* storage blocked */ }
  if (!seen) {
    seen = true;
    try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* ignore */ }
    scene.time.delayedCall(500, () => api.dialog.open("Wow, Joe's really renovated this shed. He must not have sent a lot of pictures."));
  }

  addDiscoJoe(scene, api);
  const back = scene.add.graphics().setDepth(1);      // static room dressing
  const floor = scene.add.graphics().setDepth(2);     // color-changing dance floor + jukebox glow
  const beams = scene.add.graphics().setDepth(3).setBlendMode(Phaser.BlendModes.ADD);
  const ball = scene.add.graphics().setDepth(11);     // over Pam
  const rect = (g: Phaser.GameObjects.Graphics, c: number, x: number, y: number, w: number, h: number, a = 1) => g.fillStyle(c, a).fillRect(x, y, w, h);

  // walls + base floor
  rect(back, 0x1b1230, TILE, TILE, 14 * TILE, 9 * TILE);
  rect(back, 0x2a1a4a, 0, 0, 16 * TILE, TILE);
  for (let x = 0; x < 16; x++) rect(back, x % 2 ? 0x331f5a : 0x2a1a4a, x * TILE, 0, TILE, TILE - 3);
  rect(back, 0x0d0818, 0, TILE - 3, 16 * TILE, 3);
  // floor frame around the dance floor
  rect(back, 0x08040f, 3 * TILE - 3, 4 * TILE - 3, 10 * TILE + 6, 5 * TILE + 6);
  // speakers
  for (const [sx, sy] of [[1, 1], [14, 1], [1, 8], [14, 8]]) {
    const x = sx * TILE, y = sy * TILE;
    rect(back, 0x050505, x, y, TILE, 2 * TILE); rect(back, 0x2c2c34, x + 1, y + 1, TILE - 2, 2 * TILE - 2);
    for (const cy of [y + 8, y + 23]) { back.fillStyle(0x0a0a0a, 1).fillCircle(x + 8, cy, 5.5); back.fillStyle(0x4a4a58, 1).fillCircle(x + 8, cy, 3.5); back.fillStyle(0x0a0a0a, 1).fillCircle(x + 8, cy, 1.5); }
  }
  // punch table: purple cloth, big bowl of pink punch, cups
  const tx = 10 * TILE, ty = 1 * TILE + 6;
  rect(back, 0x3c2466, tx, ty, 3 * TILE, 2 * TILE - 6); rect(back, 0x7a52c0, tx, ty, 3 * TILE, 3); rect(back, 0x2a1850, tx, ty + 2 * TILE - 9, 3 * TILE, 3);
  back.fillStyle(0xd8e8f0, 1).fillEllipse(tx + 24, ty + 7, 24, 11);
  back.fillStyle(0xff4fa0, 1).fillEllipse(tx + 24, ty + 6, 20, 8);
  back.fillStyle(0xffb0d8, 1).fillEllipse(tx + 21, ty + 5, 8, 3);
  rect(back, 0xf4f4f4, tx + 4, ty + 6, 4, 5); rect(back, 0xff4fa0, tx + 4, ty + 6, 4, 2);
  rect(back, 0xf4f4f4, tx + 9, ty + 11, 4, 5); rect(back, 0xf4f4f4, tx + 38, ty + 8, 4, 5); rect(back, 0xff4fa0, tx + 38, ty + 8, 4, 2);
  // jukebox: arched cabinet with a glowing front
  const jx = 3 * TILE, jy = 1 * TILE - 2;
  rect(back, 0x4a0f2e, jx, jy, 2 * TILE, 2 * TILE + 2); rect(back, 0x8a1c58, jx + 1, jy + 1, 2 * TILE - 2, 2 * TILE);
  back.fillStyle(0x8a1c58, 1).fillCircle(jx + 16, jy + 6, 13);
  rect(back, 0x1a0510, jx + 5, jy + 8, 22, 12); rect(back, 0xffd23d, jx + 4, jy + 21, 24, 2); rect(back, 0x2a0a1c, jx + 6, jy + 25, 20, 6);
  rect(back, 0xe8e8f0, jx + 12, jy + 26, 8, 2);
  // neon sign
  const sign = scene.add.text(8 * TILE, 5, 'DISCO', { fontFamily: FONT, fontSize: '8px', color: '#ff7ad0', stroke: '#ff2d95', strokeThickness: 1 }).setOrigin(0.5, 0).setDepth(2);
  // pennant string of colored bulbs along the wall
  for (let x = 12; x < 16 * TILE - 8; x += 12) rect(back, PALETTE[(x / 12) % PALETTE.length | 0], x, TILE - 6, 3, 3);

  // ---- animation ----
  let phase = 0;
  const BALL = { x: 8 * TILE, y: 2.6 * TILE };
  const draw = (_t: number, dt: number) => {
    phase += dt / 1000;
    const step = Math.floor(phase * 2.5);
    floor.clear();
    for (let cy = 0; cy < 10; cy++) for (let cx = 0; cx < 20; cx++) {
      const wave = (cx + cy + step) % PALETTE.length;
      const lit = (cx + cy) % 2 === 0;
      floor.fillStyle(lit ? PALETTE[wave] : PALETTE[(wave + 3) % PALETTE.length], lit ? 0.9 : 0.35);
      floor.fillRect(3 * TILE + cx * 8, 4 * TILE + cy * 8, 8, 8);
    }
    // jukebox pulsing glow bars
    for (let i = 0; i < 4; i++) rect(floor, PALETTE[(step + i) % PALETTE.length], 3 * TILE + 5 + i * 5, 1 * TILE + 6, 4, 10, 0.85);

    beams.clear();
    for (let i = 0; i < 4; i++) {
      const sx = (2.5 + i * 3.7) * TILE, sway = Math.sin(phase * 1.3 + i * 1.7) * 60;
      beams.fillStyle(PALETTE[(i * 2 + step % 3) % PALETTE.length], 0.2);
      beams.fillTriangle(sx - 2, TILE, sx + 2, TILE, sx + sway + 20, 10 * TILE);
      beams.fillTriangle(sx - 2, TILE, sx + 2, TILE, sx + sway - 20, 10 * TILE);
      beams.fillStyle(PALETTE[(i * 2 + step % 3) % PALETTE.length], 0.35).fillEllipse(sx + sway, 9.6 * TILE, 30, 8);
    }
    // light spots thrown by the ball, orbiting the room
    for (let i = 0; i < 18; i++) {
      const a = phase * 0.9 + i * 0.35, r = 30 + (i * 37) % 90;
      beams.fillStyle(PALETTE[i % PALETTE.length], 0.55);
      beams.fillCircle(BALL.x + Math.cos(a) * r * 1.1, 6.4 * TILE + Math.sin(a * 1.3 + i) * r * 0.5, 2.2);
    }

    // mirror ball: faceted silver sphere on a wire, sparkles
    ball.clear();
    ball.lineStyle(1, 0xaaaaaa, 1).lineBetween(BALL.x, 0, BALL.x, BALL.y - 9);
    ball.fillStyle(0x8c93a8, 1).fillCircle(BALL.x, BALL.y, 9);
    const rot = phase * 1.6;
    for (let i = 0; i < 14; i++) {
      const a = rot + i * 0.9, v = (i * 5) % 11 - 5;
      const px = BALL.x + Math.sin(a) * 8 * Math.sqrt(1 - (v / 9) ** 2), vis = Math.cos(a) > -0.2;
      if (vis) { ball.fillStyle(((i + step) % 3 === 0) ? 0xffffff : 0xcfd8f0, 1).fillRect(Math.round(px) - 1, BALL.y + v - 1, 2, 2); }
    }
    ball.fillStyle(0xffffff, 0.9).fillRect(BALL.x - 5, BALL.y - 5, 2, 2);
    const tw = Math.floor(phase * 6) % 5;
    for (let k = 0; k < 3; k++) {
      const a = (tw + k) * 1.3, sx = BALL.x + Math.cos(a) * 14, sy = BALL.y + Math.sin(a * 1.7) * 12;
      ball.fillStyle(0xffffff, 1).fillRect(sx - 1, sy, 3, 1).fillRect(sx, sy - 1, 1, 3);
    }
    sign.setAlpha(0.75 + 0.25 * Math.sin(phase * 9));
  };
  scene.events.on('update', draw);
  scene.events.once('shutdown', () => scene.events.off('update', draw));

  // ---- interactions ----
  let song = 0, punch = 0, joke = 0;
  api.interactables.add({
    center: () => ({ x: 4 * TILE, y: 2.5 * TILE }), reach: 26,
    onInteract: () => {
      song = (song + 1) % SONGS.length;
      setAreaSong('disco', SONGS[song].id);
      playSfx('blip');
      api.dialog.open(JUKE_LINES[joke++ % JUKE_LINES.length].replace('%s', SONGS[song].name));
    },
  });
  api.interactables.add({
    center: () => ({ x: 11.5 * TILE, y: 2.5 * TILE }), reach: 28,
    onInteract: () => { playSfx('heart', { volume: 0.5 }); api.dialog.open(PUNCH_LINES[punch++ % PUNCH_LINES.length]); },
  });
}
