"""Draws Daniel (Brittany's husband): shoulder-length brown hair, full beard, sunglasses, light-blue short-sleeve button shirt,
pink shorts, barefoot, orange Auburn wristband. Writes src/art/daniel.ts (16x17 frames: walk 4 x down/up/side, idle 2, cheer 3, eat 2).
Optional preview sheet PNG (argv[1]). Side faces right."""
import sys, json
from PIL import Image
PAL = {
    'o': '#1b1714', 'H': '#6b4a2e', 'h': '#4a3320', 'Q': '#8a6440',
    'S': '#e2ad88', 's': '#c0865f', 'B': '#5c3d25', 'M': '#a8534c', 'G': '#202428',
    'K': '#9dbbe0', 'k': '#7a9bc6', 'w': '#c9dcf0',
    'P': '#e89aa0', 'p': '#c4767f', 'A': '#e8761c', 'C': '#c98a4b', 'c': '#6b3f22',
}
W, H = 16, 17
def P(rows): return [r.ljust(16, '.') for r in rows]
HEAD_DOWN = P(['.....oooooo.....','....oHHHHHHo....','...oHHQHHHHHo...','..oHHHSSSSHHHo..','..oHHSSSSSSHHo..','..oHHGGGGGGHHo..','..oHHBSSSSBHHo..','..oHHBBMMBBHHo..','..oHHoBBBBoHHo..'])
HEAD_UP = P(['.....oooooo.....','....oHHHHHHo....','...oHHHHHHQHo...','..oHHHHHHHHHHo..','..oHHHHhHHHHHo..','..oHHHHHHhHHHo..','..oHhHHHHHHhHo..','..oHHHHHHHHHHo..','..oHHHhHHHHHHo..'])
HEAD_SIDE = P(['.....oooooo.....','....oHHHHHHo....','...oHHHHHHHHo...','...oHHHHHSSo....','..oHHHHQSSSSo...','..oHHHHHSGGGo...','..oHHHHHSBBBBo..','..oHHHHHBBBBo...','..oHHHHHHBBo....'])
BODY_DOWN = P(['....HKKKKKKH....','....HKKkKKKH....','....oKKkKKKo....','....okkkkkko....'])
BODY_UP = P(['....HHHHHHHH....','....HHhHHhHH....','....oKKKKKKo....','....okkkkkko....'])
BODY_SIDE = P(['...oHHKKKKo.....','...oHHKKwKo.....','...oHHKKKko.....','....oHhKKkko....'])
def legs(d):
    out = {}
    for k, rows in d.items():
        out[k] = [r.replace('N', 'P' if i < 2 else 'S').replace('n', 'p' if i < 2 else 's') for i, r in enumerate(rows)]
    return out
LEGS_FRONT = legs({
 'stand': ['...oNNNNNNNNo...', '...oNNnooNnNo...', '...oSSSooSSSo...', '..oSSSSooSSSSo..'],
 'L': ['...oNNNNNNNNo...', '...oNNNooNNNo...', '...oSSSooNNNo...', '....ooo.oSSSSo..'],
 'R': ['...oNNNNNNNNo...', '...oNNNooNNNo...', '...oNNNooSSSo...', '..oSSSSo.ooo....'],
})
LEGS_SIDE = legs({
 'stand': ['....oNNNNNNo....', '....oNNnnNNo....', '....oSSooSSo....', '...oSSSooSSSo...'],
 'A': ['...oNNNNNNNNo...', '..oNNNo..oNNNo..', '..oSSo....oSSo..', '.oSSSo.....oSSSo'],
 'B': ['...oNNNNNNNNo...', '..oNNnoooNNNo...', '..oSSo...oSSo...', '.oSSSo...oSSSSo.'],
 'P': ['....oNNNNNNo....', '....oNNNNNNo....', '.....oSSSSo.....', '.....oSSSSSo....'],
})
def blank(): return [['.'] * W for _ in range(H)]
def put(c, rows, x, y):
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.' and 0 <= x + i < W and 0 <= y + j < H: c[y + j][x + i] = ch
def px(c, pts):
    for x, y, ch in pts:
        if 0 <= x < W and 0 <= y < H: c[y][x] = ch
def arm_down(up):  # (left_up, right_up); short sleeve + skin forearm, orange wristband on screen-left arm
    pts = []
    for side, x, ox in ((0, 3, 2), (1, 12, 13)):
        n = 3 if up[side] else 5
        for r in range(n):
            ch = 'K' if r < 2 else 'S'
            pts += [(x, 9 + r, ch), (ox, 9 + r, 'o')]
        if n == 5 and side == 0: pts += [(x, 12, 'A')]
        pts += [(ox, 9 + n, 'o'), (x, 9 + n, 'o')]
    return pts
def mk(view, lg, arms=None, extra=None, mouth_open=False, legs_up=False):
    c = blank()
    if view == 'down':
        put(c, HEAD_DOWN, 0, 0); put(c, BODY_DOWN, 0, 9)
        if mouth_open: px(c, [(7, 7, 'o'), (8, 7, 'o')])
    if view == 'up': put(c, HEAD_UP, 0, 0); put(c, BODY_UP, 0, 9)
    if view == 'side': put(c, HEAD_SIDE, 0, 0); put(c, BODY_SIDE, 0, 9)
    L = LEGS_FRONT if view != 'side' else LEGS_SIDE
    if legs_up: put(c, L[lg][:3], 0, 12)
    else: put(c, L[lg], 0, 13)
    if view in ('down', 'up') and arms is not None: px(c, arm_down(arms))
    if view == 'side' and arms is not None: px(c, arms)
    if extra: px(c, extra)
    return [''.join(r) for r in c]
def arm_side(dx):
    pts = [(7, 9, 'K'), (8, 9, 'K')]
    hx = 7 + dx
    pts += [(7 + dx // 2, 10, 'k'), (8 + dx // 2, 10, 'K'), (hx + 1, 11, 'S'), (hx + 1, 12, 'S'), (hx, 12, 'o'), (hx + 2, 12, 'o')]
    return pts
def cookie(x, y, bite=False):
    rows = ['.oo.', 'oCco', 'oCCo', '.oo.']
    if bite: rows = ['.oo.', 'oCc.', 'oC.o', '.oo.']
    return [(x + i, y + j, ch) for j, r in enumerate(rows) for i, ch in enumerate(r) if ch != '.']

F = {}
for v in ('down', 'up'):
    F[f'{v}-0'] = mk(v, 'L', (0, 1)); F[f'{v}-1'] = mk(v, 'stand', (0, 0))
    F[f'{v}-2'] = mk(v, 'R', (1, 0)); F[f'{v}-3'] = mk(v, 'stand', (0, 0))
F['side-0'] = mk('side', 'A', arm_side(2)); F['side-1'] = mk('side', 'P', arm_side(0))
F['side-2'] = mk('side', 'B', arm_side(-2)); F['side-3'] = mk('side', 'P', arm_side(0))
F['idle-0'] = mk('down', 'stand', (0, 0))
# idle-1: right hand pushes sunglasses up
g = [list(r) for r in mk('down', 'stand', (0, 0))]
for y in range(10, 14):
    for x in (12, 13): g[y][x] = '.'
px(g, [(12, 9, 'K'), (13, 9, 'o'), (12, 8, 'S'), (13, 8, 'o'), (12, 7, 'S'), (13, 7, 'o'), (12, 6, 'S'), (13, 6, 'o'), (11, 6, 'S')])
F['idle-1'] = [''.join(r) for r in g]
# cheer: "War Eagle!" fist pump, orange wristband on the raised fist arm
def arm_up(side):  # side 1 = screen-right arm, 0 = screen-left
    f = (lambda x: x) if side else (lambda x: 15 - x)
    pts = [(f(12), 9, 'K'), (f(13), 9, 'K'), (f(14), 8, 'K'), (f(14), 7, 'K'), (f(14), 6, 'S'), (f(14), 5, 'A'),
           (f(14), 4, 'S'), (f(14), 3, 'S'), (f(15), 3, 'o'), (f(14), 2, 'o'), (f(13), 3, 'o'),
           (f(15), 4, 'o'), (f(15), 5, 'o'), (f(15), 6, 'o'), (f(15), 7, 'o'), (f(15), 8, 'o'), (f(13), 8, 'o'), (f(14), 9, 'o'), (f(13), 10, 'o')]
    return pts
# frame 0: right fist cocked at shoulder, left arm down
c = mk('down', 'stand', (0, 0), mouth_open=True); g = [list(r) for r in c]
for y in range(9, 15):
    for x in (12, 13): g[y][x] = '.'
px(g, [(12, 9, 'K'), (13, 9, 'K'), (14, 9, 'o'), (14, 8, 'K'), (13, 8, 'o'), (14, 7, 'S'), (14, 6, 'S'), (13, 6, 'o'), (14, 5, 'o'), (15, 6, 'o'), (15, 7, 'o'), (15, 8, 'o'), (13, 10, 'K'), (13, 11, 'o'), (12, 10, 'k'), (12, 11, 'o')])
F['cheer-0'] = [''.join(r) for r in g]
F['cheer-1'] = mk('down', 'L', (0, 0), mouth_open=True, extra=None)
g = [list(r) for r in F['cheer-1']]
for y in range(9, 15):
    for x in (12, 13): g[y][x] = '.'
px(g, arm_up(1)); F['cheer-1'] = [''.join(r) for r in g]
c = mk('down', 'stand', None, mouth_open=True, legs_up=True); g = [list(r) for r in c]
px(g, arm_up(1) + arm_up(0)); F['cheer-2'] = [''.join(r) for r in g]
# eat: cookie loop
F['eat-0'] = mk('down', 'stand', (0, 0), extra=cookie(11, 10))
c = mk('down', 'stand', (0, 0)); g = [list(r) for r in c]
for y in range(9, 15):
    for x in (12, 13): g[y][x] = '.'
px(g, [(12, 9, 'K'), (13, 9, 'K'), (13, 10, 'S'), (12, 10, 'k'), (12, 11, 'o'), (13, 11, 'o')] + cookie(11, 7, bite=True) + [(7, 7, 'o'), (8, 7, 'o')])
F['eat-1'] = [''.join(r) for r in g]

for k, v in F.items():
    assert len(v) == H and all(len(r) == W for r in v), (k, [len(r) for r in v])
ts = "// GENERATED by tools/gen_daniel.py (edit the script). Daniel (Brittany's husband): shoulder-length brown hair, full beard, sunglasses,\n// light-blue short-sleeve shirt, pink shorts, barefoot, orange Auburn wristband.\n// 16x17 frames; 'side' faces right (flip for left). Keys: daniel-{down,up,side}-0..3, daniel-idle-0..1, daniel-cheer-0..2, daniel-eat-0..1.\nimport Phaser from 'phaser';\n\n"
ts += f"export const DANIEL_PALETTE: Record<string, string> = {json.dumps(PAL, indent=2)};\n\n"
ts += f"export const DANIEL_FRAMES: Record<string, string[]> = {json.dumps(F, indent=2)};\n\n"
ts += """/** Registers one texture per frame, keyed `daniel-<name>`. */
export function makeDanielTextures(scene: Phaser.Scene) {
  for (const [name, art] of Object.entries(DANIEL_FRAMES)) {
    const key = `daniel-${name}`;
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, art[0].length, art.length)!;
    const ctx = tex.getContext();
    art.forEach((row, y) => [...row].forEach((ch, x) => {
      const col = DANIEL_PALETTE[ch];
      if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }
    }));
    tex.refresh();
  }
}
"""
open('src/art/daniel.ts', 'w').write(ts)
if len(sys.argv) > 1:
    order = [[f'down-{i}' for i in range(4)] + ['idle-0', 'idle-1'], [f'up-{i}' for i in range(4)], [f'side-{i}' for i in range(4)], [f'cheer-{i}' for i in range(3)] + [f'eat-{i}' for i in range(2)]]
    S = 10; sheet = Image.new('RGBA', (6 * (W * S + 10) + 10, 4 * (H * S + 10) + 10), (72, 110, 60, 255))
    for r, names in enumerate(order):
        for i, n in enumerate(names):
            for y, row in enumerate(F[n]):
                for x, ch in enumerate(row):
                    if ch in PAL:
                        col = tuple(int(PAL[ch][k:k+2], 16) for k in (1, 3, 5)) + (255,)
                        for dy in range(S):
                            for dx in range(S): sheet.putpixel((10 + i * (W * S + 10) + x * S + dx, 10 + r * (H * S + 10) + y * S + dy), col)
    sheet.save(sys.argv[1])
