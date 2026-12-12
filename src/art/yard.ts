import { TILE } from '../config';
import { rows, WIDTH, HEIGHT } from '../map/overworld';

// Paints the whole backyard as one detailed picture, drawn from Steve's photos of Pam's yard
// (assets/reference/ in the project files). The tile grid in overworld-map.json still decides
// where everything is and what is solid; this file only decides how it looks.
//
// Three layers:
//   base   - ground, buildings, trunks, furniture (under Pam)
//   over   - tree canopies, the gate trellis, string-light wires (over Pam, so she walks under them)
//   lights - warm glow for the string lights and fountain sparkle (blended additively, pulses)

type Ctx = CanvasRenderingContext2D;
type RGB = [number, number, number];
interface Box { x0: number; y0: number; x1: number; y1: number; tiles: [number, number][] }

export const YARD_W = WIDTH * TILE;
export const YARD_H = HEIGHT * TILE;

// ---------------------------------------------------------------- palette (from the photos)
const C = {
  outline: '#1d1a17',
  // lawn: patchy St. Augustine with dry spots and oak leaves
  grass: ['#3f6524', '#557f2f', '#6d983c', '#86ad4b', '#9fc05c'],
  dry: '#a99a5a', dirt: '#8a7350', straw: '#9c6c3c',
  // garage + sheds
  siding: '#c4b865', sidingDk: '#9c9049', sidingLt: '#d8cd80',
  sage: '#b7b56f', sageDk: '#918f50', sageLt: '#cfcd88',
  grayShed: '#8f969d', grayShedDk: '#6e747b', grayShedLt: '#aab1b8',
  trim: '#f1ecd9', trimDk: '#c4bda4',
  shingle: '#57524c', shingleDk: '#3f3b37', shingleLt: '#6f6a62',
  metalRoof: '#a2a39f', metalRoofDk: '#7f807c', metalRoofLt: '#bdbeb9',
  solar: '#1e2a40', solarLine: '#3e5a82', solarFrame: '#b9bdc4',
  glass: '#2b3a45', glassLt: '#6f8b9a', glassHi: '#c6dce6',
  // house
  brick: ['#9c7b62', '#86664f', '#ad8c70', '#785a46', '#b59a80', '#8f6c56'], mortar: '#cbc2b3',
  houseRoof: '#4f4740', houseRoofDk: '#3a342f', houseRoofLt: '#655c53',
  purple: '#4b1f6e', purpleLt: '#6a3a92', purpleDk: '#2f1146',
  // wood
  deck: '#a8a299', deckDk: '#837d75', deckLt: '#c0bab0', deckGap: '#5c5650',
  fence: '#857a68', fenceDk: '#5f5548', fenceLt: '#9e927e',
  walnut: '#5a3923', walnutDk: '#36210f', walnutLt: '#80553a',
  teak: '#a8743e', teakDk: '#74501f', teakLt: '#c8955a',
  tub: '#5b4636', tubDk: '#3e3026', tubCover: '#54463d', tubCoverLt: '#6e5e52',
  // hardscape
  paver: '#c2b6a2', paverDk: '#958a79', paverLt: '#d6cbb8',
  concrete: '#bdb8ad', walk: '#cfcabe', asphalt: '#47474a', curb: '#a29e94',
  mulch: '#4a3424',
  stone: '#8d8d86', stoneDk: '#66665f', stoneLt: '#b2b2aa', water: '#4d7f6a', waterLt: '#9cc9b4',
  // plants
  leafDk: '#2c4520', leaf: '#44632d', leafLt: '#6a8c43', leafHi: '#8db05a',
  oakOutline: '#1c2a15', moss: '#a3ab92', mossDk: '#7f8a72',
  pine: '#3b5d30', pineDk: '#263f20', pineLt: '#5e8340', bark: '#6e4a2e', barkDk: '#4a2f1b', barkLt: '#93683f',
  oakBark: '#5f554a', oakBarkDk: '#433b33', oakBarkLt: '#7b6f60',
  banana: '#5f8f3a', bananaDk: '#3f6624', bananaDry: '#c58b3b',
  pink: '#e2408a', red: '#d8283a', lime: '#a9c44b', limeLt: '#c8df6a',
  teal: '#1f6f78', tealLt: '#3c9aa2', lavender: '#9283db', cushion: '#a3bdb0', cushionLt: '#c3d8cc',
  bulb: '#fff2b8', bulbRim: '#e5b54c', wire: '#141414',
};

// ---------------------------------------------------------------- helpers
function hash(x: number, y: number, s = 0): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function noise(x: number, y: number, scale: number, s: number): number {
  const fx = x / scale, fy = y / scale, ix = Math.floor(fx), iy = Math.floor(fy);
  const tx = fx - ix, ty = fy - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
const rgb = (h: string): RGB => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const tint = (c: RGB, d: number): RGB => [c[0] + d, c[1] + d, c[2] + d];
function shade(hex: string, f: number): string {
  const [r, g, b] = rgb(hex).map(v => Math.max(0, Math.min(255, Math.round(v * f))));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}
function rand(seed: number) { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }

const at = (tx: number, ty: number) => rows[ty]?.[tx] ?? '';

function R(g: Ctx, x: number, y: number, w: number, h: number, c: string) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function P(g: Ctx, x: number, y: number, c: string) { R(g, x, y, 1, 1, c); }
/** Pixel-crisp filled ellipse. */
function oval(g: Ctx, cx: number, cy: number, rx: number, ry: number, c: string) {
  g.fillStyle = c;
  for (let y = -Math.floor(ry); y <= Math.floor(ry); y++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
    if (w > 0) g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1);
  }
}
function line(g: Ctx, x0: number, y0: number, x1: number, y1: number, c: string) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) P(g, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c);
}
function shadow(g: Ctx, draw: () => void, alpha = 0.32) {
  g.save(); g.globalAlpha = alpha; draw(); g.restore();
}

/** Connected groups of tiles whose char is in `chars`. */
function regions(chars: string, skip?: (x: number, y: number) => boolean): Box[] {
  const seen = new Set<number>(), out: Box[] = [];
  for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
    if (!chars.includes(at(x, y)) || seen.has(y * WIDTH + x) || skip?.(x, y)) continue;
    const box: Box = { x0: x, y0: y, x1: x, y1: y, tiles: [] }, todo: [number, number][] = [[x, y]];
    seen.add(y * WIDTH + x);
    while (todo.length) {
      const [cx, cy] = todo.pop()!;
      box.tiles.push([cx, cy]);
      box.x0 = Math.min(box.x0, cx); box.x1 = Math.max(box.x1, cx); box.y0 = Math.min(box.y0, cy); box.y1 = Math.max(box.y1, cy);
      for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
        const k = ny * WIDTH + nx;
        if (nx >= 0 && ny >= 0 && nx < WIDTH && ny < HEIGHT && !seen.has(k) && chars.includes(at(nx, ny)) && !skip?.(nx, ny)) { seen.add(k); todo.push([nx, ny]); }
      }
    }
    out.push(box);
  }
  return out;
}
/** Tiles of `char` inside a box, as pixel spans. */
function inBox(b: Box, char: string): [number, number][] {
  const out: [number, number][] = [];
  for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (at(x, y) === char) out.push([x, y]);
  return out;
}
const px = (b: Box) => ({ X: b.x0 * TILE, Y: b.y0 * TILE, W: (b.x1 - b.x0 + 1) * TILE, H: (b.y1 - b.y0 + 1) * TILE });

// ---------------------------------------------------------------- ground (per pixel)
type Surface = 'grass' | 'deck' | 'paver' | 'concrete' | 'walk' | 'street' | 'mulch';
function surfaceOf(c: string): Surface {
  if ('Ddos'.includes(c)) return 'deck';
  if ('Llxj'.includes(c)) return 'paver';
  if (c === 'c') return 'concrete';
  if (c === 'y' || c === 'w') return 'walk';
  if (c === 'h' || c === 'u') return 'street';
  if (c === 'e' || c === 'n') return 'mulch';
  return 'grass';
}
const isWoods = (ty: number) => ty <= 8 || ty >= 33;

const G = C.grass.map(rgb), DRY = rgb(C.dry), DIRT = rgb(C.dirt), STRAW = rgb(C.straw);
/** How much of `char` is around a pixel, blended between tile centers (0..1). */
function field(x: number, y: number, char: string): number {
  const fx = x / TILE - 0.5, fy = y / TILE - 0.5, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
  const v = (a: number, b: number) => (at(a, b) === char ? 1 : 0);
  return (v(ix, iy) * (1 - tx) + v(ix + 1, iy) * tx) * (1 - ty) + (v(ix, iy + 1) * (1 - tx) + v(ix + 1, iy + 1) * tx) * ty;
}
function grassPx(x: number, y: number, c: string, ty: number): RGB {
  const n1 = noise(x, y, 11, 1), n2 = noise(x, y, 4, 2), r = hash(x, y, 3);
  // vertical-ish blade streaks so it reads as grass, not felt
  const blade = hash(x, Math.floor(y / 3) + (x & 1), 4) < 0.18 ? 0.16 : 0;
  let v = n1 * 0.55 + n2 * 0.35 + (r - 0.5) * 0.22 + blade;
  v -= field(x, y, 'G') * 0.12;
  if (isWoods(ty)) v -= 0.08;
  const i = Math.max(0, Math.min(4, Math.floor(v * 5.2 - 0.3)));
  let col = G[i];
  const patch = noise(x, y, 17, 5);
  if (patch > 0.72) col = mix(col, DRY, Math.min(0.6, (patch - 0.72) * 3));
  const m = field(x, y, 'M') + (noise(x, y, 5, 7) - 0.5) * 0.7;
  if (m > 0.45) col = mix(col, DIRT, Math.min(0.7, (m - 0.45) * 2.5));
  const st = noise(x, y, 9, 6) + (r - 0.5) * 0.15;
  if (isWoods(ty) && st > 0.66) col = mix(col, STRAW, Math.min(0.6, (st - 0.66) * 4)); // pine straw under the woods
  return col;
}
function deckPx(x: number, y: number): RGB {
  const plank = Math.floor(y / 5), gy = y % 5;
  if (gy === 4) return rgb(C.deckGap);
  const off = Math.floor(hash(plank, 0, 7) * 80), seg = Math.floor((x + off) / 80);
  if ((x + off) % 80 === 0) return rgb(C.deckGap);
  let col = tint(rgb(C.deck), (hash(plank, seg, 8) - 0.5) * 22);
  if (gy === 0) col = tint(col, 12);
  if (gy === 3) col = tint(col, -10);
  if (hash(x >> 1, plank, 9) < 0.12) col = tint(col, -14); // grain
  if (hash(x, plank * 7 + gy, 10) < 0.015) col = rgb(C.deckDk); // knot / nail
  return col;
}
function paverPx(x: number, y: number): RGB {
  const row = Math.floor(y / 8), sx = x + (row % 2) * 4, col = Math.floor(sx / 8), lx = sx % 8, ly = y % 8;
  if (lx === 0 || ly === 0) return hash(col, row, 12) < 0.3 ? rgb('#6f7d48') : rgb(C.paverDk);
  let c = tint(rgb(C.paver), (hash(col, row, 13) - 0.5) * 26 + (hash(x, y, 14) - 0.5) * 10);
  if (lx === 1 || ly === 1) c = tint(c, 10);
  if (lx === 7 || ly === 7) c = tint(c, -12);
  return c;
}
function concretePx(x: number, y: number, base: string, joint: number): RGB {
  if (x % joint === 0 || y % joint === 0) return tint(rgb(base), -28);
  let c = tint(rgb(base), (hash(x, y, 15) - 0.5) * 14);
  const stain = noise(x, y, 14, 16);
  if (stain > 0.78) c = tint(c, -(stain - 0.78) * 40);
  return c;
}
function streetPx(x: number, y: number, c: string): RGB {
  const lx = x % TILE, ly = y % TILE;
  if (Math.floor(x / TILE) === 61 && lx < 2) return rgb(C.curb);
  if (c === 'u' && lx >= 7 && lx <= 8 && ly >= 2 && ly <= 13) return rgb('#e8dfa8');
  const r = hash(x, y, 17);
  return tint(rgb(C.asphalt), r < 0.12 ? 14 : r > 0.92 ? -10 : 0);
}
function mulchPx(x: number, y: number): RGB {
  const r = hash(x, y, 18);
  return tint(rgb(C.mulch), r < 0.25 ? 22 : r > 0.85 ? -14 : 0);
}

function drawGround(g: Ctx) {
  const img = g.createImageData(YARD_W, YARD_H), d = img.data;
  for (let y = 0; y < YARD_H; y++) {
    const ty = y >> 4;
    for (let x = 0; x < YARD_W; x++) {
      const c = at(x >> 4, ty);
      let col: RGB;
      switch (surfaceOf(c)) {
        case 'deck': col = deckPx(x, y); break;
        case 'paver': col = paverPx(x, y); break;
        case 'concrete': col = concretePx(x, y, C.concrete, 48); break;
        case 'walk': col = concretePx(x, y, C.walk, 16); break;
        case 'street': col = streetPx(x, y, c); break;
        case 'mulch': col = mulchPx(x, y); break;
        default: col = grassPx(x, y, c, ty);
      }
      const i = (y * YARD_W + x) * 4;
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
}

/** Raised deck: a dark fascia board and a shadow where the deck meets the grass. */
function drawDeckEdges(g: Ctx) {
  for (let ty = 0; ty < HEIGHT; ty++) for (let tx = 0; tx < WIDTH; tx++) {
    if (surfaceOf(at(tx, ty)) !== 'deck') continue;
    const X = tx * TILE, Y = ty * TILE;
    if (surfaceOf(at(tx, ty + 1)) !== 'deck' && !'BRF'.includes(at(tx, ty + 1))) {
      R(g, X, Y + 13, 16, 3, C.deckDk); R(g, X, Y + 15, 16, 1, '#4e4943');
      shadow(g, () => R(g, X + 2, Y + 16, 16, 3, '#000'), 0.28);
    }
    if (surfaceOf(at(tx + 1, ty)) !== 'deck' && !'BRp'.includes(at(tx + 1, ty))) {
      R(g, X + 14, Y, 2, 16, C.deckDk);
      shadow(g, () => R(g, X + 16, Y + 2, 3, 16, '#000'), 0.25);
    }
    if (surfaceOf(at(tx - 1, ty)) !== 'deck') R(g, X, Y, 1, 16, C.deckLt);
    if (surfaceOf(at(tx, ty - 1)) !== 'deck') R(g, X, Y, 16, 1, C.deckLt);
  }
}

/** Paver patio meets grass with a soft broken edge; driveway gets a curb line. */
function drawHardscapeEdges(g: Ctx) {
  for (let ty = 0; ty < HEIGHT; ty++) for (let tx = 0; tx < WIDTH; tx++) {
    const s = surfaceOf(at(tx, ty));
    if (s !== 'paver' && s !== 'concrete' && s !== 'walk') continue;
    const X = tx * TILE, Y = ty * TILE;
    const edge = (nx: number, ny: number) => surfaceOf(at(nx, ny)) === 'grass' && !'ZrVASBRQFtT'.includes(at(nx, ny));
    if (edge(tx, ty + 1)) shadow(g, () => R(g, X, Y + 15, 16, 1, '#000'), 0.25);
    if (edge(tx + 1, ty)) shadow(g, () => R(g, X + 15, Y, 1, 16, '#000'), 0.2);
    // grass creeping over the edge
    for (const [nx, ny, ex, ey, w, h] of [[tx, ty - 1, X, Y, 16, 2], [tx - 1, ty, X, Y, 2, 16]] as const)
      if (edge(nx, ny)) for (let i = 0; i < 6; i++) {
        const r = hash(X + i, Y, 19 + nx);
        P(g, ex + (w > 2 ? r * 16 : r * 2), ey + (h > 2 ? hash(i, Y, 20) * 16 : r * 2), C.grass[2]);
      }
  }
}

// ---------------------------------------------------------------- texture fills
function siding(g: Ctx, x: number, y: number, w: number, h: number, base: string, dk: string, lt: string, step = 3) {
  R(g, x, y, w, h, base);
  for (let yy = y + step - 1; yy < y + h; yy += step) { R(g, x, yy, w, 1, dk); if (yy + 1 < y + h) R(g, x, yy + 1, w, 1, lt); }
}
function bricks(g: Ctx, x: number, y: number, w: number, h: number) {
  R(g, x, y, w, h, C.mortar);
  for (let yy = 0; yy < h; yy += 4) {
    const off = (Math.floor((y + yy) / 4) % 2) * 4;
    for (let xx = -off; xx < w; xx += 8) {
      const bx = Math.max(x, x + xx), bw = Math.min(x + xx + 7, x + w) - bx, bh = Math.min(3, h - yy);
      if (bw <= 0 || bh <= 0) continue;
      const c = C.brick[Math.floor(hash(x + xx, y + yy, 21) * C.brick.length)];
      R(g, bx, y + yy, bw, bh, c);
      if (hash(x + xx, y + yy, 22) < 0.3) R(g, bx, y + yy, bw, 1, shade(c, 1.12));
    }
  }
}
function shingles(g: Ctx, x: number, y: number, w: number, h: number, base: string, dk: string, lt: string, seed: number) {
  R(g, x, y, w, h, base);
  for (let yy = 0; yy < h; yy += 4) {
    R(g, x, y + yy + 3, w, 1, dk);
    const off = (yy / 4) % 2 ? 3 : 7;
    for (let xx = off; xx < w; xx += 8) R(g, x + xx, y + yy, 1, 3, dk);
    for (let xx = 0; xx < w; xx += 2) if (hash(x + xx, y + yy, seed) < 0.18) R(g, x + xx, y + yy + 1, 2, 1, lt);
  }
}
function windowPane(g: Ctx, x: number, y: number, w: number, h: number, trim = C.trim) {
  R(g, x - 1, y - 1, w + 2, h + 2, trim);
  R(g, x, y, w, h, '#3a4954');
  for (let yy = y + 1; yy < y + h; yy += 2) R(g, x, yy, w, 1, '#c9cfd0'); // blinds
  R(g, x + Math.floor(w / 2), y, 1, h, trim);
  R(g, x, y + Math.floor(h / 2), w, 1, trim);
  R(g, x - 1, y + h + 1, w + 2, 1, C.trimDk);
}
function outlineRect(g: Ctx, x: number, y: number, w: number, h: number, c = C.outline) {
  R(g, x, y, w, 1, c); R(g, x, y + h - 1, w, 1, c); R(g, x, y, 1, h, c); R(g, x + w - 1, y, 1, h, c);
}

// ---------------------------------------------------------------- buildings
function buildingShadow(g: Ctx, X: number, Y: number, W: number, H: number) {
  shadow(g, () => { R(g, X + 6, Y + 6, W, H, '#0b1406'); }, 0.3);
}

/** Yellow-green garage: low shingle roof with solar panels, glass grid roll-up door, white side door. */
function drawGarage(g: Ctx, b: Box) {
  const { X, Y, W, H } = px(b);
  buildingShadow(g, X, Y, W, H);
  const wallH = 3 * TILE, wallTop = Y + H - wallH;
  // roof
  shingles(g, X, Y, W, wallTop - Y, C.shingle, C.shingleDk, C.shingleLt, 30);
  R(g, X, Y, W, 2, C.shingleLt);
  for (let i = 0; i < 5; i++) {
    const sx = X + 18 + i * 34, sy = Y + 12;
    if (sx + 26 > X + W - 10) break;
    R(g, sx, sy, 26, 18, C.solarFrame); R(g, sx + 1, sy + 1, 24, 16, C.solar);
    for (let k = 1; k < 4; k++) R(g, sx + 1 + k * 6, sy + 1, 1, 16, C.solarLine);
    R(g, sx + 1, sy + 9, 24, 1, C.solarLine);
    line(g, sx + 3, sy + 14, sx + 9, sy + 3, '#4f6f9c');
    shadow(g, () => R(g, sx + 2, sy + 18, 26, 2, '#000'), 0.35);
  }
  outlineRect(g, X, Y, W, wallTop - Y);
  // fascia / eave
  R(g, X - 1, wallTop - 4, W + 2, 4, C.trim); R(g, X - 1, wallTop - 1, W + 2, 1, C.trimDk);
  // wall
  siding(g, X, wallTop, W, wallH, C.siding, C.sidingDk, C.sidingLt);
  shadow(g, () => R(g, X, wallTop, W, 3, '#000'), 0.25);
  R(g, X, wallTop, 3, wallH, C.trim); R(g, X + W - 3, wallTop, 3, wallH, C.trim);
  R(g, X, Y + H - 2, W, 2, '#8a8678');
  // glass roll-up door
  const ks = inBox(b, 'k');
  if (ks.length) {
    const dx0 = Math.min(...ks.map(t => t[0])) * TILE, dx1 = (Math.max(...ks.map(t => t[0])) + 1) * TILE;
    const dy0 = wallTop + 4, dy1 = Y + H - 1;
    R(g, dx0, dy0, dx1 - dx0, dy1 - dy0, C.trim);
    const cols = 4, rowsN = 3, gx = dx0 + 3, gy = dy0 + 3, gw = dx1 - dx0 - 6, gh = dy1 - dy0 - 3;
    R(g, gx, gy, gw, gh, C.glass);
    // reflections + a hint of the yellow lounger inside
    for (let i = 0; i < gw + gh; i += 1) {
      const band = (i % 34) < 5;
      if (band) for (let k = 0; k < gh; k++) { const xx = gx + i - k; if (xx >= gx && xx < gx + gw) P(g, xx, gy + k, C.glassLt); }
    }
    R(g, gx + gw - 26, gy + gh - 9, 14, 3, '#b49a3a');
    for (let c2 = 1; c2 < cols; c2++) R(g, gx + Math.round((gw * c2) / cols) - 1, gy, 2, gh, C.trim);
    for (let r2 = 1; r2 < rowsN; r2++) R(g, gx, gy + Math.round((gh * r2) / rowsN) - 1, gw, 2, C.trim);
    outlineRect(g, dx0, dy0, dx1 - dx0, dy1 - dy0, C.trimDk);
    lamp(g, dx0 - 7, wallTop + 10);
  }
  // white side door, OPEN sign, Toro thermometer, banana plant
  const sideDoors = inBox(b, 'p').sort((a, c) => a[0] - c[0]);
  sideDoors.forEach(([tx], i) => {
    const dx = tx * TILE + 2, dy = wallTop + 6;
    R(g, dx - 1, dy - 1, 14, Y + H - dy, C.trimDk);
    R(g, dx, dy, 12, Y + H - dy - 1, '#ece8dc');
    R(g, dx + 2, dy + 2, 8, 12, '#3f4d58');
    for (let yy = dy + 3; yy < dy + 14; yy += 2) R(g, dx + 2, yy, 8, 1, '#aab3b6');
    P(g, dx + 9, dy + 22, '#c8a040'); P(g, dx + 9, dy + 23, '#8a6a20');
    lamp(g, dx - 6, wallTop + 9);
    if (i < sideDoors.length - 1) return;
    R(g, dx - 16, wallTop + 14, 9, 6, '#f4f4ee'); outlineRect(g, dx - 16, wallTop + 14, 9, 6, '#7a7a74');
    R(g, dx - 15, wallTop + 17, 7, 1, '#2a2a2a');
    // thermometer
    const tx2 = Math.min(dx + 20, X + W - 8), ty2 = wallTop + 14;
    oval(g, tx2, ty2, 5, 5, '#9a9a96'); oval(g, tx2, ty2, 4, 4, '#fbfbf6');
    R(g, tx2 - 2, ty2 + 1, 5, 2, '#c8202a'); line(g, tx2, ty2, tx2 + 2, ty2 - 3, '#222');
    banana(g, dx + 16, Y + H + 1);
  });
}
function lamp(g: Ctx, x: number, y: number) {
  R(g, x + 1, y - 2, 3, 2, '#9aa0a4');
  R(g, x, y, 5, 6, '#b03028'); R(g, x + 1, y + 1, 3, 4, '#f6d070');
  R(g, x, y + 2, 5, 1, '#6a1a14'); R(g, x + 2, y, 1, 6, '#6a1a14');
}
function banana(g: Ctx, x: number, baseY: number) {
  // black planter
  R(g, x - 6, baseY - 9, 12, 8, '#1f1f22'); R(g, x - 7, baseY - 10, 14, 2, '#3a3a3e');
  shadow(g, () => R(g, x - 4, baseY - 1, 14, 3, '#000'), 0.3);
  const leaves: [number, number, string][] = [[-16, -34, C.banana], [10, -40, C.bananaDk], [-4, -46, C.banana], [16, -26, C.bananaDry], [-14, -20, C.bananaDry], [4, -30, C.banana]];
  for (const [lx, ly, c] of leaves) {
    const ex = x + lx, ey = baseY - 10 + ly;
    line(g, x, baseY - 10, ex, ey, '#4a6a2a');
    const steps = 10;
    for (let i = 3; i <= steps; i++) {
      const t = i / steps, cx = x + lx * t, cy = baseY - 10 + ly * t, w = Math.sin(t * Math.PI) * 4 + 1;
      oval(g, cx, cy, w, 1.5, c);
      P(g, Math.round(cx), Math.round(cy), shade(c, 0.75));
    }
  }
}

/** Sage-green dungeon shed: front gable with vent, white trim, white X-brace double doors, oval sign. */
function drawDungeonShed(g: Ctx, b: Box) {
  const { X, Y, W, H } = px(b);
  buildingShadow(g, X, Y, W, H);
  const wallH = 3 * TILE, wallTop = Y + H - wallH, mid = X + W / 2;
  shingles(g, X, Y, W / 2, wallTop - Y, C.shingleDk, '#2c2926', C.shingle, 31);
  shingles(g, mid, Y, W / 2, wallTop - Y, C.shingle, C.shingleDk, C.shingleLt, 32);
  R(g, mid - 1, Y, 3, wallTop - Y, C.shingleLt);
  outlineRect(g, X, Y, W, wallTop - Y);
  // wall with vertical panel grooves
  R(g, X, wallTop, W, wallH, C.sage);
  for (let xx = X + 4; xx < X + W; xx += 6) R(g, xx, wallTop, 1, wallH, C.sageDk);
  // gable triangle rising into the roof
  for (let i = 0; i < 12; i++) R(g, mid - W / 2 + 4 + i * (W / 2 - 4) / 12, wallTop - i, (W - 8) - i * (W - 8) / 12, 1, C.sage);
  line(g, X + 2, wallTop, mid, wallTop - 13, C.trim); line(g, X + W - 3, wallTop, mid, wallTop - 13, C.trim);
  R(g, mid - 5, wallTop - 8, 10, 6, C.trim);
  for (let yy = wallTop - 7; yy < wallTop - 2; yy += 2) R(g, mid - 4, yy, 8, 1, '#8a8a7a');
  R(g, X, wallTop, W, 3, C.trim); R(g, X, wallTop, 3, wallH, C.trim); R(g, X + W - 3, wallTop, 3, wallH, C.trim);
  shadow(g, () => R(g, X, wallTop + 3, W, 2, '#000'), 0.2);
  // floodlight
  R(g, X + W - 12, wallTop + 4, 4, 3, '#e8e8e0');
  // doors
  const ps = inBox(b, 'p');
  if (ps.length) {
    const dx0 = Math.min(...ps.map(t => t[0])) * TILE + 2, dx1 = (Math.max(...ps.map(t => t[0])) + 1) * TILE - 2;
    const dy0 = wallTop + 7, dy1 = Y + H - 3, half = (dx1 - dx0) / 2;
    for (let k = 0; k < 2; k++) {
      const x0 = dx0 + k * half;
      R(g, x0, dy0, half, dy1 - dy0, C.trim);
      R(g, x0 + 2, dy0 + 2, half - 4, dy1 - dy0 - 4, C.sage);
      for (let xx = x0 + 4; xx < x0 + half - 2; xx += 5) R(g, xx, dy0 + 2, 1, dy1 - dy0 - 4, C.sageDk);
      const midY = dy0 + Math.floor((dy1 - dy0) * 0.45);
      R(g, x0 + 2, midY, half - 4, 2, C.trim);
      line(g, x0 + 2, midY + 2, x0 + half - 3, dy1 - 3, C.trim); line(g, x0 + 2, dy1 - 3, x0 + half - 3, midY + 2, C.trim);
      line(g, x0 + 3, midY + 2, x0 + half - 2, dy1 - 3, C.trim); line(g, x0 + 3, dy1 - 3, x0 + half - 2, midY + 2, C.trim);
    }
    R(g, dx0 + half - 1, dy0 + 10, 1, 4, '#3a3a3a');
    R(g, dx0 - 2, Y + H - 3, dx1 - dx0 + 4, 3, C.walnutLt); R(g, dx0 - 2, Y + H - 1, dx1 - dx0 + 4, 1, C.walnutDk);
    // oval sign
    const sx = Math.min(dx1 + 8, X + W - 8);
    oval(g, sx, wallTop + 16, 7, 4, '#f1ecd9'); oval(g, sx, wallTop + 16, 6, 3, '#1f2a44');
    R(g, sx - 3, wallTop + 16, 6, 1, '#e8d8a0');
  }
}

/** Gray vinyl shed: side gable metal roof, white door between two windows. */
function drawGrayShed(g: Ctx, b: Box) {
  const { X, Y, W, H } = px(b);
  buildingShadow(g, X, Y, W, H);
  const wallH = 3 * TILE, wallTop = Y + H - wallH, roofH = wallTop - Y, ridge = Y + Math.floor(roofH * 0.45);
  R(g, X, Y, W, ridge - Y, C.metalRoofLt); R(g, X, ridge, W, wallTop - ridge, C.metalRoof);
  for (let xx = X + 3; xx < X + W; xx += 5) { R(g, xx, Y, 1, ridge - Y, C.metalRoof); R(g, xx, ridge, 1, wallTop - ridge, C.metalRoofDk); }
  R(g, X, ridge - 1, W, 2, C.trim);
  outlineRect(g, X, Y, W, roofH);
  R(g, X - 1, wallTop - 3, W + 2, 3, C.trim);
  siding(g, X, wallTop, W, wallH, C.grayShed, C.grayShedDk, C.grayShedLt);
  shadow(g, () => R(g, X, wallTop, W, 3, '#000'), 0.25);
  R(g, X, wallTop, 2, wallH, C.trim); R(g, X + W - 2, wallTop, 2, wallH, C.trim);
  windowPane(g, X + 10, wallTop + 10, 12, 16);
  windowPane(g, X + W - 22, wallTop + 10, 12, 16);
  const dx = X + Math.round(W * 0.5) - 2;
  R(g, dx - 1, wallTop + 6, 18, wallH - 6, C.trimDk); R(g, dx, wallTop + 7, 16, wallH - 8, '#eceae2');
  R(g, dx + 2, wallTop + 9, 12, 14, '#e0ddd2'); R(g, dx + 2, wallTop + 26, 12, 14, '#e0ddd2');
  P(g, dx + 13, wallTop + 26, '#9a9a90');
  R(g, X, Y + H - 2, W, 2, '#6a6458');
  // hanging spider plant
  R(g, X + 30, wallTop + 2, 1, 4, '#333'); oval(g, X + 30, wallTop + 8, 4, 2, '#7a5a3a');
  for (let i = 0; i < 7; i++) line(g, X + 30, wallTop + 7, X + 24 + i * 2, wallTop + 12 + (i % 3) * 2, i % 2 ? '#9ac46a' : '#d8e8b0');
}

/** The she-shed: tiny olive cottage, open front, teal pillows on a lavender daybed. */
function drawSheShed(g: Ctx, b: Box) {
  const { X, Y, W, H } = px(b);
  buildingShadow(g, X, Y, W, H);
  const wallTop = Y + 13, mid = X + W / 2;
  shingles(g, X, Y, W / 2, wallTop - Y, C.shingleDk, '#2c2926', C.shingle, 33);
  shingles(g, mid, Y, W / 2, wallTop - Y, C.shingle, C.shingleDk, C.shingleLt, 34);
  R(g, mid - 1, Y, 2, wallTop - Y, C.shingleLt);
  outlineRect(g, X, Y, W, wallTop - Y);
  siding(g, X, wallTop, W, Y + H - wallTop, '#bdb35e', '#958c40', '#d2c978');
  line(g, X + 1, wallTop + 2, mid, wallTop - 5, C.trim); line(g, X + W - 2, wallTop + 2, mid, wallTop - 5, C.trim);
  R(g, X, wallTop + 2, 3, Y + H - wallTop - 2, C.trim); R(g, X + W - 3, wallTop + 2, 3, Y + H - wallTop - 2, C.trim);
  // eagle ornament on the peak
  R(g, mid - 2, wallTop - 6, 4, 3, '#a0a09a'); P(g, mid - 3, wallTop - 7, '#a0a09a'); P(g, mid + 2, wallTop - 7, '#a0a09a');
  const ps = inBox(b, 'p');
  if (ps.length) {
    const ox0 = Math.min(...ps.map(t => t[0])) * TILE - 2, ox1 = (Math.max(...ps.map(t => t[0])) + 1) * TILE + 2;
    const oy0 = wallTop + 4, oy1 = Y + H - 2;
    R(g, ox0 - 3, oy0 - 3, ox1 - ox0 + 6, oy1 - oy0 + 3, C.trim);
    R(g, ox0, oy0, ox1 - ox0, oy1 - oy0, '#d9d4ca');
    shadow(g, () => R(g, ox0, oy0, ox1 - ox0, 5, '#000'), 0.3);
    R(g, ox0 + 3, oy0 + 6, 10, 1, '#8a7a6a'); R(g, ox1 - 13, oy0 + 6, 10, 1, '#8a7a6a');
    P(g, ox0 + 5, oy0 + 5, '#3a2a1a'); P(g, ox0 + 9, oy0 + 4, '#b03030'); P(g, ox1 - 8, oy0 + 5, '#2a5a8a');
    R(g, ox0 + 1, oy1 - 9, ox1 - ox0 - 2, 8, C.lavender); R(g, ox0 + 1, oy1 - 9, ox1 - ox0 - 2, 1, '#b4a8ee');
    R(g, ox0 + 1, oy1 - 3, ox1 - ox0 - 2, 2, '#6f61b8');
    for (const [cx, c] of [[ox0 + 6, C.teal], [ox0 + 14, C.tealLt], [ox1 - 13, C.teal], [ox1 - 6, '#18565e']] as const) oval(g, cx, oy1 - 11, 4, 3, c);
    R(g, ox0, oy1 - 1, ox1 - ox0, 1, '#6a5a48');
  }
  // hanging planters + asparagus ferns at the corners
  for (const hx of [X + 5, X + W - 5]) { R(g, hx, wallTop + 3, 1, 4, '#333'); oval(g, hx, wallTop + 9, 3, 2, '#e8e4dc'); for (let i = 0; i < 5; i++) line(g, hx, wallTop + 9, hx - 3 + i * 1.5, wallTop + 14, '#7fae4a'); }
  fern(g, X + 3, Y + H, 7); fern(g, X + W - 3, Y + H, 7);
}
function fern(g: Ctx, x: number, baseY: number, size: number) {
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.33, len = size * (0.7 + hash(x, i, 40) * 0.5);
    const ex = x + Math.cos(a) * len, ey = baseY + Math.sin(a) * len * 0.8;
    line(g, x, baseY, ex, ey, i % 2 ? '#6a9a3a' : '#4f7a2a');
    P(g, Math.round(ex), Math.round(ey), '#8cbc54');
  }
}

/** Brown hot tub with its cover and steps, on a concrete pad. */
function drawHotTub(g: Ctx, b: Box) {
  const { X, Y, W, H } = px(b);
  R(g, X - 3, Y - 3, W + 5, H + 3, C.walk); outlineRect(g, X - 3, Y - 3, W + 5, H + 3, '#a8a398');
  shadow(g, () => R(g, X + 4, Y + 4, W - 2, H - 4, '#000'), 0.35);
  R(g, X + 1, Y + 1, W - 2, H - 4, C.tub);
  for (let xx = X + 3; xx < X + W - 2; xx += 3) R(g, xx, Y + H - 16, 1, 13, C.tubDk);
  R(g, X + 2, Y + 2, W - 4, H - 20, C.tubCover); R(g, X + 2, Y + 2, W - 4, 2, C.tubCoverLt);
  R(g, X + 2, Y + 2 + Math.floor((H - 20) / 2), W - 4, 1, '#2a221d');
  for (const [cx, cy] of [[X + 6, Y + 8], [X + W - 7, Y + 8]]) R(g, cx, cy, 2, 2, '#2a221d');
  outlineRect(g, X + 1, Y + 1, W - 2, H - 4);
  for (const [cx, cy] of [[X + 1, Y + 1], [X + W - 2, Y + 1], [X + 1, Y + H - 4], [X + W - 2, Y + H - 4]]) P(g, cx, cy, C.walk);
  // steps
  R(g, X + 14, Y + H - 9, 20, 6, C.tubDk); R(g, X + 14, Y + H - 9, 20, 2, C.tub);
  R(g, X + 17, Y + H - 4, 14, 3, C.tub);
}

/** Pam and Joe's brick house: hip roof, chimney, purple doors. */
function drawHouse(g: Ctx, b: Box) {
  const { X, Y, W, H } = px(b);
  buildingShadow(g, X, Y, W, H);
  bricks(g, X, Y, W, H);
  // purple doors: side doors on the west/east walls, and the driveway entrance on the north wall
  for (const run of regions('k').filter(r => r.x0 >= b.x0 && r.x1 <= b.x1 && r.y0 >= b.y0 && r.y1 <= b.y1)) {
    const side = run.x0 === b.x0 ? 'w' : run.x0 === b.x1 ? 'e' : run.y0 === b.y0 ? 'n' : 's';
    houseDoor(g, run, side);
  }
  houseDoor(g, { x0: b.x0 + 1, x1: b.x0 + 1, y0: b.y0, y1: b.y0, tiles: [] }, 'n', true);
  // roof over the R tiles with a 3px eave
  const rs = inBox(b, 'R');
  if (!rs.length) return;
  const rx0 = Math.min(...rs.map(t => t[0])) * TILE - 5, rx1 = (Math.max(...rs.map(t => t[0])) + 1) * TILE + 5;
  const ry0 = Math.min(...rs.map(t => t[1])) * TILE - 4, ry1 = (Math.max(...rs.map(t => t[1])) + 1) * TILE + 3;
  shadow(g, () => R(g, rx0 + 3, ry0 + 3, rx1 - rx0, ry1 - ry0, '#000'), 0.35);
  const half = (ry1 - ry0) / 2;
  const facetCol = { n: rgb('#5d554c'), s: rgb('#423b35'), w: rgb('#6a6157'), e: rgb('#3b352f') };
  for (let y = ry0; y < ry1; y++) for (let x = rx0; x < rx1; x++) {
    const dl = x - rx0, dr = rx1 - 1 - x, dt = y - ry0, db = ry1 - 1 - y;
    const m = Math.min(dl, dr, dt, db, half);
    let f: keyof typeof facetCol, dist: number;
    if (m === dt) { f = 'n'; dist = dt; } else if (m === db) { f = 's'; dist = db; } else if (m === dl) { f = 'w'; dist = dl; } else { f = 'e'; dist = dr; }
    let c = facetCol[f];
    const along = f === 'n' || f === 's' ? x : y;
    const course = Math.floor(dist / 4);
    if (dist % 4 === 3) c = tint(c, -18);
    else if ((along + (course % 2) * 4) % 8 === 0) c = tint(c, -14);
    else if (hash(x >> 1, y, 35) < 0.12) c = tint(c, 10);
    const hip = Math.abs(Math.min(dl, dr) - Math.min(dt, db)) < 1 && Math.min(dl, dr) < half;
    if (hip) c = rgb('#7a7064');
    g.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; g.fillRect(x, y, 1, 1);
  }
  const cy = Math.round((ry0 + ry1) / 2);
  R(g, rx0 + half, cy - 1, rx1 - rx0 - half * 2, 2, '#7a7064');
  outlineRect(g, rx0, ry0, rx1 - rx0, ry1 - ry0);
  R(g, rx0 + 1, ry1 - 2, rx1 - rx0 - 2, 1, C.trim); // white fascia peeking out
  // chimney (driveway side) + roof vents
  const chx = rx0 + 26, chy = ry0 + 8;
  shadow(g, () => R(g, chx + 4, chy + 4, 16, 22, '#000'), 0.4);
  bricks(g, chx, chy, 16, 22); outlineRect(g, chx, chy, 16, 22);
  R(g, chx - 1, chy - 2, 18, 4, '#6e6a62'); R(g, chx + 4, chy, 8, 3, '#141414');
  for (const [vx, vy] of [[rx1 - 40, ry0 + 30], [rx0 + 70, ry1 - 30]]) { oval(g, vx, vy, 3, 3, '#5a5c5e'); oval(g, vx - 1, vy - 1, 2, 2, '#9a9c9e'); }
  // south wall: brick face below the eave with two windows
  const wallY = (b.y1) * TILE;
  if (ry1 <= wallY + 3) {
    windowPane(g, X + 40, wallY + 4, 10, 9); windowPane(g, X + W - 56, wallY + 4, 10, 9);
  }
}
/**
 * A purple door set into the brick wall, seen from above like the rest of the house: a cream
 * door frame and sill across the wall's thickness, the closed purple door inside it, a coir
 * mat and a lantern outside. `side` is the wall it sits in; the outside is away from the roof.
 */
function houseDoor(g: Ctx, run: Box, side: 'n' | 's' | 'e' | 'w', entrance = false) {
  const vertical = side === 'w' || side === 'e';
  const X = run.x0 * TILE, Y = run.y0 * TILE;
  const len = ((vertical ? run.y1 - run.y0 : run.x1 - run.x0) + 1) * TILE;
  const span = Math.min(len - 6, 22), a = Math.round((len - span) / 2); // door width along the wall
  // Work in wall coordinates: u runs along the wall, v goes from outside (0) to inside (16).
  const rect = (u: number, v: number, w: number, h: number, c: string) => {
    if (vertical) { const vx = side === 'w' ? v : 16 - v - h; R(g, X + vx, Y + u, h, w, c); }
    else { const vy = side === 'n' ? v : 16 - v - h; R(g, X + u, Y + vy, w, h, c); }
  };
  const outside = (u: number, d: number, w: number, h: number, c: string) => rect(u, -d - h, w, h, c);
  // opening through the wall: dark floor inside, light sill outside
  rect(a - 3, 0, span + 6, 12, '#4a3a2c');
  rect(a, 0, span, 4, '#cfc8b8'); rect(a, 3, span, 1, '#9e9686');
  // frame (jambs at both ends of the opening)
  rect(a - 3, 0, 3, 12, C.trim); rect(a + span, 0, 3, 12, C.trim);
  rect(a - 3, 0, 1, 12, C.trimDk); rect(a + span + 2, 0, 1, 12, C.trimDk);
  // the closed door: a thick purple slab with a lit edge, a glass panel and a brass knob
  rect(a, 4, span, 7, C.purple); rect(a, 4, span, 1, C.purpleLt); rect(a, 10, span, 1, C.purpleDk);
  rect(a + 3, 6, Math.max(4, span - 12), 3, '#b9c4ca'); rect(a + 3, 7, Math.max(4, span - 12), 1, '#8a979c');
  rect(a + span - 3, 4, 1, 1, '#e0c060');
  // step + doormat outside
  outside(a - 2, 0, span + 4, 3, '#bcb5a6'); outside(a - 2, 2, span + 4, 1, '#8f897c');
  outside(a + 2, 3, span - 4, 6, '#8a6a3c'); outside(a + 3, 4, span - 6, 4, '#a8844c');
  // lantern on the wall beside the door
  const lu = a + span + 4;
  rect(lu, 0, 4, 4, '#262624'); rect(lu + 1, 1, 2, 2, '#f2d890');
  if (entrance) { // glazed pot with a peperomia on the other side of the door
    const pu = a + span + 10;
    outside(pu, 0, 8, 8, '#6a3c16'); outside(pu + 1, 1, 6, 5, '#a8642a'); outside(pu + 2, 2, 3, 2, '#d08a3a');
    outside(pu, 6, 8, 3, '#4f8a3a'); outside(pu + 2, 8, 4, 2, '#6aa84a');
  }
}

// ---------------------------------------------------------------- fences + the carved gate
function drawFences(g: Ctx, over: Ctx) {
  const isF = (x: number, y: number) => at(x, y) === 'F' || at(x, y) === 'w';
  for (let ty = 0; ty < HEIGHT; ty++) for (let tx = 0; tx < WIDTH; tx++) {
    const c = at(tx, ty);
    if (c !== 'F') continue;
    const X = tx * TILE, Y = ty * TILE;
    const horiz = isF(tx - 1, ty) || isF(tx + 1, ty);
    const vert = isF(tx, ty - 1) || isF(tx, ty + 1);
    const gateRun = tx === 30 && ty >= 13 && ty <= 20 && [...Array(8).keys()].some(i => at(30, 13 + i) === 'w');
    if (gateRun) { carvedPanel(g, X, Y, at(tx, ty - 1) !== 'F', at(tx, ty + 1) !== 'F'); continue; }
    const behindTub = horiz && 'Q'.includes(at(tx, ty - 1) || '') || (horiz && (at(tx - 1, ty - 1) === 'Q' || at(tx + 1, ty - 1) === 'Q' || at(tx - 2, ty - 1) === 'Q'));
    if (horiz) {
      // fence face: tall weathered boards
      shadow(g, () => R(g, X + 2, Y + 16, 16, 4, '#000'), 0.28);
      if (behindTub) {
        R(g, X, Y, 16, 16, '#4a3a2e');
        for (let yy = Y + 1; yy < Y + 16; yy += 3) { R(g, X, yy, 16, 1, '#2e231b'); R(g, X, yy + 1, 16, 1, '#5e4a3a'); }
        R(g, X, Y, 16, 1, '#6a5444');
        continue;
      }
      for (let xx = 0; xx < 16; xx += 4) {
        const t = hash(X + xx, 0, 41);
        R(g, X + xx, Y, 4, 16, t < 0.33 ? C.fence : t < 0.66 ? C.fenceLt : shade(C.fence, 0.92));
        R(g, X + xx + 3, Y, 1, 16, C.fenceDk);
        if (hash(X + xx, Y, 42) < 0.4) P(g, X + xx + 1, Y + 4 + Math.floor(hash(X, xx, 43) * 8), C.fenceDk);
      }
      R(g, X, Y, 16, 2, C.fenceLt); R(g, X, Y + 2, 16, 1, C.fenceDk);
      if (tx % 4 === 0) { R(g, X, Y - 2, 3, 18, C.fenceDk); R(g, X, Y - 2, 3, 1, C.fenceLt); }
    }
    if (vert && !horiz) {
      // fence seen from above: a narrow board strip with post caps
      R(g, X + 4, Y, 7, 16, C.fence);
      for (let yy = 0; yy < 16; yy += 4) R(g, X + 4, Y + yy, 7, 1, C.fenceDk);
      R(g, X + 4, Y, 1, 16, C.fenceLt); R(g, X + 10, Y, 1, 16, C.fenceDk);
      if (ty % 2 === 0) { R(g, X + 3, Y + 6, 9, 5, C.fenceLt); outlineRect(g, X + 3, Y + 6, 9, 5, C.fenceDk); }
      shadow(g, () => R(g, X + 11, Y + 2, 4, 16, '#000'), 0.28);
    }
  }
  // gate doors (open) + trellis overhead
  const ws = regions('w');
  for (const b of ws) {
    const X = b.x0 * TILE, Y0 = b.y0 * TILE, Y1 = (b.y1 + 1) * TILE;
    // doors swung open into the yard
    for (const [hy, dir] of [[Y0, 1], [Y1, -1]] as const) {
      const yy = dir > 0 ? hy : hy - 4;
      shadow(g, () => R(g, X - 13, yy + 3, 18, 3, '#000'), 0.3);
      R(g, X - 14, yy, 18, 4, C.walnut); R(g, X - 14, yy, 18, 1, C.walnutLt); R(g, X - 14, yy + 3, 18, 1, C.walnutDk);
      R(g, X - 10, yy + 1, 3, 2, C.walnutDk); R(g, X - 3, yy + 1, 3, 2, C.walnutDk);
    }
    // lintel + vine trellis over the whole gate run
    const top = (b.y0 - 2) * TILE, bot = (b.y1 + 3) * TILE;
    R(over, X + 5, top + 2, 6, bot - top - 4, C.walnut); R(over, X + 5, top + 2, 1, bot - top - 4, C.walnutLt);
    R(over, X + 10, top + 2, 1, bot - top - 4, C.walnutDk);
    for (let yy = top + 6; yy < bot - 4; yy += 7) { R(over, X + 1, yy, 14, 2, '#7a5a3c'); R(over, X + 1, yy + 2, 14, 1, '#4a321f'); }
    const r = rand(77);
    for (let i = 0; i < 60; i++) {
      const vy = top + r() * (bot - top), vx = X + 2 + r() * 12;
      R(over, vx, vy, 2, 2, r() < 0.5 ? C.leaf : C.leafLt);
      if (r() < 0.2) P(over, vx + 2, vy + 1, '#c8a838');
    }
    for (let i = 0; i < 6; i++) line(over, X + 3 + r() * 10, top + r() * (bot - top), X + r() * 16, top + r() * (bot - top), '#5a4a2a');
  }
}
function carvedPanel(g: Ctx, X: number, Y: number, capTop: boolean, capBot: boolean) {
  shadow(g, () => R(g, X + 13, Y + 2, 4, 16, '#000'), 0.3);
  R(g, X + 1, Y, 13, 16, C.walnut);
  R(g, X + 1, Y, 1, 16, C.walnutLt); R(g, X + 13, Y, 1, 16, C.walnutDk);
  R(g, X + 3, Y + (capTop ? 2 : 0), 9, 16 - (capTop ? 2 : 0) - (capBot ? 2 : 0), C.walnutDk);
  // lattice + flower carving
  for (let yy = 0; yy < 16; yy++) for (let xx = 0; xx < 9; xx++) {
    const gx = X + 3 + xx, gy = Y + yy;
    if (capTop && yy < 2 || capBot && yy > 13) continue;
    const lat = (xx + yy) % 4 === 0 || (xx - yy + 64) % 4 === 0;
    if (lat) P(g, gx, gy, (xx + yy) % 8 === 0 ? C.walnutLt : C.walnut);
  }
  for (const fy of [Y + 4, Y + 11]) { // carved rosettes
    R(g, X + 6, fy - 1, 3, 3, C.walnut); P(g, X + 7, fy, '#b0804e'); P(g, X + 6, fy - 1, C.walnutLt);
    P(g, X + 5, fy, C.walnut); P(g, X + 9, fy, C.walnut); P(g, X + 7, fy - 2, C.walnut); P(g, X + 7, fy + 2, C.walnut);
  }
  if (capTop) R(g, X, Y, 15, 2, C.walnutLt);
  if (capBot) R(g, X, Y + 14, 15, 2, C.walnut);
}

// ---------------------------------------------------------------- trees (live oaks + longleaf pines)
interface Blob { x: number; y: number; r: number }
function canopy(g: Ctx, blobs: Blob[], pal: { o: string; d: string; m: string; l: string; h: string }, seed: number) {
  for (const b of blobs) oval(g, b.x, b.y + 1, b.r + 1, b.r * 0.85 + 1, pal.o);
  for (const b of blobs) oval(g, b.x, b.y, b.r, b.r * 0.85, pal.d);
  for (const b of blobs) oval(g, b.x - 1, b.y - 1.5, b.r * 0.78, b.r * 0.66, pal.m);
  for (const b of blobs) oval(g, b.x - b.r * 0.3, b.y - b.r * 0.35, b.r * 0.42, b.r * 0.36, pal.l);
  const r = rand(seed);
  for (const b of blobs) for (let i = 0; i < b.r * 2; i++) {
    const a = r() * Math.PI * 2, d = r() * b.r * 0.8;
    const xx = b.x + Math.cos(a) * d, yy = b.y + Math.sin(a) * d * 0.85;
    P(g, xx, yy, Math.sin(a) < -0.2 ? pal.h : pal.d);
  }
}
const OAK = { o: C.oakOutline, d: C.leafDk, m: C.leaf, l: C.leafLt, h: C.leafHi };
const PINE = { o: '#15240f', d: C.pineDk, m: C.pine, l: C.pineLt, h: '#7da455' };

function oak(base: Ctx, over: Ctx, fx: number, fy: number, fw: number, fh: number, seed: number) {
  const cx = fx + fw / 2, footY = fy + fh;
  shadow(base, () => oval(base, cx + 10, footY - 4, fw * 1.1, 12, '#0b1406'), 0.3);
  // trunk + roots
  R(base, cx - 4, fy + 8, 8, fh - 10, C.oakBark);
  R(base, cx - 4, fy + 8, 2, fh - 10, C.oakBarkLt); R(base, cx + 2, fy + 8, 2, fh - 10, C.oakBarkDk);
  R(base, cx - 7, footY - 4, 14, 3, C.oakBark); R(base, cx - 8, footY - 2, 4, 2, C.oakBarkDk); R(base, cx + 4, footY - 2, 4, 2, C.oakBarkDk);
  for (let i = 0; i < 5; i++) P(base, cx - 2 + (i % 3), fy + 12 + i * 3, C.oakBarkDk);
  const r = rand(seed), blobs: Blob[] = [];
  const rx = fw * 1.15, ry = fh * 0.78, ccy = fy - 4;
  for (let i = 0; i < 24; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    blobs.push({ x: cx + Math.cos(a) * d * (rx - 9), y: ccy + Math.sin(a) * d * (ry - 7), r: 7 + r() * 6 });
  }
  blobs.sort((a, b) => a.y - b.y);
  // limbs reach into the canopy
  for (const [ex, ey] of [[-20, 2], [18, 6], [-6, -10], [10, -8]]) { line(over, cx - 1, fy + 10, cx + ex, ccy + ey, C.oakBarkDk); line(over, cx, fy + 10, cx + ex + 1, ccy + ey, C.oakBark); }
  canopy(over, blobs, OAK, seed + 1);
  // Spanish moss
  for (let i = 0; i < 9; i++) {
    const b = blobs[Math.floor(r() * blobs.length)];
    if (b.y < ccy) continue; // moss hangs from the lower limbs
    const mx = Math.round(b.x + (r() - 0.5) * b.r * 1.4), my = Math.round(b.y + b.r * 0.55), len = 3 + Math.floor(r() * 5);
    for (let k = 0; k < len; k++) P(over, mx + (k > 3 && k % 3 === 0 ? 1 : 0), my + k, k % 3 === 2 ? C.moss : C.mossDk);
  }
}
function pine(base: Ctx, over: Ctx, fx: number, fy: number, fw: number, fh: number, seed: number) {
  const cx = Math.round(fx + fw / 2), footY = fy + fh;
  shadow(base, () => { oval(base, cx + 10, footY - 3, 14, 6, '#0b1406'); }, 0.3);
  const top = fy - 42;
  // tall bare trunk, reddish plated bark
  R(over, cx - 2, top + 10, 5, footY - top - 10, C.bark);
  R(over, cx - 2, top + 10, 1, footY - top - 10, C.barkLt); R(over, cx + 2, top + 10, 1, footY - top - 10, C.barkDk);
  for (let yy = top + 12; yy < footY - 2; yy += 4) R(over, cx - 1, yy + (yy % 8 ? 0 : 1), 3, 1, C.barkDk);
  R(base, cx - 3, footY - 3, 7, 3, C.bark); R(base, cx - 3, footY - 1, 7, 1, C.barkDk);
  // needles in clumps at the top
  const r = rand(seed), blobs: Blob[] = [];
  for (let i = 0; i < 9; i++) blobs.push({ x: cx + (r() - 0.5) * 30, y: top + r() * 26, r: 5 + r() * 5 });
  blobs.push({ x: cx, y: top + 4, r: 8 });
  blobs.sort((a, b) => a.y - b.y);
  for (const b of blobs) line(over, cx, b.y + 6, b.x, b.y, C.barkDk);
  canopy(over, blobs, PINE, seed + 2);
  for (const b of blobs) for (let i = 0; i < 6; i++) { // needle tufts on the rims
    const a = r() * Math.PI * 2;
    const ex = b.x + Math.cos(a) * (b.r + 1), ey = b.y + Math.sin(a) * (b.r * 0.85 + 1);
    line(over, b.x + Math.cos(a) * (b.r - 2), b.y + Math.sin(a) * (b.r - 2) * 0.85, ex, ey, PINE.d);
  }
}
function drawTrees(base: Ctx, over: Ctx) {
  const border = (x: number, y: number) => x === 0 || y === 0;
  // forest edge along the map border: dark understory + a solid wall of canopy
  const blobs: Blob[] = [], pines: [number, number][] = [];
  for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
    if (!border(x, y) || !'tT'.includes(at(x, y))) continue;
    const X = x * TILE, Y = y * TILE;
    R(base, X, Y, 16, 16, '#1c2a15');
    for (let k = 0; k < 2; k++) {
      const h1 = hash(x, y, 60 + k), h2 = hash(x, y, 62 + k);
      blobs.push({ x: X + 8 + (h1 - 0.5) * 14, y: Y + 8 + (h2 - 0.5) * 12, r: 8 + hash(x, y, 64 + k) * 5 });
    }
    if (hash(x, y, 66) < 0.12) pines.push([X, Y]);
  }
  blobs.sort((a, b) => a.y - b.y);
  canopy(over, blobs, OAK, 999);
  const r = rand(4242);
  for (let i = 0; i < blobs.length / 5; i++) {
    const b = blobs[Math.floor(r() * blobs.length)];
    const mx = Math.round(b.x + (r() - 0.5) * b.r), my = Math.round(b.y + b.r * 0.6), len = 3 + Math.floor(r() * 6);
    for (let k = 0; k < len; k++) P(over, mx, my + k, k % 3 === 2 ? C.moss : C.mossDk);
  }
  for (const [X, Y] of pines) {
    const pb: Blob[] = [];
    for (let i = 0; i < 4; i++) pb.push({ x: X + 8 + (r() - 0.5) * 16, y: Y + 2 + r() * 10, r: 5 + r() * 3 });
    canopy(over, pb, PINE, X + Y);
  }
  // free-standing trees, back to front so nearer canopies overlap farther ones
  for (const b of regions('tT', border).sort((a, b) => a.y1 - b.y1)) {
    const { X, Y, W, H } = px(b);
    const seed = b.x0 * 131 + b.y0 * 977;
    if (hash(b.x0, b.y0, 50) < 0.55) oak(base, over, X, Y, W, H, seed); else pine(base, over, X, Y, W, H, seed);
  }
}

// ---------------------------------------------------------------- props
function drawProps(g: Ctx, lights: Ctx) {
  // deck sectional: teak frame, sage cushions, lime throw pillows
  const isS = (x: number, y: number) => at(x, y) === 's';
  for (let ty = 0; ty < HEIGHT; ty++) for (let tx = 0; tx < WIDTH; tx++) {
    const c = at(tx, ty), X = tx * TILE, Y = ty * TILE;
    if (c === 's') {
      shadow(g, () => R(g, X + 3, Y + 3, 16, 16, '#000'), 0.25);
      R(g, X, Y, 16, 16, C.teak);
      const l = !isS(tx - 1, ty), rr = !isS(tx + 1, ty), t = !isS(tx, ty - 1), bt = !isS(tx, ty + 1);
      const ix = X + (l ? 3 : 0), iy = Y + (t ? 3 : 0), iw = 16 - (l ? 3 : 0) - (rr ? 3 : 0), ih = 16 - (t ? 3 : 0) - (bt ? 3 : 0);
      R(g, ix, iy, iw, ih, C.cushion); R(g, ix, iy, iw, 2, C.cushionLt);
      R(g, ix + iw - 1, iy, 1, ih, '#7f9a8c');
      if (l) R(g, X, Y, 1, 16, C.teakDk); if (rr) R(g, X + 15, Y, 1, 16, C.teakDk);
      if (t) R(g, X, Y, 16, 1, C.teakLt); if (bt) { R(g, X, Y + 15, 16, 1, C.teakDk); for (let xx = X + 2; xx < X + 16; xx += 4) R(g, xx, Y + 13, 2, 2, C.teakDk); }
      if (hash(tx, ty, 70) < 0.35) { R(g, ix + 3, iy + 3, 7, 5, C.lime); R(g, ix + 3, iy + 3, 7, 1, C.limeLt); }
    }
    if (c === 'x') { // iron patio chair with lime cushion
      ironChair(g, X + 8, Y + 8);
    }
    if (c === 'o') planter(g, X, Y, tx * 7 + ty);
    if (c === 'e') { // fern + impatiens bed
      fern(g, X + 8, Y + 14, 7);
      const r = rand(tx * 31 + ty);
      for (let i = 0; i < 6; i++) { const fx = X + 2 + r() * 12, fy = Y + 3 + r() * 10; R(g, fx, fy, 2, 2, r() < 0.5 ? C.pink : C.red); P(g, fx, fy, '#ffd0e0'); }
    }
    if (c === 'n') fountain(g, X, Y, lights);
    if (c === 'k' && !'BRZr'.includes(at(tx - 1, ty)) && !'BRZr'.includes(at(tx + 1, ty)) && !'BRZrk'.includes(at(tx, ty - 1))) {
      // lone k in the front yard: the tire swing under its tree (ropes come down from the canopy)
      tireSwing = [X, Y];
    }
  }
  // patio bistro table: black iron mesh, a dish of seashells
  for (const b of regions('j')) {
    const { X, Y, W } = px(b), cx = X + W / 2, cy = Y + 8;
    for (const ex of [X + 8, X + W - 8]) ironChair(g, ex, cy);
    shadow(g, () => oval(g, cx + 3, cy + 4, 12, 7, '#000'), 0.35);
    oval(g, cx, cy, 12, 9, '#141414'); oval(g, cx, cy, 11, 8, '#2a2a2a');
    for (let yy = -7; yy <= 7; yy += 2) for (let xx = -10; xx <= 10; xx += 2) if ((xx * xx) / 100 + (yy * yy) / 49 < 0.9) P(g, cx + xx + ((yy / 2) % 2 ? 1 : 0), cy + yy, '#4a4a4a');
    oval(g, cx, cy, 5, 3, '#c8c4bc');
    for (const [sx, sy, s] of [[-2, -1, '#f4ece0'], [1, 0, '#e8c8b0'], [3, -1, '#fff8f0'], [-1, 1, '#d8b898']] as const) P(g, cx + sx, cy + sy, s);
  }
  // porch railing (white) on the house's east porch
  for (let ty = 0; ty < HEIGHT; ty++) {
    for (let tx = 0; tx < WIDTH; tx++) {
      if (at(tx, ty) !== 'p' || 'ZVASr'.includes(at(tx - 1, ty)) || inAnyBuilding(tx, ty)) continue;
      const X = tx * TILE, Y = ty * TILE;
      if (tx === 60 && ty === 12 || surfaceOf(at(tx - 1, ty)) !== 'deck') { mailbox(g, X, Y); continue; }
      shadow(g, () => R(g, X + 9, Y + 2, 3, 16, '#000'), 0.3);
      R(g, X + 5, Y, 4, 16, C.trim); R(g, X + 8, Y, 1, 16, C.trimDk);
      for (const yy of [Y + 1, Y + 9]) { R(g, X + 4, yy, 6, 5, '#fbf8ee'); outlineRect(g, X + 4, yy, 6, 5, C.trimDk); }
    }
  }
}
/** Wrought-iron patio chair from above: mesh back on top, lime seat cushion. */
function ironChair(g: Ctx, cx: number, cy: number) {
  shadow(g, () => R(g, cx - 4, cy - 2, 12, 10, '#000'), 0.3);
  R(g, cx - 6, cy - 3, 12, 10, '#141414');
  R(g, cx - 5, cy + 1, 10, 5, C.lime); R(g, cx - 5, cy + 1, 10, 1, C.limeLt); R(g, cx - 5, cy + 5, 10, 1, '#7f9a34');
  R(g, cx - 7, cy - 7, 14, 5, '#141414');
  for (let xx = -6; xx < 6; xx += 2) P(g, cx + xx, cy - 5, '#4a4a4a');
  P(g, cx - 4, cy - 8, '#141414'); P(g, cx, cy - 8, '#141414'); P(g, cx + 3, cy - 8, '#141414'); // little flower finials
}
let buildingBoxes: Box[] = [];
let tireSwing: [number, number] | null = null;
const inAnyBuilding = (tx: number, ty: number) => buildingBoxes.some(b => tx >= b.x0 && tx <= b.x1 && ty >= b.y0 && ty <= b.y1);
function mailbox(g: Ctx, X: number, Y: number) {
  shadow(g, () => R(g, X + 8, Y + 12, 8, 3, '#000'), 0.3);
  R(g, X + 7, Y + 6, 2, 9, '#6a4a2a');
  R(g, X + 3, Y + 2, 10, 6, '#1e1e20'); R(g, X + 3, Y + 2, 10, 1, '#4a4a50'); R(g, X + 13, Y + 3, 1, 4, '#1e1e20');
  R(g, X + 11, Y, 1, 4, '#d02020'); R(g, X + 11, Y, 3, 1, '#d02020');
}
function planter(g: Ctx, X: number, Y: number, seed: number) {
  const kind = seed % 3;
  shadow(g, () => oval(g, X + 10, Y + 12, 7, 4, '#000'), 0.3);
  const pot = kind === 0 ? '#b8683c' : kind === 1 ? '#1f1f22' : '#2c5e8a';
  oval(g, X + 8, Y + 10, 6, 5, shade(pot, 0.7)); oval(g, X + 8, Y + 9, 6, 4, pot); oval(g, X + 8, Y + 8, 5, 3, '#3a2a1a');
  oval(g, X + 7, Y + 8, 1, 1, shade(pot, 1.3));
  const r = rand(seed * 13 + 5);
  if (kind === 0) for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.45; line(g, X + 8, Y + 8, X + 8 + Math.cos(a) * 6, Y + 8 + Math.sin(a) * 6, i % 2 ? '#7aa070' : '#5e8a5a'); } // aloe
  else if (kind === 1) for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.6, len = 8 + r() * 4; for (let t = 0.3; t <= 1; t += 0.1) oval(g, X + 8 + Math.cos(a) * len * t, Y + 8 + Math.sin(a) * len * t, 2, 1, i === 4 ? C.bananaDry : C.banana); }
  else for (let i = 0; i < 10; i++) { const a = r() * Math.PI * 2; line(g, X + 8, Y + 8, X + 8 + Math.cos(a) * 5, Y + 7 + Math.sin(a) * 4, i % 2 ? '#b8304a' : '#7a2a3a'); } // bromeliads
}
function fountain(g: Ctx, X: number, Y: number, lights: Ctx) {
  // stone sea-god wall fountain: arched back plate, face spout, shell basin of green water
  R(g, X + 3, Y - 6, 10, 12, C.stone); R(g, X + 4, Y - 7, 8, 1, C.stone); outlineRect(g, X + 3, Y - 6, 10, 12, C.stoneDk);
  R(g, X + 5, Y - 4, 6, 5, C.stoneLt); P(g, X + 6, Y - 2, C.stoneDk); P(g, X + 9, Y - 2, C.stoneDk); R(g, X + 6, Y, 4, 2, '#9a9a92');
  R(g, X + 7, Y + 1, 2, 5, '#a8d8e8');
  R(g, X + 1, Y + 6, 14, 7, C.stone); R(g, X + 2, Y + 7, 12, 4, C.water); R(g, X + 3, Y + 7, 5, 1, C.waterLt);
  R(g, X + 1, Y + 12, 14, 1, C.stoneDk); oval(g, X + 8, Y + 13, 3, 2, C.stoneLt);
  oval(lights, X + 8, Y + 8, 5, 3, 'rgba(160,230,255,0.35)');
}

// ---------------------------------------------------------------- grass details
function drawGrassDetail(g: Ctx) {
  const leafCols = ['#8a5a2a', '#a8743a', '#6e4520', '#b88a40', '#94642e'];
  for (let ty = 0; ty < HEIGHT; ty++) for (let tx = 0; tx < WIDTH; tx++) {
    const c = at(tx, ty);
    if (!'gGM'.includes(c)) continue;
    const X = tx * TILE, Y = ty * TILE, r = rand(tx * 7919 + ty * 104729 + 1);
    const leaves = c === 'M' ? 7 : isWoods(ty) ? 3 : r() < 0.6 ? 1 : 0;
    for (let i = 0; i < leaves; i++) {
      const lx = X + r() * 15, ly = Y + r() * 15, lc = leafCols[Math.floor(r() * leafCols.length)];
      R(g, lx, ly, 2, 1, lc); if (r() < 0.5) P(g, lx + 1, ly + 1, shade(lc, 0.8));
    }
    const tufts = c === 'G' ? 4 : 1 + Math.floor(r() * 2);
    for (let i = 0; i < tufts; i++) {
      const bx = X + 1 + r() * 13, by = Y + 4 + r() * 11;
      line(g, bx, by, bx - 1, by - 3, C.grass[0]); line(g, bx + 1, by, bx + 1, by - 4, C.grass[1]); line(g, bx + 2, by, bx + 3, by - 3, C.grass[3]);
    }
    // grass blades poking up over a wall base right above
    if ('ZVASBF'.includes(at(tx, ty - 1))) for (let i = 0; i < 5; i++) { const bx = X + r() * 15; line(g, bx, Y + 2, bx + (r() < 0.5 ? -1 : 1), Y - 1, C.grass[1 + Math.floor(r() * 3)]); }
    if (isWoods(ty) && r() < 0.06) { R(g, X + 6, Y + 8, 3, 3, '#6a4426'); P(g, X + 7, Y + 7, '#8a5a32'); } // pine cone
    if (!isWoods(ty) && r() < 0.05) { P(g, X + 5, Y + 9, '#f4f0e0'); P(g, X + 6, Y + 8, '#f4f0e0'); P(g, X + 5, Y + 8, '#e8d870'); } // clover flower
  }
}

// ---------------------------------------------------------------- string lights over the patio
function drawStringLights(over: Ctx, lights: Ctx, garage: Box | undefined) {
  if (!garage) return;
  const eaveY = garage.y1 * TILE - 2 * TILE - 2;
  let deckTop = HEIGHT;
  for (let y = garage.y1; y < HEIGHT; y++) if (surfaceOf(at(Math.round((garage.x0 + garage.x1) / 2), y)) === 'deck') { deckTop = y; break; }
  if (deckTop === HEIGHT) return;
  const endY = deckTop * TILE + 6;
  const strands: [number, number][] = [];
  const gx0 = garage.x0 * TILE + 20, gx1 = (garage.x1 + 1) * TILE - 20;
  for (let i = 0; i < 4; i++) strands.push([gx0 + ((gx1 - gx0) * i) / 3, gx0 - 50 + ((gx1 - gx0 + 10) * i) / 3]);
  for (const [sx, ex] of strands) {
    // deck post for the far end
    R(over, ex - 1, endY - 10, 3, 12, '#141414'); oval(over, ex, endY + 2, 3, 1.5, '#141414');
    const n = 60, bow = 10;
    let bulbI = 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = sx + (ex - sx) * t + Math.sin(t * Math.PI) * bow, y = eaveY + (endY - 10 - eaveY) * t;
      P(over, x, y, C.wire);
      if (i % 5 === 2) {
        P(over, x, y + 1, C.wire); R(over, x - 1, y + 2, 2, 2, C.bulb); P(over, x - 1, y + 3, C.bulbRim);
        oval(lights, x, y + 3, 3, 3, 'rgba(255,200,110,0.30)'); oval(lights, x, y + 3, 1.5, 1.5, 'rgba(255,240,190,0.6)');
        bulbI++;
      }
    }
  }
}

// ---------------------------------------------------------------- egret statue by the gate
function egret(g: Ctx, x: number, footY: number) {
  shadow(g, () => oval(g, x + 3, footY, 5, 2, '#000'), 0.3);
  R(g, x - 1, footY - 7, 1, 7, '#e0b830'); R(g, x + 2, footY - 7, 1, 7, '#e0b830');
  oval(g, x + 1, footY - 10, 4, 3, '#f4f4f0'); R(g, x - 3, footY - 11, 5, 1, '#c8c8c4');
  line(g, x + 3, footY - 12, x + 2, footY - 18, '#f4f4f0'); line(g, x + 4, footY - 12, x + 3, footY - 18, '#e8e8e4');
  R(g, x + 1, footY - 20, 4, 3, '#f4f4f0'); R(g, x - 3, footY - 19, 4, 1, '#e8c020'); P(g, x + 3, footY - 19, '#111');
}

// ---------------------------------------------------------------- entry point
export function drawYard(base: Ctx, over: Ctx, lights: Ctx) {
  base.imageSmoothingEnabled = false;
  drawGround(base);
  drawDeckEdges(base);
  drawHardscapeEdges(base);
  drawGrassDetail(base);

  const garage = regions('Zr')[0];
  const sheds = regions('V'), grays = regions('A'), sheSheds = regions('S'), tubs = regions('Q'), houses = regions('BR');
  buildingBoxes = [garage, ...sheds, ...grays, ...sheSheds, ...houses].filter(Boolean);

  drawFences(base, over);
  for (const b of tubs) drawHotTub(base, b);
  for (const b of grays) drawGrayShed(base, b);
  for (const b of sheds) drawDungeonShed(base, b);
  if (garage) drawGarage(base, garage);
  for (const b of sheSheds) drawSheShed(base, b);
  for (const b of houses) drawHouse(base, b);
  drawProps(base, lights);
  // egret statue + bromeliads in front of the gate post, driveway side
  const gate = regions('w')[0];
  if (gate) {
    const gx = (gate.x0 + 1) * TILE, gy = (gate.y1 + 3) * TILE;
    egret(base, gx + 4, gy + 6);
  }
  drawTrees(base, over);
  if (tireSwing) {
    const [X, Y] = tireSwing;
    shadow(base, () => oval(base, X + 10, Y + 13, 7, 3, '#000'), 0.3);
    R(over, X + 5, Y - 26, 1, 30, '#c8b890'); R(over, X + 11, Y - 26, 1, 30, '#c8b890');
    oval(over, X + 8, Y + 7, 7, 5, '#1c1c1e'); oval(over, X + 8, Y + 7, 3, 2, C.grass[1]); R(over, X + 3, Y + 4, 4, 1, '#3c3c40');
  }
  drawStringLights(over, lights, garage);
}

/** Builds the yard textures in a Phaser scene: 'yard' (under Pam), 'yard-over' and 'yard-lights' (over her). */
export function makeYardTextures(scene: Phaser.Scene) {
  const make = (key: string) => scene.textures.createCanvas(key, YARD_W, YARD_H)!;
  const base = make('yard'), over = make('yard-over'), lights = make('yard-lights');
  drawYard(base.getContext(), over.getContext(), lights.getContext());
  base.refresh(); over.refresh(); lights.refresh();
}
