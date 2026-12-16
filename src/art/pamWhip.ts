import Phaser from 'phaser';

/** Leather whip overlay frames, drawn procedurally. Keys: pam-whip-{down,up,left,right}-0..3.
 *  0 = coiled wind-up, 1 = lashing out, 2 = fully extended + snap, 3 = recoil.
 *  Down/up textures are WHIP_W x WHIP_L; left/right are WHIP_L x WHIP_W. Origins: see whipOrigin(). */
export const WHIP_L = 52; // reach in px (a little over 3 tiles)
export const WHIP_W = 16;
export const WHIP_FRAMES = 4;
export type WhipDir = 'down' | 'up' | 'left' | 'right';

const LEATHER = '#8a4b1f', DARK = '#3b1d0b', HIGHLIGHT = '#c98a4a', SNAP = '#fff6c8';

/** Centerline of each frame in (u along the whip, v sideways) local coordinates. */
function path(frame: number): { u: number; v: number }[] {
  const pts: { u: number; v: number }[] = [];
  const len = [14, 32, WHIP_L - 4, 40][frame];
  const bend = [-6, -3, 0, 4][frame];
  for (let u = 0; u <= len; u++) {
    const k = u / len;
    let v = bend * Math.sin(Math.PI * k);
    if (frame === 0) v = -6 * Math.sin(Math.PI * k) - 2 * k; // coil up behind the hand
    if (frame === 3) v = bend * Math.sin(Math.PI * k) + 2 * k;
    pts.push({ u, v: Math.round(v) });
  }
  return pts;
}

export function makePamWhipTextures(scene: Phaser.Scene) {
  if (scene.textures.exists('pam-whip-right-0')) return;
  for (const dir of ['down', 'up', 'left', 'right'] as WhipDir[]) {
    const horiz = dir === 'left' || dir === 'right';
    for (let f = 0; f < WHIP_FRAMES; f++) {
      const w = horiz ? WHIP_L : WHIP_W, h = horiz ? WHIP_W : WHIP_L;
      const tex = scene.textures.createCanvas(`pam-whip-${dir}-${f}`, w, h)!;
      const ctx = tex.getContext();
      const put = (u: number, v: number, color: string) => {
        const c = v + WHIP_W / 2;
        let x: number, y: number;
        if (dir === 'right') { x = u; y = c; } else if (dir === 'left') { x = WHIP_L - 1 - u; y = c; }
        else if (dir === 'down') { x = c; y = u; } else { x = c; y = WHIP_L - 1 - u; }
        ctx.fillStyle = color; ctx.fillRect(x, y, 1, 1);
      };
      const pts = path(f);
      // dark outline then leather core with a highlight, thinning toward the tip
      for (const p of pts) { put(p.u, p.v - 1, DARK); put(p.u, p.v + 1, DARK); }
      for (const p of pts) put(p.u, p.v, p.u % 5 === 2 ? HIGHLIGHT : LEATHER);
      const tip = pts[pts.length - 1];
      if (f === 2) { // the snap: a little white starburst
        for (const [du, dv] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [1, 2], [1, -2]]) put(tip.u + du, tip.v + dv, SNAP);
      }
      tex.refresh();
    }
  }
}

/** Where the whip starts relative to each texture (hand end). */
export function whipOrigin(dir: WhipDir): [number, number] {
  return dir === 'right' ? [0, 0.5] : dir === 'left' ? [1, 0.5] : dir === 'down' ? [0.5, 0] : [0.5, 1];
}
