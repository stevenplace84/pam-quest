"""Draws Reece (2yo granddaughter): wispy blonde hair, small top pigtail + pink bow, purple floral pajamas, barefoot.
Toddler proportions (big head). Writes src/art/reece.ts, 14x14 frames. Keys: reece-{down,up,side}-0..3, reece-idle-0..1,
reece-cheer-0..2, reece-eat-0..1. Side faces right (flip for left). Optional argv[1] = preview sheet PNG."""
import sys, json
from PIL import Image
PAL={'o':'#33262a','H':'#ecd391','h':'#c9a862','S':'#f6d3bc','s':'#dfae96','W':'#ffffff','E':'#3b2c30','M':'#ec9f98','m':'#b5575a',
     'B':'#f58fb8','b':'#cf6b97','P':'#6c5ca3','p':'#8d7cc4','F':'#e08ab4','Y':'#efc85a','C':'#8b5fae',
     'K':'#d09a55','k':'#7d4b2c','c':'#e8c283'}
W,H=14,14
def blank(): return [list('.'*W) for _ in range(H)]
def put(c,rows,x=0,y=0):
    for j,r in enumerate(rows):
        for i,ch in enumerate(r):
            if ch!='.' and 0<=x+i<W and 0<=y+j<H: c[y+j][x+i]=ch
def px(c,x,y,ch):
    if 0<=x<W and 0<=y<H: c[y][x]=ch
HD=["....oBBo....","..ooBbboo...".replace("..ooBbboo...","..ooHBBHoo.."),".oHHHHHHHHo.",".oHHhHHhHHo.",".oHHSSSSHHo.",".oSWSSSSWSo.".replace('W','S'),
    ".oSESSSSESo.",".oSMSmmSMSo.","..ooSSSSoo.."]
# front head (rows 0-8)
HD=["....oBBo....",
    "..ooHbBHoo..",
    ".oHHHHHHHHo.",
    ".oHHhHHhHHo.",
    ".oHSSSSSSHo.",
    ".oSWESSWESo.",
    ".oSEESSEESo.",
    ".oSMSmmSMSo.",
    "..ooSSSSoo.."]
HU=["....oBBo....",
    "..ooHbBHoo..",
    ".oHHHHHHHHo.",
    ".oHHhHHhHHo.",
    ".oHHHHHHHHo.",
    ".oHhHHHHhHo.",
    ".oHHHHHHHHo.",
    ".ohHHHHHHho.",
    "..ooHHHHoo.."]
HS=["..oBBo......",
    ".ooBbHoo....".replace(".ooBbHoo....",".ooHbBHoo..."),
    ".ohHHHHHHo..",
    ".ohHHhHHHHo.",
    ".ohHHHSSSSo.",
    ".ohHHSWESSo.",
    ".oHHHSEESSSo".replace("SEESSSo","SEESSo"),
    ".ohHHSSMSSo.",
    "..ooHSSSSo.."]
HS=["..oBBo......",
    ".ooHbBHoo...",
    ".ohHHHHHHo..",
    ".ohHHhHHHHo.",
    ".ohHHHSSSSo.",
    ".ohHHSSWESo.",
    ".ohHHSSEESSo",
    ".ohHHSSSMSo.",
    "..ooHSSSSo.."]
BF=["..oPPPPPPo..",
    ".oPPFPPYPPo.",
    ".oSoPPPPoSo."]
BB=["..oPPPPPPo..",
    ".oPPYPPFPPo.",
    ".oSoPPPPoSo."]
BS=["..oPPPPPo...",
    ".oPPFPPPPo..",
    "..oPPPPPPSo."]
LF={'stand':["..oPPooPPo..","..oCCooCCo..","..oSSooSSo.."],
    'A':["..oPPooPPo..","..oCCooCCo..","..oSSo.oSSo."],
    'B':["..oPPooPPo..",".oCCo.oCCo..",".oSSo.oSSo.."]}
LS={'P':["..oPPPPo....","..oCCCCo....","..oSSSSo...."],
    'A':["..oPPoPPo...","..oCCoCCo...","..oSSoSSo..."],
    'B':["..oPPPPPo...","...oCCCo....","...oSSSSo..."]}
def mk(v,leg,dx=0):
    c=blank()
    head,body=(HD,BF) if v=='down' else (HU,BB) if v=='up' else (HS,BS)
    legs=LS if v=='side' else LF
    put(c,head,1+dx,0); put(c,body,1,9-1+0) if False else None
    put(c,body,1,9); put(c,legs[leg],1,11)
    return c
def rows(c): return [''.join(r) for r in c]
F={}
for v in('down','up'):
    F[f'{v}-0']=rows(mk(v,'A',-1)); F[f'{v}-1']=rows(mk(v,'stand')); F[f'{v}-2']=rows(mk(v,'A',1)); F[f'{v}-3']=rows(mk(v,'stand'))
F['down-0']=rows(mk('down','A',-1)); F['down-2']=rows(mk('down','B',1))
F['up-0']=rows(mk('up','A',-1)); F['up-2']=rows(mk('up','B',1))
F['side-0']=rows(mk('side','A')); F['side-1']=rows(mk('side','P')); F['side-2']=rows(mk('side','B')); F['side-3']=rows(mk('side','P'))
F['idle-0']=rows(mk('down','stand'))
c=mk('down','stand'); px(c,4,6,'M') ; 
for x in(4,7,8,5): pass
# blink: eyes shut
c[5][4]='o';c[5][9]='o';c[6][4]='s';c[6][9]='s';c[5][5]='S';c[5][8]='S'
c[5][4]='s';c[5][9]='s'
F['idle-1']=rows(c)
# cheer
def cheer(hop,clap,open_):
    c=blank(); dy=-1 if hop else 0
    body=["..oPPPPPPo..",".oPPFPPYPPo.",".oPPPPPPPPo."]
    put(c,HD,1,0+dy); put(c,body,1,9+dy); put(c,LF['stand'],1,11+dy)
    if open_: 
        for x in(6,7): px(c,x,8+dy,'m')
        px(c,5,8+dy,'M');px(c,8,8+dy,'M')
    if clap:
        for x,y,ch in[(6,10,'S'),(7,10,'S'),(6,11,'o'),(7,11,'o')]: px(c,x,y+dy,ch)
        put(c,[".oPo",".oSo"],0,0) if False else None
        for x,y,ch in[(3,10,'P'),(10,10,'P')]: px(c,x,y+dy,ch)
        px(c,4,10+dy,'P');px(c,9,10+dy,'P')
    else:
        for sx in(1,-1):
            def X(x): return x if sx==1 else 13-x
            for x,y,ch in[(2,9,'P'),(2,8,'P'),(1,7,'P'),(1,6,'C'),(1,5,'S'),(0,4,'S'),(1,4,'S'),(0,3,'o'),(1,3,'o'),(2,4,'o')]:
                px(c,X(x),y+dy,ch)
    return rows(c)
F['cheer-0']=cheer(False,False,False); F['cheer-1']=cheer(True,False,True); F['cheer-2']=cheer(True,True,True)
# eat: sitting on floor with cookie
def eat(bite):
    c=blank(); dy=2
    put(c,HD,1+(1 if bite else 0),dy-1)
    put(c,["..oPPPPPPo..",".oPPFPPYPPo.","oPPPPPPPPPPo"],1,8+dy-1)
    put(c,["..oPPPPPPo..",".oCCoPPoCCo.",".oSSo..oSSo."],1,11+dy-1)
    if not bite:
        for x,y,ch in[(5,9,'o'),(6,9,'o'),(7,9,'o'),(8,9,'o'),(5,10,'K'),(6,10,'c'),(7,10,'K'),(8,10,'o'),(5,11,'o'),(6,11,'K'),(7,11,'k'),(8,11,'o')]:
            pass
        cookie=[".ooo.","oKcKo","oKkKo",".ooo."]
        put(c,cookie,5,9); px(c,4,10,'S'); px(c,10,10,'S'); px(c,3,10,'S')
    else:
        cookie=[".ooo.","oKcKo","oK.Ko".replace('.','K') if False else "oKkKo",".ooo."]
        put(c,[".oo.","oKko","oKKo",".oo."],9,5); px(c,8,6,'S'); px(c,8,7,'S')
        c[6][5]='o';c[7][5]='M';c[7][6]='m'; px(c,11,10,'c');px(c,12,11,'c')
    return rows(c)
F['eat-0']=eat(False); F['eat-1']=eat(True)
for k,v in F.items(): assert len(v)==H and all(len(r)==W for r in v),(k,[len(r) for r in v])
ts="// GENERATED by tools/gen_reece.py (edit the script). Reece (2yo): wispy blonde hair, pink-bow top pigtail, purple floral pajamas, barefoot.\n// 14x14 frames; 'side' faces right (flip for left). Keys: reece-{down,up,side}-0..3, reece-idle-0..1, reece-cheer-0..2, reece-eat-0..1.\nimport Phaser from 'phaser';\n\n"
ts+=f"export const REECE_PALETTE: Record<string, string> = {json.dumps(PAL,indent=2)};\n\n"
ts+=f"export const REECE_FRAMES: Record<string, string[]> = {json.dumps(F,indent=2)};\n\n"
ts+="""/** Registers one texture per frame, keyed `reece-<name>` (e.g. 'reece-down-0', 'reece-cheer-2'). */
export function makeReeceTextures(scene: Phaser.Scene) {
  for (const [name, art] of Object.entries(REECE_FRAMES)) {
    const key = `reece-${name}`;
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, art[0].length, art.length)!;
    const ctx = tex.getContext();
    art.forEach((row, y) => [...row].forEach((ch, x) => {
      const col = REECE_PALETTE[ch];
      if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }
    }));
    tex.refresh();
  }
}
"""
open('src/art/reece.ts','w').write(ts)
if len(sys.argv)>1:
    order=[[f'down-{i}' for i in range(4)]+['idle-0','idle-1'],[f'up-{i}' for i in range(4)]+['cheer-0','cheer-1','cheer-2'],[f'side-{i}' for i in range(4)]+['eat-0','eat-1']]
    S=10;sheet=Image.new('RGBA',(9*(W*S+10)+10,3*(H*S+10)+10),(72,110,60,255))
    for r,names in enumerate(order):
        for i,n in enumerate(names):
            for y,row in enumerate(F[n]):
                for x,ch in enumerate(row):
                    if ch in PAL:
                        col=tuple(int(PAL[ch][k:k+2],16) for k in(1,3,5))+(255,)
                        for dy in range(S):
                            for dx in range(S): sheet.putpixel((10+i*(W*S+10)+x*S+dx,10+r*(H*S+10)+y*S+dy),col)
    sheet.save(sys.argv[1])
