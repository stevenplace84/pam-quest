"""Hot tub art: cover x4 states, bubbling water x3, snorkeler x3. Writes src/art/hotTub.ts (+ preview PNG argv[1]).
Cover/water are 44x28 (the tub's cover area: tub pixel rect X=432,Y=464 48x48 -> area at X+2,Y+2). Snorkel 16x18."""
import sys, random
from PIL import Image
W, H = 44, 28
COV, COVLT, COVDK, SEAM = '#54463d', '#6e5e52', '#3e3026', '#2a221d'
grids = {}
def new(w, h): return [[None] * w for _ in range(h)]
def R(g, x, y, w, h, c):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if 0 <= yy < len(g) and 0 <= xx < len(g[0]): g[yy][xx] = c
def slab(g, y0, y1, edge_dk=True):  # insulated cover half rows y0..y1-1
    R(g, 0, y0, W, y1 - y0, COV); R(g, 0, y0, W, 1, COVLT)
    for x in range(3, W - 2, 6): R(g, x, y0 + 1, 1, y1 - y0 - 2, '#4a3d34')  # quilting
    if edge_dk: R(g, 0, y1 - 1, W, 1, COVDK)
    R(g, 0, y0, 1, y1 - y0, COVDK); R(g, W - 1, y0, 1, y1 - y0, COVDK)
def handles(g, y):
    for x in (6, W - 8): R(g, x, y, 2, 2, SEAM)
# cover states: back half rows 0..13 always present
for i, front in enumerate([14, 9, 0, 5]):  # visible front-slab height
    g = new(W, H); slab(g, 0, 14); handles(g, 5)
    if i == 0:
        slab(g, 14, 28); R(g, 0, 14, W, 1, SEAM); handles(g, 21)
    elif i == 2:  # stacked: thick double edge at the seam
        R(g, 0, 11, W, 3, COVLT); R(g, 0, 14, W, 1, COVDK); R(g, 0, 13, W, 1, SEAM); handles(g, 5)
        for x in range(3, W - 2, 6): R(g, x, 11, 1, 2, COVDK)
    else:
        slab(g, 14, 14 + front); R(g, 0, 14, W, 1, SEAM)
        R(g, 1, 14 + front, W - 2, 2, '#1d3a40')  # shadow on the water under the lifted flap
    grids[f'cover-{i}'] = g
# water
for f in range(3):
    rnd = random.Random(7); g = new(W, H)
    for y in range(H):
        for x in range(W):
            d = min(x, y, W - 1 - x, H - 1 - y)
            g[y][x] = ['#1f6f86', '#2b8fa6', '#3aa5bb'][min(d // 3, 2)]
    for y in range(H):
        for x in range(W):  # ripple bands
            if (x // 2 + y + f * 2) % 7 == 0 and g[y][x] == '#3aa5bb': g[y][x] = '#46b4c8'
    R(g, 0, 0, W, 1, '#17566a'); R(g, 0, H - 1, W, 1, '#17566a'); R(g, 0, 0, 1, H, '#17566a'); R(g, W - 1, 0, 1, H, '#17566a')
    for b in range(16):
        bx, by, r = rnd.randint(4, W - 6), rnd.randint(4, H - 6), rnd.choice([1, 1, 2])
        by = (by - f * 3 * (1 if b % 2 else 2)) % (H - 8) + 4  # bubbles drift upward per frame
        for yy in range(-r, r + 1):
            for xx in range(-r, r + 1):
                if xx * xx + yy * yy <= r * r + 1: g[by + yy][bx + xx] = '#e9fbff' if r == 1 else '#bfeef6'
        if r == 2: g[by - 1][bx - 1] = '#ffffff'; R(g, bx - 1, by, 3, 2, '#d4f4fa')
    for k in range(10):  # foam flecks
        R(g, rnd.randint(2, W - 4) + (f if k % 2 else -f), rnd.randint(2, H - 4), 2, 1, '#ffffff')
    grids[f'water-{f}'] = g
# snorkeler 16x18
SK, SKD, HR, MK, GL, TB, TBD, WA, WH = '#e8b890', '#c4906a', '#e6c458', '#1f2b52', '#8fe3f2', '#f0a020', '#b87810', '#bfeef6', '#ffffff'
def head(g, ox, oy, shake=0):
    R(g, ox + 3, oy, 8, 2, HR); R(g, ox + 2, oy + 1, 10, 3, HR)      # hair
    R(g, ox + 2, oy + 3, 10, 8, SK); R(g, ox + 2, oy + 9, 10, 2, SKD) # face
    R(g, ox + 1, oy + 5, 1, 3, SK); R(g, ox + 12, oy + 5, 1, 3, SK)   # ears
    R(g, ox + 1, oy + 4, 12, 1, MK); R(g, ox + 1, oy + 8, 12, 1, MK); R(g, ox + 1, oy + 4, 1, 5, MK); R(g, ox + 12, oy + 4, 1, 5, MK)
    R(g, ox + 2, oy + 5, 10, 3, GL); R(g, ox + 3, oy + 5, 2, 1, WH); R(g, ox + 7, oy + 5, 1, 3, MK)  # lens + nose bridge
    R(g, ox + 5, oy + 10, 4, 1, '#a0503c')  # mouth
    R(g, ox + 12 + 0, oy + 6, 2, 1, MK)     # mask strap
def tube(g, ox, oy, top, spurt):
    R(g, ox + 12, oy + top, 2, 12 - top + 8, TB); R(g, ox + 13, oy + top, 1, 12 - top + 8, TBD)
    R(g, ox + 10, oy + 10, 4, 2, TBD); R(g, ox + 9, oy + 10, 2, 1, TB)  # mouthpiece
    R(g, ox + 11, oy + top - 1, 4, 1, TB)
    if spurt:
        for dx, dy in [(0, -2), (2, -3), (-1, -4), (3, -1)]: R(g, ox + 12 + dx, oy + top + dy - 1, 1, 2, WA)
for f in range(3):
    g = new(16, 18)
    if f == 0:   # peeking: hair + top of mask above the waterline
        head(g, 1, 3); tube(g, 1, 3, -1, False); R(g, 0, 11, 16, 7, None)
        for y in range(11, 18): R(g, 0, y, 16, 1, None)
        R(g, 0, 11, 16, 1, WA); R(g, 1, 12, 14, 1, '#46b4c8')
        for y in range(11, 18): pass
        # clip below waterline (rows >= 11 hidden except ripple)
        for y in range(11, 18):
            for x in range(16):
                if y > 12: g[y][x] = None
    elif f == 1:  # fully up + shake + shoulders
        head(g, 1, 1); tube(g, 1, 1, 0, True)
        R(g, 0, 12, 16, 3, SK); R(g, 0, 14, 16, 1, SKD); R(g, 0, 15, 16, 2, WA); R(g, 1, 17, 14, 1, '#46b4c8')
        R(g, 0, 3, 1, 2, WA); R(g, 15, 5, 1, 2, WA)  # shake droplets
    else:         # sinking: head lower, bubbles
        head(g, 1, 5); tube(g, 1, 5, 1, False)
        for y in range(13, 18):
            for x in range(16): g[y][x] = None
        R(g, 0, 13, 16, 1, WA); R(g, 2, 14, 12, 1, '#46b4c8')
        for bx, by in [(3, 2), (9, 1), (13, 3)]: R(g, bx, by, 2, 2, WH)
    grids[f'snorkel-{f}'] = g
# emit TS
pal, rows_out = {}, {}
for k, g in grids.items():
    rows = []
    for row in g:
        s = ''
        for c in row:
            if c is None: s += '.'
            else:
                if c not in pal: pal[c] = chr(ord('a') + len(pal)) if len(pal) < 26 else chr(ord('A') + len(pal) - 26)
                s += pal[c]
        rows.append(s)
    rows_out[k] = rows
ts = ['// Generated by tools/gen_hottub.py. Do not edit by hand.', "import Phaser from 'phaser';", '',
      f'const PAL: Record<string, string> = {{ {", ".join(f"{v}: {chr(39)}{k}{chr(39)}" for k, v in pal.items())} }};',
      'const ART: Record<string, string[]> = {']
for k, rows in rows_out.items():
    ts.append(f"  '{k}': [\n" + ',\n'.join(f"    '{r}'" for r in rows) + ',\n  ],')
ts += ['};', '',
 '/** Tub cover area on the painted tub: tiles x27-29,y29-31 (px 432,464, 48x48); cover/water frames are 44x28 drawn at (434,466). */',
 'export const HOT_TUB = { x: 432, y: 464, w: 48, h: 48, coverX: 434, coverY: 466, coverW: 44, coverH: 28 };', '',
 "/** Textures: hottub-cover-0..3 (closed, folding back, folded, folding closed), hottub-water-0..2, hottub-snorkel-0..2. */",
 'export function makeHotTubTextures(scene: Phaser.Scene) {',
 '  for (const [name, art] of Object.entries(ART)) {',
 '    const key = `hottub-${name}`;',
 '    if (scene.textures.exists(key)) continue;',
 '    const tex = scene.textures.createCanvas(key, art[0].length, art.length)!;',
 '    const ctx = tex.getContext();',
 '    art.forEach((row, y) => [...row].forEach((ch, x) => {',
 '      const col = PAL[ch];',
 '      if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }',
 '    }));',
 '    tex.refresh();', '  }', '}', '']
open('src/art/hotTub.ts', 'w').write('\n'.join(ts))
if len(sys.argv) > 1:
    S = 4; keys = list(grids); sheet = Image.new('RGB', (4 * (W * S + 8), 3 * (H * S + 8)), '#6a8a4a')
    for i, k in enumerate(keys):
        row = 0 if k.startswith('cover') else 1 if k.startswith('water') else 2
        col = int(k[-1]); ox, oy = col * (W * S + 8) + 4, row * (H * S + 8) + 4
        g = grids[k]
        if row == 0:  # show cover over water
            for y in range(H):
                for x in range(W): sheet.paste(Image.new('RGB', (S, S), '#2b8fa6'), (ox + x * S, oy + y * S))
        for y, r in enumerate(g):
            for x, c in enumerate(r):
                if c: sheet.paste(Image.new('RGB', (S, S), c), (ox + x * S, oy + y * S))
    sheet.save(sys.argv[1])
