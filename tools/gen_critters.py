"""Draws the backyard enemies (base poses here; walk/attack frames in critter_anims.py) (raccoon, corn snake) as char grids.
Writes src/art/critters.ts and a preview PNG (argv[1], optional)."""
import sys, json
from PIL import Image

PAL = {
    # shared
    'O': '#1f1915',  # outline
    'W': '#f4efe6',  # white fur / eye glint
    'w': '#cfc6b8',  # white shadow
    'K': '#141110',  # black
    # raccoon
    'G': '#b9b2a8',  # fur light
    'g': '#8c857c',  # fur mid
    's': '#5f5850',  # fur shadow
    'M': '#2a2522',  # mask
    'm': '#463e38',  # mask sheen
    'p': '#d99a9a',  # inner ear / paws pink
    'n': '#0c0a09',  # nose
    # corn snake
    'R': '#b2321c',  # blotch
    'r': '#7a1e10',  # blotch dark edge
    'o': '#e8853c',  # orange base
    'Y': '#f6b765',  # orange highlight
    'y': '#f3dca4',  # belly cream
    'b': '#c79f6a',  # belly shadow
    't': '#e0234a',  # tongue
    'E': '#f2d23a',  # eye
    # trash projectiles
    'A': '#d8402c',  # apple skin
    'a': '#f0e0a8',  # apple flesh
    'c': '#6b4a2a',  # core stem/seeds
    'L': '#7fb040',  # leaf
    # puff
    'P': '#f4f4f4',
    'q': '#b8c0c8',
}

R = {}
# ---------------- Raccoon ----------------
R['raccoon-down-0'] = [
    '................',
    '..OO........OO..',
    '.OpgO......OgpO.',
    '.OggOOOOOOOOggO.',
    '.OgGGGGGGGGGGgO.',
    'OgWWWWGGGGWWWWgO',
    'OMMMMMWGGWMMMMMO',
    'OMWnMmWWWWmMnWMO',
    '.OMMMWWwwWWMMMO.',
    '..OOwWWnnWWwOO..',
    '..OsgOwWWwOgsO..',
    '.OsgggGwwGgggsO.',
    '.OsggGGWWGGggsO.',
    '.OssgggwwgggssO.',
    '..OMMO.OO.OMMO..',
    '...OO......OO...',
]
R['raccoon-up-0'] = [
    '................',
    '..OO........OO..',
    '.OsgO......OgsO.',
    '.OggOOOOOOOOggO.',
    '.OgGGGGGGGGGGgO.',
    'OgGGGGGGGGGGGGgO',
    'OgGGgGGGGGGgGGgO',
    'OsgGGGGGGGGGGgsO',
    '.OsggggggggggsO.',
    '..OOssssssssOO..',
    '..OsggggggggsO..',
    '.OsgggOMMOgggsO.',
    '.OsggOWWWWOggsO.',
    '.OssgOMMMMOgssO.',
    '..OMMOWWWWOMMO..',
    '...OO.OMMO.OO...',
]
R['raccoon-side-0'] = [
    '................',
    '................',
    '..........OO.OO.',
    'OO.......OpgOgpO',
    'OMMO.....OgGGGGO',
    'OGGMO...OWWWWGGO',
    '.OMMMO..OMWnMMWO',
    '.OGGGMO.OMMMMWWn',
    '..OMMMOOsgMMwWWO',
    '..OOGsggggOwwOO.',
    '...OsgGGGGGgO...',
    '...OsgGGGGGggO..',
    '...OssgggggssO..',
    '...OMMOsssOMMO..',
    '....OO.OMMO.OO..',
    '........OO......',
]
# ---------------- Animation helpers ----------------
def grid(art): return [list(r) for r in art]
def rows_of(g): return [''.join(r) for r in g]

def overlay(art, x0, y0, patch):
    """Paste patch rows onto art at (x0, y0); '.' in the patch is transparent."""
    g = grid(art)
    for y, row in enumerate(patch):
        for x, c in enumerate(row):
            if c != '.' and 0 <= y0 + y < len(g) and 0 <= x0 + x < len(g[0]):
                g[y0 + y][x0 + x] = c
    return rows_of(g)

def set_rows(art, y0, new_rows):
    out = list(art)
    for i, r in enumerate(new_rows): out[y0 + i] = r
    return out

def shift_down(art, n=1):
    w = len(art[0])
    return ['.' * w] * n + list(art[:-n])

def shift_region(art, x0, x1, y0, y1, dy):
    """Move the pixels in columns x0..x1, rows y0..y1 up (dy<0) or down by dy."""
    g = grid(art); src = grid(art)
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): g[y][x] = '.'
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            ny = y + dy
            if 0 <= ny < len(g) and src[y][x] != '.': g[ny][x] = src[y][x]
    return rows_of(g)

# ---------------- Raccoon: 4-frame walk ----------------
RD, RU, RS = R['raccoon-down-0'], R['raccoon-up-0'], R['raccoon-side-0']
# Facing the camera: paws alternate stepping forward, body dips at each stride.
R['raccoon-down-1'] = set_rows(shift_down(RD), 15, ['..OMMO.....OO...'])
R['raccoon-down-2'] = set_rows(RD, 14, ['..OMMO.OO.OMMO..', '...OO......OO...'])
R['raccoon-down-3'] = set_rows(shift_down(RD), 15, ['...OO.....OMMO..'])
# From behind: same stride, the ringed tail swings side to side.
R['raccoon-up-1'] = set_rows(shift_down(RU), 15, ['..OMMOWWWWOsO...'])
R['raccoon-up-2'] = set_rows(RU, 15, ['...OO..OMMOOO...'])
R['raccoon-up-3'] = set_rows(shift_down(RU), 15, ['...OsOWWWWOMMO..'])
# Side: legs scissor, tail bobs.
SIDE_LEGS = [
    ['...OMMOsssOMMO..', '....OMO...OMO...', '....OO....OO....'],
    ['...OsMOsssOsMO..', '..OMO.......OMO.', '..OO.........OO.'],
    ['...OMMOsssOMMO..', '.....OMO.OMO....', '.....OO..OO.....'],
    ['...OMsOsssOMsO..', '...OMO.....OMO..', '...OO......OO...'],
]
for f in range(4):
    a = set_rows(RS, 13, SIDE_LEGS[f])
    if f % 2 == 1: a = shift_region(a, 0, 5, 3, 8, -1)
    R[f'raccoon-side-{f}'] = a

# ---------------- Raccoon: throw (0 = wind up holding an apple core, 1 = release) ----------------
R['raccoon-throw-down-0'] = set_rows(RD, 11, [
    '.OsMMOAAAAOMMsO.',
    '.OsgMMOaaOMMgsO.',
    '.OssgOAAAAOgssO.',
])
R['raccoon-throw-down-1'] = set_rows(RD, 12, [
    '.OsgOMMOOMMOgsO.',
    '.OssgOOwwOOgssO.',
])
R['raccoon-throw-up-0'] = overlay(RU, 12, 5, [
    '.OO.',
    'OAAO',
    'OaAO',
    'OAAO',
    'OMMO',
    '.Og.',
])
R['raccoon-throw-up-1'] = overlay(RU, 12, 1, [
    '.OO.',
    'OMMO',
    'OggO',
    'OggO',
])
R['raccoon-throw-side-0'] = overlay(RS, 4, 0, [
    '..c...',
    '.OAAO.',
    'OAaaAO',
    '.OAAO.',
    '..MM..',
    '..Og..',
    '..Og..',
])
R['raccoon-throw-side-1'] = overlay(RS, 11, 9, [
    'OOOOO',
    'OggMM',
    'OOOOO',
])

# ---------------- Corn snake: drawn along a curve so the slither is smooth ----------------
import math

def _seg(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay; L = dx * dx + dy * dy
    u = 0 if L == 0 else max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / L))
    return math.hypot(px - (ax + u * dx), py - (ay + u * dy)), u, ax + u * dx, ay + u * dy

def snake_body(path, radii, view):
    """Rasterize a tube along path (tail first) with corn-snake blotches, belly and highlight, outlined."""
    cum = [0]
    for i in range(1, len(path)):
        cum.append(cum[-1] + math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]))
    g = [['.'] * 16 for _ in range(16)]
    for y in range(16):
        for x in range(16):
            px, py = x + 0.5, y + 0.5
            best = None
            for i in range(len(path) - 1):
                d, u, cx, cy = _seg(px, py, *path[i], *path[i + 1])
                r = radii[i] + (radii[i + 1] - radii[i]) * u
                if best is None or d - r < best[0]: best = (d - r, i, u, cx, cy, r)
            s, i, u, cx, cy, r = best
            if s > 0: continue
            t = cum[i] + u * (cum[i + 1] - cum[i])
            m = (cum[-1] - t) % 5.5  # blotches measured from the neck so they stay put on the body
            c = 'R' if 1 <= m < 3.2 else ('r' if (0.5 <= m < 1 or 3.2 <= m < 3.7) else 'o')
            if view == 'side':
                if py - cy > r * 0.4: c = 'y' if py - cy < r * 0.95 else 'b'
                elif py - cy < -r * 0.5 and c == 'o': c = 'Y'
            elif px - cx < -r * 0.35 and c == 'o': c = 'Y'
            g[y][x] = c
    out = [row[:] for row in g]
    for y in range(16):
        for x in range(16):
            if g[y][x] == '.' and any(0 <= x + a < 16 and 0 <= y + b < 16 and g[y + b][x + a] != '.'
                                     for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                out[y][x] = 'O'
    return [''.join(r) for r in out]

def stamp(art, x0, y0, patch):
    """Like overlay, but the patch's outline never covers body color (heads sit on necks cleanly)."""
    g = grid(art)
    for y, row in enumerate(patch):
        for x, c in enumerate(row):
            if c == '.' or not (0 <= y0 + y < 16 and 0 <= x0 + x < 16): continue
            if c == 'O' and g[y0 + y][x0 + x] not in '.O': continue
            g[y0 + y][x0 + x] = c
    return rows_of(g)

HEAD = {
    'side': ['.OOOO..', 'OYYooO.', 'OoEKooO', 'OyyyyyO', '.OOOOO.'],
    'side-open': ['.OOOOO.', 'OYYoEKO', 'OooooOO', 'OoKKKtt', 'OyyyyOO', '.OOOO..'],
    'down': ['.OOOOO.', 'OYYoYYO', 'OEKoKEO', 'OooyooO', '.OyyyO.', '..OOO..'],
    'down-open': ['.OOOOO.', 'OYYoYYO', 'OEKoKEO', 'OOKKKOO', '.OKtKO.', '..OtO..'],
    'up': ['..OOO..', '.OYoRO.', 'OYoRRoO', 'OoRRRoO', '.OoooO.', '..OOO..'],
}

def side_snake(phase, amp=1.5, x_start=0.8, step=0.78, n=14, head_rise=5.0, head_x=None, open_mouth=False, ground=13.0):
    pts, rad = [], []
    for k in range(n):
        x = x_start + k * step
        # the wave travels toward the head; it fades out right at the neck so the head stays steady
        fade = min(1, (n - 1 - k) / 3)
        pts.append((x, ground + amp * fade * math.sin(k * 0.7 - phase))); rad.append(0.55 + 0.6 * min(1, k / 5))
    nx, ny = pts[-1]
    if head_rise > 0:
        pts += [(nx + 0.8, ny - head_rise / 2), (nx + 1.0, ny - head_rise)]; rad += [1.1, 1.1]
    a = snake_body(pts, rad, 'side')
    hx = min(9, int(nx + 0.5)) if head_x is None else head_x
    hy = int(ny - head_rise - 3.5)
    if open_mouth: return stamp(a, hx, hy, HEAD['side-open'])
    return stamp(a, hx, hy, HEAD['side'])

def vert_snake(phase, facing, amp=2.2, length=8.5, open_mouth=False, n=12):
    # Built facing down (tail at the top); flipped vertically for 'up' before the head goes on.
    pts, rad = [], []
    top = 10.5 - length
    for k in range(n):
        y = top + 0.6 + k * (length / (n - 1))
        fade = min(1, (n - 1 - k) / 3)
        pts.append((8 + amp * fade * math.sin(k * 0.9 - phase), y)); rad.append(0.6 + 0.75 * min(1, k / 5))
    if facing == 'up':
        pts = [(x, 16 - y) for x, y in pts]
        a = snake_body(pts, rad, 'vert')
        return stamp(a, 4, 1, HEAD['up'])
    a = snake_body(pts, rad, 'vert')
    return stamp(a, 4, 9, HEAD['down-open' if open_mouth else 'down'])

for f in range(4):
    ph = f * math.pi / 2
    R[f'snake-side-{f}'] = side_snake(ph)
    R[f'snake-down-{f}'] = vert_snake(ph, 'down')
    R[f'snake-up-{f}'] = vert_snake(ph, 'up')
# Strike: coil back tight (0), then the lunge, flat and fast with jaws open (1, 2).
R['snake-coil-side'] = side_snake(0.0, amp=2.4, x_start=0.5, step=0.62, head_rise=6.0)
R['snake-coil-down'] = vert_snake(0.0, 'down', amp=3.0, length=6.5)
R['snake-coil-up'] = vert_snake(0.0, 'up', amp=3.0, length=6.5)
for f in range(2):
    ph = f * math.pi
    R[f'snake-lunge-side-{f}'] = side_snake(ph, amp=0.6, x_start=0.3, step=0.72, head_rise=1.5, open_mouth=True, ground=12.0)
    R[f'snake-lunge-down-{f}'] = vert_snake(ph, 'down', amp=0.8, length=9.5, open_mouth=True)
    R[f'snake-lunge-up-{f}'] = vert_snake(ph, 'up', amp=0.8, length=9.5)

# ---------------- Defeat burst (Zelda-style sparkle, 3 frames) ----------------
R['poof-0'] = ['................'] * 5 + [
    '.......P........',
    '......PqP.......',
    '.....PqWqP......',
    '......PqP.......',
    '.......P........',
] + ['................'] * 6
R['poof-1'] = [
    '................',
    '..P....P....P...',
    '...P...P...P....',
    '....P..q..P.....',
    '.....q.P.q......',
    '................',
    '.PPq..PWP..qPP..',
    '......WWW.......',
    '.PPq..PWP..qPP..',
    '................',
    '.....q.P.q......',
    '....P..q..P.....',
    '...P...P...P....',
    '..P....P....P...',
    '................',
    '................',
]
R['poof-2'] = [
    'P..............P',
    '.q............q.',
    '.......P........',
    '................',
    '................',
    '................',
    '................',
    'P.q..........q.P',
    '................',
    '................',
    '................',
    '................',
    '.......P........',
    '.q............q.',
    'P..............P',
    '................',
]

# ---------------- Projectile: apple core thrown by the raccoon (8x8) ----------------
R['apple-core'] = [
    '...cL...',
    '..OAAO..',
    '.OAaaAO.',
    '..OacO..',
    '..OaaO..',
    '.OAacAO.',
    '..OAAO..',
    '...OO...',
]
# ---------------- Puff of smoke when enemies appear / die (16x16) ----------------
R['puff-0'] = [
    '................',
    '................',
    '................',
    '.....PP..PP.....',
    '....PPPPPPPP....',
    '...PPqPPPPqPP...',
    '...PPPPqqPPPP...',
    '....PPqPPqPP....',
    '....PPqPPqPP....',
    '...PPPPqqPPPP...',
    '...PPqPPPPqPP...',
    '....PPPPPPPP....',
    '.....PP..PP.....',
    '................',
    '................',
    '................',
]
R['puff-1'] = [
    '.PP..........PP.',
    'PPqP...PP...PqPP',
    '.PPP..PqqP..PPP.',
    '......PPPP......',
    '................',
    '..PP........PP..',
    '.PqPP......PPqP.',
    '.PPP........PPP.',
    '................',
    '......PPPP......',
    '.PPP..PqqP..PPP.',
    'PPqP...PP...PqPP',
    '.PP..........PP.',
    '................',
    '................',
    '................',
]

for k, a in R.items():
    want = len(a[0])
    for i, row in enumerate(a):
        assert len(row) == want, (k, i, len(row), row)
        for c in row:
            assert c == '.' or c in PAL, (k, i, c)

out = ['// Generated by tools/gen_critters.py. Edit the script, not this file.',
       '// Backyard enemies: a raccoon and a corn snake, plus the raccoon\'s thrown apple core',
       '// and the smoke puff enemies appear and vanish in.', '',
       'export const CRITTER_PALETTE: Record<string, string> = ' + json.dumps(PAL, indent=2) + ';', '',
       'export const CRITTER_ART: Record<string, string[]> = ' + json.dumps(R, indent=2) + ';', '']
open('src/art/critters.ts', 'w').write('\n'.join(out))

if len(sys.argv) > 1:
    # Preview sheet: one row per animation group, 8x scale.
    S = 6
    groups = [
        [k for d in ('down', 'up', 'side') for k in R if k.startswith(f'raccoon-{d}-')],
        [k for k in R if k.startswith('raccoon-throw')],
        [k for d in ('down', 'up', 'side') for k in R if k.startswith(f'snake-{d}-')],
        [k for k in R if k.startswith('snake-coil') or k.startswith('snake-lunge')],
        [k for k in R if not k.startswith(('raccoon', 'snake'))],
    ]
    cols = max(len(g) for g in groups)
    im = Image.new('RGB', (18 * cols * S, 18 * len(groups) * S), '#7fa040')
    for gy, keys in enumerate(groups):
        for gx, k in enumerate(keys):
            for y, row in enumerate(R[k]):
                for x, c in enumerate(row):
                    if c != '.':
                        col = tuple(int(PAL[c][j:j+2], 16) for j in (1, 3, 5))
                        x0, y0 = (gx * 18 + 1 + x) * S, (gy * 18 + 1 + y) * S
                        im.paste(col, (x0, y0, x0 + S, y0 + S))
    im.save(sys.argv[1])
