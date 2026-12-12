"""Draws the backyard enemies (raccoon, corn snake) as char grids.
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
R['raccoon-down-1'] = R['raccoon-down-0'][:13] + [
    '.OssgggwwgggssO.',
    '...OMMO..OMMO...',
    '....OO....OO....',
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
R['raccoon-up-1'] = R['raccoon-up-0'][:13] + [
    '.OssgOMMMMOgssO.',
    '...OMOWWWWOMO...',
    '....O.OMMO.O....',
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
R['raccoon-side-1'] = R['raccoon-side-0'][:13] + [
    '....OMMOssOMMO..',
    '.....OMMO.OO....',
    '......OO........',
]

# ---------------- Corn snake ----------------
# side: faces right, head raised, S-curve body along the ground
R['snake-side-0'] = [
    '................',
    '................',
    '................',
    '..........OOOO..',
    '.........OYooYO.',
    '.........OoEKoYO',
    '.........OroooYOtt'[:16],
    '..........OyyyO.',
    '...........OoO..',
    '..OOOO....OoRO..',
    '.OYooRO..OoRrO..',
    'OoRrooYOOYoRO...',
    'OorRoooYYoorO...',
    'OyyOOyyyyyyO....',
    '.OO..OOOOOO.....',
    '................',
]
R['snake-side-1'] = [
    '................',
    '................',
    '................',
    '..........OOOO..',
    '.........OYooYO.',
    '.........OoEKoYO',
    '.........OroooYO',
    '..........OyyyOtt'[:16],
    '..........OoO...',
    '.........OoRO...',
    'OOO.....OoRrO...',
    'YoRO..OOYoRO....',
    'oRrYOOYYoorO....',
    'yyyyyyyyyyO.....',
    'OOOOOOOOOO......',
    '................',
]
# down: head at the bottom facing the viewer, body coiled behind
R['snake-down-0'] = [
    '................',
    '.....OOOO.......',
    '....OoRRoO......',
    '....OorroYO.....',
    '.....OOoYoO.....',
    '......OoRRoO....',
    '.....OYorroO....',
    '....OYooOOO.....',
    '....OoRRoO......',
    '.....OorroO.....',
    '......OOoYO.....',
    '.....OOYooYOO...',
    '....OYoooooYO...',
    '....OoEKoKEoO...',
    '.....OoyyyoO....',
    '......OOttOO....',
]
R['snake-down-1'] = [
    '................',
    '.......OOOO.....',
    '......OoRRoO....',
    '.....OYorroO....',
    '.....OoYoOO.....',
    '....OoRRoO......',
    '....OorroYO.....',
    '.....OOOooYO....',
    '......OoRRoO....',
    '.....OorroO.....',
    '.....OYoOO......',
    '...OOYooYOO.....',
    '...OYoooooYO....',
    '...OoEKoKEoO....',
    '....OoyyyoO.....',
    '.....OOttOO.....',
]
# up: seen from behind, head at the top
R['snake-up-0'] = [
    '......OOOO......',
    '.....OYooYO.....',
    '....OoYooYoO....',
    '....OoRrrRoO....',
    '.....OoooooO....'[:16],
    '......OoRoO.....',
    '.....OYoroO.....',
    '....OYoOOO......',
    '....OoRRoO......',
    '.....OorroO.....',
    '......OOoYO.....',
    '.......OoRRoO...',
    '......OYorroO...',
    '.....OYooOOO....',
    '.....OorrO......',
    '......OOO.......',
]
R['snake-up-1'] = [
    '......OOOO......',
    '.....OYooYO.....',
    '....OoYooYoO....',
    '....OoRrrRoO....',
    '.....OoooooO....',
    '......OoRoO.....',
    '......OoroYO....',
    '.......OOOoYO...',
    '.......OoRRoO...',
    '......OorroO....',
    '.....OYoOO......',
    '....OoRRoO......',
    '....OorroYO.....',
    '.....OOOooYO....',
    '.......OrrO.....',
    '........OO......',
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
    S = 8
    keys = list(R)
    im = Image.new('RGB', ((16 + 2) * len(keys) * S, 18 * S), '#7fa040')
    for i, k in enumerate(keys):
        for y, row in enumerate(R[k]):
            for x, c in enumerate(row):
                if c != '.':
                    for dy in range(S):
                        for dx in range(S):
                            im.putpixel(((i * 18 + 1 + x) * S + dx, (1 + y) * S + dy), tuple(int(PAL[c][j:j+2], 16) for j in (1, 3, 5)))
    im.save(sys.argv[1])
