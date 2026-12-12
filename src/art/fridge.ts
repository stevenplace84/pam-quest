// Open-fridge animation frames (drawn over the painted chrome fridge in art/kitchen.ts, local x13-14,y0-1).
// Canvas is 48x48 starting 8px left of the fridge so doors and light spill can overhang.
export const FRIDGE_W = 48, FRIDGE_H = 48, FRIDGE_FRAMES = 5;
const OX = 8; // fridge left edge inside the canvas

/** Frame i of 0..4: 0 ajar, 1 quarter, 2 half, 3 wide, 4 fully open (light spill + food). */
export function drawFridge(c: CanvasRenderingContext2D, i: number) {
  const R = (col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const p = (i + 1) / FRIDGE_FRAMES; // openness 0.2..1
  const fx = OX, fw = 32, fh = 32;
  // light spill on the floor in front
  if (i >= 2) {
    c.fillStyle = `rgba(255,248,205,${0.10 + 0.22 * p})`;
    c.beginPath(); c.moveTo(fx + 2, fh - 2); c.lineTo(fx + fw - 2, fh - 2); c.lineTo(fx + fw + 6, FRIDGE_H); c.lineTo(fx - 6, FRIDGE_H); c.fill();
  }
  // interior cavity (front face region)
  R('#cfe4ee', fx + 1, 3, fw - 2, fh - 6);
  R('#a9c8d6', fx + 1, 3, fw - 2, 2);
  R('#eef9ff', fx + 3, 5, fw - 6, 1); // light strip
  const food: [number, number, string][][] = [
    [[4, 0, '#f4f4f0'], [9, 0, '#c33'], [14, 0, '#e8b84a'], [20, 0, '#5a9a4a'], [25, 0, '#d0d0d8']],
    [[4, 1, '#d9884a'], [10, 1, '#8a5ab8'], [16, 1, '#f0e0a0'], [22, 1, '#c84'], [26, 1, '#e8e8e0']],
    [[4, 2, '#7ab87a'], [12, 2, '#e04848'], [20, 2, '#d8c090']],
  ];
  const shelfY = [12, 19, 26];
  for (let s = 0; s < 3; s++) {
    R('#9fb4c0', fx + 1, shelfY[s] + 1, fw - 2, 1); // glass shelf
    if (i >= 1) for (const [x, , col] of food[s]) { R(col, fx + x, shelfY[s] - 5, 4, 5); R('rgba(255,255,255,0.45)', fx + x, shelfY[s] - 5, 1, 5); }
  }
  R('#7a8a94', fx + 1, 3, 1, fh - 6); R('#7a8a94', fx + fw - 2, 3, 1, fh - 6); // side walls
  // doors: hinged at the outer edges, foreshortened by openness, sticking out south
  const dw = Math.max(2, Math.round(16 * (1 - p * 0.85)));
  const out = Math.round(p * 7);
  for (const side of [-1, 1]) {
    const hx = side < 0 ? fx : fx + fw;           // hinge x
    const x0 = side < 0 ? hx : hx - dw;
    c.fillStyle = '#c3c9d0'; c.beginPath();
    if (side < 0) { c.moveTo(hx, 0); c.lineTo(hx + dw, 0); c.lineTo(hx + dw - 2, fh + out); c.lineTo(hx - 2, fh); }
    else { c.moveTo(hx, 0); c.lineTo(hx - dw, 0); c.lineTo(hx - dw + 2, fh + out); c.lineTo(hx + 2, fh); }
    c.fill();
    R('#eef3f7', x0, 0, dw, 1); R('#6c767f', side < 0 ? hx + dw - 1 : hx - dw, 2, 1, fh - 2); // edge highlight / shadow
    if (dw > 5) R('#f6fafd', x0 + (side < 0 ? 2 : dw - 4), 6, 1, 12); // glint
  }
}
