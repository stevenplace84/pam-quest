"""Draws the grey squirrel enemy (walk x4 per direction, attack x2) as char grids.
Writes src/art/squirrel.ts and an optional preview PNG (argv[1])."""
import sys, json
from PIL import Image

PAL = {
    'O': '#1c1a1b',  # outline
    'G': '#a9aaa6',  # fur light
    'g': '#7d807f',  # fur mid
    's': '#585c5e',  # fur shadow
    'W': '#ece8dc',  # belly / tail frost / glint
    'w': '#c4c0b4',  # belly shadow
    'K': '#0d0c0d',  # eye
    'n': '#3a2a2c',  # nose
    'p': '#d4a0a0',  # inner ear
    't': '#d8405a',  # mouth
}
S = {}
S['squirrel-side-0'] = [
 '................',
 '..OOOOO.........',
 '.OGGWGGO........',
 'OGWGGGgGO.......',
 'OGGgGGGgO...OO..',
 'OGgGGgGGO..OgpO.',
 'OgGGGGgGO.OGgGO.',
 'OgGgGGGgOOGGGGgO',
 '.OgGGgGGgGGGWKGO',
 '..OgGGgGGGGGGGnO',
 '..OsGGWWWWGGGGwO',
 '...OsgWWWWWGgOO.',
 '...OgGGwwGGgGO..',
 '...OGOOOOOOGO...',
 '..OOO.....OOO...',
 '................',
]
S['squirrel-down-0'] = [
 '................',
 '..OO........OO..',
 '.OgpO......OpgO.',
 '.OGGGOOOOOOGGGO.',
 '.OGGGGGGGGGGGGO.',
 '.OGGKKGGGGKKGGO.',
 '.OGGKWGGGGWKGGO.',
 '..OGGGGWWGGGGO..',
 '..OOGGWnnWGGOO..',
 '.OGOwWWWWWWwOGO.',
 'OGGOwWWWWWWwOGGO',
 'OGgOWWWWWWWWOgGO',
 'OGgOgWWWWWWgOgGO',
 '.OGOOgGOOGgOOGO.',
 '..OO.OpO.OpO.OO.',
 '................',
]
S['squirrel-up-0'] = [
 '................',
 '..OO........OO..',
 '.OgpO......OpgO.',
 '.OGGGOOOOOOGGGO.',
 '.OGGGGGGGGGGGGO.',
 '.OGGGGGGGGGGGGO.',
 '...OOGGGGGGOO...',
 '..OGGWGGGGWGGO..',
 '..OGGGGggGGGGO..',
 '..OGgGGGGGGgGO..',
 '..OGGWGGGGWGGO..',
 '..OGGGgGGgGGGO..',
 '...OGGGGGGGGO...',
 '...OgGO..OGgO...',
 '...OOO....OOO...',
 '................',
]
def rows_of(g): return [''.join(r) for r in g]
def grid(a): return [list(r) for r in a]
def set_rows(a, y0, new):
    o = list(a)
    for i, r in enumerate(new): o[y0 + i] = r.ljust(16, '.')
    return o
def shift_down(a, n=1): return ['.' * 16] * n + list(a[:-n])
def shift_up(a, n=1): return list(a[n:]) + ['.' * 16] * n
def shift_region(a, x0, x1, y0, y1, dy):
    g, src = grid(a), grid(a)
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): g[y][x] = '.'
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if 0 <= y + dy < 16 and src[y][x] != '.': g[y + dy][x] = src[y][x]
    return rows_of(g)
def overlay(a, x0, y0, patch):
    g = grid(a)
    for y, r in enumerate(patch):
        for x, c in enumerate(r):
            if c != '.': g[y0 + y][x0 + x] = c
    return rows_of(g)

SD, SU, SS = S['squirrel-down-0'], S['squirrel-up-0'], S['squirrel-side-0']
# Walk: hop-scurry; body dips on odd frames, feet alternate, tail bobs.
S['squirrel-down-1'] = set_rows(shift_down(SD), 14, ['..OO.OpO.OOO....'][:1] and ['...OOO.OpO.OO...'])
S['squirrel-down-2'] = set_rows(SD, 13, ['.OGOOgGOOGgOOGO.', '..OO.OOO.OOO.OO.'])
S['squirrel-down-3'] = set_rows(shift_down(SD), 14, ['...OO.OpO.OOO...'])
S['squirrel-up-1'] = set_rows(shift_down(SU), 14, ['....OOO..OOO....'])
S['squirrel-up-2'] = set_rows(SU, 13, ['...OOGO..OGOO...', '....OO....OO....'])
S['squirrel-up-3'] = set_rows(shift_down(SU), 14, ['...OOO....OO....'])
LEGS = [
 ['...OGOOOOOOGO...', '..OOO.....OOO...'],
 ['...OgGOOOOGgO...', '.OOO.........OOO'.replace('.OOO.........OOO', '.OOO.......OOO..')],
 ['...OGOOOOOOGO...', '....OOO..OOO....'],
 ['...OGOOOOOOgO...', '...OOO.....OO...'],
]
for f in range(4):
    a = set_rows(SS, 13, LEGS[f])
    if f % 2 == 1: a = shift_down(a[:13]) + a[13:]  # body dips
    S[f'squirrel-side-{f}'] = a
# Run: a bounding gait. Airborne stretch (up 1, legs reaching), gather (body low, legs tucked), alternating.
SIDE_RUN = [
 ('up', ['..OGO.......OGO.', '.OO.........OOO.']),
 ('base', ['...OGGO...OGGO..', '...OOO.....OOO..']),
 ('down', ['...OGGOOOOGGO...', '...OOO....OOO...']),
 ('base', ['...OGGO...OGGO..', '...OOO.....OOO..']),
]
for f, (mode, legs) in enumerate(SIDE_RUN):
    a = S['squirrel-side-0'][:13] + ['.' * 16] * 3
    a = shift_up(a) if mode == 'up' else shift_down(a) if mode == 'down' else a
    legrow = 12 if mode == 'up' else 14 if mode == 'down' else 13
    if mode == 'down': legrow = 13
    S[f'squirrel-run-side-{f}'] = set_rows(a, legrow if mode != 'up' else 13, legs) if mode != 'up' else set_rows(a, 12, legs)
for v in ('down', 'up'):
    base = S[f'squirrel-{v}-0']
    S[f'squirrel-run-{v}-0'] = set_rows(shift_up(base), 14, ['.OO........OO...'])
    S[f'squirrel-run-{v}-1'] = base
    S[f'squirrel-run-{v}-2'] = shift_down(base)
    S[f'squirrel-run-{v}-3'] = base
# Attack: 0 = crouch and coil, 1 = leap with open mouth and teeth.
for v in ('down', 'up', 'side'):
    base = S[f'squirrel-{v}-0']
    S[f'squirrel-attack-{v}-0'] = shift_down(base)
    leap = shift_up(base)
    if v == 'side': leap = overlay(leap, 11, 9, ['OtWO'])
    if v == 'down': leap = overlay(leap, 6, 7, ['OWttWO'])
    S[f'squirrel-attack-{v}-1'] = leap
for k, a in S.items():
    assert len(a) == 16, (k, len(a))
    for i, r in enumerate(a):
        assert len(r) == 16, (k, i, len(r), r)
        assert all(c == '.' or c in PAL for c in r), (k, i, r)
open('src/art/squirrel.ts', 'w').write('\n'.join([
 '// Generated by tools/gen_squirrel.py. Edit the script, not this file.', '',
 'export const SQUIRREL_PALETTE: Record<string, string> = ' + json.dumps(PAL, indent=2) + ';', '',
 'export const SQUIRREL_ART: Record<string, string[]> = ' + json.dumps(S, indent=2) + ';', '']))
if len(sys.argv) > 1:
    K = 8; keys = list(S)
    cols = 6
    im = Image.new('RGB', (cols * 18 * K, ((len(keys) + cols - 1) // cols) * 18 * K), '#7fa040')
    for i, k in enumerate(keys):
        for y, r in enumerate(S[k]):
            for x, c in enumerate(r):
                if c != '.':
                    col = tuple(int(PAL[c][j:j+2], 16) for j in (1, 3, 5))
                    x0, y0 = ((i % cols) * 18 + 1 + x) * K, ((i // cols) * 18 + 1 + y) * K
                    im.paste(col, (x0, y0, x0 + K, y0 + K))
    im.save(sys.argv[1])
