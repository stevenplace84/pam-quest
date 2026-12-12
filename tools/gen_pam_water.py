#!/usr/bin/env python3
"""Generates src/art/pamWater.ts (Pam's watering-can animation, 6 frames x down/up/side) and a preview sheet.
Usage: python3 tools/gen_pam_water.py [preview.png]"""
import sys, json
W, H = 16, 17
HEAD_DOWN = ['.....oooooo.....','...ooLLHHLHoo...','..oLHHLHHHHHHo..','.oHHHhHHHhHHHHo.','.oHHhSSSSSShHHo.','.oHhSoSSSSoShHo.','.ohHScSSSScSHho.','..ohsSSmmSSsho..']
BODY_DOWN = ['...oDKSSSSKDo...','...oDDKSSKDDo...','...oRDDKKDDdo...','...oRDDDDDDdo...','..oRDDDDDDDDdo..','..oddDDDDDDddo..']
BODY_UP = ['...oDKSSSSKDo...','...oDDKKKKDDo...','...oRDDDDDDdo...','...oRDDDDDDdo...','..oRDDDDDDDDdo..','..oddDDDDDDddo..']
HEAD_UP = ['.....oooooo.....','...ooLLHLLHoo...','..oLHHLHHHHHHo..','.oHHHLHHHLHHHHo.','.oHHHHHHHHHHHHo.','.oHhHHHhHHHhHHo.','.ohHhHHHHhHHhho.','..ohhSSSSSShho..']
HEAD_SIDE = ['.....oooooo.....','....oLLHHHHo....','...oLHHLHHHHo...','..oHHHHHHHHHHo..','..oHHhHHHHhSSo..','..oHhHHHhSSoSo..','..ohHHhSSSScSSo.','...ohhsSSSmSo...']
BODY_SIDE = ['.....oDKSSo.....','....oDDDKSDo....','....oDDDDKDo....','....oRDDDDDo....','...oRDDDDDDdo...','...oddDDDDddo...']
ARM_REST_L = ['oS','oS','oS','os']
ARM_FWD_L = ['oS.','oSS','.oS','..o']
LEGS_FRONT = ['....oSSo.oSSo...','....oBBo.oBBo...']
LEGS_SIDE = ['......oSSo......','......oBBBo.....']
ARM_SIDE_REST = ['dS','dS','ds','oS','.o']
mirror = lambda a: [r[::-1] for r in a]

def compose(*parts):
    g = [['.'] * W for _ in range(H)]
    for art, dx, dy in parts:
        for y, row in enumerate(art):
            for x, ch in enumerate(row):
                gx, gy = x + dx, y + dy
                if ch != '.' and 0 <= gx < W and 0 <= gy < H: g[gy][gx] = ch
    return [''.join(r) for r in g]

def px(pts):  # absolute pixels -> sparse art
    g = [['.'] * W for _ in range(H)]
    for x, y, c in pts:
        if 0 <= x < W and 0 <= y < H: g[y][x] = c
    return [''.join(r) for r in g]

# galvanized watering can, 5x4 body (g light, G mid, q dark outline)
CAN = ['.qqq.', 'qggGq', 'qGGGq', '.qqq.']
def can(x, y, spout, water=(), handle=True):
    pts = [(sx, sy, c) for sx, sy, c in spout] + list(water)
    parts = [(CAN, x, y)]
    if handle: parts.append((['q'], x + 2, y - 1))  # little handle bump
    return parts + [(px(pts), 0, 0)]

SP_UP = [(15, y, c) for y, c in ((11, 'q'), (12, 'g'))]        # spout stub, upright
SP_DN = [(15, 12, 'g'), (15, 13, 'g'), (15, 14, 'q')]           # spout tipped down
D_STREAMS = [
  [(15, 15, 'a')],
  [(15, 15, 'a'), (15, 16, 'A'), (14, 16, 'e')],
  [(15, 15, 'a'), (15, 16, 'A'), (14, 16, 'e'), (13, 16, 'a')],
]

def down():
    body = lambda *x: compose([HEAD_DOWN, 0, 1], [BODY_DOWN, 0, 9], [ARM_REST_L, 2, 10], [LEGS_FRONT, 0, 15], *x)
    arm_r = [mirror(ARM_REST_L), 12, 10]
    arm_f = [mirror(ARM_FWD_L), 11, 10]
    return [
        body(arm_r, *can(11, 13, [], handle=False)),
        body(arm_f, *can(10, 11, SP_UP)),
        body(arm_f, *can(10, 11, SP_DN, D_STREAMS[0])),
        body(arm_f, *can(10, 12, [(15, 13, 'g'), (15, 14, 'g'), (15, 15, 'q')], [(15, 16, 'a'), (14, 16, 'e')])),
        body(arm_f, *can(10, 12, [(15, 13, 'g'), (15, 14, 'g'), (15, 15, 'q')], [(15, 16, 'A'), (14, 16, 'a'), (13, 16, 'e')])),
        body(arm_r, *can(11, 13, [], handle=False)),
    ]

def up():
    body = lambda *x: compose([HEAD_UP, 0, 1], [BODY_UP, 0, 9], [ARM_REST_L, 2, 10], [LEGS_FRONT, 0, 15], *x)
    arm_r = [mirror(ARM_REST_L), 12, 10]
    raised = [['.oo.', 'oSSo', 'oSso', 'oSSo', 'oSso'], 10, 6]
    mk = lambda cy, sp, wt: body(raised, *can(10, cy, sp, wt))
    return [
        body(arm_r, *can(11, 13, [], handle=False)),
        mk(3, [(15, 3, 'q'), (15, 4, 'g')], []),
        mk(3, [(15, 2, 'g'), (15, 3, 'q')], [(15, 1, 'a')]),
        mk(3, [(15, 2, 'g'), (15, 3, 'q')], [(15, 1, 'A'), (14, 0, 'e'), (15, 0, 'a')]),
        mk(3, [(15, 2, 'g'), (15, 3, 'q')], [(15, 1, 'a'), (14, 0, 'a'), (15, 0, 'e')]),
        body(arm_r, *can(11, 13, [], handle=False)),
    ]

def side():
    body = lambda *x: compose([HEAD_SIDE, 0, 1], [BODY_SIDE, 0, 9], [LEGS_SIDE[1] if False else LEGS_SIDE, 0, 15] if False else [LEGS_SIDE, 0, 15], *x)
    # LEGS_SIDE is a list of two rows already
    rest = [ARM_SIDE_REST, 7, 10]
    fwd = [['SSSSo', 'sssSo'], 6, 10]
    mk = lambda cy, sp, wt: body(fwd, *can(10, cy, sp, wt))
    return [
        body(rest, *can(11, 12, [], handle=False)),
        mk(9, [(15, 9, 'q'), (15, 10, 'g')], []),
        mk(9, [(15, 10, 'g'), (15, 11, 'g'), (15, 12, 'q')], [(15, 13, 'a')]),
        mk(9, [(15, 10, 'g'), (15, 11, 'g'), (15, 12, 'q')], [(15, 13, 'a'), (15, 14, 'A'), (15, 15, 'a'), (14, 16, 'e')]),
        mk(9, [(15, 10, 'g'), (15, 11, 'g'), (15, 12, 'q')], [(15, 13, 'A'), (15, 14, 'a'), (15, 15, 'A'), (15, 16, 'e'), (14, 16, 'a')]),
        body(rest, *can(11, 12, [], handle=False)),
    ]

frames = {'down': down(), 'up': up(), 'side': side()}
# 'a' water, 'A' deep water, 'e' splash, g/G/q galvanized metal
PAL_EXTRA = {'g': '#d3dbe0', 'G': '#97a5ae', 'q': '#4a5760', 'a': '#86d6f4', 'A': '#3b9ad8', 'e': '#eefaff'}
out = ["// GENERATED by tools/gen_pam_water.py. Do not hand-edit.",
       "// Pam's watering animation: 6 frames per direction (pull out x2, pour x3, lower). Side faces right; flip for left.",
       "import { PAM_PALETTE } from './pam';", "",
       f"const EXTRA: Record<string, string> = {json.dumps(PAL_EXTRA)};",
       f"export const WATER_FRAMES: Record<string, string[]> = {json.dumps({f'{d}-{i}': f for d, fs in frames.items() for i, f in enumerate(fs)}, indent=1)};",
       "export const WATER_FRAME_COUNT = 6;", "",
       "export function makePamWaterTextures(scene: Phaser.Scene) {",
       "  for (const [name, art] of Object.entries(WATER_FRAMES)) {",
       "    const key = `pam-water-${name}`;",
       "    if (scene.textures.exists(key)) continue;",
       "    const tex = scene.textures.createCanvas(key, art[0].length, art.length)!;",
       "    const ctx = tex.getContext();",
       "    art.forEach((row, y) => [...row].forEach((c, x) => {",
       "      const col = EXTRA[c] ?? PAM_PALETTE[c];",
       "      if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }",
       "    }));",
       "    tex.refresh();", "  }", "}", ""]
open('src/art/pamWater.ts', 'w').write('\n'.join(out))

if len(sys.argv) > 1:
    from PIL import Image
    pal = {'o':'#2b1712','L':'#ec7a3e','H':'#bf4a20','h':'#7d2814','S':'#f8d3b4','s':'#e0a684','c':'#f19a88','m':'#a83c40','R':'#e2763a','D':'#c4561f','d':'#8b3412','K':'#17110f','B':'#4a2c1e', **PAL_EXTRA}
    S = 8; rows = [('down', 0), ('up', 0), ('side', 0), ('side', 1)]
    img = Image.new('RGB', (6 * W * S + 14 * 6, len(rows) * H * S + 14 * len(rows)), '#4f7a3a')
    for r, (d, flip) in enumerate(rows):
        for i, f in enumerate(frames[d]):
            for y, row in enumerate(f):
                row = row[::-1] if flip else row
                for x, c in enumerate(row):
                    if c in pal:
                        ox, oy = 7 + i * (W * S + 14), 7 + r * (H * S + 14)
                        img.paste(pal[c], (ox + x * S, oy + y * S, ox + (x + 1) * S, oy + (y + 1) * S))
    img.save(sys.argv[1])
