"""Anime Joe: over-the-top side-view hero (32x40, faces right). Writes src/art/joeAnime.ts.
Keys joe-anime-<anim>-<n>: idle 0-3, run 0-5, jump 0-1, fall 0-1, punch1/2/3-0..2, blast 0-2 (pose),
ki 0-2 (projectile 20x12), hurt 0-1, victory 0-2. Usage: python tools/gen_joe_anime.py [preview.png]"""
import sys, math
from PIL import ImageDraw
from pixlib import hexc, new, outline, emit, sheet

W, H = 32, 40
C = {k: hexc(v) for k, v in dict(
    skin='#f0c2a0', skinD='#cf9776', hair='#b4b4ba', hairL='#e8e8ee', hairD='#76767e',
    coat='#7a5f4c', coatL='#9e8068', coatD='#4f3d31', tee='#7d93a3', teeD='#566b78',
    jeans='#4a6aa6', jeansL='#6c8ccc', jeansD='#2f4770', shoe='#f2eee4', shoeD='#8d8a82',
    eye='#6fb8d8', eyeW='#ffffff', pupil='#0c2a44', brow='#6b4a1a', mouth='#8a3a3a',
    pad='#c9b49a', glow='#ffe96b', glowW='#fffbe0', ki='#46d8ff', kiD='#1d7fe0', ol='#1b1714').items()}

def line(d, pts, w, col):
    for a, b in zip(pts, pts[1:]): d.line([a, b], fill=col, width=w)
    for p in pts: r = w / 2 - .3; d.ellipse([p[0]-r, p[1]-r, p[0]+r, p[1]+r], fill=col)

def limb(d, pts, w, dark, light):
    line(d, pts, w, dark)
    line(d, [(x - .6, y - .8) for x, y in pts], max(1, w - 2), light)

def poly(d, pts, col): d.polygon([(round(x), round(y)) for x, y in pts], fill=col)

def joe(hip=(13, 27), chest=(15, 17), head=(16, 10), back_arm=None, front_arm=None,
        back_leg=None, front_leg=None, flap=3.0, phase=0.0, sway=1.0, fist=None, eyes='open', mouth='grin',
        glow=False, flash=None, tilt=0):
    im = new(W, H); d = ImageDraw.Draw(im)
    hx, hy = hip; cx, cy = chest; px, py = head
    back_arm = back_arm or [(cx - 1, cy + 1), (cx - 4, cy + 5), (cx - 5, cy + 10)]
    front_arm = front_arm or [(cx + 2, cy + 1), (cx + 6, cy + 4), (cx + 8, cy + 2)]
    back_leg = back_leg or [(hx, hy), (hx - 2, hy + 6), (hx - 4, 38)]
    front_leg = front_leg or [(hx, hy), (hx + 3, hy + 6), (hx + 5, 38)]
    def leg(pts, back):
        limb(d, pts, 5, C['jeansD'] if back else C['jeans'], C['jeans'] if back else C['jeansL'])
        fx, fy = pts[-1]; d.rectangle([fx - 2, fy - 1, fx + 3, fy + 1], fill=C['shoe']); d.line([fx - 2, fy + 1, fx + 3, fy + 1], fill=C['shoeD'])
    def arm(pts, back):
        limb(d, pts, 4, C['coatD'] if back else C['coat'], C['coat'] if back else C['coatL'])
        hx_, hy_ = pts[-1]; d.ellipse([hx_ - 2, hy_ - 2, hx_ + 1, hy_ + 1], fill=C['skin'])
    # long coat tails streaming behind (flap = how far they fly)
    def tail():
        t = [(hx - 2, cy + 4), (hx - 3 - flap, cy + 8 + math.sin(phase) * 2), (hx - 6 - flap * 2, cy + 10 + math.sin(phase + 1) * 3),
             (hx - 9 - flap * 2.4, cy + 15 + math.sin(phase + 2) * 3), (hx - 4 - flap, hy + 9), (hx + 3, hy + 6), (hx + 4, cy + 4)]
        poly(d, t, C['coatD']); poly(d, [(a + 1, b - 1) for a, b in t[:3]] + [(hx + 3, hy + 3), (hx + 4, cy + 4)], C['coat'])
        d.line([t[1], t[3]], fill=C['coatD'])
    arm(back_arm, True); leg(back_leg, True); tail()
    # torso: coat with tee strip and lapels
    line(d, [chest, hip], 9, C['coat']); line(d, [(cx - 3, cy), (hx - 3, hy)], 2, C['coatL'])
    line(d, [(cx + 2, cy + 1), (hx + 2, hy - 2)], 3, C['tee']); line(d, [(cx + 3, cy + 2), (hx + 3, hy - 2)], 1, C['teeD'])
    d.line([(cx - 3, hy), (hx + 4, hy)], fill=C['coatD'])  # belt
    leg(front_leg, False)
    # huge shoulder pad highlight
    d.ellipse([cx - 5, cy - 2, cx + 1, cy + 4], fill=C['coatL']); d.ellipse([cx - 4, cy - 1, cx - 1, cy + 1], fill=C['pad'])
    d.point((cx - 3, cy - 1), fill=C['glowW'])
    # head + spiky hair
    d.ellipse([px - 5, py - 5, px + 5, py + 5], fill=C['skin']); d.rectangle([px - 1, py + 4, px + 2, py + 7], fill=C['skinD'])
    s = math.sin(phase) * sway
    s *= .5
    spikes = [((px - 5, py - 2), (px - 9 - s, py - 3 + s), (px - 4, py - 5)), ((px - 4, py - 5), (px - 8 - s, py - 8), (px - 1, py - 7)),
              ((px - 2, py - 6), (px - 3 - s, py - 11), (px + 2, py - 7)), ((px + 1, py - 6), (px + 4 + s * .5, py - 11), (px + 5, py - 5))]
    d.pieslice([px - 6, py - 7, px + 6, py + 4], 180, 360, fill=C['hair'])
    # hair covering the back of the head down to the nape
    d.ellipse([px - 6, py - 5, px, py + 5], fill=C['hair']); d.rectangle([px - 5, py + 2, px - 1, py + 5], fill=C['hair'])
    d.line([(px - 5, py), (px - 5, py + 4)], fill=C['hairD']); d.line([(px - 3, py - 2), (px - 2, py + 3)], fill=C['hairL'])
    for sp in spikes: poly(d, sp, C['hair'])
    for sp in spikes: d.line([sp[0], sp[1]], fill=C['hairD']); d.point((round((sp[1][0] + sp[2][0]) / 2), round((sp[1][1] + sp[2][1]) / 2) + 1), fill=C['hairL'])
    d.line([(px - 1, py - 8), (px, py - 10)], fill=C['hairL'])
    d.polygon([(px + 3, py - 5), (px + 6, py - 2), (px + 5, py - 5)], fill=C['hair'])  # fringe
    # big anime eye + angry brow
    ex, ey = px + 2, py
    if eyes == 'open':
        d.rectangle([ex + 1, ey - 1, ex + 3, ey + 1], fill=C['eyeW']); d.rectangle([ex + 2, ey - 1, ex + 3, ey + 1], fill=C['eye'])
        d.point((ex + 3, ey), fill=C['pupil'])
    elif eyes == 'closed': d.line([(ex, ey), (ex + 3, ey - 1)], fill=C['pupil'])
    elif eyes == 'hurt':
        d.line([(ex, ey - 1), (ex + 3, ey + 2)], fill=C['pupil']); d.line([(ex, ey + 2), (ex + 3, ey - 1)], fill=C['pupil'])
    d.line([(ex, ey - 3), (ex + 4, ey - 3 + (1 if eyes == 'open' else 0))], fill=C['brow'], width=1)
    my = py + 3
    if mouth == 'grin': d.line([(ex + 1, my), (ex + 4, my)], fill=C['mouth']); d.point((ex + 3, my - 1), fill=C['eyeW'])
    elif mouth == 'shout': d.rectangle([ex + 1, my - 1, ex + 4, my + 2], fill=C['mouth']); d.line([(ex + 1, my - 1), (ex + 4, my - 1)], fill=C['eyeW'])
    elif mouth == 'frown': d.line([(ex + 1, my + 1), (ex + 4, my)], fill=C['mouth'])
    arm(front_arm, False)
    if fist:  # fist glow
        fx, fy = front_arm[-1]; d.ellipse([fx - 3, fy - 3, fx + 3, fy + 3], outline=C['glow'])
    im = outline(im, C['ol'])
    d = ImageDraw.Draw(im)
    if glow:
        for a in range(0, 360, 45):
            gx, gy = cx + math.cos(math.radians(a + phase * 20)) * 15, cy + 4 + math.sin(math.radians(a + phase * 20)) * 17
            if 0 <= gx < W and 0 <= gy < H and im.getpixel((int(gx), int(gy)))[3] == 0: d.point((int(gx), int(gy)), fill=C['glow'])
    if flash:  # impact star
        fx, fy = flash
        d.polygon([(fx, fy - 5), (fx + 1, fy - 1), (fx + 5, fy), (fx + 1, fy + 1), (fx, fy + 5), (fx - 1, fy + 1), (fx - 5, fy), (fx - 1, fy - 1)], fill=C['glowW'])
        d.point((fx, fy), fill=C['glow'])
    return im

F = {}
# idle: hair + coat flutter, knees bob
for i in range(4):
    p = i * math.pi / 2; b = round(math.sin(p))
    F[f'idle-{i}'] = joe(hip=(13, 27 + (b > 0)), chest=(15, 17 + (b > 0)), head=(16, 10 + (b > 0)), flap=2.5 + math.sin(p) * 1.5, phase=p, sway=1.5,
                         front_arm=[(17, 18 + (b > 0)), (21, 22), (23, 20 - b)])
# run: 6 frames, forward lean, long streaming coat
for i in range(6):
    p = i * math.pi / 3; sx = math.sin(p) * 8; lift = max(0, math.cos(p)) * 5
    bl = [(13, 27), (13 + sx * .3 - 3, 33 - lift * .3), (13 - sx, 38 - lift * 1.2 + 0)]
    fl = [(13, 27), (13 - sx * .3 + 4, 33 - max(0, -math.cos(p)) * 2), (13 + sx, 38 - max(0, -math.cos(p)) * 5)]
    bl[-1] = (bl[-1][0], min(38, bl[-1][1])); fl[-1] = (fl[-1][0], min(38, fl[-1][1]))
    ar = math.sin(p) * 5
    F[f'run-{i}'] = joe(hip=(12, 27 - round(abs(math.cos(p)))), chest=(16, 17), head=(19, 10), back_leg=bl, front_leg=fl, flap=6, phase=p * 2, sway=2.5,
                       back_arm=[(15, 18), (11 + ar * .3, 22), (8 + ar, 25)], front_arm=[(19, 18), (22 - ar * .3, 22), (24 - ar, 24)], mouth='shout')
F['jump-0'] = joe(hip=(14, 25), chest=(15, 15), head=(16, 8), back_leg=[(14, 25), (10, 29), (9, 35)], front_leg=[(14, 25), (19, 28), (17, 33)], front_arm=[(17, 16), (21, 12), (24, 7)],
                  back_arm=[(14, 16), (11, 12), (9, 8)], flap=5, sway=-2)
F['jump-1'] = joe(hip=(14, 25), chest=(15, 15), head=(16, 8), back_leg=[(14, 25), (11, 30), (8, 34)], front_leg=[(14, 25), (18, 29), (16, 34)], front_arm=[(17, 16), (22, 13), (25, 10)],
                  back_arm=[(14, 16), (10, 14), (7, 12)], flap=3, sway=-1)
F['fall-0'] = joe(hip=(14, 23), chest=(15, 14), head=(16, 7), back_leg=[(14, 23), (11, 30), (10, 37)], front_leg=[(14, 23), (18, 30), (19, 37)], front_arm=[(17, 15), (21, 10), (23, 5)],
                  back_arm=[(14, 15), (10, 10), (8, 5)], flap=-1, sway=3, mouth='shout')
F['fall-1'] = joe(hip=(14, 24), chest=(15, 15), head=(16, 8), back_leg=[(14, 24), (11, 31), (10, 38)], front_leg=[(14, 24), (18, 31), (19, 38)], front_arm=[(17, 16), (22, 12), (24, 8)],
                  back_arm=[(14, 16), (9, 12), (7, 8)], flap=-2, sway=3.5, mouth='shout')
# punch combo: wind-up, strike (impact flash), recover
st = dict(back_leg=[(13, 27), (9, 33), (6, 38)], front_leg=[(13, 27), (19, 32), (21, 38)])
F['punch1-0'] = joe(chest=(14, 17), head=(15, 10), front_arm=[(16, 18), (12, 21), (11, 18)], flap=2, **st)
F['punch1-1'] = joe(chest=(17, 17), head=(18, 10), front_arm=[(19, 18), (25, 18), (30, 18)], flap=5, fist=True, flash=(29, 18), mouth='shout', **st)
F['punch1-2'] = joe(chest=(16, 17), head=(17, 10), front_arm=[(18, 18), (23, 19), (26, 18)], flap=4, **st)
F['punch2-0'] = joe(chest=(14, 17), head=(15, 10), back_arm=[(13, 18), (10, 21), (9, 18)], front_arm=[(16, 18), (20, 22), (22, 21)], flap=2, **st)
F['punch2-1'] = joe(chest=(17, 17), head=(18, 10), back_arm=[(15, 18), (22, 18), (29, 16)], front_arm=[(19, 18), (21, 22), (22, 21)], flap=5, fist=True, flash=(29, 16), mouth='shout', **st)
F['punch2-2'] = joe(chest=(16, 17), head=(17, 10), back_arm=[(15, 18), (20, 19), (25, 18)], flap=4, **st)
F['punch3-0'] = joe(chest=(13, 18), head=(14, 11), front_arm=[(15, 19), (13, 24), (14, 28)], back_leg=[(12, 27), (8, 33), (5, 38)], front_leg=[(12, 27), (17, 33), (19, 38)], flap=1)
F['punch3-1'] = joe(hip=(14, 25), chest=(17, 15), head=(19, 8), front_arm=[(19, 16), (23, 10), (25, 3)], back_arm=[(15, 16), (12, 19), (11, 22)],
                    back_leg=[(14, 25), (11, 31), (9, 36)], front_leg=[(14, 25), (19, 29), (20, 34)], flap=7, fist=True, flash=(26, 4), mouth='shout', glow=True)
F['punch3-2'] = joe(hip=(14, 26), chest=(16, 16), head=(17, 9), front_arm=[(18, 17), (22, 12), (24, 9)], back_leg=[(14, 26), (11, 32), (8, 37)], front_leg=[(14, 26), (18, 32), (20, 38)], flap=4)
# ki blast: charge two hands, fire
F['blast-0'] = joe(chest=(14, 17), head=(15, 10), front_arm=[(16, 18), (14, 22), (11, 22)], back_arm=[(14, 19), (12, 23), (10, 22)], flap=2, glow=True, mouth='shout', **st)
F['blast-1'] = joe(chest=(14, 17), head=(15, 10), front_arm=[(16, 18), (21, 20), (22, 22)], back_arm=[(14, 19), (18, 22), (21, 23)], flap=6, glow=True, fist=True, mouth='shout', **st)
F['blast-2'] = joe(chest=(17, 17), head=(18, 10), front_arm=[(19, 18), (25, 19), (30, 19)], back_arm=[(17, 19), (23, 21), (29, 21)], flap=8, glow=True, fist=True, mouth='shout', **st)
# hurt
F['hurt-0'] = joe(chest=(12, 18), head=(11, 11), eyes='hurt', mouth='frown', flap=-1, sway=3, back_arm=[(11, 19), (7, 16), (5, 12)], front_arm=[(14, 19), (19, 17), (21, 13)],
                  back_leg=[(13, 27), (12, 33), (10, 38)], front_leg=[(13, 27), (17, 33), (19, 38)])
F['hurt-1'] = joe(hip=(12, 28), chest=(10, 19), head=(8, 13), eyes='hurt', mouth='frown', flap=-2, sway=-3, phase=2, back_arm=[(9, 20), (5, 22), (3, 26)], front_arm=[(12, 20), (17, 23), (19, 27)],
                  back_leg=[(12, 28), (9, 33), (6, 38)], front_leg=[(12, 28), (16, 33), (18, 38)])
# victory: fist to the sky, sparkles
for i in range(3):
    p = i * 2.1
    F[f'victory-{i}'] = joe(chest=(15, 17), head=(16, 10), front_arm=[(17, 18), (21, 12 - i), (23, 5 - i * 2)], back_arm=[(14, 19), (11, 22), (13, 26)], flap=3 + i, phase=p, sway=2, glow=True, fist=True,
                            eyes='open', mouth='shout', back_leg=[(13, 27), (9, 33), (7, 38)], front_leg=[(13, 27), (18, 33), (20, 38)])

# ki projectile: comet with white core (20x12)
def ki(n):
    im = new(20, 12); d = ImageDraw.Draw(im); r = 4 + (n == 1)
    for k in range(6):  # trail
        d.ellipse([2 + k * 1 - (n % 2), 6 - (5 - k) // 2 - 1, 8 + k, 6 + (5 - k) // 2 + 1], fill=C['kiD'] if k % 2 == 0 else C['ki'])
    d.ellipse([20 - 2 * r - 2, 6 - r, 18, 6 + r], fill=C['kiD']); d.ellipse([20 - 2 * r, 6 - r + 1, 17, 6 + r - 1], fill=C['ki'])
    d.ellipse([20 - 2 * r + 1, 6 - 2, 16, 6 + 2], fill=C['glowW'])
    for sx, sy in [(3 + n * 2, 1), (6 + n, 10), (9 - n, 2)]: d.point((sx, sy), fill=C['glowW'])
    return outline(im, hexc('#12497a'))
for n in range(3): F[f'ki-{n}'] = ki(n)

if __name__ == '__main__':
    emit(F, 'joe-anime-', 'src/art/joeAnime.ts', 'tools/gen_joe_anime.py (edit the script). Anime Joe, 32x40 side view facing right (flip for left); ki-* is the 20x12 beam projectile.',
         'JOE_ANIME', 'makeJoeAnimeTextures', 'joe-anime-')
    if len(sys.argv) > 1:
        rows = [[F[f'idle-{i}'] for i in range(4)] + [F[f'jump-{i}'] for i in range(2)] + [F[f'fall-{i}'] for i in range(2)],
                [F[f'run-{i}'] for i in range(6)], [F[f'punch{a}-{b}'] for a in (1, 2, 3) for b in range(3)],
                [F[f'blast-{i}'] for i in range(3)] + [F[f'ki-{i}'] for i in range(3)] + [F[f'hurt-{i}'] for i in range(2)] + [F[f'victory-{i}'] for i in range(3)]]
        sheet(rows, sys.argv[1], S=3)
