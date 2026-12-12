// Pam, the player character. Drawn from character-notes.md: short curly red/auburn hair,
// fair skin, rust/terracotta sleeveless dress with black V-trim, wooden spoon.
//
// Frames are 16x17: a 16x16 body plus one row of headroom on top so she can bob
// up a pixel mid-stride. Player draws the sprite one pixel above its (x, y).
// Each walk direction has 4 frames: contact, passing, other contact, passing.

const PALETTE: Record<string, string> = {
  o: '#2b1712', // outline, eyes
  L: '#ec7a3e', // hair highlight
  H: '#bf4a20', // hair
  h: '#7d2814', // hair shadow
  S: '#f8d3b4', // skin
  s: '#e0a684', // skin shade
  c: '#f19a88', // cheek blush
  m: '#a83c40', // mouth
  R: '#e2763a', // dress highlight
  D: '#c4561f', // rust dress
  d: '#8b3412', // dress shadow
  K: '#17110f', // black trim
  B: '#4a2c1e', // shoes
  // wooden spoon
  w: '#e8b878', // wood highlight
  W: '#b77b40', // wood
  b: '#5e3a1c', // wood outline
};

type Art = string[];
const W = 16, H = 17;

/** Stack parts onto a blank 16x17 frame. '.' in a part is see-through. */
function compose(...parts: [Art, number, number][]): Art {
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  for (const [art, dx, dy] of parts) {
    art.forEach((row, y) => [...row].forEach((ch, x) => {
      const gx = x + dx, gy = y + dy;
      if (ch !== '.' && gx >= 0 && gx < W && gy >= 0 && gy < H) g[gy][gx] = ch;
    }));
  }
  return g.map(r => r.join(''));
}

function mirror(art: Art): Art { return art.map(r => [...r].reverse().join('')); }

// ---------- facing down ----------
const HEAD_DOWN: Art = [
  '.....oooooo.....',
  '...ooLLHHLHoo...',
  '..oLHHLHHHHHHo..',
  '.oHHHhHHHhHHHHo.',
  '.oHHhSSSSSShHHo.',
  '.oHhSoSSSSoShHo.',
  '.ohHScSSSScSHho.',
  '..ohsSSmmSSsho..',
];
const BODY_DOWN: Art = [
  '...oDKSSSSKDo...',
  '...oDDKSSKDDo...',
  '...oRDDKKDDdo...',
  '...oRDDDDDDdo...',
  '..oRDDDDDDDDdo..',
  '..oddDDDDDDddo..',
];
const BODY_UP: Art = [
  '...oDKSSSSKDo...',
  '...oDDKKKKDDo...',
  '...oRDDDDDDdo...',
  '...oRDDDDDDdo...',
  '..oRDDDDDDDDdo..',
  '..oddDDDDDDddo..',
];
// Arms, screen-left side; mirrored for the right. Hand low = swung back, high = forward.
// Each is [art, x]; the right arm is the mirror image on the other side.
type Arm = [Art, number];
const ARM_REST: Arm = [['oS', 'oS', 'oS', 'os'], 2];
const ARM_FWD: Arm = [['oS.', 'oSS', '.oS', '..o'], 2]; // hand swings in over the dress
const ARM_BACK: Arm = [['.oS', '.oS', 'oS.', 'os.', '.o.'], 1]; // hand trails out and down
const LEGS_FRONT: Art[] = [
  // left foot planted, right foot lifted
  ['....oSSo.oBBo...', '....oBBo.ooo....'],
  // passing
  ['....oSSo.oSSo...', '....oBBo.oBBo...'],
  // right foot planted, left foot lifted
  ['....oBBo.oSSo...', '.....ooo.oBBo...'],
];

const HEAD_UP: Art = [
  '.....oooooo.....',
  '...ooLLHLLHoo...',
  '..oLHHLHHHHHHo..',
  '.oHHHLHHHLHHHHo.',
  '.oHHHHHHHHHHHHo.',
  '.oHhHHHhHHHhHHo.',
  '.ohHhHHHHhHHhho.',
  '..ohhSSSSSShho..',
];

// ---------- facing right (mirror for left) ----------
const HEAD_SIDE: Art = [
  '.....oooooo.....',
  '....oLLHHHHo....',
  '...oLHHLHHHHo...',
  '..oHHHHHHHHHHo..',
  '..oHHhHHHHhSSo..',
  '..oHhHHHhSSoSo..',
  '..ohHHhSSSScSSo.',
  '...ohhsSSSmSo...',
];
const BODY_SIDE: Art = [
  '.....oDKSSo.....',
  '....oDDDKSDo....',
  '....oDDDDKDo....',
  '....oRDDDDDo....',
  '...oRDDDDDDdo...',
  '...oddDDDDddo...',
];
// The near arm, drawn over the torso with a dress-shadow edge instead of a black line.
const ARM_SIDE_REST: Art = ['dS', 'dS', 'ds', 'oS', '.o'];
const ARM_SIDE_FWD: Art = ['dS..', '.dSo', '..SSo', '..oo.'];
const ARM_SIDE_BACK: Art = ['...Sd', '..Sd.', 'oSS..', '.oo..'];
const LEGS_SIDE: Art[] = [
  // stride: back foot left, front foot right
  ['....oSSo.osso...', '...oBBo...oBBo..'],
  // passing: legs together
  ['......oSSo......', '......oBBBo.....'],
  // stride with the other leg forward (far leg shaded)
  ['....oSso.oSSo...', '...oBBo...oBBo..'],
];

/** Legs sit at the bottom; when the body bobs up a pixel the legs stretch to fill the gap. */
function legRows(legs: Art, bob: number): [Art, number, number][] {
  return bob ? [[[legs[0], ...legs], 0, 14]] : [[legs, 0, 15]];
}

function walkFront(head: Art, body: Art): Art[] {
  // [contact L, passing, contact R, passing]; arms swing opposite the legs.
  const arms = ([l, lx]: Arm, [r, rx]: Arm): [Art, number, number][] =>
    [[l, lx, 10], [mirror(r), W - rx - r[0].length, 10]];
  const frame = (legs: Art, l: Arm, r: Arm, bob: number) =>
    compose([head, 0, 1 - bob], [body, 0, 9 - bob], ...arms(l, r).map(([a, x, y]) => [a, x, y - bob] as [Art, number, number]), ...legRows(legs, bob));
  return [
    frame(LEGS_FRONT[0], ARM_FWD, ARM_BACK, 0),
    frame(LEGS_FRONT[1], ARM_REST, ARM_REST, 1),
    frame(LEGS_FRONT[2], ARM_BACK, ARM_FWD, 0),
    frame(LEGS_FRONT[1], ARM_REST, ARM_REST, 1),
  ];
}

function walkSide(): Art[] {
  const frame = (legs: Art, arm: Art, ax: number, bob: number) =>
    compose([HEAD_SIDE, 0, 1 - bob], [BODY_SIDE, 0, 9 - bob], [arm, ax, 10 - bob], ...legRows(legs, bob));
  return [
    frame(LEGS_SIDE[0], ARM_SIDE_BACK, 3, 0),
    frame(LEGS_SIDE[1], ARM_SIDE_REST, 7, 1),
    frame(LEGS_SIDE[2], ARM_SIDE_FWD, 8, 0),
    frame(LEGS_SIDE[1], ARM_SIDE_REST, 7, 1),
  ];
}

// ---------- attack poses: the spoon arm reaches toward the swing ----------
const ATTACK_DOWN = compose(
  [HEAD_DOWN, 0, 1], [BODY_DOWN, 0, 9], [ARM_REST[0], 2, 10],
  [['.oo.', 'oSSo', 'oSSo', '.oo.'], 10, 11], // right hand forward, gripping the spoon
  [LEGS_FRONT[1], 0, 15],
);
const ATTACK_UP = compose(
  [HEAD_UP, 0, 1], [BODY_UP, 0, 9], [ARM_REST[0], 2, 10],
  [['.oo.', 'oSSo', 'oSso', 'oSSo', 'oSso', 'oSSo'], 10, 4], // right arm raised past her head
  [LEGS_FRONT[1], 0, 15],
);
const ATTACK_SIDE = compose(
  [HEAD_SIDE, 0, 1], [BODY_SIDE, 0, 9],
  [['....oo', 'SSSSSo', 'sssSSo', 'ooooo.'], 8, 9], // arm thrust out front
  [LEGS_SIDE[0], 0, 15],
);

// ---------- flamethrower poses: feet braced wide, both hands on the wand ----------
// Two frames each: steady, then recoil (head and body rock back a pixel).
const LEGS_BRACED: Art = ['...oSSo..oSSo...', '..oBBBo..oBBBo..'];
const GRIP_FRONT: Art = ['.oooo.', 'oSSSSo', 'osSSso', '.oooo.']; // both hands together, low and centered
function fireDown(recoil: number): Art {
  return compose(
    [HEAD_DOWN, 0, 1 - recoil], [BODY_DOWN, 0, 9 - recoil],
    [ARM_FWD[0], 2, 10 - recoil], [mirror(ARM_FWD[0]), W - 2 - 3, 10 - recoil],
    [GRIP_FRONT, 5, 12 - recoil],
    [LEGS_BRACED, 0, 15],
  );
}
function fireUp(recoil: number): Art {
  const arm: Art = ['..oS', '.oS.', 'oS..']; // elbows out, hands up in front of her
  return compose(
    [HEAD_UP, 0, 1 + recoil], [BODY_UP, 0, 9 + recoil],
    [arm, 2, 9 + recoil], [mirror(arm), W - 2 - 4, 9 + recoil],
    [LEGS_BRACED, 0, 15],
  );
}
function fireSide(recoil: number): Art {
  return compose(
    [HEAD_SIDE, -recoil, 1], [BODY_SIDE, -recoil, 9],
    [['.....oo', 'SSSSSSo', 'sssSSSo', 'oooooo.'], 7 - recoil, 9], // both arms thrust out, hands stacked on the grip
    [['oS', 'oS'], 5 - recoil, 10],                                 // far shoulder
    [LEGS_SIDE[0], 0, 15],
  );
}

export const PAM_FRAMES: Record<string, Art> = {};
walkFront(HEAD_DOWN, BODY_DOWN).forEach((f, i) => { PAM_FRAMES[`down-${i}`] = f; });
walkFront(HEAD_UP, BODY_UP).forEach((f, i) => { PAM_FRAMES[`up-${i}`] = f; });
walkSide().forEach((f, i) => { PAM_FRAMES[`side-${i}`] = f; }); // faces right; flip for left
PAM_FRAMES['attack-down'] = ATTACK_DOWN;
PAM_FRAMES['attack-up'] = ATTACK_UP;
PAM_FRAMES['attack-side'] = ATTACK_SIDE;
for (const r of [0, 1]) {
  PAM_FRAMES[`fire-down-${r}`] = fireDown(r);
  PAM_FRAMES[`fire-up-${r}`] = fireUp(r);
  PAM_FRAMES[`fire-side-${r}`] = fireSide(r);
}
export const WALK_FRAMES = 4;

// Wooden spoon, pointing up (bowl at the top). Kept for scenes that still use it.
export const SPOON_UP = [
  '.bb.',
  'bwwb',
  'bwWb',
  '.bb.',
  '.W..',
  '.W..',
  '.W..',
  '.W..',
  '.W..',
  '.W..',
];

// ---------- the spoon swing ----------
// Pixel art drawn at any angle: a 1px handle and an oval bowl, outlined, so a
// spinning spoon stays crisp instead of being a blurry rotated image.
export const SWING_TEX = 48; // swing textures are 48x48 with the hand at the center
const C = SWING_TEX / 2;

function plot(fill: (u: number, v: number) => string | null, angleDeg: number): Art {
  const a = (angleDeg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
  const g = Array.from({ length: SWING_TEX }, (_, y) => Array.from({ length: SWING_TEX }, (_, x) => {
    const dx = x + 0.5 - C, dy = y + 0.5 - C;
    return fill(dx * ca + dy * sa, -dx * sa + dy * ca) ?? '.'; // u: along the spoon, v: across
  }));
  return g.map(r => r.join(''));
}

/** Outline every see-through pixel that touches a filled one. */
function outline(art: Art, ink: string): Art {
  return art.map((row, y) => [...row].map((ch, x) => {
    if (ch !== '.') return ch;
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
      const c = art[y + dy]?.[x + dx];
      return c !== undefined && c !== '.' && c !== ink;
    });
    return near ? ink : '.';
  }).join(''));
}

/** The spoon held at the center, pointing at angleDeg (0 = right, 90 = down). */
export function spoonArt(angleDeg: number): Art {
  return outline(plot((u, v) => {
    if (u > 1 && u < 8.5 && Math.abs(v) < 0.75) return 'W';
    const bu = (u - 11) / 3.2, bv = v / 2.4;
    if (bu * bu + bv * bv <= 1) return v < -0.3 && u > 10 ? 'w' : 'W';
    return null;
  }, angleDeg), 'b');
}

/** Swoosh trail: the arc the bowl has swept from `from` to `to` degrees. `fade` 0..1 dims it. */
export function swooshPixels(from: number, to: number, fade = 0): { x: number; y: number; color: string }[] {
  const out: { x: number; y: number; color: string }[] = [];
  const lo = Math.min(from, to), hi = Math.max(from, to), span = Math.max(hi - lo, 1);
  for (let y = 0; y < SWING_TEX; y++) for (let x = 0; x < SWING_TEX; x++) {
    const dx = x + 0.5 - C, dy = y + 0.5 - C, r = Math.hypot(dx, dy);
    if (r < 8.5 || r > 15) continue;
    let ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    while (ang < lo) ang += 360;
    if (ang > hi) continue;
    // 0 at the old end of the trail, 1 at the spoon.
    const t = to >= from ? (ang - lo) / span : (hi - ang) / span;
    const edge = r > 13.5 || r < 9.5; // thin outer and inner rims
    const alpha = Math.max(0, (0.25 + 0.75 * t) * (1 - fade) * (edge ? 0.55 : 1));
    if (alpha < 0.08) continue;
    const tint = t > 0.7 && !edge ? '255,255,240' : '255,226,150';
    out.push({ x, y, color: `rgba(${tint},${alpha.toFixed(2)})` });
  }
  return out;
}

export function makePixelTexture(scene: Phaser.Scene, key: string, art: string[]) {
  const h = art.length, w = art[0].length;
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  art.forEach((row, y) => [...row].forEach((c, x) => {
    if (PALETTE[c]) { ctx.fillStyle = PALETTE[c]; ctx.fillRect(x, y, 1, 1); }
  }));
  tex.refresh();
}

/** Rotate pixel art 90 degrees clockwise. */
export function rotateArt(art: string[]): string[] {
  const h = art.length, w = art[0].length;
  return Array.from({ length: w }, (_, x) => Array.from({ length: h }, (_, y) => art[h - 1 - y][x]).join(''));
}

export { PALETTE as PAM_PALETTE };
