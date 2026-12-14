#!/usr/bin/env python3
"""Generates src/art/mower.ts: sit-down riding mower (parked), Pam riding it (4-frame wobble loop),
mount animation (stand -> sit, 4 frames; play reversed to dismount) in down/up/side, and grass-clipping flecks.
Side faces right; flip for left. Usage: python3 tools/gen_mower.py [preview.png]"""
import sys, json
W, H = 24, 24
src = open('tools/gen_pam_water.py').read().split('\n')
exec('\n'.join(l for l in src[5:19] if l.startswith(('HEAD_', 'BODY_', 'LEGS_', 'ARM_'))))
G = lambda: [['.'] * W for _ in range(H)]
def put(g, art, dx, dy):
    for y, row in enumerate(art):
        for x, ch in enumerate(row):
            if ch != '.' and 0 <= x + dx < W and 0 <= y + dy < H: g[y + dy][x + dx] = ch
def r(g, x, y, w, h, c):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if 0 <= xx < W and 0 <= yy < H: g[yy][xx] = c
def p(g, x, y, c): r(g, x, y, 1, 1, c)
def tire_v(g, x, y, w, h, t):  # vertical tire with scrolling tread
    r(g, x, y, w, h, 'k')
    for i in range(h):
        if (i + t) % 2 == 0: r(g, x, y + i, w, 1, 't')
def disc(g, cx, cy, rad, c):
    for yy in range(H):
        for xx in range(W):
            if (xx + .5 - cx) ** 2 + (yy + .5 - cy) ** 2 <= rad * rad: g[yy][xx] = c
def wheel_side(g, cx, cy, rad, t):
    disc(g, cx, cy, rad, 'k'); disc(g, cx, cy, rad * .55, 'w'); p(g, int(cx - .5), int(cy - .5), 'W')
    import math
    for k in range(3):  # rotating tread nicks
        a = (k * 2.094) + t * .9
        p(g, int(cx + (rad - .6) * math.cos(a)), int(cy + (rad - .6) * math.sin(a)), 't')
def hood(g, x, y, w, h):
    r(g, x, y, w, h, 'g'); r(g, x, y, w, 1, 'l'); r(g, x, y + h - 1, w, 1, 'G')

def down(b, t, pam, seat=False, pose=None):
    g = G()
    tire_v(g, 0, 9, 4, 8, t); tire_v(g, 20, 9, 4, 8, t); r(g, 0, 8, 4, 1, 'G'); r(g, 20, 8, 4, 1, 'G')
    r(g, 4, 12, 16, 5, 'G')
    if seat: r(g, 6, 8, 12, 8, 'z'); r(g, 7, 9, 10, 6, 'Z')
    if pam:
        hd, by = pose if pose else (3 + b, 11 + b)
        put(g, HEAD_DOWN, 4, hd); put(g, BODY_DOWN, 4, by)
        if pose: put(g, LEGS_FRONT, 4, by + 6)
    hood(g, 6, 16, 12, 6); r(g, 9, 21, 6, 1, 'k'); r(g, 9, 18, 6, 2, 'G'); p(g, 7, 19, 'y'); p(g, 16, 19, 'y'); r(g, 11, 17, 2, 1, 'y')
    tire_v(g, 2, 16, 3, 6, t); tire_v(g, 19, 16, 3, 6, t); r(g, 5, 19, 2, 2, 'G'); r(g, 17, 19, 2, 2, 'G')
    r(g, 8, 14 + b, 8, 1, 'k'); r(g, 11, 15, 2, 1, 'G')
    if pam and not pose: p(g, 8, 14 + b, 'S'); p(g, 15, 14 + b, 'S')
    return g

def up(b, t, pam, seat=False, pose=None):
    g = G()
    hood(g, 7, 0, 10, 6); r(g, 10, 1, 4, 1, 'G'); tire_v(g, 2, 0, 3, 6, t); tire_v(g, 19, 0, 3, 6, t); r(g, 5, 2, 2, 2, 'G'); r(g, 17, 2, 2, 2, 'G')
    if seat: r(g, 6, 8, 12, 8, 'z'); r(g, 7, 9, 10, 6, 'Z')
    if pam:
        hd, by = pose if pose else (4 + b, 12 + b)
        put(g, HEAD_UP, 4, hd); put(g, BODY_UP, 4, by)
        if pose: put(g, LEGS_FRONT, 4, by + 6)
    r(g, 5, 17, 14, 5, 'g'); r(g, 5, 17, 14, 1, 'l'); r(g, 5, 21, 14, 1, 'G')
    for x in (8, 11, 14): r(g, x, 19, 2, 1, 'G')  # engine vents
    tire_v(g, 0, 12, 4, 10, t); tire_v(g, 20, 12, 4, 10, t); r(g, 0, 11, 4, 1, 'G'); r(g, 20, 11, 4, 1, 'G')
    if not pam: r(g, 9, 14, 6, 3, 'k')  # parked: seat back, shown above
    return g

def side(b, t, pam, seat=False, pose=None):
    g = G()
    r(g, 4, 14, 13, 5, 'G'); hood(g, 14, 15, 9, 4); p(g, 22, 16, 'y'); r(g, 22, 17, 1, 2, 'k')
    wheel_side(g, 20, 20, 3, t)
    r(g, 3, 10, 5, 2, 'z') if seat or pam else None
    if seat or pam: r(g, 3, 6, 2, 6, 'z'); r(g, 5, 11, 6, 2, 'Z')
    if pam:
        hd, by = pose if pose else (0 + b, 6 + b)
        put(g, HEAD_SIDE, 0, hd); put(g, BODY_SIDE, 0, by)
        if pose: put(g, LEGS_SIDE, 0, by + 6)
        else:
            r(g, 8, 11 + b, 6, 2, 'D'); r(g, 12, 13 + b, 2, 4, 'S'); r(g, 12, 17, 4, 1, 'B')
            r(g, 9, 9 + b, 5, 1, 'S')
    r(g, 14, 9 + b, 1, 7, 'G'); r(g, 13, 8 + b, 3, 1, 'k')
    wheel_side(g, 7, 18, 5, t); r(g, 1, 11, 11, 2, 'G') if False else r(g, 2, 12, 11, 1, 'G')
    return g
VIEWS = {'down': down, 'up': up, 'side': side}
S = lambda g: [''.join(r_) for r_ in g]
out_frames = {}
for d, fn in VIEWS.items():
    out_frames[f'parked-{d}'] = S(fn(0, 0, False, seat=True))
    for i, bb in enumerate((0, 1, 0, 1)): out_frames[f'mow-{d}-{i}'] = S(fn(bb, i % 2, True))
    base = {'down': (0, 8), 'up': (1, 9), 'side': (0, 5)}[d]
    seated = {'down': (3, 11), 'up': (4, 12), 'side': (0, 6)}[d]
    for i in range(4):
        # stand behind the seat, then drop onto it
        pose = (base[0] + (seated[0] - base[0]) * i // 3, base[1] + (seated[1] - base[1]) * i // 3)
        out_frames[f'mowon-{d}-{i}'] = S(fn(0, 0, True, pose=pose))
CLIPS = [
 ['......', '.l..g.', '..G...', '.g..l.', '......'],
 ['..g...', '.....l', 'l..G..', '..g...', '.G...g'],
 ['.l....', '...g..', 'G....l', '.g.G..', '......'],
]
CLIP_PAL = {'l': '#8ad45c', 'g': '#5bb23c', 'G': '#3a8a2a'}
PAL = {'g': '#2f9a3d', 'G': '#1b5f28', 'l': '#6bd36a', 'k': '#1c1c20', 't': '#3b3b44', 'w': '#aab3b8', 'W': '#e6edf0', 'y': '#f4c93a', 'z': '#2a2a30', 'Z': '#42424c'}
out = ["// GENERATED by tools/gen_mower.py. Do not hand-edit.",
 "// Riding lawnmower. Keys: mow-parked-{down,up,side}; pam-mow-{down,up,side}-0..3 (riding wobble loop, Pam on mower);",
 "// pam-mowon-{down,up,side}-0..3 (mount: stand -> seated; play reversed to dismount); mowclip-0..2 (grass flecks). Side faces right.",
 "import { PAM_PALETTE } from './pam';", "",
 f"const EXTRA: Record<string, string> = {json.dumps({**PAL, **CLIP_PAL})};",
 f"export const MOWER_FRAMES: Record<string, string[]> = {json.dumps({(k.replace('mow-', 'pam-mow-', 1) if k.startswith('mow-') else k.replace('mowon-', 'pam-mowon-', 1) if k.startswith('mowon-') else 'mow-' + k): v for k, v in out_frames.items()}, indent=1)};",
 f"export const MOWCLIP_FRAMES: string[][] = {json.dumps(CLIPS)};",
 "export const MOW_FRAME_COUNT = 4;",
 "/** Temporary tint for grass the mower has passed over (mowed stripe). */", "export const MOWED_GRASS = '#4f9a3a';", "",
 "export function makeMowerTextures(scene: Phaser.Scene) {",
 "  const make = (key: string, art: string[]) => {",
 "    if (scene.textures.exists(key)) return;",
 "    const tex = scene.textures.createCanvas(key, art[0].length, art.length)!;",
 "    const ctx = tex.getContext();",
 "    art.forEach((row, y) => [...row].forEach((c, x) => {",
 "      const col = EXTRA[c] ?? PAM_PALETTE[c];",
 "      if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }",
 "    }));", "    tex.refresh();", "  };",
 "  for (const [name, art] of Object.entries(MOWER_FRAMES)) make(name, art);",
 "  MOWCLIP_FRAMES.forEach((art, i) => make(`mowclip-${i}`, art));", "}", ""]
open('src/art/mower.ts', 'w').write('\n'.join(out))
if len(sys.argv) > 1:
    from PIL import Image
    pal = {'o':'#2b1712','L':'#ec7a3e','H':'#bf4a20','h':'#7d2814','S':'#f8d3b4','s':'#e0a684','c':'#f19a88','m':'#a83c40','R':'#e2763a','D':'#c4561f','d':'#8b3412','K':'#17110f','B':'#4a2c1e', **PAL, **CLIP_PAL}
    Sc = 6; rows = [[f'parked-{d}' for d in VIEWS]] + [[f'pam-mow-{d}-{i}' for i in range(4)] for d in VIEWS] + [[f'pam-mowon-{d}-{i}' for i in range(4)] for d in VIEWS]
    rows = [[k.replace('parked', 'mow-parked') if k.startswith('parked') else k for k in row] for row in rows]
    fr = {('mow-' + k if k.startswith('parked') else k.replace('mow-', 'pam-mow-', 1) if k.startswith('mow-') else k.replace('mowon-', 'pam-mowon-', 1)): v for k, v in out_frames.items()}
    img = Image.new('RGB', (4 * (W * Sc + 10) + 10, len(rows) * (H * Sc + 10) + 10 + 5 * Sc + 10), '#4f7a3a')
    for ri, row in enumerate(rows):
        for ci, k in enumerate(row):
            for y, line in enumerate(fr[k]):
                for x, c in enumerate(line):
                    if c in pal:
                        ox, oy = 10 + ci * (W * Sc + 10), 10 + ri * (H * Sc + 10)
                        img.paste(pal[c], (ox + x * Sc, oy + y * Sc, ox + (x + 1) * Sc, oy + (y + 1) * Sc))
    for ci, cl in enumerate(CLIPS):
        for y, line in enumerate(cl):
            for x, c in enumerate(line):
                if c in pal: img.paste(pal[c], (10 + ci * 60 + x * Sc, len(rows) * (H * Sc + 10) + 15 + y * Sc, 10 + ci * 60 + (x + 1) * Sc, len(rows) * (H * Sc + 10) + 15 + (y + 1) * Sc))
    img.save(sys.argv[1])
