"""Draws the Erte statue boss and its pieces as char grids, writes src/art/erte.ts and preview PNGs."""
import sys
from PIL import Image

# Colors sampled from assets/reference/erte-statue.png (region averages, lifted a little
# because the photo is a dim indoor shot).
PAL = {
    'X': '#140c08',  # outline
    'R': '#d8423a',  # bright red drape (lit)
    'r': '#a02a22',  # red curtain
    'q': '#5e0c0a',  # red shadow
    'S': '#d4cbb6',  # silver backdrop lit
    's': '#aea38c',  # silver mid
    't': '#7e735e',  # silver dark
    'G': '#e8c46a',  # gold highlight
    'g': '#b08848',  # gold
    'o': '#6e5028',  # gold dark
    'F': '#9a6236',  # bronze face
    'f': '#6c3e20',  # face shadow
    'C': '#c88a56',  # chest skin
    'K': '#1c150e',  # black gown
    'k': '#3e342a',  # gown sheen
    'B': '#27221a',  # base
    'b': '#4a4234',  # base highlight
    'Y': '#fff2a0',  # flame core
    'O': '#f08a24',  # flame orange
    'W': '#fcfcfc',  # white
    'P': '#3a7bd5',  # present paper
    'p': '#24508f',  # present shadow
}


class Grid:
    def __init__(s, w, h):
        s.w, s.h = w, h
        s.g = [['.'] * w for _ in range(h)]

    def px(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < s.h:
            s.g[y][x] = c

    def rect(s, x0, y0, x1, y1, c):  # inclusive
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                s.px(x, y, c)

    def mirror(s, fn):
        """Run fn(px) for the left half and again mirrored onto the right half."""
        fn(s.px)
        fn(lambda x, y, c: s.px(s.w - 1 - x, y, c))

    def outline(s):
        src = [row[:] for row in s.g]
        for y in range(s.h):
            for x in range(s.w):
                if src[y][x] != '.':
                    continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < s.w and 0 <= ny < s.h and src[ny][nx] not in '.X':
                        s.g[y][x] = 'X'
                        break

    def rows(s):
        return [''.join(r) for r in s.g]


def stamp(g, art, ox, oy):
    for y, row in enumerate(art):
        for x, c in enumerate(row):
            if c != '.':
                g.px(ox + x, oy + y, c)


COMEDY = [
    '..gGGGGg..',
    '.gGGGGGGg.',
    'gGGgGGgGGg',
    'gGXXGGXXGg',
    'gGGGGGGGGg',
    'gGXGGGGXGg',
    '.gGXXXXGg.',
    '..gGXXGg..',
    '...gggg...',
]
TRAGEDY = [
    '.oggggggo.',
    'ogGGGGGGgo',
    'ogGXGGXGgo',
    'ogXXGGXXgo',
    'ogGGGGGGgo',
    'ogGGGGGGgo',
    'ogGXXXXGgo',
    'ogXGGGGXgo',
    'og.gggg.go',
]
# Leaping dancer from the panels, two poses.
DANCER_A = [
    '..........G.',
    '.........G..',
    '.....gG.G...',
    '.....GGG....',
    '......gG....',
    '.....GGg....',
    '....GgGG....',
    '...G..gGG...',
    '..G...G..G..',
    '.G...G....G.',
    '....G......G',
    '...G........',
]
DANCER_B = [
    '.G..........',
    '..G.........',
    '...G.Gg.....',
    '....GGG.....',
    '....Gg......',
    '....gGG.....',
    '....GGgG....',
    '...GGg..G...',
    '..G..G...G..',
    '.G....G...G.',
    'G......G....',
    '........G...',
]


def statue(masks=True, dancers=True, flame=0, curtains_closed=False, gown_open=False):
    g = Grid(48, 64)
    # --- base (wavy black plinth)
    g.rect(4, 56, 43, 63, 'B')
    for x in range(4, 44):
        g.px(x, 56 + (1 if (x // 6) % 2 else 0), 'b')
    g.rect(2, 60, 45, 63, 'B')
    g.rect(2, 60, 45, 60, 'b')
    # --- silver backdrop panels
    g.rect(8, 24, 40, 55, 's')
    for y in range(24, 56):
        g.px(8, y, 't'); g.px(9, y, 't'); g.px(39, y, 't'); g.px(40, y, 't')
        if y % 7 == 3:
            g.px(12 + (y % 3), y, 'S'); g.px(33 - (y % 3), y, 'S')
    g.rect(10, 24, 18, 28, 'S')
    g.rect(30, 24, 38, 28, 'S')
    # --- red side curtains with gold zigzag edge
    def curtains(px):
        for y in range(20, 60):
            for x in range(1, 9):
                c = 'r'
                if x in (3, 6): c = 'q'
                if x == 2 and y < 40: c = 'R'
                px(x, y, c)
            # gold zigzag trim on the inner edge
            zz = 9 + (abs((y % 8) - 4) // 2)
            px(zz, y, 'g')
            px(zz - 1, y, 'G' if y % 8 < 4 else 'o')
        for x in range(1, 10):
            px(x, 59, 'g')
    g.mirror(curtains)
    # --- masks on the panels
    if masks:
        stamp(g, COMEDY, 9, 30)
        stamp(g, TRAGEDY, 29, 30)
    else:
        g.rect(10, 31, 17, 37, 't')
        g.rect(30, 31, 37, 37, 't')
    # --- dancers
    if dancers:
        for art, ox in ((DANCER_A, 9), (DANCER_B, 27)):
            shadow = [r.replace('G', 'o').replace('g', 'o') for r in art]
            stamp(g, shadow, ox + 1, 43)
            stamp(g, art, ox, 42)
    # --- gold tassels hanging from the swag
    for tx in (13, 34):
        for y in range(25, 31):
            g.px(tx, y, 'g' if y % 2 else 'G')
        g.px(tx - 1, 30, 'g'); g.px(tx + 1, 30, 'g')
    # --- black gown (center column, slightly flared at the hem)
    g.rect(20, 28, 27, 55, 'K')
    g.rect(19, 46, 28, 55, 'K')
    for y in range(30, 56):
        g.px(22, y, 'k')
        if y > 46: g.px(26, y, 'k')
    # bodice with skin keyhole
    g.rect(20, 19, 27, 28, 'K')
    g.px(21, 20, 'k'); g.px(26, 20, 'k')
    g.rect(23, 21, 24, 26, 'C')
    g.px(22, 23, 'C'); g.px(25, 23, 'C')
    g.px(23, 27, 'g'); g.px(24, 27, 'g')  # belt buckle
    # cut-out waist skin
    g.px(19, 28, 'C'); g.px(28, 28, 'C'); g.px(19, 29, 'C'); g.px(28, 29, 'C')
    # --- red drape swag across the arms
    def swag(px):
        for x in range(1, 24):
            top = 18 if x > 16 else 19 - (1 if x < 5 else 0)
            # three scallops hanging down
            dip = 21 + [0, 1, 2, 3, 3, 2, 1, 0][(x - 1) % 8 if x < 17 else 0]
            for y in range(top, dip + 1):
                c = 'R'
                if y == dip: c = 'r'
                if (x % 8) == 0 and y > top: c = 'r'
                px(x, y, c)
            px(x, dip + 1, 'g')  # gold fringe
        for y in range(top - 1, top + 1):
            for x in range(17, 21):
                px(x, y, 'R')
    g.mirror(swag)
    # fix the bodice over the swag centre
    g.rect(21, 18, 26, 20, 'K')
    g.rect(23, 19, 24, 20, 'C')
    # hands at the tips of the outstretched arms
    g.px(0, 18, 'F'); g.px(1, 18, 'F'); g.px(0, 17, 'F')
    g.px(47, 18, 'F'); g.px(46, 18, 'F'); g.px(47, 17, 'F')
    # --- neck rings
    for y in range(15, 18):
        for x in range(22, 26):
            g.px(x, y, 'g' if y % 2 else 'r')
    # --- face (bronze) with headdress band
    g.rect(21, 9, 26, 14, 'F')
    g.rect(22, 15, 25, 15, 'F')
    g.px(21, 14, 'f'); g.px(26, 14, 'f')
    g.px(22, 11, 'X'); g.px(25, 11, 'X')  # eyes
    g.px(22, 10, 'f'); g.px(25, 10, 'f')  # brows
    g.px(23, 13, 'r'); g.px(24, 13, 'r')  # lips
    g.rect(20, 8, 27, 8, 'g')
    for y in range(8, 15):
        g.px(20, y, 'g' if y % 2 else 'r'); g.px(27, y, 'g' if y % 2 else 'r')
    # --- flame headdress: two curling outer plumes + striped comb
    # outer plumes: bulge outward, then sweep up; gold bars with a red outer edge
    plume = [(14, 1), (14, 2), (13, 3), (13, 4), (14, 4), (15, 4), (16, 4), (17, 3), (19, 2)]
    def plumes(px):
        for y, (x, w) in enumerate(plume):
            px(x, y, 'r')
            for i in range(1, w):
                px(x + i, y, 'G' if y % 2 else 'g')
    g.mirror(plumes)
    # centre comb: stacked gold bars, pointed top
    for y in range(1, 8):
        half = min(3, 1 + y // 2)
        for x in range(24 - half, 24 + half):
            c = 'G' if y % 2 else 'g'
            if x in (24 - half, 24 + half - 1): c = 'r'
            g.px(x, y, c)
    if gown_open:
        # the gown splits open down the middle, showing a glowing gold core: the weak spot
        for y in range(30, 55):
            half = 1 + (y - 30) // 8
            for x in range(24 - half - 1, 24 + half + 1):
                g.px(x, y, 'o')
            for x in range(24 - half, 24 + half):
                g.px(x, y, 'Y' if (y + flame) % 4 == 0 else 'G')
    g.outline()
    # flames flicker on the comb tips: frame-dependent highlight
    if flame:
        g.px(23 if flame == 1 else 24, 0, 'Y')
        g.px(15, 0 if flame == 1 else 1, 'Y'); g.px(32, 1 if flame == 1 else 0, 'Y')
    if curtains_closed:
        # curtains swing shut over the panels (invulnerable pose)
        for y in range(20, 60):
            for x in range(8, 40):
                if g.g[y][x] == '.':
                    continue
                band = (x - 8) % 6
                g.g[y][x] = 'q' if band == 0 else ('r' if band in (1, 5) else 'R')
            g.px(23 + (y % 2), y, 'g')
        g.rect(21, 18, 26, 26, 'K'); g.rect(23, 19, 24, 24, 'C')
    return g.rows()


def statue_west():
    """Static left-facing (west) profile of the statue for scenery. 48x64, same palette."""
    g = Grid(48, 64)
    # wavy plinth, shallower than the front view because we see its depth
    g.rect(6, 56, 41, 63, 'B')
    for x in range(6, 42):
        g.px(x, 56 + (1 if (x // 6) % 2 else 0), 'b')
    g.rect(4, 60, 43, 63, 'B')
    g.rect(4, 60, 43, 60, 'b')
    # silver backdrop panel behind her (to the east), with the tragedy mask and a dancer
    g.rect(25, 24, 36, 55, 's')
    for y in range(24, 56):
        g.px(25, y, 't'); g.px(26, y, 't')
        if y % 7 == 3: g.px(28 + (y % 3), y, 'S')
    g.rect(27, 24, 34, 27, 'S')
    stamp(g, TRAGEDY, 26, 30)
    shadow = [r.replace('G', 'o').replace('g', 'o') for r in DANCER_B]
    stamp(g, shadow, 25, 43); stamp(g, DANCER_B, 24, 42)
    # red curtain on the east edge, gold zigzag trim facing her
    for y in range(20, 60):
        for x in range(35, 42):
            g.px(x, y, 'q' if x in (37, 40) else ('R' if x == 36 and y < 40 else 'r'))
        g.px(34 + (abs((y % 8) - 4) // 2), y, 'g')
        g.px(33 + (abs((y % 8) - 4) // 2), y, 'G' if y % 8 < 4 else 'o')
    for x in range(34, 42): g.px(x, 59, 'g')
    # black gown in profile: narrow column, flared hem, sheen on the front edge
    g.rect(17, 28, 24, 55, 'K')
    g.rect(16, 47, 26, 55, 'K')
    for y in range(30, 56): g.px(18, y, 'k')
    g.rect(17, 19, 24, 28, 'K')
    g.px(16, 22, 'K'); g.px(16, 23, 'K'); g.px(16, 24, 'K')   # bodice curve
    g.px(17, 21, 'k'); g.px(17, 25, 'C'); g.px(17, 26, 'C')     # skin cut-out
    g.px(20, 27, 'g'); g.px(21, 27, 'g')                        # belt
    # red drape across the shoulders, falling back as a cape
    for x in range(13, 29):
        dip = 21 + [0, 1, 2, 2, 1, 0, 1, 2][x % 8]
        for y in range(18, dip + 1):
            g.px(x, y, 'r' if y == dip or x % 8 == 0 else 'R')
        g.px(x, dip + 1, 'g')
    for y in range(22, 38):
        for x in range(25, 30):
            g.px(x, y, 'q' if x == 27 else ('r' if y < 34 or x < 27 else 'R'))
        g.px(30 - (y % 2), y, 'g')
    g.px(12, 19, 'F'); g.px(13, 19, 'F'); g.px(12, 18, 'F')      # hand reaching west
    # neck rings
    for y in range(15, 18):
        for x in range(19, 23): g.px(x, y, 'g' if y % 2 else 'r')
    # head in profile, looking west
    g.rect(18, 9, 24, 14, 'F')
    g.rect(19, 15, 22, 15, 'F')
    g.px(17, 12, 'F'); g.px(16, 12, 'F'); g.px(17, 11, 'F')      # nose
    g.px(17, 14, 'F'); g.px(18, 14, 'F')
    g.px(19, 11, 'X'); g.px(19, 10, 'f')                         # eye, brow
    g.px(18, 13, 'r'); g.px(17, 13, 'r')                         # lips
    g.px(24, 13, 'f'); g.px(24, 14, 'f')
    g.rect(18, 8, 25, 8, 'g')
    for y in range(8, 15): g.px(25, y, 'g' if y % 2 else 'r')
    # headdress: tall comb plus a plume sweeping back (east) and a short one forward
    for y in range(1, 8):
        half = min(3, 1 + y // 2)
        for x in range(22 - half, 22 + half):
            c = 'G' if y % 2 else 'g'
            if x in (22 - half, 22 + half - 1): c = 'r'
            g.px(x, y, c)
    back = [(25, 7), (26, 6), (27, 5), (28, 4), (29, 3), (29, 2), (30, 1), (31, 0)]
    for i, (x, y) in enumerate(back):
        for w in range(2): g.px(x + w, y, 'G' if i % 2 else 'r')
    front = [(18, 6), (17, 5), (17, 4), (16, 3), (16, 2), (15, 1)]
    for i, (x, y) in enumerate(front):
        for w in range(2): g.px(x - w, y, 'G' if i % 2 else 'r')
    g.outline()
    return g.rows()


def small(art, outline=True):
    w = max(len(r) for r in art) + 2
    g = Grid(w, len(art) + 2)
    stamp(g, art, 1, 1)
    if outline:
        g.outline()
    return g.rows()


FLAME = [
    '..O...',
    '.OYO..',
    'OYYYO.',
    'OYWYO.',
    '.OYO..',
    '..O...',
]
PRESENT = [
    '......GG......',
    '..GG.G..G.GG..',
    '...GGGGGGGG...',
    'PPPPPPGGPPPPPP',
    'PPPPPPGGPPPPPP',
    'GGGGGGGGGGGGGG',
    'pPPPPPGGPPPPPp',
    'pPPPPPGGPPPPPp',
    'pPPPPPGGPPPPPp',
    'pPPPPPGGPPPPPp',
    'ppppppGGpppppp',
]

art = {}
VARIANTS = {
    'full': dict(),
    'nomasks': dict(masks=False),
    'nodancers': dict(dancers=False),
    'bare': dict(masks=False, dancers=False),
    'curtain': dict(curtains_closed=True),
    'open': dict(masks=False, gown_open=True),
    'open-nodancers': dict(masks=False, dancers=False, gown_open=True),
}
for name, kw in VARIANTS.items():
    for f in (0, 1):
        art[f'erte-{name}-{f}'] = statue(flame=f + 1, **kw)
art['erte-west'] = statue_west()
art.update({
    'mask-comedy': small(COMEDY),
    'mask-tragedy': small(TRAGEDY),
    'dancer-0': small(DANCER_A),
    'dancer-1': small(DANCER_B),
    'flame': small(FLAME, outline=False),
    'present': small(PRESENT),
})

for k, rows in art.items():
    w = len(rows[0])
    assert all(len(r) == w for r in rows), k

out = sys.argv[1]
with open(out, 'w') as f:
    f.write('// Generated by tools/gen_boss.py (kept in the project folder). Colors sampled from\n')
    f.write('// assets/reference/erte-statue.png. Edit the generator, not this file.\n\n')
    f.write("import type Phaser from 'phaser';\n\n")
    f.write('export const ERTE_PALETTE: Record<string, string> = {\n')
    for k, v in PAL.items():
        f.write(f"  {k}: '{v}',\n")
    f.write('};\n\nexport const ERTE_ART: Record<string, string[]> = {\n')
    for k, rows in art.items():
        f.write(f"  '{k}': [\n")
        for r in rows:
            f.write(f"    '{r}',\n")
        f.write('  ],\n')
    f.write('};\n')
    f.write('''
/** Draw one ERTE_ART entry into a Phaser texture (e.g. makeErteTexture(scene, 'erte-west')). */
export function makeErteTexture(scene: Phaser.Scene, key: string) {
  if (scene.textures.exists(key)) return;
  const art = ERTE_ART[key];
  const tex = scene.textures.createCanvas(key, art[0].length, art.length)!;
  const ctx = tex.getContext();
  art.forEach((row, y) => [...row].forEach((c, x) => {
    const col = ERTE_PALETTE[c];
    if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }
  }));
  tex.refresh();
}
''')


def render(rows, scale):
    h, w = len(rows), len(rows[0])
    im = Image.new('RGBA', (w * scale, h * scale), (0, 0, 0, 0))
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c in PAL:
                v = PAL[c]
                col = tuple(int(v[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
                for yy in range(scale):
                    for xx in range(scale):
                        im.putpixel((x * scale + xx, y * scale + yy), col)
    return im


if len(sys.argv) > 2:
    sc = 6
    keys = ['erte-full-0', 'erte-open-0', 'erte-curtain-0', 'mask-comedy', 'mask-tragedy', 'dancer-0', 'dancer-1', 'flame', 'present']
    imgs = [render(art[k], sc) for k in keys]
    W = sum(i.width for i in imgs) + 24 * (len(imgs) + 1)
    H = max(i.height for i in imgs) + 48
    sheet = Image.new('RGBA', (W, H), (40, 36, 34, 255))
    x = 24
    for im in imgs:
        sheet.paste(im, (x, 24), im)
        x += im.width + 24
    sheet.save(sys.argv[2])


if len(sys.argv) > 3:  # side-by-side preview: front view next to the west-facing prop
    a, b = render(art['erte-full-0'], 6), render(art['erte-west'], 6)
    sheet = Image.new('RGBA', (a.width + b.width + 72, a.height + 48), (60, 52, 46, 255))
    sheet.paste(a, (24, 24), a); sheet.paste(b, (a.width + 48, 24), b)
    sheet.save(sys.argv[3])
