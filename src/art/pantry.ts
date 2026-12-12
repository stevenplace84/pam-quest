// Pantry door animation (drawn over the painted white door in art/kitchen.ts, local x9-10,y9; 32x16 px).
export const PANTRY_W = 32, PANTRY_H = 16, PANTRY_FRAMES = 5;

/** Frame i of 0..4: door hinged on the left swings open (foreshortens), revealing dark-wood shelves with goods. */
export function drawPantry(c: CanvasRenderingContext2D, i: number) {
  const R = (col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const p = (i + 1) / PANTRY_FRAMES;
  // dark-brown frame + interior
  R('#3a2417', 0, 0, 32, 16); R('#1d120b', 2, 1, 28, 14);
  // shelves (3 levels) with goods
  const sy = [5, 10, 15];
  const goods: [number, string, number][][] = [
    [[3, '#c33', 4], [8, '#e8b84a', 4], [13, '#d8d2c0', 5], [19, '#5a9a4a', 4], [24, '#c33', 4]],
    [[3, '#8a5ab8', 5], [10, '#e8e8e0', 4], [15, '#d9884a', 6], [23, '#e8b84a', 4]],
    [[3, '#c9a64a', 6], [11, '#7ab87a', 4], [17, '#c33', 4], [23, '#f0e0a0', 5]],
  ];
  for (let s = 0; s < 3; s++) {
    if (i >= 1) for (const [x, col, w] of goods[s]) { R(col, 2 + x, sy[s] - 4, w, 4); R('rgba(255,255,255,0.4)', 2 + x, sy[s] - 4, 1, 4); }
    R('#6b4529', 2, sy[s], 28, 1); R('#4a2f1c', 2, sy[s], 28, 1);
  }
  R('#6b4529', 2, 1, 1, 14); R('#6b4529', 29, 1, 1, 14);
  // door: hinge at left edge x=1, width shrinks as it opens; slides off into the room
  const dw = Math.max(3, Math.round(28 * (1 - p * 0.9)));
  R('#f1efe8', 1, 1, dw, 14); R('#fff', 1, 1, dw, 1); R('#c8c4b8', 1 + dw - 1, 1, 1, 14);
  if (dw > 12) { R('#e0ddd3', 3, 3, Math.floor(dw / 2) - 3, 4); R('#e0ddd3', 3, 9, Math.floor(dw / 2) - 3, 4); R('#c9a64a', dw - 4, 7, 2, 2); }
}
