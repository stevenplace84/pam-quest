"""Draws Joe (Pam's husband): brown pork-pie hat, gray hair, blazer over gray-blue tee, jeans.
Writes src/art/joe.ts (16x17 frames, 4-frame walk in down/up/side + 2 idle frames) and an
optional preview sheet PNG (argv[1]). Side frames face right; flip for left."""
import sys, json
from PIL import Image

PAL = {
    'o': '#1b1714',  # outline
    'B': '#8c6c47', 'b': '#6b4f31', 'd': '#2b221b',  # hat straw, brim shade, band
    'S': '#e9bb9a', 's': '#c68f72',                  # skin, shadow
    'H': '#b99a70', 'h': '#8f7552',                  # sandy light-brown hair, shade
    'E': '#23232b', 'T': '#f7f1e6', 'M': '#a8523f',  # eye, teeth, mouth
    'J': '#6e5c4e', 'j': '#4d4037', 'l': '#8a7562',  # blazer, shade, lapel
    't': '#70838f', 'u': '#56686f', 'g': '#dcd0b0',  # tee, shade, graphic
    'N': '#44649a', 'n': '#2f4770',                  # jeans, shade
    'F': '#ebe7dc', 'f': '#8d8a82',                  # sneakers, sole
}
W, H = 16, 17

HEAD_DOWN = [
 '.....oooooo.....',
 '....oBBBBBBo....',
 '....oBBBBBBo....',
 '...oddddddddo...',
 '.oobbbbbbbbbboo.',
 '..oHSSSSSSSSHo..',
 '..oHSESSSSESHo..',
 '..ohSSSSSSSShSo.'[:16],
 '...oSSsTTsSSo...',
]
HEAD_DOWN[7] = '..ohSSSsSSSShSo.'[:16]
HEAD_DOWN[7] = '..ohSSSSSSSShSo'  # fixed below
HEAD_DOWN[7] = '..ohSSSSSSSSho..'
HEAD_UP = [
 '.....oooooo.....',
 '....oBBBBBBo....',
 '....oBBBBBBo....',
 '...oddddddddo...',
 '.oobbbbbbbbbboo.',
 '..oHHHHHHHHHHo..',
 '..oHHhHHHHhHHo..',
 '..ohHHHHHHHHho..',
 '...oSssssssSo...',
]
HEAD_SIDE = [
 '.....oooooo.....',
 '....oBBBBBBo....',
 '....oBBBBBBo....',
 '....oddddddddo..',
 '...obbbbbbbbbboo',
 '...oHHSSSSSo....',
 '...oHHSSSESo....',
 '...ohHSSSSSSo...',
 '....oHSSTMSo....',
]
BODY_DOWN = [
 '...oJlttttlJo...',
 '...oJlttttlJo...',
 '...oJjlttljJo...',
 '...ojJJjjJJjo...',
]
BODY_UP = [
 '...oJJJJJJJJo...',
 '...oJJJJJJJJo...',
 '...oJJJjjJJJo...',
 '...ojJJJJJJjo...',
]
BODY_SIDE = [
 '....oJJttJJo....',
 '....oJJttJJo....',
 '....oJjttjJo....',
 '....ojJJJJjo....',
]
def legs_front(a, b):  # a,b = leg length 3 or 2 for (left,right)
    rows = []
    for r in range(4):
        L = ['...o', 'NNN', 'o', 'o', 'NNN', 'o']  # placeholder
    return rows
LEGS_FRONT = {
 'stand': ['...oNNNNNNNNo...', '...oNNNooNNNo...', '...oNNNooNNNo...', '..oFFFFooFFFFo..'],
 'L': ['...oNNNNNNNNo...', '...oNNNooNNNo...', '...oFFFooNNNo...', '....ooo.oFFFFo..'],
 'R': ['...oNNNNNNNNo...', '...oNNNooNNNo...', '...oNNNooFFFo...', '..oFFFFo.ooo....'],
}
LEGS_SIDE = {
 'stand': ['....oNNNNNNo....', '....oNNnnNNo....', '....oNNooNNo....', '...oFFFooFFFo...'],
 'A': ['...oNNNNNNNNo...', '..oNNNo..oNNNo..', '..oNNo....oNNo..', '.oFFFo.....oFFFo'],
 'B': ['...oNNNNNNNNo...', '..oNNnoooNNNo...', '..oNNo...oNNo...', '.oFFFo...oFFFFo.'],
 'P': ['....oNNNNNNo....', '....oNNNNNNo....', '.....oNNNNo.....', '.....oFFFFFo....'],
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
            pts += [(x, 9 + r, 'J'), (ox, 9 + r, 'o')]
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
    pts = [(7, 9, 'J'), (8, 9, 'J')]
    hx = 7 + dx
    pts += [(7 + dx // 2, 10, 'j'), (8 + dx // 2, 10, 'J'), (hx + 1, 11, 'J'), (hx + 1, 12, 'S'), (hx, 12, 'o'), (hx + 2, 12, 'o')]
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
# idle-1: right hand tips the hat
c = mk('down', 'stand', (0, 0)); g = [list(r) for r in c]
for y in range(9, 14):
    for x in (12, 13): g[y][x] = '.' if y > 10 else g[y][x]
px(g, [(12, 9, 'J'), (13, 8, 'o'), (12, 8, 'J'), (13, 7, 'o'), (12, 7, 'J'), (12, 6, 'S'), (13, 6, 'o'), (12, 5, 'o'), (13, 5, 'o')])
F['idle-1'] = [''.join(r) for r in g]

for k, v in F.items():
    assert len(v) == H and all(len(r) == W for r in v), (k, [len(r) for r in v])
ts = "// GENERATED by tools/gen_joe.py (edit the script). Joe: pork-pie hat, blazer, tee, jeans.\n// 16x17 frames; 'side' faces right (flip for left). Keys: joe-{down,up,side}-0..3, joe-idle-0..1.\nimport Phaser from 'phaser';\n\n"
ts += f"export const JOE_PALETTE: Record<string, string> = {json.dumps(PAL, indent=2)};\n\n"
ts += f"export const JOE_FRAMES: Record<string, string[]> = {json.dumps(F, indent=2)};\n\n"
ts += """/** Registers one texture per frame, keyed `joe-<name>` (e.g. 'joe-down-0', 'joe-idle-1'). */
export function makeJoeTextures(scene: Phaser.Scene) {
  for (const [name, art] of Object.entries(JOE_FRAMES)) {
    const key = `joe-${name}`;
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, art[0].length, art.length)!;
    const ctx = tex.getContext();
    art.forEach((row, y) => [...row].forEach((ch, x) => {
      const col = JOE_PALETTE[ch];
      if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }
    }));
    tex.refresh();
  }
}
"""
open('src/art/joe.ts', 'w').write(ts)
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
