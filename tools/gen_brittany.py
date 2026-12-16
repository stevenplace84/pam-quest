"""Draws Brittany (Pam's other daughter): dark hair pulled back, white/light-blue striped short-sleeve shirt, light denim skirt with a patch, tan sandals, gold bracelet.
Writes src/art/brittany.ts (16x17 frames: 4-frame walk down/up/side, idle 2, cheer 3, eat 2). Optional preview sheet PNG (argv[1]). Side faces right."""
import sys, json
from PIL import Image
PAL = {
    'o': '#1b1714', 'H': '#3a2a24', 'h': '#55402f', 'g': '#271b17',
    'S': '#e9bd9b', 's': '#c8926f', 'E': '#2a1d17', 'M': '#b0504a',
    'V': '#f1eee6', 'K': '#8fb0d4', 'D': '#aac6e2', 'd': '#7f9fc2', 'p': '#f6f6f2',
    'T': '#b0845a', 'G': '#d9b04a', 'C': '#c98a43', 'c': '#6b3b1e',
}
W, H = 16, 17
def P(rows): return [r.ljust(16, '.') for r in rows]
HEAD_DOWN = P(['.....oooooo.....','....oHHHHHHo....','...oHHhHHHHHo...','..oHHSSSSSSHHo..','..oHSSSSSSSSHo..','..oSSSESSESSSo..','..oSSSSSSSSSSo..','...oSsSMMSsSo...','....oSSSSSSo....'])
HEAD_UP = P(['.....oooooo.....','....oHHHHHHo....','...oHHHHHHhHo...','..oHHHHHHHHHHo..','..oHHHHgHHHHHo..','..oHHHHHHgHHHo..','..oHgHHHHHHgHo..','...oHHHHHHHHo...','....oSSHHSSo....'])
HEAD_SIDE = P(['.....oooooo.....','....oHHHHHHo....','...oHHHHHHHHo...','...oHHHHHSSo....','..oHHHHhSSSSo...','..oHHHHHSSESo...','..oHHHHHSSSSSo..','...oHHHgsSMSo...','....oHHHHsSo....'])
BODY_DOWN = P(['..oVKVKVKVKVVo..','..oVKVKVKVKVVo..','...oKVKVKVKVo...','...oDDDDDDDDo...'])
BODY_UP = P(['..oVKVKVKVKVVo..','..oVKVKVKVKVVo..','...oKVKVKVKVo...','...oDDDDDDDDo...'])
BODY_SIDE = P(['...oKVKVKVKo....','...oKVKVKVKo....','...oVKVKVKVo....','....oDDDDddo....'])
def conv(rows):
    out = []
    for i, r in enumerate(rows):
        r = r.replace('N', 'D').replace('n', 'd')
        if i == len(rows) - 1: r = r.replace('S', 'T')
        out.append(r)
    return out
LEGS_FRONT = {
 'stand': ['...oDDDDDDDDo...', '...oDDdDDdDDo...', '...oSSSooSSSo...', '..oTTTTooTTTTo..'],
 'L': ['...oDDDDDDDDo...', '...oDDdDDdDDo...', '...oSSSooSSSo...', '....ooo.oTTTTo..'],
 'R': ['...oDDDDDDDDo...', '...oDDdDDdDDo...', '...oSSSooSSSo...', '..oTTTTo.ooo....'],
}
LEGS_SIDE = {k: conv(v) for k, v in {
 'stand': ['....oNNNNNNo....', '....oNNnnNNo....', '....oSSooSSo....', '...oSSSooSSSo...'],
 'A': ['...oNNNNNNNNo...', '..oNNNo..oNNNo..', '..oSSo....oSSo..', '.oSSSo.....oSSSo'],
 'B': ['...oNNNNNNNNo...', '..oNNnoooNNNo...', '..oSSo...oSSo...', '.oSSSo...oSSSSo.'],
 'P': ['....oNNNNNNo....', '....oNNNNNNo....', '.....oSSSSo.....', '.....oSSSSSo....'],
}.items()}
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
            pts += [(x, 9 + r, 'V' if r < 2 else 'S'), (ox, 9 + r, 'o')]
        pts += [(x, 9 + n - 1, 'G' if n == 5 else 'S')]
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
    pts = [(7, 9, 'V'), (8, 9, 'V')]
    hx = 7 + dx
    pts += [(7 + dx // 2, 10, 's'), (8 + dx // 2, 10, 'S'), (hx + 1, 11, 'G'), (hx + 1, 12, 'S'), (hx, 12, 'o'), (hx + 2, 12, 'o')]
    return pts


F = {}
PATCH = [(4, 13, 'p'), (5, 13, 'p')]
for v in ('down', 'up'):
    F[f'{v}-0'] = mk(v, 'L', (0, 1)); F[f'{v}-1'] = mk(v, 'stand', (0, 0))
    F[f'{v}-2'] = mk(v, 'R', (1, 0)); F[f'{v}-3'] = mk(v, 'stand', (0, 0))
F['side-0'] = mk('side', 'A', arm_side(2)); F['side-1'] = mk('side', 'P', arm_side(0))
F['side-2'] = mk('side', 'B', arm_side(-2)); F['side-3'] = mk('side', 'P', arm_side(0))
F['idle-0'] = mk('down', 'stand', (0, 0))
F['idle-1'] = [r.replace('E', 's') for r in F['idle-0']]
def mirror(pts): return [(15 - x, y, ch) for x, y, ch in pts]
def cheer(n):
    c = [list(r) for r in mk('down', 'stand')]
    for y in range(9, 14):
        for x in (2, 3, 12, 13): c[y][x] = '.'
    if n == 0:
        L = [(3, 9, 'V'), (2, 8, 'V'), (1, 7, 'S'), (1, 6, 'S'), (0, 5, 'S'), (0, 4, 'S'), (0, 7, 'o'), (0, 6, 'o'), (1, 5, 'o'), (1, 4, 'o'), (0, 3, 'o'), (1, 8, 'o')]
    elif n == 1:
        L = [(3, 9, 'V'), (2, 8, 'V'), (1, 7, 'S'), (1, 6, 'S'), (1, 5, 'S'), (1, 4, 'S'), (1, 3, 'S'), (1, 2, 'S'), (0, 7, 'o'), (0, 6, 'o'), (0, 5, 'o'), (0, 4, 'o'), (0, 3, 'o'), (0, 2, 'o'), (1, 1, 'o'), (2, 2, 'o'), (2, 7, 'o')]
        for x in range(16): c[16][x] = '.'
    else:
        L = [(3, 9, 'V'), (2, 9, 'V'), (1, 9, 'S'), (1, 8, 'S'), (0, 7, 'S'), (0, 6, 'S'), (0, 5, 'o'), (1, 5, 'o'), (0, 8, 'o'), (1, 10, 'o'), (2, 10, 'o'), (0, 9, 'o')]
    px(c, L + mirror(L))
    return [''.join(r) for r in c]
for i in range(3): F[f'cheer-{i}'] = cheer(i)
def eat(n):
    c = [list(r) for r in mk('down', 'stand', (0, 0))]
    for y in range(9, 14):
        for x in (12, 13): c[y][x] = '.' if y > 10 else c[y][x]
    if n == 0:
        px(c, [(12, 9, 'V'), (12, 10, 'S'), (13, 9, 'o'), (13, 10, 'o'), (12, 11, 'o'), (11, 11, 'S'), (10, 9, 'o'), (11, 9, 'o'), (9, 10, 'o'), (9, 11, 'o'), (10, 10, 'c'), (11, 10, 'C'), (10, 11, 'C'), (10, 12, 'o'), (11, 12, 'o'), (12, 12, 'o')])
    else:
        px(c, [(12, 9, 'V'), (12, 10, 'S'), (13, 9, 'o'), (13, 10, 'o'), (12, 11, 'o'), (11, 9, 'S'), (11, 10, 'o'), (10, 6, 'o'), (11, 6, 'o'), (9, 7, 'o'), (9, 8, 'o'), (10, 7, 'C'), (11, 7, 'c'), (10, 8, 'C'), (11, 8, 'C'), (10, 9, 'o'), (12, 7, 'S'), (12, 8, 'S')])
    return [''.join(r) for r in c]
for i in range(2): F[f'eat-{i}'] = eat(i)
for k in list(F):
    if k.startswith('down-'):
        g = [list(r) for r in F[k]]
        for x, y, ch in PATCH:
            if g[y][x] == 'D': g[y][x] = ch
        F[k] = [''.join(r) for r in g]

for k, v in F.items():
    assert len(v) == H and all(len(r) == W for r in v), (k, [len(r) for r in v])
ts = "// GENERATED by tools/gen_brittany.py (edit the script). Brittany: dark hair pulled back, striped shirt, denim skirt, sandals.\n// 16x17 frames; 'side' faces right (flip for left). Keys: brittany-{down,up,side}-0..3, brittany-idle-0..1, brittany-cheer-0..2, brittany-eat-0..1.\nimport Phaser from 'phaser';\n\n"
ts += f"export const BRITTANY_PALETTE: Record<string, string> = {json.dumps(PAL, indent=2)};\n\n"
ts += f"export const BRITTANY_FRAMES: Record<string, string[]> = {json.dumps(F, indent=2)};\n\n"
ts += """/** Registers one texture per frame, keyed `brittany-<name>`. */
export function makeBrittanyTextures(scene: Phaser.Scene) {
  for (const [name, art] of Object.entries(BRITTANY_FRAMES)) {
    const key = `brittany-${name}`;
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, art[0].length, art.length)!;
    const ctx = tex.getContext();
    art.forEach((row, y) => [...row].forEach((ch, x) => {
      const col = BRITTANY_PALETTE[ch];
      if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }
    }));
    tex.refresh();
  }
}
"""
open('src/art/brittany.ts', 'w').write(ts)
if len(sys.argv) > 1:
    order = [[f'down-{i}' for i in range(4)] + ['idle-0', 'idle-1'], [f'up-{i}' for i in range(4)] + ['eat-0','eat-1'], [f'side-{i}' for i in range(4)] + ['cheer-0','cheer-1','cheer-2']]
    S = 10; sheet = Image.new('RGBA', (7 * W * S + 100, 3 * H * S + 40), (72, 110, 60, 255))
    for r, names in enumerate(order):
        for i, n in enumerate(names):
            for y, row in enumerate(F[n]):
                for x, ch in enumerate(row):
                    if ch in PAL:
                        col = tuple(int(PAL[ch][k:k+2], 16) for k in (1, 3, 5)) + (255,)
                        for dy in range(S):
                            for dx in range(S): sheet.putpixel((10 + i * (W * S + 10) + x * S + dx, 10 + r * (H * S + 10) + y * S + dy), col)
    sheet.save(sys.argv[1])
