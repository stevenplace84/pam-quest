// Solid furniture blocks for interiors: plain tinted rects with a tiny label (placeholder until real art).
// Coordinates are interior tiles. Add to `Interior.blocks`; InteriorScene draws and collides them.
export interface Block {
  x: number; y: number; w: number; h: number; // tile rect
  color: string;
  label?: string;
  solid?: boolean; // default true
  painted?: boolean; // real art is painted over it (Interior.paint): the tint/label only show with ?blocklabels
}

/** Pixel-rect overlap against solid blocks (TILE = tile size). */
export function rectHitsBlock(blocks: Block[] | undefined, px: number, py: number, pw: number, ph: number, tile: number): boolean {
  if (!blocks) return false;
  for (const b of blocks) {
    if (b.solid === false) continue;
    if (px < (b.x + b.w) * tile && px + pw > b.x * tile && py < (b.y + b.h) * tile && py + ph > b.y * tile) return true;
  }
  return false;
}
