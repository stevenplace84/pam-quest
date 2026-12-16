"""Septic tank boss (64x80) + 2-layer sewer stage tiles. Writes src/art/septicBoss.ts and src/art/septicStage.ts.
Keys septic-<anim>-<n>: idle 0-3, tele 0-2, ball 0-2 (16x16), slam 0-3, wave 0-1 (64x20 ground wave), hurt 0-1, rage 0-1, melt 0-4.
Stage keys: septic-far, septic-near (64x180 tiles, repeat horizontally; near has transparent top).
Usage (from repo root): python tools/gen_septic_boss.py [preview.png]"""
import sys, math, random
sys.path.insert(0, 'tools')
from PIL import ImageDraw
from pixlib import hexc, new, outline, emit, sheet

W, H = 64, 80
C = {k: hexc(v) for k, v in dict(
    s1='#5f6b2a', s2='#7d8a35', s3='#a2b04a', s4='#d1dc7a', sD='#3f4a1e', brown='#5a4527', brownL='#7a5f35',
    eyeW='#f3f1da', pupil='#1d1d2a', tear='#8fd8e8', mouth='#2a1a14', tongue='#9a4a4a', tooth='#e8e2bb',
    lid='#8c9099', lidL='#c1c5cc', lidD='#4e5259', rust='#8a5a3a', ol='#222a12').items()}

def blob(d, cx, cy, rx, ry, col): d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=col)

def boss(sq=1.0, ph=0.0, eyes='sad', mouth='frown', arm=0, lean=0, melt=0.0, crown_tilt=0, wide=1.0):
    im = new(W, H); d = ImageDraw.Draw(im)
    base = 78; top = 22 + (1 - sq) * 40 + melt * 40
    h = base - top; cx = 32 + lean
    wob = lambda k: math.sin(ph + k) * 1.5
    # main sludge mound: stacked, wobbling ellipse layers (dark outer -> light inner)
    for i, col in enumerate(('s1', 's2')):
        inset = i * 2
        for k in range(12):
            t = k / 11; y = top + t * h
            rw = (14 + 20 * math.sin(min(1, t * 1.15 + .08) * math.pi / 2) ** .8) * wide * (1 + melt * .6) + wob(k * .7) - inset
            d.ellipse([cx - rw - lean * t, y - 4, cx + rw - lean * t, y + 6], fill=C[col])
    # lumpy top + highlights
    for ox, oy, r in ((-8, 4, 6), (6, 2, 7), (-1, 0, 8)): blob(d, cx + ox, top + 10 + oy, r, r - 1, C['s2'])
    blob(d, cx - 9, top + 18, 4, 7, C['s3']); blob(d, cx - 10, top + 15, 2, 3, C['s4']); blob(d, cx + 12, top + 40 * sq, 3, 5, C['s3'])
    for dx in (-18, -8, 10, 20):  # bubbles / chunks
        blob(d, cx + dx, top + 28 + (dx % 7) * 3 * sq, 2, 2, C['brown']); d.point((cx + dx - 1, top + 27 + (dx % 7) * 3 * sq), fill=C['brownL'])
    # drips and puddle
    for dx, ln in ((-24, 7), (-12, 4), (15, 6), (26, 5)): d.rectangle([cx + dx, base - 10, cx + dx + 2, base - 10 + ln + melt * 4], fill=C['s2'])
    d.ellipse([cx - 31 * (1 + melt), base - 5, cx + 31 * (1 + melt), base + 1], fill=C['s1'])
    # arms: arm=0 rest, 1 cocked back, 2 raised high, 3 slammed down
    ay = {0: 8, 1: 0, 2: -14, 3: 18}[arm]
    if melt < .6:
        for sgn in (-1, 1):
            sx = cx + sgn * 24; sy = top + 26
            ex = sx + sgn * (8 if arm != 1 or sgn > 0 else 3); ey = sy + ay + 6
            d.line([(sx, sy), (ex, ey)], fill=C['s2'], width=9); d.line([(sx - 1, sy - 1), (ex - 1, ey - 1)], fill=C['s3'], width=3)
            blob(d, ex, ey, 5, 5, C['s2']); blob(d, ex - 1, ey - 1, 2, 2, C['s3'])
    # face
    ey = top + 16 + melt * 6; fy = ey
    for sx in (-9, 9):
        ex = cx + sx; blob(d, ex, ey, 7, 8 - melt * 3, C['eyeW'])
        if eyes == 'sad':
            blob(d, ex, ey + 2, 4, 4, C['pupil']); d.point((ex - 1, ey), fill=C['eyeW']); d.point((ex - 2, ey + 1), fill=C['eyeW'])
            d.line([(ex + sgn_ if (sgn_ := (-1 if sx < 0 else 1)) else 0, ey + 9), (ex + sgn_, ey + 13)], fill=C['tear'], width=2)
            d.line([(ex - 8 * (1 if sx < 0 else -1) * -1 if False else ex - 7, ey - 9 + (3 if sx < 0 else 0)), (ex + 7, ey - 9 + (0 if sx < 0 else 3))], fill=C['sD'], width=2)  # sad brows
        elif eyes == 'angry':
            blob(d, ex, ey + 1, 3, 3, C['pupil']); d.point((ex - 1, ey), fill=hexc('#ff5a3a'))
            d.line([(ex - 7, ey - 9 + (0 if sx < 0 else 5)), (ex + 7, ey - 9 + (5 if sx < 0 else 0))], fill=C['sD'], width=3)
        elif eyes == 'shut':
            d.rectangle([ex - 7, ey - 8, ex + 7, ey + 8], fill=C['s2'])
            d.line([(ex - 5, ey - 3), (ex + 5, ey + 3)], fill=C['pupil'], width=2); d.line([(ex - 5, ey + 3), (ex + 5, ey - 3)], fill=C['pupil'], width=2)
    my = ey + 17
    if mouth == 'frown': d.arc([cx - 8, my - 2, cx + 8, my + 8], 200, 340, fill=C['mouth'], width=2)
    elif mouth == 'open':
        blob(d, cx, my + 2, 9, 7, C['mouth']); blob(d, cx, my + 5, 5, 3, C['tongue']); d.rectangle([cx - 7, my - 3, cx - 5, my], fill=C['tooth']); d.rectangle([cx + 5, my - 3, cx + 7, my], fill=C['tooth'])
    elif mouth == 'wail': blob(d, cx, my + 1, 6, 5, C['mouth']); d.rectangle([cx - 2, my + 2, cx + 2, my + 5], fill=C['tongue'])
    elif mouth == 'roar':
        blob(d, cx, my, 11, 8, C['mouth']); d.rectangle([cx - 9, my - 6, cx - 7, my - 2], fill=C['tooth']); d.rectangle([cx + 7, my - 6, cx + 9, my - 2], fill=C['tooth']); blob(d, cx, my + 3, 6, 3, C['tongue'])
    # manhole-lid crown (tilted disc): rim, rings, holes
    ly = top - 3 + wob(3) + melt * 6; lx = cx + crown_tilt * 2
    d.ellipse([lx - 14, ly - 6 + crown_tilt, lx + 14, ly + 6 - crown_tilt], fill=C['lidD']); d.ellipse([lx - 14, ly - 8, lx + 14, ly + 3], fill=C['lid'])
    d.ellipse([lx - 10, ly - 6, lx + 10, ly + 1], outline=C['lidD']); d.ellipse([lx - 5, ly - 5, lx + 5, ly - 1], fill=C['lidL'])
    for hx in (-8, -3, 3, 8): d.point((lx + hx, ly - 3), fill=C['lidD'])
    d.line([(lx - 12, ly - 4), (lx - 6, ly - 7)], fill=C['lidL']); d.point((lx + 10, ly - 1), fill=C['rust'])
    d.line([(lx - 9, ly + 3), (lx - 9, ly + 6)], fill=C['s3'])  # slime dripping off the lid
    return outline(im, C['ol'])

def tint(im, mul, add=(0, 0, 0)):
    o = im.copy(); px = o.load()
    for y in range(o.size[1]):
        for x in range(o.size[0]):
            p = px[x, y]
            if p[3]: px[x, y] = tuple(min(255, int(p[i] * mul[i] + add[i])) for i in range(3)) + (255,)
    return o

F = {}
for i in range(4): F[f'idle-{i}'] = boss(sq=1 + math.sin(i * math.pi / 2) * .03, ph=i * math.pi / 2, wide=1 + math.cos(i * math.pi / 2) * .03)
F['tele-0'] = boss(sq=.95, arm=1, lean=-2, mouth='open', eyes='angry')
F['tele-1'] = boss(sq=1.0, arm=2, lean=-3, mouth='open', eyes='angry', wide=1.08)
F['tele-2'] = boss(sq=1.04, arm=2, lean=-1, mouth='roar', eyes='angry', wide=1.1, ph=1)
F['slam-0'] = boss(sq=1.05, arm=2, lean=-3, mouth='roar', eyes='angry', crown_tilt=-2)
F['slam-1'] = boss(sq=.92, arm=3, lean=3, mouth='roar', eyes='angry', wide=1.12, crown_tilt=2)
F['slam-2'] = boss(sq=.85, arm=3, lean=4, mouth='open', eyes='angry', wide=1.2, crown_tilt=3)
F['slam-3'] = boss(sq=.95, arm=0, lean=1, mouth='frown', eyes='sad', wide=1.05)
F['hurt-0'] = boss(sq=.88, mouth='wail', eyes='shut', wide=1.12, lean=-2, crown_tilt=-3)
F['hurt-1'] = boss(sq=.93, mouth='wail', eyes='shut', wide=1.05, lean=2, crown_tilt=3, ph=2)
for i in range(2):
    b = boss(sq=1.02, ph=i * 2, mouth='roar', eyes='angry', arm=2 * i, wide=1.06)
    F[f'rage-{i}'] = tint(b, (1.25, .6, .55), (25, 0, 0))
    px = F[f'rage-{i}'].load()
    for sx in (-10, 10):  # steam puffs
        ImageDraw.Draw(F[f'rage-{i}']).ellipse([32 + sx * 2 - 2 - i, 4 - i * 2, 32 + sx * 2 + 2 + i, 8 - i * 2 + 2], outline=hexc('#e8e8e8'))
for i, m in enumerate((.0, .2, .45, .7, .92)):
    F[f'melt-{i}'] = boss(sq=1 - m * .7, melt=m, eyes='shut' if i > 1 else 'sad', mouth='wail', crown_tilt=i - 1, wide=1 + m * .3)
# slime ball 16x16 and ground wave 64x20
for n in range(3):
    im = new(16, 16); d = ImageDraw.Draw(im); r = 6 + (n == 1) - (n == 2)
    d.ellipse([8 - r, 8 - r + (n == 2), 8 + r, 8 + r + (n == 2) * 2], fill=C['s2']); d.ellipse([8 - r + 1, 8 - r + 1, 8 + r - 2, 8 + r - 2], fill=C['s3'])
    d.ellipse([4, 4, 7, 6], fill=C['s4']); d.point((11 + n, 10), fill=C['brown']); d.rectangle([13, 6 + n, 15, 7 + n], fill=C['s2'])
    F[f'ball-{n}'] = outline(im, C['ol'])
for n in range(2):
    im = new(64, 20); d = ImageDraw.Draw(im)
    for x in range(0, 64, 2):
        hgt = 5 + 5 * math.sin(x / 6 + n * math.pi) * (x / 64) + (x / 64) * 5
        d.rectangle([x, 20 - hgt, x + 1, 19], fill=C['s2']); d.point((x, 20 - hgt), fill=C['s4'])
    F[f'wave-{n}'] = outline(im, C['ol'])

# ---- stage: two parallax tiles (64x180) ----
rnd = random.Random(7)
def stage():
    far = new(64, 180); d = ImageDraw.Draw(far)
    d.rectangle([0, 0, 63, 179], fill=hexc('#1b2220'))
    for y in range(0, 180, 8):  # brick courses
        for x in range((y // 8 % 2) * 8 - 8, 64, 16):
            sh = rnd.choice(['#232d2a', '#27322e', '#1f2926']); d.rectangle([x + 1, y + 1, x + 14, y + 6], fill=hexc(sh))
    d.rectangle([0, 44, 63, 58], fill=hexc('#2d3a37')); d.rectangle([0, 46, 63, 48], fill=hexc('#4a5c57')); d.rectangle([0, 56, 63, 58], fill=hexc('#18211f'))  # far pipe
    for x in (10, 42): d.rectangle([x, 42, x + 3, 60], fill=hexc('#3a4a46'))
    d.rectangle([0, 100, 63, 110], fill=hexc('#26312e')); d.rectangle([0, 102, 63, 103], fill=hexc('#3d4f4a'))
    for x, y in ((20, 70), (50, 120)): d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=hexc('#5f7a2e')); d.point((x - 1, y - 1), fill=hexc('#b6d36a'))  # glowing moss
    for y in range(0, 180, 4): d.line([(0, y), (63, y)], fill=(0, 0, 0, 0)) if False else None
    near = new(64, 180); d = ImageDraw.Draw(near)
    d.rectangle([0, 18, 63, 38], fill=hexc('#35403b')); d.rectangle([0, 20, 63, 23], fill=hexc('#5b6b64')); d.rectangle([0, 34, 63, 38], fill=hexc('#1b2320'))  # ceiling pipe
    for x in (0, 32): d.rectangle([x + 28, 16, x + 33 - 28 + 28 if False else x + 33, 40], fill=hexc('#2a342f')); d.rectangle([x + 28, 16, x + 29, 40], fill=hexc('#5b6b64'))
    d.rectangle([14, 38, 17, 50], fill=hexc('#6b8a2a')); d.rectangle([13, 50, 18, 55], fill=hexc('#9fbf3c')); d.point((14, 52), fill=hexc('#e1f59a'))  # slime drip
    d.rectangle([44, 38, 46, 46], fill=hexc('#6b8a2a')); d.ellipse([43, 46, 47, 50], fill=hexc('#9fbf3c'))
    d.rectangle([0, 148, 63, 179], fill=hexc('#2c3532'))  # walkway grating
    d.rectangle([0, 148, 63, 150], fill=hexc('#5b6b64'))
    for x in range(0, 64, 8): d.rectangle([x, 152, x + 5, 160], fill=hexc('#171d1b'))
    for x in range(0, 64, 8): d.rectangle([x, 164, x + 5, 172], fill=hexc('#171d1b'))
    d.rectangle([0, 176, 63, 179], fill=hexc('#6b8a2a'))
    for x in (6, 31, 52): d.ellipse([x, 148, x + 7, 151], fill=hexc('#6b8a2a'))  # slime puddles
    return far, near
far, near = stage()
if __name__ == '__main__':
    emit(F, 'septic-', 'src/art/septicBoss.ts', 'tools/gen_septic_boss.py (edit the script). Septic tank boss 64x80 + ball 16x16 + wave 64x20.',
         'SEPTIC', 'makeSepticBossTextures', 'septic-')
    emit({'far': far, 'near': near}, 'septic-', 'src/art/septicStage.ts', 'tools/gen_septic_boss.py (edit the script). Sewer side-view stage: 64x180 tiles for 2 parallax layers (far, near); tile horizontally.',
         'SEPTIC_STAGE', 'makeSepticStageTextures', 'septic-')
    if len(sys.argv) > 1:
        rows = [[F[f'idle-{i}'] for i in range(4)] + [F[f'tele-{i}'] for i in range(3)], [F[f'slam-{i}'] for i in range(4)] + [F[f'hurt-{i}'] for i in range(2)],
                [F[f'rage-{i}'] for i in range(2)] + [F[f'melt-{i}'] for i in range(5)],
                [F[f'ball-{i}'] for i in range(3)] + [F[f'wave-{i}'] for i in range(2)] + [far, near]]
        sheet(rows, sys.argv[1], S=2, pad=4)
