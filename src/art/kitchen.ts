// Kitchen art, painted procedurally from Steve's photos (reference/interior/kitchen-*.png):
// slate-gray cabinets with nickel pulls, tan speckled granite, tan stone-mosaic backsplash, stainless range + hood,
// cream diagonal tile floor, striped rug by the sink. One canvas texture ('kitchen-art') covering screen (1,1).
// Footprints match KITCHEN_BLOCKS in map/house.ts (local tile coords, origin = top-left of the kitchen screen).
import Phaser from 'phaser';

const T = 16;
const W = 16 * T, H = 11 * T;
let seed = 7;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

const GRAN = '#b8966a', GRAN_D = '#8a6c46', GRAN_L = '#d9c29a';
const CAB = '#6b6f78', CAB_D = '#4f535b', CAB_L = '#858a93', PULL = '#cfd3d9';
const STEEL = '#c3c7cd', STEEL_D = '#8e949b', STEEL_L = '#e6e9ec';
const TRIM = '#3a2519';

export function paintKitchen(scene: Phaser.Scene, rows: string[], ox: number, oy: number): void {
  if (scene.textures.exists('kitchen-art')) scene.textures.remove('kitchen-art'); // re-entry: createCanvas returns null when the key already exists
  const tex = scene.textures.createCanvas('kitchen-art', W, H);
  if (!tex) return;
  const c = tex.getContext();
  const rect = (x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };

  // Floor: cream tile, diagonal grid, on kitchen floor tiles only (kitchen = local x0-15, y0-9).
  for (let ty = 0; ty < 10; ty++) for (let tx = 0; tx < 16; tx++) {
    if (rows[oy + ty]?.[ox + tx] !== '.') continue;
    const px = tx * T, py = ty * T;
    rect(px, py, T, T, (tx + ty) % 2 ? '#e4d9bf' : '#e8dec6');
    for (let i = 0; i < T; i++) { // diagonal grout lines (diamond tiles)
      rect(px + i, py + ((i + 8) % T), 1, 1, '#cbbd9d');
      rect(px + i, py + (T - 1 - ((i + 8) % T)), 1, 1, '#cbbd9d');
    }
    for (let k = 0; k < 2; k++) rect(px + (rnd() * 14 | 0), py + (rnd() * 14 | 0), 1, 1, '#d6c9a8');
  }
  // Striped rug in front of the sink run (x1-3, y5-8): red / orange / gold / tan bands.
  const bands = ['#a53d2b', '#d8872c', '#d9b04a', '#c8a26c', '#8f3a26', '#e09a3a'];
  rect(T - 1, 5 * T - 1, 3 * T + 2, 4 * T + 2, '#6e2a1c');
  for (let y = 0; y < 4 * T; y += 3) rect(T, 5 * T + y, 3 * T, 3, bands[(y / 3 | 0) % bands.length]);
  for (let y = 0; y < 4 * T; y += 4) { rect(T, 5 * T + y, 1, 2, '#f0e2c0'); rect(4 * T - 1, 5 * T + y, 1, 2, '#f0e2c0'); } // fringe

  const speckle = (x: number, y: number, w: number, h: number) => {
    for (let i = 0; i < w * h / 7; i++) rect(x + rnd() * w, y + rnd() * h, 1, 1, rnd() < 0.5 ? GRAN_D : GRAN_L);
  };
  const outline = (x: number, y: number, w: number, h: number) => {
    c.strokeStyle = 'rgba(30,20,10,0.55)'; c.lineWidth = 1; c.strokeRect(x * T + 0.5, y * T + 0.5, w * T - 1, h * T - 1);
  };
  // Counter run: granite top, gray cabinet face on the edge that faces the room ('n' = north edge, 'e' = east edge).
  const counter = (x: number, y: number, w: number, h: number, face: 'n' | 'e') => {
    const px = x * T, py = y * T, pw = w * T, ph = h * T;
    rect(px, py, pw, ph, GRAN); speckle(px, py, pw, ph);
    if (face === 'n') {
      rect(px, py, pw, 5, CAB); rect(px, py, pw, 1, CAB_L); rect(px, py + 4, pw, 1, CAB_D);
      for (let i = 0; i < w; i++) { rect(px + i * T + 6, py + 2, 4, 1, PULL); rect(px + i * T, py, 1, 5, CAB_D); }
      rect(px, py + 5, pw, 1, GRAN_D);
    } else {
      rect(px + pw - 5, py, 5, ph, CAB); rect(px + pw - 5, py, 1, ph, CAB_L); rect(px + pw - 1, py, 1, ph, CAB_D);
      for (let i = 0; i < h; i++) { rect(px + pw - 3, py + i * T + 6, 1, 4, PULL); rect(px + pw - 5, py + i * T, 5, 1, CAB_D); }
      rect(px + pw - 6, py, 1, ph, GRAN_D);
    }
    outline(x, y, w, h);
  };

  // West run (x0): microwave (SW corner, y9), sink (y6-8), dishwasher+coffee (y5), extra counter (y4).
  counter(0, 4, 1, 1, 'e'); counter(0, 5, 1, 1, 'e'); counter(0, 6, 1, 3, 'e'); counter(0, 9, 1, 1, 'e');
  // extra counter: toaster-ish canisters
  rect(3, 4 * T + 3, 5, 4, STEEL); rect(3, 4 * T + 3, 5, 1, STEEL_L); rect(3, 4 * T + 9, 5, 4, '#9b6a3a'); rect(3, 4 * T + 9, 5, 1, '#c28a52');
  // dishwasher front (stainless) under the coffee maker + coffee maker (black body, glass carafe w/ coffee)
  rect(T - 5, 5 * T, 4, T, STEEL); rect(T - 5, 5 * T + 6, 1, 4, STEEL_D);
  rect(2, 5 * T + 2, 7, 6, '#26262a'); rect(2, 5 * T + 2, 7, 1, '#4a4a50'); rect(3, 5 * T + 9, 5, 5, '#3b2418'); rect(3, 5 * T + 9, 5, 1, '#9fb4bd'); rect(9, 5 * T + 5, 2, 3, '#26262a');
  // sink: stainless double basin, faucet
  rect(2, 6 * T + 3, 9, 42, STEEL_D); rect(3, 6 * T + 4, 7, 19, '#6e757c'); rect(3, 6 * T + 25, 7, 19, '#6e757c');
  rect(3, 6 * T + 4, 7, 1, '#59606a'); rect(3, 6 * T + 25, 7, 1, '#59606a'); rect(6, 6 * T + 22, 2, 2, '#2b2f34');
  rect(1, 6 * T + 23, 2, 3, STEEL_L); rect(1, 6 * T + 21, 1, 7, STEEL); // faucet
  rect(4, 6 * T + 30, 5, 5, '#e8e6e0'); rect(4, 6 * T + 30, 5, 1, '#fff'); // plate in the basin
  rect(3, 6 * T + 9, 3, 3, '#f2c630'); // yellow sponge
  // microwave in the corner: black box with glass window
  rect(1, 9 * T + 2, 12, 11, '#1b1b1e'); rect(2, 9 * T + 3, 7, 9, '#2c3a40'); rect(2, 9 * T + 3, 7, 1, '#4b6068'); rect(10, 9 * T + 4, 2, 7, '#3a3a40'); rect(11, 9 * T + 5, 1, 1, '#7ec6ff');

  // South wall run: counter, counter x1-4, stove x5-7, counter x8, pantry x9-10 (abuts hall opening x11-13).
  counter(1, 9, 4, 1, 'n'); counter(8, 9, 1, 1, 'n');
  rect(1 * T + 8, 9 * T + 8, 5, 5, '#d9d4c8'); rect(1 * T + 8, 9 * T + 8, 5, 1, '#fff'); rect(3 * T + 4, 9 * T + 7, 7, 6, '#7a5a3a'); rect(3 * T + 4, 9 * T + 7, 7, 1, '#a98258'); // mug / bowl
  // stove: stainless top, 5 burners, knob strip along the front
  rect(5 * T, 9 * T, 3 * T, T, STEEL); rect(5 * T, 9 * T, 3 * T, 1, STEEL_L); rect(5 * T, 9 * T + 15, 5 * T, 1, STEEL_D);
  rect(5 * T, 9 * T, 3 * T, 4, STEEL_D);
  for (let i = 0; i < 5; i++) rect(5 * T + 5 + i * 9, 9 * T + 1, 3, 2, '#1c1c20'); // knobs
  const burner = (bx: number, by: number, r: number, flame: boolean) => {
    c.fillStyle = '#1b1b1f'; c.beginPath(); c.arc(bx, by, r, 0, 7); c.fill();
    c.fillStyle = '#3a3a40'; c.beginPath(); c.arc(bx, by, r - 2, 0, 7); c.fill();
    c.fillStyle = flame ? '#4aa8ff' : '#111'; c.beginPath(); c.arc(bx, by, 1.5, 0, 7); c.fill();
  };
  [[5 * T + 8, 9 * T + 10, 4.5, false], [5 * T + 20, 9 * T + 10, 4.5, true], [5 * T + 30, 9 * T + 10, 4.5, false], [5 * T + 40, 9 * T + 10, 4.5, false], [5 * T + 24, 9 * T + 11, 2.5, false]]
    .forEach(([x, y, r, f]) => burner(x as number, y as number, r as number, f as boolean));
  rect(5 * T + 17, 9 * T + 6, 6, 5, '#b83a2c'); rect(5 * T + 17, 9 * T + 6, 6, 1, '#e86a58'); // red pan on a burner
  rect(5 * T + 5, 9 * T + 6, 5, 5, '#2b2b2f'); rect(5 * T + 5, 9 * T + 6, 5, 1, '#6a6a72'); // kettle
  rect(5 * T + 12, 9 * T + 14, 6, 2, '#e8e2d4'); rect(5 * T + 12, 9 * T + 14, 1, 2, '#c85a2a'); rect(5 * T + 15, 9 * T + 14, 1, 2, '#9a9588'); // dish towel
  outline(5, 9, 3, 1);
  // pantry: tall white door in a dark-brown frame
  rect(9 * T, 9 * T, 2 * T, T, TRIM); rect(9 * T + 3, 9 * T + 1, 2 * T - 6, T - 2, '#f1efe8'); rect(9 * T + 3, 9 * T + 1, 2 * T - 6, 1, '#fff');
  rect(9 * T + 5, 9 * T + 3, 9, 4, '#e0ddd3'); rect(9 * T + 18, 9 * T + 3, 9, 4, '#e0ddd3'); rect(9 * T + 5, 9 * T + 9, 9, 4, '#e0ddd3'); rect(9 * T + 18, 9 * T + 9, 9, 4, '#e0ddd3'); // door panels
  rect(9 * T + 15, 9 * T + 7, 2, 2, '#c9a64a'); // knob
  outline(9, 9, 2, 1);

  // Wall row below the south run (y10): stone-mosaic backsplash, gray upper cabinets, stainless hood + pot filler.
  const wy = 10 * T;
  for (let x = 0; x < 11 * T; x += 4) for (let y = 0; y < T; y += 4) {
    const v = rnd(); rect(x, wy + y, 4, 4, v < 0.33 ? '#a38058' : v < 0.66 ? '#8d6e4a' : '#b49468'); rect(x, wy + y, 4, 1, '#6e5238'); rect(x, wy + y, 1, 4, '#6e5238');
  }
  const upper = (x0: number, n: number, glass: boolean) => {
    for (let i = 0; i < n; i++) {
      const px = (x0 + i) * T;
      rect(px, wy, T, 11, CAB); rect(px, wy, T, 1, CAB_L); rect(px, wy + 10, T, 1, CAB_D); rect(px, wy, 1, 11, CAB_D);
      if (glass && i === 0) { rect(px + 3, wy + 2, 10, 7, '#9fb3b8'); rect(px + 3, wy + 5, 10, 1, '#e8e4da'); rect(px + 3, wy + 8, 10, 1, '#e8e4da'); }
      else rect(px + 7, wy + 7, 1, 3, PULL);
    }
  };
  upper(0, 2, true); upper(2, 3, false); upper(8, 3, false);
  rect(5 * T, wy, 3 * T, 7, STEEL); rect(5 * T, wy, 3 * T, 1, STEEL_L); rect(5 * T, wy + 6, 5 * T, 1, STEEL_D); rect(5 * T + 4, wy + 3, 40, 1, STEEL_D); // hood
  rect(5 * T + 22, wy + 8, 3, 4, STEEL_L); rect(5 * T + 18, wy + 11, 11, 2, STEEL_L); rect(5 * T + 17, wy + 12, 2, 3, STEEL); rect(5 * T + 28, wy + 12, 2, 3, STEEL); // pot filler
  rect(0, wy + 14, 19 * T, 2, '#15110e'); // black band along the bottom edge of the screen
  rect(11 * T, wy, 5 * T, T, TRIM);

  // Fridge (x13-14, y0-1): polished chrome double door, doors open south (front face along the bottom).
  const fx = 13 * T, fw = 2 * T;
  for (let x = 0; x < fw; x++) { // horizontal chrome gradient with bright reflection streaks
    const t = x / (fw - 1), v = 150 + 90 * Math.abs(Math.sin(t * Math.PI * 2.3 + 0.6));
    c.fillStyle = `rgb(${v | 0},${(v + 6) | 0},${Math.min(255, v + 14) | 0})`; c.fillRect(fx + x, 0, 1, 2 * T);
  }
  rect(fx, 0, fw, 2, '#f6fafd'); rect(fx, 2, fw, 1, '#9aa4ae'); rect(fx + 3, 5, 26, 2, '#7c8690'); rect(fx + 3, 5, 26, 1, '#eef3f7'); // top vent
  rect(fx + 5, 9, 2, 10, 'rgba(255,255,255,0.55)'); rect(fx + 21, 10, 3, 8, 'rgba(255,255,255,0.4)'); // mirror glints
  rect(fx, 2 * T - 9, fw, 9, '#8d98a3'); rect(fx, 2 * T - 9, fw, 1, '#f2f6fa'); rect(fx, 2 * T - 8, fw, 1, '#c9d2da'); // front face
  rect(fx + T - 1, 2 * T - 9, 2, 9, '#4a535c'); rect(fx + T - 5, 2 * T - 7, 2, 5, '#e9eef2'); rect(fx + T + 3, 2 * T - 7, 2, 5, '#e9eef2'); // split + handles
  outline(13, 0, 2, 2);

  // Island (x8-11, y0-1): granite top, gray cabinet face on the south edge, fruit bowl on top.
  rect(8 * T, 0, 4 * T, 2 * T, GRAN); speckle(8 * T, 0, 4 * T, 2 * T);
  rect(8 * T, 2 * T - 6, 4 * T, 6, CAB); rect(8 * T, 2 * T - 6, 4 * T, 1, GRAN_D); rect(8 * T, 2 * T - 5, 4 * T, 1, CAB_L);
  for (let i = 0; i < 4; i++) { rect(8 * T + i * T + 6, 2 * T - 3, 4, 1, PULL); rect(8 * T + i * T, 2 * T - 5, 1, 5, CAB_D); }
  rect(8 * T, 2 * T - 7, 4 * T, 1, '#d6bc8c'); // front edge highlight
  { // fruit bowl on the island (center x=10 tiles, y~17)
    const bx = 10 * T, by = 17;
    const dot = (x: number, y: number, r: number, col: string, hi: string) => {
      c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      c.fillStyle = hi; c.beginPath(); c.arc(x - r * 0.35, y - r * 0.35, r * 0.35, 0, 7); c.fill();
    };
    c.fillStyle = 'rgba(40,25,10,0.35)'; c.beginPath(); c.ellipse(bx, by + 6, 10, 3, 0, 0, 7); c.fill(); // shadow
    // banana draped behind
    c.strokeStyle = '#3a2a08'; c.lineWidth = 4; c.beginPath(); c.arc(bx + 2, by - 1, 6, 3.6, 5.6); c.stroke();
    c.strokeStyle = '#f2cf3a'; c.lineWidth = 2.5; c.beginPath(); c.arc(bx + 2, by - 1, 6, 3.6, 5.6); c.stroke();
    dot(bx - 5, by - 1, 3.6, '#c2271d', '#f0786a');   // apple
    dot(bx + 5, by - 1, 3.6, '#e8851a', '#f7b95a');   // orange
    dot(bx, by - 3, 3.4, '#6fa832', '#b4de6e');       // green apple
    rect(bx, by - 7, 1, 2, '#4a2e12');                // stem
    // bowl: dark rim, cream/blue ceramic
    c.fillStyle = '#1e2c4a'; c.beginPath(); c.ellipse(bx, by + 1.5, 9.5, 2, 0, 0, 7); c.fill();
    c.fillStyle = '#2f4a80'; c.beginPath(); c.moveTo(bx - 9, by + 1.5); c.quadraticCurveTo(bx, by + 12, bx + 9, by + 1.5); c.closePath(); c.fill();
    c.fillStyle = '#e9e2cf'; rect(bx - 6, by + 4, 12, 1, '#e9e2cf'); rect(bx - 4, by + 6, 8, 1, '#7d95c4');
  }
  outline(8, 0, 4, 2);
  rect(8 * T, 0, 4 * T, 1, GRAN); speckle(8 * T, 0, 4 * T, 1); // open seam: the island continues north into the dining room (art/dining.ts)
  rect(8 * T, 0, 1, 1, 'rgba(30,20,10,0.55)'); rect(12 * T - 1, 0, 1, 1, 'rgba(30,20,10,0.55)');

  // Granite pedestal counter under the Erté statue (x12, y0-1), 1x2.
  rect(12 * T, 0, T, 2 * T, GRAN); speckle(12 * T, 0, T, 2 * T); rect(12 * T, 2 * T - 6, T, 6, CAB); rect(12 * T, 2 * T - 6, T, 1, GRAN_D); outline(12, 0, 1, 2);

  tex.refresh();
  scene.add.image(ox * T, oy * T, 'kitchen-art').setOrigin(0).setDepth(5);
}
