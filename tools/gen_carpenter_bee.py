"""Draws the carpenter bee sub-boss (32x32 frames) procedurally as char grids.
Writes src/art/carpenterBee.ts and an optional preview PNG (argv[1])."""
import sys, json, math
from PIL import Image

PAL = {
    'O': '#0a0910', 'k': '#15131d', 'b': '#212850', 'B': '#33448c', 'c': '#5b76c8', 'h': '#b4c8ff',
    'a': '#55380a', 'Y': '#bd8814', 'y': '#e6b52a', 'Z': '#ffe068',
    'e': '#6e1010', 'E': '#d23a28', 'W': '#ffffff',
    'w': '#cfe3f2', 'v': '#7f98b8', 'u': '#eef7ff',
    'l': '#2a211c', 'S': '#cfc8b4', 'T': '#f2a41e', 'R': '#ff5a1e',
    'd': '#3a2616', 'D': '#5c3f25', 'f': '#7e5b38', 'F': '#a8845a', 'H': '#110904',
    'p': '#b39a76', 'P': '#dcc8a2', 'X': '#ffffff', 'x': '#ff9a88', 'r': '#a01818',
}
BODY = ['k', 'b', 'B', 'c']        # glossy blue-black ramp
FUZZ = ['a', 'Y', 'y', 'Z']        # yellow fuzz ramp
HEAD = ['O', 'k', 'b', 'B']
DIRT = ['d', 'D', 'f', 'F']
BAYER = [[0, .5], [.75, .25]]
W = 32

def new(w=W, h=W): return [['.'] * w for _ in range(h)]
def put(g, x, y, c):
    if 0 <= y < len(g) and 0 <= x < len(g[0]): g[y][x] = c
def hsh(x, y): return ((x * 73856093) ^ (y * 19349663)) % 7

def ell(g, cx, cy, rx, ry, ramp, fuzz=False, outline='O'):
    for y in range(len(g)):
        for x in range(len(g[0])):
            px, py = x + .5, y + .5
            if outline and ((px-cx)/(rx+1))**2 + ((py-cy)/(ry+1))**2 <= 1: g[y][x] = outline
    for y in range(len(g)):
        for x in range(len(g[0])):
            nx, ny = (x + .5 - cx) / rx, (y + .5 - cy) / ry
            if nx*nx + ny*ny <= 1:
                d = -(nx * .55 + ny * .65)
                t = (d * .5 + .5) * (len(ramp) - 1) + (BAYER[y % 2][x % 2] - .5) * .9
                i = max(0, min(len(ramp) - 1, int(round(t))))
                if fuzz:
                    h = hsh(x, y)
                    if h == 0: i = max(0, i - 1)
                    elif h == 1: i = min(len(ramp) - 1, i + 1)
                g[y][x] = ramp[i]

def wing(g, bx, by, length, width, ang, blur=False):
    """Translucent dithered wing from base point (bx,by); ang in degrees, 0 = +x, negative = up."""
    a = math.radians(ang); cx, cy = bx + math.cos(a) * length / 2, by + math.sin(a) * length / 2
    rx, ry = length / 2, width / 2
    for y in range(len(g)):
        for x in range(len(g[0])):
            dx, dy = x + .5 - cx, y + .5 - cy
            u = dx * math.cos(a) + dy * math.sin(a); v = -dx * math.sin(a) + dy * math.cos(a)
            q = (u/rx)**2 + (v/ry)**2
            if q <= 1:
                chk = (x + y) % 2 == 0
                if blur and not chk: continue
                if q > .62: g[y][x] = 'v'
                elif chk: g[y][x] = 'u' if hsh(x, y) < 2 else 'w'
                elif not blur and hsh(x, y) < 2: g[y][x] = 'w'

def line(g, pts, c):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1-x0), abs(y1-y0), 1)
        for i in range(n + 1): put(g, round(x0 + (x1-x0)*i/n), round(y0 + (y1-y0)*i/n), c)

def stripes(g, cells, darken):
    for (x, y) in cells:
        if 0 <= y < len(g) and 0 <= x < len(g[0]) and g[y][x] in BODY:
            g[y][x] = BODY[max(0, BODY.index(g[y][x]) - darken)]

WA = [(-55, -55), (-22, -22), (8, 8), (-22, -22)]  # wing elevation per fly phase

def bee_down(ph=0, b=0, wings=True, wa=None, abd=5):
    g = new()
    ang = WA[ph][0] if wa is None else wa
    if wings:
        for s in (-1, 1):
            bx = 16 + s * 5
            a = ang if s == 1 else 180 - ang
            wing(g, bx, 15 + b, 13, 6, a)
            wing(g, bx, 15 + b, 13, 6, a + (14 if s == 1 else -14), blur=True)
    for s in (-1, 1):  # legs
        line(g, [(16+s*6, 19+b), (16+s*9, 21+b), (16+s*10, 25+b)], 'l')
        line(g, [(16+s*5, 21+b), (16+s*8, 24+b), (16+s*8, 27+b)], 'l')
    ell(g, 16, 8 + b, 5, abd, BODY)
    stripes(g, [(x, 7 + b + k) for k in (0, 3) for x in range(10, 23)], 1)
    for p in ((13, 5), (14, 4), (13, 4)): put(g, p[0], p[1] + b, 'h')
    ell(g, 16, 15 + b, 7, 5.5, FUZZ, fuzz=True)
    ell(g, 16, 22 + b, 5, 4, HEAD)
    for s in (-1, 1):
        for dx, dy, c in ((0, 0, 'e'), (1 * s, 0, 'e'), (0, 1, 'E'), (1 * s, 1, 'e'), (0, -1, 'e')):
            put(g, 16 + s * 3 + dx - (1 if s == -1 else 0), 21 + b + dy, c)
        put(g, 16 + s * 3 - (1 if s == -1 else 0), 20 + b, 'W')
        line(g, [(16 + s * 3, 18 + b), (16 + s * 7, 15 + b)], 'O')
    for x in (15, 16): put(g, x, 26 + b, 'l')
    return g

def bee_up(ph=0, b=0):
    g = new()
    for s in (-1, 1):
        bx = 16 + s * 5; a = WA[ph][0] if s == 1 else 180 - WA[ph][0]
        wing(g, bx, 13 + b, 13, 6, a); wing(g, bx, 13 + b, 13, 6, a + (14 if s == 1 else -14), blur=True)
        line(g, [(16+s*6, 15+b), (16+s*9, 18+b), (16+s*10, 22+b)], 'l')
    ell(g, 16, 23 + b, 6, 6.5, BODY)
    stripes(g, [(x, 19 + b + k) for k in (0, 4) for x in range(9, 24)], 1)
    for p in ((12, 20), (13, 19), (12, 19), (11, 21)): put(g, p[0], p[1] + b, 'h')
    line(g, [(16, 29 + b), (16, 31 + b)], 'S'); put(g, 16, 31 + b, 'O')
    ell(g, 16, 14 + b, 7, 5.5, FUZZ, fuzz=True)
    for y in range(10, 19):
        for x in (15, 16): put(g, x, y + b, 'a')
    ell(g, 16, 7 + b, 5, 4, HEAD)
    for s in (-1, 1):
        px = 16 + s * 4 - (1 if s == -1 else 0)
        for dy in (0, 1): put(g, px, 6 + b + dy, 'e'); put(g, px + (1 if s == 1 else -1), 6 + b + dy, 'e')
        put(g, px, 6 + b, 'E')
        line(g, [(16 + s * 2, 3 + b), (16 + s * 4, 1 + b), (16 + s * 7, 0 + b)], 'O')
    return g

def bee_side(ph=0, b=0):
    g = new()
    wa = WA[ph][0]
    wing(g, 18, 10 + b, 13, 6, 180 + wa // 2 - 10); wing(g, 19, 10 + b, 13, 6, 180 + wa // 2 + 8, blur=True)
    for ax, ay in ((18, 19), (21, 19), (24, 19)):
        line(g, [(ax, ay + b), (ax - 2, ay + 3 + b), (ax - 3, ay + 7 + b)], 'l')
    ell(g, 11, 17 + b, 8, 5.5, BODY)
    stripes(g, [(x, y + b) for x in (7, 8, 13, 14) for y in range(12, 23)], 1)
    for p in ((6, 14), (7, 13), (8, 13), (5, 15), (9, 13)): put(g, p[0], p[1] + b, 'h')
    line(g, [(1, 19 + b), (-1, 20 + b)], 'S'); put(g, 2, 19 + b, 'S')
    ell(g, 20, 14 + b, 5.5, 5, FUZZ, fuzz=True)
    ell(g, 27, 15 + b, 3.5, 3.5, HEAD)
    for p in ((28, 13, 'e'), (29, 13, 'e'), (28, 14, 'E'), (29, 14, 'e'), (28, 15, 'e')): put(g, p[0], p[1] + b, p[2])
    put(g, 28, 12 + b, 'W')
    line(g, [(29, 18 + b), (30, 20 + b)], 'l')
    line(g, [(27, 11 + b), (28, 8 + b), (30, 6 + b)], 'O')
    wing(g, 21, 10 + b, 13, 6, 180 + wa // 2 + 22 - 20)  # near wing on top
    return g

def recolor(g, m):
    return [[m.get(c, c) if c != '.' else c for c in r] for r in g]
def shift(g, dx, dy):
    o = new()
    for y, r in enumerate(g):
        for x, c in enumerate(r):
            if c != '.': put(o, x + dx, y + dy, c)
    return o

def hole(g, cy=28, rx=11, ry=4, mound=0):
    ell(g, 16, cy - mound, rx + 2, ry + 1, DIRT)
    ell(g, 16, cy, rx - 3, ry - 1.5, ['H', 'H', 'd', 'd'], outline=None)
def dust(g, n, rad, y=27, seed=1):
    for i in range(n):
        a = (i * 2.399 + seed) % 6.28
        r = rad * (0.5 + ((i * 37 + seed) % 10) / 14)
        x, yy = 16 + math.cos(a) * r * 1.4, y - abs(math.sin(a)) * r * .8
        c = 'P' if i % 3 == 0 else 'p'
        put(g, round(x), round(yy), c); put(g, round(x) + 1, round(yy), c)
        if i % 2 == 0: put(g, round(x), round(yy) - 1, c)
def clipbelow(g, ymax):
    for y in range(ymax + 1, len(g)):
        for x in range(len(g[0])): g[y][x] = '.'
    return g
def compose(*layers):
    o = new()
    for l in layers:
        for y, r in enumerate(l):
            for x, c in enumerate(r):
                if c != '.': o[y][x] = c
    return o

A = {}
BOB = [0, -1, 0, 1]
for ph in range(4):
    A[f'bee-fly-down-{ph}'] = bee_down(ph, BOB[ph])
    A[f'bee-fly-up-{ph}'] = bee_up(ph, BOB[ph])
    A[f'bee-fly-side-{ph}'] = bee_side(ph, BOB[ph])

# dive (head first into the ground): bee slides down behind a dirt hole
DOY = [0, 6, 13, 22]
for k in range(4):
    h = new(); hole(h, 28, 11, 4, mound=k // 2)
    bee = clipbelow(shift(bee_down(wings=k == 0, wa=80, b=0), 0, DOY[k] - 1), 26) if k < 3 else new()
    if k == 2: bee = clipbelow(shift(bee_down(wings=False), 0, 12), 26)
    d = new(); dust(d, [3, 8, 14, 18][k], [3, 5, 7, 8][k], seed=k + 3)
    front = new(); ell(front, 16, 28, 14, 5, DIRT); front = [[c if y >= 28 else '.' for c in r] for y, r in enumerate(front)]
    A[f'bee-dive-{k}'] = compose(h, bee, front, d)
# emerge: reverse sink with dirt chunks flying
for k in range(4):
    h = new(); hole(h, 28, 11, 4, mound=1 - k // 3)
    off = [24, 14, 6, 0][k]
    bee = clipbelow(shift(bee_down(wings=k >= 2, wa=[80, 80, 60, -40][k]), 0, off - 1), 26 if k < 3 else 27)
    front = new(); ell(front, 16, 28, 14, 5, DIRT); front = [[c if y >= 28 else '.' for c in r] for y, r in enumerate(front)]
    d = new(); dust(d, [14, 12, 8, 4][k], [7, 8, 8, 7][k], seed=k + 11)
    for i in range(10 - k * 2):
        a = i * 1.9 + k; px = 16 + math.cos(a) * (4 + k * 2.5 + i); py = 24 - (i % 4) * (4 - k * .8) - k * 2
        put(d, round(px), round(py), 'f' if i % 2 else 'D'); put(d, round(px) + 1, round(py), 'd')
    A[f'bee-emerge-{k}'] = compose(h, bee, front, d)

# stinger telegraph (bee faces down, abdomen curls, stinger glows)
for k in range(3):
    g = bee_down(1, -2, wa=[-30, -45, -60][k], abd=5 + (k > 0))
    line(g, [(16, 26), (16, 26 + k)], 'S') if False else None
    if k == 0:
        put(g, 16, 28, 'T'); put(g, 16, 29, 'T')
    elif k == 1:
        line(g, [(16, 27), (16, 30)], 'S'); put(g, 16, 31, 'R')
        for p in ((15, 29), (17, 29), (15, 30), (17, 30)): put(g, *p, 'T')
    else:
        line(g, [(16, 27), (16, 29)], 'S'); put(g, 16, 30, 'R'); put(g, 16, 31, 'R')
        for p in ((14, 29), (18, 29), (15, 30), (17, 30), (14, 31), (18, 31), (15, 29), (17, 29)): put(g, *p, 'T')
        for p in ((13, 28), (19, 28), (12, 30), (20, 30)): put(g, *p, 'R')
    A[f'bee-shoot-{k}'] = g

# hurt flash
A['bee-hurt-0'] = recolor(shift(bee_down(1, 0), -2, 0), {c: 'X' for c in 'kbBchaYyZeEOlSrf'})
red = {'k': 'r', 'b': 'r', 'B': 'E', 'c': 'x', 'h': 'W', 'a': 'r', 'Y': 'E', 'y': 'x', 'Z': 'W', 'O': 'r'}
A['bee-hurt-1'] = recolor(shift(bee_down(2, 1), 2, 0), red)

# stinger projectile 8x12 (tip down)
ST = [
 ['...TT...', '..TRRT..', '..ORRO..', '.OSSSSO.', '.OSSSSO.', '..OSSO..', '..OSSO..', '..OSSO..', '...OO...'],
 ['..T..T..', '..TRRT..', '..ORRO..', '.OSwwSO.', '.OSSSSO.', '..OSSO..', '..OSSO..', '..OSSO..', '...OO...'],
]
for i, r in enumerate(ST): A[f'bee-stinger-{i}'] = [''.join(x) for x in r]

# dirt hole / tunnel mound 32x16
for k in range(2):
    g = new(32, 16)
    ell(g, 16, 9, 13, 5, DIRT); ell(g, 16, 9.5, 9, 3, ['H', 'H', 'd', 'd'], outline=None)
    for i in range(7 + k * 2):
        a = i * 2.1 + k * 1.3; px, py = 16 + math.cos(a) * 12, 7 + math.sin(a) * 4.2
        put(g, round(px), round(py), 'F'); put(g, round(px) + 1, round(py), 'f')
    if k: dust(g, 5, 6, y=7, seed=5)
    A[f'bee-hole-{k}'] = g

A = {k: [''.join(r) for r in v] if not isinstance(v[0], str) else v for k, v in A.items()}
for k, a in A.items():
    assert all(len(r) == len(a[0]) for r in a), k
    assert all(c == '.' or c in PAL for r in a for c in r), k
open('src/art/carpenterBee.ts', 'w').write('\n'.join([
 '// Generated by tools/gen_carpenter_bee.py. Edit the script, not this file.', '',
 "import Phaser from 'phaser';", '',
 'export const CARPENTER_BEE_PALETTE: Record<string, string> = ' + json.dumps(PAL, indent=2) + ';', '',
 'export const CARPENTER_BEE_ART: Record<string, string[]> = ' + json.dumps(A, indent=2) + ';', '',
 '/** Registers every bee-* texture (fly/dive/emerge/shoot/hurt/stinger/hole). Not wired into any scene yet. */',
 'export function makeCarpenterBeeTextures(scene: Phaser.Scene): void {',
 '  for (const [key, art] of Object.entries(CARPENTER_BEE_ART)) {',
 '    if (scene.textures.exists(key)) continue;',
 '    const tex = scene.textures.createCanvas(key, art[0].length, art.length)!;',
 '    const ctx = tex.getContext();',
 '    art.forEach((row, y) => [...row].forEach((c, x) => {',
 '      const col = CARPENTER_BEE_PALETTE[c];',
 '      if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }',
 '    }));',
 '    tex.refresh();',
 '  }',
 '}', '']))
if len(sys.argv) > 1:
    K = 3; keys = list(A); cols = 8; C = 34
    im = Image.new('RGB', (cols * C * K, ((len(keys) + cols - 1) // cols) * C * K), '#6f9a3c')
    for i, k in enumerate(keys):
        for y, r in enumerate(A[k]):
            for x, c in enumerate(r):
                if c != '.':
                    col = tuple(int(PAL[c][j:j+2], 16) for j in (1, 3, 5))
                    x0, y0 = ((i % cols) * C + 1 + x) * K, ((i // cols) * C + 1 + y) * K
                    im.paste(col, (x0, y0, x0 + K, y0 + K))
    im.save(sys.argv[1])
