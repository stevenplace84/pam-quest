import type Phaser from 'phaser';
import type { Block } from '../map/blocks';

// Two huge vintage estate-sale speaker cabinets in the RIGHT garage screen (south wall, 2x3 tiles each).
const T = 16;
const hex = (s: string) => parseInt(s.slice(1), 16);
export const SPEAKER_TILES = [{ x: 18, y: 7 }, { x: 22, y: 7 }];
export const SPEAKER_BLOCKS: Block[] = SPEAKER_TILES.map(s => ({ x: s.x, y: s.y, w: 2, h: 3, color: '#5a3a1c', painted: true }));

export function paintGarageSpeakers(scene: Phaser.Scene) {
  const g = scene.add.graphics().setDepth(2);
  const r = (x: number, y: number, w: number, h: number, c: string, a = 1) => { g.fillStyle(hex(c), a).fillRect(x, y, w, h); };
  const circ = (x: number, y: number, rad: number, c: string) => { g.fillStyle(hex(c)).fillCircle(x, y, rad); };
  for (const s of SPEAKER_TILES) {
    const x = s.x * T, y = s.y * T, w = 32, h = 48;
    r(x + 2, y + h - 2, w - 2, 3, '#000000', 0.35);                  // floor shadow
    r(x, y, w, h, '#2a170a'); r(x + 1, y + 1, w - 2, h - 2, '#6b3f1d'); // walnut cabinet + outline
    for (let i = 0; i < 9; i++) r(x + 1, y + 2 + i * 5, w - 2, 1, '#7d4d26', 0.7); // wood grain
    r(x + 1, y + 1, w - 2, 1, '#9a6434'); r(x + 1, y + 1, 1, h - 2, '#8a5a2c'); r(x + w - 2, y + 1, 1, h - 2, '#3e220d'); // bevel
    r(x + 3, y + 3, w - 6, h - 6, '#1a120c');                         // baffle recess
    r(x + 4, y + 4, w - 8, h - 8, '#7a6a48');                         // grille cloth
    for (let i = 0; i < 20; i++) { r(x + 4, y + 4 + i * 2, w - 8, 1, '#8c7b56'); }
    for (let i = 0; i < 12; i++) r(x + 4 + i * 2, y + 4, 1, h - 8, '#6a5b3c', 0.5); // weave
    // tweeter (top), midrange, big woofer — cones peek through the cloth
    circ(x + 16, y + 11, 5, '#15100c'); circ(x + 16, y + 11, 4, '#4a4a50'); circ(x + 16, y + 11, 2, '#b8bcc4'); circ(x + 15, y + 10, 1, '#f0f0f4');
    circ(x + 16, y + 22, 6, '#15100c'); circ(x + 16, y + 22, 5, '#33302c'); circ(x + 16, y + 22, 3, '#1c1a18'); circ(x + 16, y + 22, 1, '#8a8478');
    circ(x + 16, y + 37, 9, '#15100c'); circ(x + 16, y + 37, 8, '#2c2a28'); circ(x + 16, y + 37, 6, '#3a3834'); circ(x + 16, y + 37, 4, '#24221f'); circ(x + 16, y + 37, 2, '#9a9488'); circ(x + 14, y + 34, 1, '#6a665e');
    r(x + 4, y + 4, w - 8, h - 8, '#7a6a48', 0.28);                  // cloth over the drivers
    r(x + 12, y + h - 7, 8, 3, '#d8c070'); r(x + 13, y + h - 6, 6, 1, '#6b3f1d'); // brass badge
    r(x + 2, y + h - 1, 4, 2, '#1a1008'); r(x + w - 6, y + h - 1, 4, 2, '#1a1008'); // feet
  }
}
