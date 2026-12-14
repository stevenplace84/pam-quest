import Phaser from 'phaser';

// Small code-drawn sprites for the outdoor interactions (props/YardProps.ts). Keys are prefixed 'yp-'.
// Everything is drawn crisp, no smoothing, in the yard's own palette.

type Ctx = CanvasRenderingContext2D;
const rect = (g: Ctx, x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

function make(scene: Phaser.Scene, key: string, w: number, h: number, draw: (g: Ctx) => void) {
  if (scene.textures.exists(key)) return;
  const t = scene.textures.createCanvas(key, w, h)!;
  draw(t.getContext());
  t.refresh();
}

/** A bottom-anchored teardrop flame, 4 frames (tip sways, side tongues flicker). */
function flame(g: Ctx, f: number) {
  const W = 14, H = 20, cx = W / 2;
  const tongue = (dx: number, h: number, w: number, phase: number, cols: string[]) => {
    for (let r = 0; r < h; r++) {
      const t = r / (h - 1), half = (w / 2) * Math.pow(t, 0.75) * (1 - 0.1 * Math.pow(t, 4));
      const sway = Math.sin(f * 1.7 + phase + r * 0.5) * (1 - t) * 1.6;
      const y = H - h + r, x0 = cx + dx + sway - half, x1 = cx + dx + sway + half;
      const col = cols[Math.min(cols.length - 1, Math.floor(t * cols.length * 0.9))];
      if (x1 - x0 >= 0.5) rect(g, x0, y, Math.max(1, x1 - x0), 1, col);
    }
  };
  tongue(-4, 10 + (f % 2) * 2, 5, 1.2, ['#e8541c', '#c8401a']);
  tongue(4, 9 + ((f + 1) % 2) * 2, 5, 2.4, ['#e8541c', '#c8401a']);
  tongue(0, 18 - (f % 3), 10, 0, ['#e8541c', '#f0701e', '#f89a2a']);
  tongue(0, 13 - ((f + 1) % 3), 6, 0.6, ['#f89a2a', '#ffb838', '#ffd84a']);
  tongue(0, 7 + (f % 2), 3, 1.1, ['#ffd84a', '#fff4b0']);
}

/** The wall fountain's live water, drawn over the tile (16 wide, 14 tall from the tile's top-left). */
function fountainWater(g: Ctx, f: number) {
  // falling stream with moving highlights
  rect(g, 7, 1, 2, 6, '#8fcfe4');
  for (let i = 0; i < 3; i++) rect(g, 7 + (i % 2), 1 + ((f * 2 + i * 2) % 6), 1, 2, '#e8fbff');
  // basin water, brighter while running, with rings spreading from the splash
  rect(g, 2, 7, 12, 4, '#4fb8d0'); rect(g, 3, 7, 5, 1, '#9ee4f2');
  for (let k = 0; k < 2; k++) {
    const r = 1 + ((f + k * 2) % 4) * 1.4;
    g.strokeStyle = `rgba(232,251,255,${0.8 - r * 0.12})`; g.lineWidth = 1;
    g.beginPath(); g.ellipse(8, 9, r + 1, r * 0.55 + 0.5, 0, 0, Math.PI * 2); g.stroke();
  }
  // droplets arcing out
  for (const [dx, dy] of [[5, 5 - (f % 2)], [10, 5 - ((f + 1) % 2)], [4, 6], [11, 6]] as const) rect(g, dx, dy, 1, 1, '#d8f4ff');
  rect(g, 3 + ((f * 3) % 9), 8, 1, 1, '#ffffff');
}

export function makeYardPropTextures(scene: Phaser.Scene) {
  for (let f = 0; f < 4; f++) make(scene, `yp-flame-${f}`, 14, 20, g => flame(g, f));
  for (let f = 0; f < 4; f++) make(scene, `yp-fountain-${f}`, 16, 14, g => fountainWater(g, f));
  const glow = (key: string, size: number, rgb: string) => make(scene, key, size, size, g => {
    const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gr.addColorStop(0, `rgba(${rgb},0.75)`); gr.addColorStop(0.45, `rgba(${rgb},0.28)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
  });
  glow('yp-fire-glow', 96, '255,150,60');
  glow('yp-water-glow', 40, '150,230,255');
  make(scene, 'yp-spark', 2, 2, g => rect(g, 0, 0, 2, 2, '#ffc04a'));
  make(scene, 'yp-puff', 6, 6, g => { rect(g, 1, 0, 4, 6, '#b8b4ac'); rect(g, 0, 1, 6, 4, '#b8b4ac'); rect(g, 2, 1, 2, 1, '#d8d4cc'); });
  make(scene, 'yp-leaf-0', 4, 3, g => { rect(g, 0, 1, 4, 1, '#8fb83a'); rect(g, 1, 0, 2, 3, '#b4d860'); });
  make(scene, 'yp-leaf-1', 4, 3, g => { rect(g, 0, 1, 4, 1, '#8a5a2a'); rect(g, 1, 0, 2, 3, '#a8743a'); });
  make(scene, 'yp-needle', 1, 5, g => rect(g, 0, 0, 1, 6, '#c8d870'));
  make(scene, 'yp-acorn', 5, 6, g => { rect(g, 0, 0, 5, 2, '#6a4426'); rect(g, 1, 2, 3, 3, '#b88a40'); rect(g, 2, 5, 1, 1, '#8a5a2a'); rect(g, 1, 2, 1, 1, '#d8b060'); });
  make(scene, 'yp-cone', 5, 7, g => { rect(g, 1, 0, 3, 7, '#6a4426'); rect(g, 0, 2, 5, 3, '#8a5a32'); rect(g, 1, 1, 1, 1, '#a8743a'); rect(g, 3, 4, 1, 1, '#4a2e18'); });
  make(scene, 'yp-petal', 2, 2, g => rect(g, 0, 0, 2, 2, '#ff8fb0'));
}
