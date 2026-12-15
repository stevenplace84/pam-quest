"""Draws Steve (tall dad, from the family photo). Writes src/art/steve.ts (16x17 frames, 4-frame walk in
down/up/side + 2 idle) and optional preview PNG (argv[1]). Side faces right; flip for left."""
import sys, json
from PIL import Image

PAL = {
    'o': '#1b1714',
    'H': '#b08a5a', 'h': '#8a6a42',                  # light-brown hair, shade
    'S': '#e6b896', 's': '#c48f70', 'Y': '#b99070',  # skin, shadow, beard stubble
    'E': '#23232b', 'T': '#f7f1e6',                  # eye, teeth
    'P': '#2f4a7a', 'p': '#6a8cc4', 'j': '#22365a',  # navy patterned shirt, pattern, shade
    'G': '#1c1c1c',                                  # sunglasses at collar
    'C': '#ece4d2', 'c': '#bfb59f',                  # cream pants, shade
}
W, H = 16, 17

HEAD_DOWN = [
 '.....oooooo.....',
 '....oHHHHHHo....',
 '...oHHHHHHHHo...',
 '...oHHhHHhHHo...',
 '...oHSSSSSSHo...',
 '...oSSSSSSSSo...',
 '...oSESSSSESo...',
 '...oSSSsSSSSo...',
 '...oSYYTTYYSo...',
]
HEAD_UP = [
 '.....oooooo.....',
 '....oHHHHHHo....',
 '...oHHHHHHHHo...',
 '...oHHhHHhHHo...',
 '...oHHHHHHHHo...',
 '...ohHHHHHHho...',
 '...ohHhHHhHho...',
 '...oSHHHHHHSo...',
 '....oSssssSo....',
]
HEAD_SIDE = [
 '.....oooooo.....',
 '....oHHHHHHo....',
 '...oHHHHHHHHo...',
 '...oHHhHHHHHo...',
 '...oHHSSSSSo....',
 '...oHHSSSESo....',
 '...ohHSSSSSSo...',
 '...oHhSSSsSSo...',
 '....oSYYTYSo....',
]
BODY_DOWN = [
 '...oPpSSSSpPo...',
 '...oPPpSGpPPo...',
 '...oPpPPPPpPo...',
 '...ojPPpPPPjo...',
]
BODY_UP = [
 '...oPpPPpPPo....'.replace('....','...')[:16],
 '...oPPpPPpPo...',
 '...oPpPPPPpPo...',
 '...ojPPpPPPjo...',
]
BODY_SIDE = [
 '....oPPppPPo....',
 '....oPpPPpPo....',
 '....oPPpPPPo....',
 '....ojPPPPjo....',
]
BODY_UP = ['...oPpPPpPPPo...','...oPPpPPpPPo...','...oPpPPPPpPo...','...ojPPpPPPjo...']
LEGS_FRONT = {
 'stand': ['...oCCCCCCCCo...', '...oCCCooCCCo...', '...oCCCooCCCo...', '..oSSSSooSSSSo..'],
 'L': ['...oCCCCCCCCo...', '...oCCCooCCCo...', '...oSSSooCCCo...', '....ooo.oSSSSo..'],
 'R': ['...oCCCCCCCCo...', '...oCCCooCCCo...', '...oCCCooSSSo...', '..oSSSSo.ooo....'],
}
LEGS_SIDE = {
 'stand': ['....oCCCCCCo....', '....oCCccCCo....', '....oCCooCCo....', '...oSSSooSSSo...'],
 'A': ['...oCCCCCCCCo...', '..oCCCo..oCCCo..', '..oCCo....oCCo..', '.oSSSo.....oSSSo'],
 'B': ['...oCCCCCCCCo...', '..oCCcoooCCCo...', '..oCCo...oCCo...', '.oSSSo...oSSSSo.'],
 'P': ['....oCCCCCCo....', '....oCCCCCCo....', '.....oCCCCo.....', '.....oSSSSSo....'],
}
def blank(): return [['.'] * W for _ in range(H)]
def put(c, rows, x, y):
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.' and 0 <= x + i < W and 0 <= y + j < H: c[y + j][x + i] = ch
def px(c, pts):
    for x, y, ch in pts: c[y][x] = ch
def arm_down(up):  # (left_up, right_up)
    pts = []
    for side, x, ox in ((0, 3, 2), (1, 12, 13)):
        top = up[side]
        n = 3 if top else 5   # raised arm is shorter; lowered arm reaches hip
        for r in range(n):
            pts += [(x, 9 + r, 'P' if r < 2 else 'S'), (ox, 9 + r, 'o')]
        pts += [(x, 9 + n - 1, 'S')]
        pts += [(ox, 9 + n, 'o'), (x, 9 + n, 'o')]
    return pts
def mk(view, legs, arms=None, extra=None):
    c = blank()
    if view == 'down': put(c, HEAD_DOWN, 0, 0); put(c, BODY_DOWN, 0, 9); put(c, LEGS_FRONT[legs], 0, 13)
    if view == 'up': put(c, HEAD_UP, 0, 0); put(c, BODY_UP, 0, 9); put(c, LEGS_FRONT[legs], 0, 13)
    if view == 'side': put(c, HEAD_SIDE, 0, 0); put(c, BODY_SIDE, 0, 9); put(c, LEGS_SIDE[legs], 0, 13)
    if view in ('down', 'up') and arms is not None: px(c, arm_down(arms))
    if view == 'side' and arms is not None: px(c, arms)
    if extra: px(c, extra)
    return [''.join(r) for r in c]
# side arm: swing = hand position dx (-2 back, 0 rest, +2 forward)
def arm_side(dx):
    pts = [(7, 9, 'P'), (8, 9, 'P')]
    hx = 7 + dx
    pts += [(7 + dx // 2, 10, 'j'), (8 + dx // 2, 10, 'P'), (hx + 1, 11, 'S'), (hx + 1, 12, 'S'), (hx, 12, 'o'), (hx + 2, 12, 'o')]
    return pts

F = {}
for v in ('down', 'up'):
    seq = [('L', (1, 0)), ('stand', (0, 0)), ('R', (0, 1)), ('stand', (0, 0))]
    # L = left foot raised/forward: right arm up, left arm down; mirrored on R
    F[f'{v}-0'] = mk(v, 'L', (0, 1)); F[f'{v}-1'] = mk(v, 'stand', (0, 0))
    F[f'{v}-2'] = mk(v, 'R', (1, 0)); F[f'{v}-3'] = mk(v, 'stand', (0, 0))
F['side-0'] = mk('side', 'A', arm_side(2)); F['side-1'] = mk('side', 'P', arm_side(0))
F['side-2'] = mk('side', 'B', arm_side(-2)); F['side-3'] = mk('side', 'P', arm_side(0))
F['idle-0'] = mk('down', 'stand', (0, 0))
# idle-1: blink, right hand raised to collar
c = mk('down', 'stand', (0, 0)); g = [list(r) for r in c]
for x in range(16):
    if g[6][x] == 'E': g[6][x] = 's'
for y in (11, 12):
    for x in (12, 13): g[y][x] = '.'
px(g, [(12, 9, 'P'), (12, 10, 'S'), (13, 10, 'o'), (11, 10, 'o'), (12, 11, 'o'), (13, 9, 'o')])
F['idle-1'] = [''.join(r) for r in g]

for k, v in F.items():
    assert len(v) == H and all(len(r) == W for r in v), (k, [len(r) for r in v])
ts = "// GENERATED by tools/gen_steve.py (edit the script). Steve: light-brown hair, stubble, navy patterned shirt, cream pants, barefoot.\n// 16x17 frames; 'side' faces right (flip for left). Keys: steve-{down,up,side}-0..3, steve-idle-0..1.\nimport Phaser from 'phaser';\n\n"
ts += f"export const STEVE_PALETTE: Record<string, string> = {json.dumps(PAL, indent=2)};\n\n"
ts += f"export const STEVE_FRAMES: Record<string, string[]> = {json.dumps(F, indent=2)};\n\n"
ts += """/** Registers one texture per frame, keyed `joe-<name>` (e.g. 'joe-down-0', 'steve-idle-1'). */
export function makeSteveTextures(scene: Phaser.Scene) {
  for (const [name, art] of Object.entries(STEVE_FRAMES)) {
    const key = `steve-${name}`;
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, art[0].length, art.length)!;
    const ctx = tex.getContext();
    art.forEach((row, y) => [...row].forEach((ch, x) => {
      const col = STEVE_PALETTE[ch];
      if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }
    }));
    tex.refresh();
  }
}
"""
open('src/art/steve.ts', 'w').write(ts)
if len(sys.argv) > 1:
    order = [[f'down-{i}' for i in range(4)] + ['idle-0', 'idle-1'], [f'up-{i}' for i in range(4)], [f'side-{i}' for i in range(4)]]
    S = 10; sheet = Image.new('RGBA', (6 * W * S + 70, 3 * H * S + 40), (72, 110, 60, 255))
    for r, names in enumerate(order):
        for i, n in enumerate(names):
            for y, row in enumerate(F[n]):
                for x, ch in enumerate(row):
                    if ch in PAL:
                        col = tuple(int(PAL[ch][k:k+2], 16) for k in (1, 3, 5)) + (255,)
                        for dy in range(S):
                            for dx in range(S): sheet.putpixel((10 + i * (W * S + 10) + x * S + dx, 10 + r * (H * S + 10) + y * S + dy), col)
    sheet.save(sys.argv[1])
