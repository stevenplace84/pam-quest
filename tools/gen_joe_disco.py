"""Joe in his white disco suit + shades (no hat). Writes src/art/joeDisco.ts (24x22 frames,
9 dance moves x 4 frames) and an optional preview sheet PNG (argv[1]). Rig: head, torso, 2 arms, 2 legs."""
import sys
from PIL import Image

PAL = {
 'o': '#1b1714', 'S': '#e9bb9a', 's': '#c68f72', 'H': '#b99a70', 'h': '#8f7552',
 'E': '#15151c', 'g': '#8fc3e6', 'T': '#f7f1e6', 'M': '#a8523f',
 'W': '#f6f4ef', 'w': '#c4c1ba', 'K': '#1c1c24', 'G': '#d8b64c',
}
W, H = 24, 22

def line(c, a, b, ch, over=None):
    (x0, y0), (x1, y1) = a, b
    dx, dy = abs(x1 - x0), -abs(y1 - y0); sx = 1 if x0 < x1 else -1; sy = 1 if y0 < y1 else -1
    err = dx + dy
    while True:
        put(c, x0, y0, ch, over)
        if x0 == x1 and y0 == y1: break
        e2 = 2 * err
        if e2 >= dy: err += dy; x0 += sx
        if e2 <= dx: err += dx; y0 += sy

def put(c, x, y, ch, over=None):
    if 0 <= x < W and 0 <= y < H:
        if over and c[y][x] in over: ch = over[c[y][x]]
        c[y][x] = ch

def rect(c, x, y, w, h, ch):
    for j in range(h):
        for i in range(w): put(c, x + i, y + j, ch)

def arm(c, sh, pts):
    """polyline arm from shoulder through pts; hand pixel at the end. Shaded where over the suit."""
    p = [sh] + [(sh[0] + dx, sh[1] + dy) for dx, dy in pts]
    for a, b in zip(p, p[1:]): line(c, a, b, 'W', {'W': 'w'})
    put(c, p[-1][0], p[-1][1], 'S')

def leg(c, hip, foot, lift=0):
    line(c, hip, foot, 'W'); line(c, (hip[0] + 1, hip[1]), (foot[0] + 1, foot[1]), 'W')
    fx, fy = foot
    put(c, fx, fy + 1, 'K'); put(c, fx + 1, fy + 1, 'K'); put(c, fx - 1, fy + 1, 'K'); put(c, fx + 2, fy + 1, 'K')

def head(c, x, y, view='front', look=0):
    """head top-left at x,y; 6 wide, 7 tall. look shifts shades (face turn)."""
    if view == 'back':
        rect(c, x, y, 6, 6, 'H'); rect(c, x + 1, y + 5, 4, 1, 'h'); rect(c, x + 1, y + 6, 4, 1, 'S'); return
    rect(c, x, y, 6, 2, 'H'); put(c, x, y + 2, 'H'); put(c, x + 5, y + 2, 'H')
    rect(c, x + 1, y + 2, 4, 4, 'S'); rect(c, x, y + 3, 1, 2, 'h'); rect(c, x + 5, y + 3, 1, 2, 'h')
    put(c, x + 1, y + 6, 'S'); put(c, x + 2, y + 6, 'S'); put(c, x + 3, y + 6, 'S'); put(c, x + 4, y + 6, 'S')
    if view == 'side':
        rect(c, x + 3, y + 3, 3, 1, 'E'); put(c, x + 4, y + 3, 'g'); put(c, x + 5, y + 5, 'M'); put(c, x, y + 3, 'H'); put(c, x, y + 4, 'H')
    else:
        rect(c, x + 1 + look, y + 3, 2, 1, 'E'); rect(c, x + 3 + look, y + 3, 2, 1, 'E')
        put(c, x + 1 + look, y + 3, 'g'); put(c, x + 3 + look, y + 3, 'g')
        put(c, x + 2 + look, y + 5, 'T'); put(c, x + 3 + look, y + 5, 'T')

def figure(view='front', ox=0, oy=0, hx=0, hy=0, lean=0, la=None, ra=None, ll=(-2, 6), rl=(2, 6), look=0, sh=(0, 0)):
    """ox/oy body offset; lean shifts torso top; ll/rl foot offsets from hip (dx,dy) (dy 6 = standing);
    la/ra arm polylines (relative); sh = (left shoulder dy, right shoulder dy)."""
    c = [['.'] * W for _ in range(H)]
    cx = 12 + ox; top = 10 + oy     # torso top row
    hipy = top + 6
    if view == 'side':
        leg(c, (cx - 1, hipy), (cx - 1 + ll[0], hipy + ll[1])); leg(c, (cx, hipy), (cx + rl[0], hipy + rl[1]))
        rect(c, cx - 3 + lean, top, 6, 6, 'W'); rect(c, cx - 3, top + 5, 6, 1, 'W'); rect(c, cx - 1 + lean, top, 2, 3, 'K')
        arm(c, (cx - 1 + lean, top + 1), ra or [(0, 3), (1, 5)])
        head(c, cx - 3 + hx + lean, top - 8 + hy, 'side')
    else:
        leg(c, (cx - 3, hipy), (cx - 3 + ll[0] + 1, hipy + ll[1])); leg(c, (cx + 1, hipy), (cx + 1 + rl[0] - 1, hipy + rl[1]))
        # torso (suit), V of black shirt, gold chain, belt
        for r in range(6):
            sx = lean * (5 - r) // 5
            rect(c, cx - 4 + sx, top + r, 8, 1, 'W')
        if view == 'front':
            for r in range(3): rect(c, cx - 1 + lean * (5 - r) // 5 + (0 if r else 0), top + r, 2 - (r > 1) * 0, 1, 'K')
            put(c, cx - 1 + lean, top + 1, 'G'); put(c, cx + lean, top + 1, 'G')
            rect(c, cx - 4, top + 1, 1, 4, 'W'); rect(c, cx - 4, top + 5, 8, 1, 'w')
        else:
            rect(c, cx - 4, top + 5, 8, 1, 'w'); rect(c, cx, top, 1, 5, 'w')
        arm(c, (cx - 5 + lean, top + 1 + sh[0]), la if la is not None else [(-1, 3), (-1, 5)])
        arm(c, (cx + 4 + lean, top + 1 + sh[1]), ra if ra is not None else [(1, 3), (1, 5)])
        head(c, cx - 3 + hx + lean, top - 7 + hy, view, look)
    # auto outline
    out = [r[:] for r in c]
    for y in range(H):
        for x in range(W):
            if c[y][x] == '.':
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < W and 0 <= ny < H and c[ny][nx] != '.': out[y][x] = 'o'; break
    return [''.join(r) for r in out]

def flip(f): return [r[::-1] for r in f]
F = figure
MOVES = {
 # Saturday Night Fever: right arm points up-right, left hand on hip
 'fever': [
   F(la=[(-3, 2), (-2, 4)], ra=[(1, 2), (1, 5)], oy=0),
   F(la=[(-3, 2), (-1, 4)], ra=[(3, -1), (4, -3)], lean=-1, oy=0),
   F(la=[(-4, 2), (-1, 4)], ra=[(4, -3), (6, -7)], lean=-1, ll=(-3, 6), rl=(3, 6), look=1),
   F(la=[(-4, 2), (-1, 4)], ra=[(4, -3), (6, -7)], lean=-1, ll=(-2, 6), rl=(4, 3), look=1)],
 'sway': [
   F(ox=-1, lean=1, la=[(-3, 2), (-1, 4)], ra=[(3, 2), (1, 4)], ll=(-2, 6), rl=(1, 6)),
   F(ox=0, la=[(-3, 2), (-1, 4)], ra=[(3, 2), (1, 4)]),
   F(ox=1, lean=-1, la=[(-3, 2), (-1, 4)], ra=[(3, 2), (1, 4)], ll=(-1, 6), rl=(2, 6)),
   F(ox=0, la=[(-3, 2), (-1, 4)], ra=[(3, 2), (1, 4)])],
 'spin': [
   F(la=[(-4, 1), (-6, 0)], ra=[(4, 1), (6, 0)]),
   F(view='side', ra=[(2, 1), (3, 0)], ll=(-1, 6), rl=(2, 6)),
   F(view='back', la=[(-4, 1), (-6, 0)], ra=[(4, 1), (6, 0)]),
   flip(F(view='side', ra=[(2, 1), (3, 0)], ll=(-1, 6), rl=(2, 6)))],
 'point': [
   F(ra=[(3, -2), (5, -6)], la=[(-1, 3), (-1, 5)], lean=-1, look=1),
   F(ra=[(2, 1), (4, 2)], la=[(-1, 3), (-1, 5)], oy=1, ll=(-3, 5), rl=(3, 5)),
   F(la=[(-3, -2), (-5, -6)], ra=[(1, 3), (1, 5)], lean=1, look=-1),
   F(la=[(-2, 1), (-4, 2)], ra=[(1, 3), (1, 5)], oy=1, ll=(-3, 5), rl=(3, 5))],
 'hustle': [
   F(ox=-2, la=[(-3, -1), (-5, -3)], ra=[(3, 1), (5, 2)], ll=(-3, 6), rl=(0, 6), look=-1),
   F(ox=-1, la=[(-3, 0), (-4, -2)], ra=[(3, 0), (4, -2)], ll=(-2, 6), rl=(0, 6)),
   F(ox=2, ra=[(3, -1), (5, -3)], la=[(-3, 1), (-5, 2)], ll=(0, 6), rl=(3, 6), look=1),
   F(ox=1, la=[(-3, 0), (-4, -2)], ra=[(3, 0), (4, -2)], ll=(-2, 6), rl=(0, 6))],
 'shimmy': [
   F(sh=(-1, 1), la=[(-2, 1), (1, 0)], ra=[(2, 1), (-1, 0)], lean=1, hx=0),
   F(sh=(0, 0), la=[(-2, 1), (1, 0)], ra=[(2, 1), (-1, 0)]),
   F(sh=(1, -1), la=[(-2, 1), (1, 0)], ra=[(2, 1), (-1, 0)], lean=-1),
   F(sh=(0, 0), la=[(-2, 1), (1, 0)], ra=[(2, 1), (-1, 0)], oy=1, ll=(-3, 5), rl=(3, 5))],
 'kick': [
   F(la=[(-3, 1), (-5, 0)], ra=[(3, 1), (5, 0)]),
   F(la=[(-3, 1), (-5, 0)], ra=[(3, 1), (5, 0)], rl=(3, 2), ll=(-2, 6), ox=-1),
   F(la=[(-3, 0), (-6, -1)], ra=[(3, 1), (6, 2)], rl=(7, 0), ll=(-2, 6), ox=-2, lean=-1),
   F(la=[(-3, 1), (-5, 0)], ra=[(3, 1), (5, 0)], rl=(4, 3), ll=(-2, 6), ox=-1)],
 'sprinkler': [
   F(ra=[(4, 0), (7, 0)], la=[(-2, -2), (-1, -4)], look=1, ll=(-2, 6), rl=(2, 6)),
   F(ra=[(4, -1), (7, -2)], la=[(-2, -2), (-1, -4)], look=1, oy=1, ll=(-3, 5), rl=(3, 5)),
   F(ra=[(4, -2), (7, -4)], la=[(-2, -2), (-1, -4)], look=1),
   F(ra=[(4, 0), (7, 1)], la=[(-2, -2), (-1, -4)], look=1, oy=1, ll=(-3, 5), rl=(3, 5))],
 'pump': [
   F(oy=1, ll=(-3, 5), rl=(3, 5), la=[(-3, -2), (-3, -6)], ra=[(2, 2), (1, 0)]),
   F(oy=0, la=[(-2, 1), (-1, -1)], ra=[(2, 2), (1, 0)]),
   F(oy=1, ll=(-3, 5), rl=(3, 5), ra=[(3, -2), (3, -6)], la=[(-2, 2), (-1, 0)]),
   F(oy=0, la=[(-2, 1), (-1, -1)], ra=[(2, 2), (1, 0)])],
}
if __name__ == '__main__':
    names = list(MOVES)
    out = ['// GENERATED by tools/gen_joe_disco.py (edit the script). Joe in a white disco suit, shades, no hat.',
           '// 24x22 frames, feet near the bottom. Keys: joe-disco-<move>-<0..3>. Spin frame 3 is already mirrored.',
           "import Phaser from 'phaser';", '']
    import json
    out.append('export const JOE_DISCO_PALETTE: Record<string, string> = ' + json.dumps(PAL, indent=2) + ';\n')
    out.append('export const JOE_DISCO_MOVES = ' + json.dumps(names) + ' as const;')
    out.append('export type JoeDiscoMove = typeof JOE_DISCO_MOVES[number];')
    out.append('export const JOE_DISCO_FRAME_COUNT = 4;')
    out.append('/** Suggested playback rate (frames per second) per move. */')
    out.append('export const JOE_DISCO_FPS: Record<JoeDiscoMove, number> = ' + json.dumps({n: 6 for n in names}) + ';\n')
    out.append('export const JOE_DISCO_FRAMES: Record<string, string[]> = ' + json.dumps({f'{n}-{i}': f for n in names for i, f in enumerate(MOVES[n])}, indent=1) + ';\n')
    out.append('''/** Registers textures `joe-disco-<move>-<n>`. */
export function makeJoeDiscoTextures(scene: Phaser.Scene) {
  for (const [name, art] of Object.entries(JOE_DISCO_FRAMES)) {
    const key = `joe-disco-${name}`;
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, art[0].length, art.length)!;
    const ctx = tex.getContext();
    art.forEach((row, y) => [...row].forEach((ch, x) => {
      const col = JOE_DISCO_PALETTE[ch];
      if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }
    }));
    tex.refresh();
  }
}
''')
    open('src/art/joeDisco.ts', 'w').write('\n'.join(out))
    if len(sys.argv) > 1:
        S = 4
        img = Image.new('RGB', (4 * W * S + 50, len(names) * H * S), '#3a2a52')
        for r, n in enumerate(names):
            for i, f in enumerate(MOVES[n]):
                for y, row in enumerate(f):
                    for x, ch in enumerate(row):
                        if ch in PAL:
                            img.paste(PAL[ch], ((i * W + x) * S, (r * H + y) * S, (i * W + x + 1) * S, (r * H + y + 1) * S))
        img.save(sys.argv[1])
