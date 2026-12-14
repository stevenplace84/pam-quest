// Guest bathroom (global tiles x8-14, y23-31; walls row 22, col 7, col 15 with the hall door at x15 y26-27),
// painted from Steve's photos: cream textured walls, olive-brown lower wall + stone-mosaic band, tan floor tiles,
// white toilet (lemon tissue box), pedestal sink + silver mirror + 3-bulb light, tub with boho arch curtain, framed art.
import type Phaser from 'phaser';
import type { Block } from '../map/blocks';

const T = 16;
const hex = (s: string) => parseInt(s.slice(1), 16);

export const GUEST_BATH_BLOCKS: Block[] = [
  { x: 9, y: 23, w: 1, h: 2, color: '#f4f4f2', painted: true },   // toilet (north wall)
  { x: 11, y: 23, w: 1, h: 1, color: '#f4f4f2', painted: true },  // pedestal sink
  { x: 8, y: 30, w: 5, h: 2, color: '#e8e4dc', painted: true },   // tub + curtain (south wall)
];

export function paintGuestBath(scene: Phaser.Scene) {
  const g = scene.add.graphics().setDepth(1);
  const r = (x: number, y: number, w: number, h: number, c: string, a = 1) => { g.fillStyle(hex(c), a).fillRect(x, y, w, h); };
  const X0 = 8 * T, Y0 = 23 * T;
  const CREAM = '#e8dfc6', CREAM2 = '#d9cfb0', OLIVE = '#4a4234', OLIVE2 = '#3a3329', WOOD = '#3a2216', WOOD2 = '#5a3a24', NICK = '#b9bcc0';

  // Tan floor tiles, offset grout lines.
  r(X0, Y0, 7 * T, 9 * T, '#c9a77a');
  for (let y = 0; y < 9; y++) for (let x = 0; x < 7; x++) {
    r(X0 + x * T, Y0 + y * T, T, 1, '#a98a60'); r(X0 + x * T + ((y % 2) ? 8 : 0), Y0 + y * T, 1, T, '#a98a60');
    r(X0 + x * T + 3, Y0 + y * T + 4, 4, 1, '#d4b58a');
  }

  // Walls: cream, mosaic band, olive-brown wainscot (north); side walls get the same bands vertically as trim.
  const wallH = (x: number, y: number, w: number) => {
    r(x, y, w, T, CREAM); for (let i = 0; i < w; i += 7) r(x + i, y + 2, 3, 1, CREAM2);
    r(x, y + 8, w, 4, '#8a7a62'); for (let i = 0; i < w; i += 3) r(x + i, y + 8 + (i / 3) % 3, 2, 1, i % 2 ? '#c4b79c' : '#5a5448');
    r(x, y + 12, w, 4, OLIVE); r(x, y + 15, w, 1, OLIVE2);
  };
  wallH(7 * T, 22 * T, 9 * T);
  for (const wx of [7, 15]) {
    for (let ty = 23; ty <= 32; ty++) {
      if (wx === 15 && (ty === 26 || ty === 27)) continue;
      r(wx * T, ty * T, T, T, CREAM); r(wx * T + (wx === 7 ? T - 3 : 0), ty * T, 3, T, OLIVE2);
      r(wx * T, ty * T + 12, T, 4, OLIVE);
    }
  }
  r(7 * T, 32 * T, 9 * T, T, OLIVE2);

  // Dark-wood door frame + open gray paneled door edge at the hall door (east wall).
  r(15 * T, 26 * T - 3, T, 3, WOOD); r(15 * T, 28 * T, T, 3, WOOD); r(15 * T, 26 * T, 3, 2 * T, WOOD2);
  r(15 * T + 3, 26 * T, 2, 2 * T, '#8a8f98'); r(15 * T + 5, 26 * T + 4, 1, 10, '#b8bcc4'); r(15 * T + 5, 26 * T + 16, 1, 10, '#b8bcc4');

  // Framed art: parrot-king painting (west wall, tall), blue coastal (north, left), green landscape (east wall, above door).
  r(7 * T + 1, 25 * T, 3, 3 * T, '#3a2c10'); r(7 * T + 2, 25 * T + 2, 1, 3 * T - 4, '#6a2a50'); // west wall edge-on hint
  r(8 * T + 2, 22 * T + 1, 12, 9, '#9a9a8c'); r(8 * T + 3, 22 * T + 2, 10, 7, '#15151c'); r(8 * T + 4, 22 * T + 3, 8, 5, '#3f7fc0'); r(8 * T + 4, 22 * T + 6, 8, 2, '#6a8f4a'); r(8 * T + 7, 22 * T + 3, 3, 2, '#e6e6e0');
  r(13 * T + 1, 22 * T + 1, 14, 9, '#8a6a30'); r(13 * T + 2, 22 * T + 2, 12, 7, '#d9cfa0'); r(13 * T + 3, 22 * T + 3, 10, 5, '#2a8a4a'); r(13 * T + 3, 22 * T + 6, 10, 2, '#3a5a6a');
  r(12 * T + 1, 22 * T + 3, 4, 5, '#4a8a5a'); // small parrot art flash

  // Toilet (x9, y23-24): tank on the wall, lemon tissue box on top.
  r(9 * T + 3, 23 * T + 1, 10, 6, '#f4f4f2'); r(9 * T + 3, 23 * T + 1, 10, 1, '#fff'); r(9 * T + 7, 23 * T - 1, 5, 3, '#e8d03a'); r(9 * T + 8, 23 * T - 2, 3, 2, '#f4f4f2');
  r(9 * T + 3, 23 * T + 7, 10, 8, '#fbfbfa'); r(9 * T + 5, 23 * T + 9, 6, 5, '#e4e6e8'); r(9 * T + 4, 24 * T + 2, 8, 3, '#f0f0ee');
  // Magazine rack beside it (x10, y24) + steel trash can (x13, y23).
  r(10 * T + 3, 24 * T + 4, 9, 11, '#2a2220'); r(10 * T + 4, 24 * T + 2, 7, 4, '#e8e4dc'); r(10 * T + 4, 24 * T + 3, 2, 2, '#c03a3a');
  r(13 * T + 4, 23 * T + 5, 8, 10, '#a8acb0'); r(13 * T + 4, 23 * T + 5, 8, 2, '#d0d4d8'); r(13 * T + 5, 23 * T + 8, 2, 6, '#c4c8cc');

  // Pedestal sink (x11, y23) with vintage faucet, soap, silver mirror and 3-bulb nickel vanity light above.
  r(11 * T + 2, 23 * T + 1, 12, 6, '#f6f6f4'); r(11 * T + 4, 23 * T + 3, 8, 3, '#dfe2e4'); r(11 * T + 7, 23 * T + 11, 3, 5, '#f0f0ee'); r(11 * T + 5, 23 * T + 7, 6, 5, '#f4f4f2');
  r(11 * T + 7, 23 * T - 1, 2, 3, NICK); r(11 * T + 12, 23 * T + 1, 2, 3, '#e8a040');
  r(11 * T + 1, 22 * T + 1, 14, 9, '#a8acb0'); r(11 * T + 2, 22 * T + 2, 12, 7, '#cfe0ea'); r(11 * T + 2, 22 * T + 2, 12, 2, '#eef6fa');
  r(11 * T, 22 * T + 11, 16, 1, NICK); for (const k of [1, 7, 13]) r(11 * T + k - 0, 22 * T + 10, 3, 2, '#fff2c8');
  // Towel bar with olive towel (east wall near door, y25).
  r(15 * T + 3, 25 * T + 2, 12, 1, NICK); r(15 * T + 6, 25 * T + 3, 6, 9, '#5e6a3a'); r(15 * T + 6, 25 * T + 3, 6, 2, '#7a8650');

  // Tub with tan tile surround (north of curtain) and cream/orange/burgundy boho arch curtain; wood slat mat.
  const TY = 30 * T;
  r(8 * T, TY, 5 * T, 2 * T, '#e6e2d8'); r(8 * T, TY, 5 * T, 3, '#cfcabc');
  r(8 * T, 32 * T - 3, 5 * T, 3, '#a89f8a');
  r(8 * T, TY - 8, 5 * T, 3, NICK);                                        // curtain rod
  r(8 * T + 1, TY - 5, 5 * T - 2, 5, '#a8302a'); r(8 * T + 1, TY, 5 * T - 2, 2 * T - 4, '#efe6d2');
  r(8 * T + 1, TY + 3, 5 * T - 2, 5, '#d8d4cc'); r(8 * T + 1, TY + 8, 5 * T - 2, 1, '#8a2a24');
  r(8 * T + 14, TY + 12, 16, 16, '#d9893a'); r(8 * T + 38, TY + 14, 10, 14, '#b8512a');
  for (let k = 0; k < 4; k++) { r(8 * T + 22 + k * 3, TY + 14 + k, 1, 14 - k, '#1a1a1a'); r(8 * T + 40 + k * 3, TY + 14 + k, 1, 14 - k, '#1a1a1a'); }
  r(8 * T + 6, TY + 14, 2, 12, '#1a1a1a'); r(8 * T + 3, TY + 18, 6, 1, '#1a1a1a'); r(8 * T + 3, TY + 22, 6, 1, '#1a1a1a');
  for (let k = 0; k < 6; k++) r(8 * T + 4 + k * 12, TY + 11 + (k % 2) * 3, 2, 1, '#8a8478');
  r(8 * T + 4, 29 * T + 2, 20, 10, '#6a4224'); for (let k = 0; k < 5; k++) r(8 * T + 4 + k * 4, 29 * T + 2, 1, 10, '#8a5a34'); // wood slat mat
 
}
