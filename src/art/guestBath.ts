// Guest bathroom (global tiles x9-14, y23-31; walls row 22, col 8 (col 7 is the master bath east wall), col 15 with the hall door at x15 y26-27),
// painted from Steve's photos: cream textured walls, olive-brown lower wall + stone-mosaic band, tan floor tiles,
// white toilet (lemon tissue box), pedestal sink + silver mirror + 3-bulb light, tub with boho arch curtain, framed art.
import type Phaser from 'phaser';
import type { Block } from '../map/blocks';

const T = 16;
const hex = (s: string) => parseInt(s.slice(1), 16);

export const GUEST_BATH_BLOCKS: Block[] = [
  { x: 9, y: 25, w: 1, h: 2, color: '#f4f4f2', painted: true },   // toilet (west wall, opposite the door)
  { x: 9, y: 28, w: 1, h: 1, color: '#f4f4f2', painted: true },   // pedestal sink (west wall)
  { x: 10, y: 30, w: 5, h: 2, color: '#e8e4dc', painted: true },  // tub + curtain (south wall, left of the door as you enter)
];

export function paintGuestBath(scene: Phaser.Scene) {
  const g = scene.add.graphics().setDepth(1);
  const r = (x: number, y: number, w: number, h: number, c: string, a = 1) => { g.fillStyle(hex(c), a).fillRect(x, y, w, h); };
  const X0 = 9 * T, Y0 = 23 * T;
  const CREAM = '#e8dfc6', CREAM2 = '#d9cfb0', OLIVE = '#4a4234', OLIVE2 = '#3a3329', WOOD = '#3a2216', WOOD2 = '#5a3a24', NICK = '#b9bcc0';

  // Tan floor tiles, offset grout lines.
  r(X0, Y0, 6 * T, 9 * T, '#c9a77a');
  for (let y = 0; y < 9; y++) for (let x = 0; x < 6; x++) {
    r(X0 + x * T, Y0 + y * T, T, 1, '#a98a60'); r(X0 + x * T + ((y % 2) ? 8 : 0), Y0 + y * T, 1, T, '#a98a60');
    r(X0 + x * T + 3, Y0 + y * T + 4, 4, 1, '#d4b58a');
  }

  // Walls: cream, mosaic band, olive-brown wainscot.
  const wallH = (x: number, y: number, w: number) => {
    r(x, y, w, T, CREAM); for (let i = 0; i < w; i += 7) r(x + i, y + 2, 3, 1, CREAM2);
    r(x, y + 8, w, 4, '#8a7a62'); for (let i = 0; i < w; i += 3) r(x + i, y + 8 + (i / 3) % 3, 2, 1, i % 2 ? '#c4b79c' : '#5a5448');
    r(x, y + 12, w, 4, OLIVE); r(x, y + 15, w, 1, OLIVE2);
  };
  wallH(8 * T, 22 * T, 8 * T);
  for (const wx of [8, 15]) {
    for (let ty = 23; ty <= 32; ty++) {
      if (wx === 15 && (ty === 26 || ty === 27)) continue;
      r(wx * T, ty * T, T, T, CREAM); r(wx * T + (wx === 8 ? T - 3 : 0), ty * T, 3, T, OLIVE2);
      if (wx === 8) { r(wx * T + 5, ty * T, 6, T, '#8a7a62'); for (let k = 0; k < T; k += 3) r(wx * T + 6 + (k / 3) % 2 * 3, ty * T + k, 2, 2, k % 2 ? '#c4b79c' : '#5a5448'); r(wx * T + 11, ty * T, 5, T, OLIVE); }
      else r(wx * T, ty * T + 12, T, 4, OLIVE);
    }
  }
  r(8 * T, 32 * T, 8 * T, T, OLIVE2);
  // Clear boundary with the master bath: dark-wood party wall edge between col 7 (lavender) and col 8 (cream).
  r(8 * T - 1, 22 * T, 3, 11 * T, WOOD); r(8 * T + 2, 22 * T, 1, 11 * T, WOOD2);

  // Dark-wood door frame + open gray paneled door edge at the hall door (east wall).
  r(15 * T, 26 * T - 3, T, 3, WOOD); r(15 * T, 28 * T, T, 3, WOOD); r(15 * T, 26 * T, 3, 2 * T, WOOD2);
  r(15 * T + 3, 26 * T, 2, 2 * T, '#8a8f98'); r(15 * T + 5, 26 * T + 4, 1, 10, '#b8bcc4'); r(15 * T + 5, 26 * T + 16, 1, 10, '#b8bcc4');

  // Framed art. West wall: tall parrot-king painting (y23-24). North: blue coastal (x11). East: green landscape above the door (y24).
  r(8 * T + 3, 23 * T + 2, 10, 2 * T - 4, '#3a2c10'); r(8 * T + 4, 23 * T + 4, 8, 2 * T - 8, '#2a6a4a'); r(8 * T + 5, 23 * T + 8, 6, 8, '#c8a040'); r(8 * T + 6, 23 * T + 5, 4, 3, '#c03a3a'); r(8 * T + 5, 24 * T + 2, 6, 3, '#6a2a50');
  r(11 * T + 2, 22 * T + 1, 12, 9, '#9a9a8c'); r(11 * T + 3, 22 * T + 2, 10, 7, '#15151c'); r(11 * T + 4, 22 * T + 3, 8, 5, '#3f7fc0'); r(11 * T + 4, 22 * T + 6, 8, 2, '#6a8f4a'); r(11 * T + 7, 22 * T + 3, 3, 2, '#e6e6e0');
  r(15 * T + 3, 24 * T + 2, 10, 12, '#9a9a8c'); r(15 * T + 4, 24 * T + 3, 8, 10, '#15151c'); r(15 * T + 5, 24 * T + 5, 6, 6, '#2a8a4a'); r(15 * T + 5, 24 * T + 9, 6, 2, '#3a5a6a');

  // Toilet (x9, y25-26): tank against the west wall, lemon tissue box on top.
  r(9 * T, 25 * T + 2, 5, 12, '#f4f4f2'); r(9 * T, 25 * T + 2, 1, 12, '#fff'); r(9 * T + 1, 25 * T, 3, 5, '#e8d03a'); r(9 * T + 1, 25 * T - 1, 3, 2, '#f4f4f2');
  r(9 * T + 5, 25 * T + 3, 10, 10, '#fbfbfa'); r(9 * T + 7, 25 * T + 5, 6, 6, '#e4e6e8'); r(9 * T + 5, 26 * T + 4, 5, 4, '#f0f0ee');
  // Magazine rack (x9, y27) and steel trash can (x9, y30).
  r(9 * T + 3, 27 * T + 3, 10, 11, '#2a2220'); r(9 * T + 4, 27 * T + 1, 8, 4, '#e8e4dc'); r(9 * T + 4, 27 * T + 2, 2, 2, '#c03a3a');
  r(9 * T + 4, 30 * T - 2 + 3, 9, 10, '#a8acb0'); r(9 * T + 4, 30 * T + 1, 9, 2, '#d0d4d8'); r(9 * T + 5, 30 * T + 4, 2, 6, '#c4c8cc');

  // Pedestal sink (x9, y28) with vintage faucet + soap; silver mirror and 3-bulb nickel light on the west wall.
  r(9 * T + 1, 28 * T + 2, 12, 12, '#f6f6f4'); r(9 * T + 3, 28 * T + 4, 8, 8, '#dfe2e4'); r(9 * T + 1, 28 * T + 7, 3, 3, NICK); r(9 * T + 12, 28 * T + 12, 2, 3, '#e8a040');
  r(8 * T + 3, 28 * T - 2, 10, 14, '#a8acb0'); r(8 * T + 4, 28 * T - 1, 8, 12, '#cfe0ea'); r(8 * T + 4, 28 * T - 1, 8, 3, '#eef6fa');
  r(8 * T + 1, 27 * T + 6, 2, 12, NICK); for (const k of [8, 12, 16]) r(8 * T, 27 * T + k - 4, 3, 3, '#fff2c8');
  // Towel bar with olive towel (east wall, y29).
  r(15 * T + 3, 29 * T + 2, 12, 1, NICK); r(15 * T + 6, 29 * T + 3, 6, 9, '#5e6a3a'); r(15 * T + 6, 29 * T + 3, 6, 2, '#7a8650');

  // Tub with tan surround and cream/orange/burgundy boho arch curtain (x10-14, y30-31); wood slat mat.
  const TX = 10 * T, TY = 30 * T, TW = 5 * T;
  r(TX, TY, TW, 2 * T, '#e6e2d8'); r(TX, TY, TW, 3, '#cfcabc'); r(TX, 32 * T - 3, TW, 3, '#a89f8a');
  r(TX, TY - 8, TW, 3, NICK);
  r(TX + 1, TY - 5, TW - 2, 5, '#a8302a'); r(TX + 1, TY, TW - 2, 2 * T - 4, '#efe6d2');
  r(TX + 1, TY + 3, TW - 2, 5, '#d8d4cc'); r(TX + 1, TY + 8, TW - 2, 1, '#8a2a24');
  r(TX + 14, TY + 12, 16, 16, '#d9893a'); r(TX + 38, TY + 14, 10, 14, '#b8512a');
  for (let k = 0; k < 4; k++) { r(TX + 22 + k * 3, TY + 14 + k, 1, 14 - k, '#1a1a1a'); r(TX + 40 + k * 3, TY + 14 + k, 1, 14 - k, '#1a1a1a'); }
  r(TX + 6, TY + 14, 2, 12, '#1a1a1a'); r(TX + 3, TY + 18, 6, 1, '#1a1a1a'); r(TX + 3, TY + 22, 6, 1, '#1a1a1a');
  for (let k = 0; k < 6; k++) r(TX + 4 + k * 12, TY + 11 + (k % 2) * 3, 2, 1, '#8a8478');
  r(TX + 4, 29 * T + 2, 20, 10, '#6a4224'); for (let k = 0; k < 5; k++) r(TX + 4 + k * 4, 29 * T + 2, 1, 10, '#8a5a34'); // wood slat mat
}
