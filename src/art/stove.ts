// Stove animation drawn over the painted range + hood (local x5-7, y9-10; 48x32 px, origin = stove top-left).
export const STOVE_W = 48, STOVE_H = 32, STOVE_FRAMES = 7;

/** Frames 0..6: knobs click, blue flames grow under the red pan and kettle, lid rattles, steam puffs, hood light + pot filler drip. */
export function drawStove(c: CanvasRenderingContext2D, i: number) {
  const R = (col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const g = Math.min(1, (i + 1) / 4); // flame growth
  // Burner flame rings (burner centres at x8,20,30,40 / y10)
  for (const bx of [8, 20, 30, 40]) {
    const r = 4.5 * g;
    c.fillStyle = '#4aa8ff'; c.beginPath(); c.arc(bx, 10, r + 1, 0, 7); c.fill();
    c.fillStyle = '#1b1b1f'; c.beginPath(); c.arc(bx, 10, Math.max(1, r - 1.5), 0, 7); c.fill();
    c.fillStyle = '#cfe8ff'; c.beginPath(); c.arc(bx, 10, 1.5, 0, 7); c.fill();
  }
  // Redraw pan (burner 2) and kettle (burner 1) on top so flames peek out around them; lid rattles.
  const rat = i >= 3 ? (i % 2 ? -1 : 1) : 0;
  R('#b83a2c', 17, 6, 6, 5); R('#e86a58', 17, 6, 6, 1);
  R('#8d8f98', 18, 4 + rat, 4, 2); R('#d8dae0', 18, 4 + rat, 4, 1); R('#2b2b2f', 19, 3 + rat, 2, 1); // lid + knob
  R('#2b2b2f', 5, 6, 5, 5); R('#6a6a72', 5, 6, 5, 1);
  // Kettle steam puffs rise
  if (i >= 2) for (let k = 0; k < 3; k++) {
    const t = ((i * 2 + k * 3) % 8);
    const y = 4 - t; if (y < -14) continue;
    c.fillStyle = `rgba(255,255,255,${0.75 - t * 0.08})`; c.beginPath(); c.arc(7 + (k - 1) * 2 + (t % 2), y, 1.5 + t * 0.25, 0, 7); c.fill();
  }
  if (i >= 3) for (let k = 0; k < 2; k++) { // pan steam
    const t = ((i + k * 4) % 7);
    c.fillStyle = `rgba(255,255,255,${0.7 - t * 0.09})`; c.beginPath(); c.arc(19 + k * 2, 2 - t, 1.2 + t * 0.2, 0, 7); c.fill();
  }
  // Hood light glows from frame 1 (flickers) onto the burners
  if (i >= 1) {
    const fl = i % 3 === 2 ? 0.25 : 0.55;
    R(`rgba(255,235,150,${fl})`, 6, 17, 36, 2);
    R('#fff4b8', 8, 16, 6, 1); R('#fff4b8', 34, 16, 6, 1);
  }
  // Pot filler drips (frames 4+)
  if (i >= 4) { const d = (i * 3) % 8; R('#7ec8ff', 23, 24 + 0, 1, 1); R('#bfe6ff', 23, 26 + d % 4, 1, 2); }
  // Knobs lit
  for (let k = 0; k < 5; k++) R(k === 1 || k === 0 ? '#ff7a3a' : '#1c1c20', 5 + k * 9, 1, 3, 2);
}
