// Shared living-room carpet (upper + lower screens) so they match and tile seamlessly.
export function paintLivingCarpet(c: CanvasRenderingContext2D, w: number, h: number) {
  c.fillStyle = '#c8bc9c'; c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = Math.imul(x * 73856093 ^ y * 19349663, 2654435761) >>> 0;
    const r = (n >>> 8) % 100;
    if (r < 7) { c.fillStyle = r < 3 ? '#bbb08f' : '#d4c9aa'; c.fillRect(x, y, 1, 1); }
  }
}
