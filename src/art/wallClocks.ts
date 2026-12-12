import Phaser from 'phaser';

// Simple painted wall clocks for house rooms. One painter, three looks. Tile (tx,ty) = a wall tile.
export type ClockStyle = 'round' | 'wood' | 'modern';
const T = 16;

export function paintWallClock(scene: Phaser.Scene, tx: number, ty: number, style: ClockStyle): void {
  const g = scene.add.graphics().setDepth(6);
  const r = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle(parseInt(c.slice(1), 16), 1); g.fillRect(tx * T + x, ty * T + y, w, h); };
  const disc = (cx: number, cy: number, rad: number, c: string) => { g.fillStyle(parseInt(c.slice(1), 16), 1); g.fillCircle(tx * T + cx, ty * T + cy, rad); };
  const hands = (c: string, tick: string) => {
    for (const [x, y] of [[8, 3], [8, 12], [3, 8], [12, 8]]) r(x - 0.5, y - 0.5, 1, 1, tick);
    r(8, 5, 1, 4, c); r(8, 8, 3, 1, c);
  };
  if (style === 'round') {          // white face, brass rim
    disc(8, 8, 7, '#b88a3a'); disc(8, 8, 6, '#f4efe0'); hands('#222222', '#555555');
  } else if (style === 'wood') {    // wooden case, cream dial, little pediment
    r(3, 1, 10, 13, '#6b3f22'); r(4, 0, 8, 2, '#4e2c17'); r(4, 2, 8, 11, '#8a5a34');
    disc(8, 8, 4, '#eadfc0'); hands('#2a1a10', '#6b4a2a'); r(7, 13, 2, 2, '#c8a45a');
  } else {                          // black modern, white hands
    disc(8, 8, 7, '#16181c'); disc(8, 8, 6, '#2a2d33');
    for (const [x, y] of [[8, 3], [8, 12], [3, 8], [12, 8]]) r(x - 0.5, y - 0.5, 1, 1, '#ffffff');
    r(8, 5, 1, 4, '#ffffff'); r(8, 8, 3, 1, '#e04848');
  }
}
