/** Chapter 7: the cookie party ending. After winErteFight() (flag 'erte.defeated'):
 *  Pam says the cookies are saved -> E at the oven pulls the tray out (celebrate pose) -> she WALKS carrying it
 *  (pam-carry-* frames, placeholders drawn here if art/pamCarry.ts isn't merged yet) -> E at the dining table
 *  serves it -> the family runs in and celebrates -> THE END + credits -> reload to the title.
 *  Flags: cookiesTaken (tray picked up), cookiesServed (party started). Hooked from setupErteArena (house Interior.setup).
 *  Debug: `?debug` exposes window.__ending { oven, serve }. */
import Phaser from 'phaser';
import { quest } from './quest';
import { addTrigger } from './triggers';
import { runCutscene, cutsceneState, Step } from './cutscene';
import { makeSceneHost } from './sceneHost';
import { applianceState } from '../props/Appliance';
import { playSfx } from '../audio/sfx';
import { FONT } from '../config';
import { makeJoeTextures } from '../art/joe';
import { makeAshleyTextures } from '../art/ashley';
import { makeSteveTextures } from '../art/steve';
import { makeAriTextures } from '../art/ari';
import { makeBrittanyTextures } from '../art/brittany';
import { makeDanielTextures } from '../art/daniel';
import { makeReeceTextures } from '../art/reece';
import { makeMurrayTextures } from '../art/murray';
import { makePamCelebrateTextures } from '../art/pamCelebrate';
import { makePamCarryTextures } from '../art/pamCarry';

interface Api { interactables: { add(i: any): any }; dialog: any; pam?: any; celebrate?: any }

const T = 16;
/** Kitchen screen origin (tiles) and the oven spot (same place the baking step used). */
const OVEN = { x: (16 + 5) * T + 24, y: (11 + 9) * T + 8 };
/** Round dining table centre (px). */
const TABLE = { x: 21.5 * T, y: 4.5 * T };

export const cookiesSaved = () => quest.has('erte.defeated');
export const carrying = () => quest.has('cookiesTaken') && !quest.has('cookiesServed');

// ---------- carry sprite (placeholder until art/pamCarry.ts lands) ----------
/** Make pam-carry-<dir>-<n> (n 0..3) textures if missing: Pam's walk frames with a tray of cookies held at the chest. */
export function ensureCarryTextures(scene: Phaser.Scene) {
  makePamCarryTextures(scene); // real art (pam-carry-*, tray-cookies); placeholder loop below is then a no-op
  for (const d of ['down', 'up', 'side']) for (let n = 0; n < 4; n++) {
    const key = `pam-carry-${d}-${n}`;
    const src = `pam-${d}-${n}`;
    if (scene.textures.exists(key) || !scene.textures.exists(src)) continue;
    const img = scene.textures.get(src).getSourceImage() as HTMLCanvasElement | HTMLImageElement;
    const tex = scene.textures.createCanvas(key, img.width, img.height)!;
    const c = tex.getContext();
    c.drawImage(img, 0, 0);
    const bob = n % 2 === 0 ? 1 : 0;
    const x = d === 'side' ? 7 : 3, w = d === 'side' ? 8 : 10, y = 8 + bob;
    c.fillStyle = '#6b4a2a'; c.fillRect(x, y + 2, w, 2);          // tray
    c.fillStyle = '#b9803f'; c.fillRect(x + 1, y, w - 2, 2);      // cookies
    c.fillStyle = '#5a3a1a';
    for (let i = 1; i < w - 2; i += 3) c.fillRect(x + i, y, 1, 1); // chips
    tex.refresh();
  }
  if (!scene.textures.exists('ending-cookies')) {
    const tex = scene.textures.createCanvas('ending-cookies', 22, 12)!;
    const c = tex.getContext();
    c.fillStyle = '#f2efe6'; c.fillRect(1, 3, 20, 8); c.fillStyle = '#c9c3b3'; c.fillRect(1, 10, 20, 1); // plate
    const cookies: Array<[number, number]> = [[3, 2], [8, 1], [13, 2], [6, 5], [11, 5], [16, 5]];
    for (const [cx, cy] of cookies) {
      c.fillStyle = '#b9803f'; c.fillRect(cx, cy, 5, 4);
      c.fillStyle = '#8a5a2b'; c.fillRect(cx, cy + 3, 5, 1);
      c.fillStyle = '#3a2412'; c.fillRect(cx + 1, cy + 1, 1, 1); c.fillRect(cx + 3, cy + 2, 1, 1);
    }
    tex.refresh();
  }
}

// ---------- party actors ----------
type Dir = 'up' | 'down' | 'left' | 'right';
interface Actor { img: Phaser.GameObjects.Image; prefix: string; x: number; y: number; dir: Dir; mode: 'walk' | 'idle' | 'cheer' | 'eat'; t: number }

const FAMILY: Array<{ id: string; prefix: string; x: number; y: number; dir: Dir; mode: 'cheer' | 'eat'; say?: string }> = [
  { id: 'joe', prefix: 'joe', x: 296, y: 76, dir: 'right', mode: 'cheer', say: 'JOE: Pam, these are\namazing! Almost as good\nas my jokes.' },
  { id: 'ashley', prefix: 'ashley', x: 392, y: 76, dir: 'left', mode: 'cheer', say: 'ASHLEY: Wait, you fought\na haunted statue for\nthese?!' },
  { id: 'steve', prefix: 'steve', x: 322, y: 44, dir: 'down', mode: 'cheer', say: "STEVE: I'd have paid\ngood money to see that." },
  { id: 'ari', prefix: 'ari', x: 366, y: 44, dir: 'down', mode: 'cheer', say: 'ARI: Grandma just beat a\nZelda boss. LEGEND!' },
  { id: 'brittany', prefix: 'brittany', x: 298, y: 104, dir: 'right', mode: 'eat', say: 'BRITTANY: Reece, one\ncookie at a time, baby!' },
  { id: 'daniel', prefix: 'daniel', x: 392, y: 104, dir: 'left', mode: 'eat', say: 'DANIEL: War Eagle...\nand cookies!' },
  { id: 'reece', prefix: 'reece', x: 356, y: 116, dir: 'up', mode: 'eat', say: 'REECE: COOKIE!\nMore cookie!' },
  { id: 'murray', prefix: 'murray', x: 380, y: 122, dir: 'up', mode: 'cheer', say: 'MURRAY: Woof!' },
];

const frameKey = (scene: Phaser.Scene, a: Actor): string => {
  const side = a.dir === 'left' || a.dir === 'right';
  const dk = side ? 'side' : a.dir;
  const has = (k: string) => scene.textures.exists(k);
  const idle = a.prefix === 'murray' ? `murray-${dk}-idle` : `${a.prefix}-idle-${Math.floor(a.t / 500) % 2}`;
  let k = idle;
  if (a.mode === 'walk') k = `${a.prefix}-${dk}-${Math.floor(a.t / 120) % 4}`;
  else if (a.mode === 'cheer') k = `${a.prefix}-cheer-${Math.floor(a.t / 160) % 3}`;
  else if (a.mode === 'eat') k = `${a.prefix}-eat-${Math.floor(a.t / 260) % 2}`;
  return has(k) ? k : has(idle) ? idle : `${a.prefix}-down-0`;
};

// ---------- the scene hooks ----------
export function setupEnding(scene: Phaser.Scene, api: Api) {
  const sc = scene as any;
  const pam = () => sc.pam;
  ensureCarryTextures(scene);

  const hud = scene.add.text(4, 122, '', { fontFamily: FONT, fontSize: '8px', color: '#f8d878' }).setScrollFactor(0).setDepth(200).setVisible(false);
  const syncHud = () => {
    const on = cookiesSaved() && !quest.has('cookiesServed');
    hud.setVisible(on);
    if (on) hud.setText(carrying() ? 'SERVE\nCOOKIES' : 'GET\nCOOKIES');
  };
  const off = quest.onChange(syncHud);
  syncHud();

  const actors: Actor[] = [];
  let pamPartyPose = false;
  let plate: Phaser.GameObjects.Image | undefined;
  const extra: Phaser.GameObjects.GameObject[] = [];

  // Carry walk: pose from facing + walk cycle; no spoon swinging while holding the tray.
  const filter = (_dt: number, input: any) => ({ ...input, attack: false, item: false });
  const startCarry = () => { sc.inputFilter = filter; syncHud(); };
  const endCarry = () => { if (sc.inputFilter === filter) sc.inputFilter = undefined; const p = pam(); if (p) { p.pose = null; p.draw(); } syncHud(); };
  const tick = (_t: number, dt: number) => {
    const p = pam();
    if (carrying() && p && !api.celebrate?.busy && !cutsceneState.locked && !applianceState.busy) {
      ensureCarryTextures(scene);
      const side = p.facing === 'left' || p.facing === 'right';
      const f = p.moving ? Math.floor(p.walkTime / 120) % 4 : 1;
      p.pose = `carry-${side ? 'side' : p.facing}-${f}`;
      p.draw();
    }
    for (const a of actors) {
      a.t += dt;
      const bounce = a.mode === 'cheer' ? Math.abs(Math.sin(a.t / 140)) * 3 : 0;
      a.img.setTexture(frameKey(scene, a)).setFlipX(a.dir === 'left').setPosition(Math.round(a.x), Math.round(a.y - bounce)).setDepth(a.y > (p?.y ?? 0) ? 10.5 : 9.5);
    }
    if (pamPartyPose && p) { p.pose = `celebrate-${[0, 1, 0, 2][Math.floor(scene.time.now / 180) % 4]}`; p.draw(); }
  };
  scene.events.on('update', tick);
  scene.events.once('shutdown', () => {
    off(); scene.events.off('update', tick); hud.destroy(); actors.forEach(a => a.img.destroy()); plate?.destroy(); extra.forEach(o => o.destroy());
    if (sc.inputFilter === filter) sc.inputFilter = undefined;
  });
  if (carrying()) startCarry();

  const host = () => makeSceneHost(scene, api.dialog);
  const run = (steps: Step[]) => { const h = runCutscene(host(), steps); h.done.catch(e => console.error('ending failed', e)); return h; };
  const until = (cond: () => boolean) => new Promise<void>(res => { const ev = scene.time.addEvent({ delay: 50, loop: true, callback: () => { if (cond()) { ev.remove(); res(); } } }); });

  // --- oven: E pulls the cookies out ---
  const oven = () => {
    if (!cookiesSaved() || quest.has('cookiesTaken') || applianceState.busy) return;
    const burnt = quest.has('cookiesBurnt');
    playSfx('ovenDing');
    quest.set('cookiesTaken', true);
    api.celebrate?.start('tray', { text: burnt
      ? "The FIRST batch? Let's\nnot talk about it. But\nthis batch is perfect!"
      : 'Perfectly golden! Now\nto the dining table\nwith these!' });
    until(() => !api.celebrate?.busy).then(() => { if (carrying()) startCarry(); });
  };
  api.interactables.add({ center: () => OVEN, reach: 28, priority: 20, enabled: () => cookiesSaved() && !quest.has('cookiesTaken'), onInteract: oven });

  // --- table: E serves them and the party starts ---
  const serve = () => {
    if (!carrying()) return;
    quest.set('cookiesServed', true);
    endCarry();
    runParty();
  };
  api.interactables.add({ center: () => TABLE, reach: 46, priority: 20, enabled: () => carrying(), onInteract: serve });

  // Tile BFS over walkable tiles (InteriorScene.solid), so actors never cross the island or counters.
  const TL = 16;
  const free = (tx: number, ty: number) => tx >= 0 && ty >= 0 && !sc.solid?.(tx * TL + 2, ty * TL + 2, TL - 4, TL - 4);
  const findPath = (x0: number, y0: number, x1: number, y1: number): Array<{ x: number; y: number }> => {
    const key = (tx: number, ty: number) => tx * 1000 + ty;
    const sx = Math.floor(x0 / TL), sy = Math.floor((y0 - 1) / TL), gx = Math.floor(x1 / TL), gy = Math.floor((y1 - 1) / TL);
    const prev = new Map<number, number>([[key(sx, sy), -1]]);
    const q: Array<[number, number]> = [[sx, sy]];
    let end: [number, number] | undefined, best = Infinity;
    for (let i = 0; i < q.length && i < 4000; i++) {
      const [cx, cy] = q[i];
      const d = Math.abs(cx - gx) + Math.abs(cy - gy);
      if (d < best) { best = d; end = [cx, cy]; }
      if (d === 0) break;
      for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (prev.has(key(nx, ny)) || !free(nx, ny) || nx > 64 || ny > 64) continue;
        prev.set(key(nx, ny), key(cx, cy)); q.push([nx, ny]);
      }
    }
    const out: Array<{ x: number; y: number }> = [];
    let k = end ? key(end[0], end[1]) : -1;
    while (k >= 0) { const tx = Math.floor(k / 1000), ty = k % 1000; out.unshift({ x: tx * TL + 8, y: ty * TL + 15 }); k = prev.get(k) ?? -1; }
    out.shift();
    if (end && end[0] === gx && end[1] === gy) out.push({ x: x1, y: y1 });
    return out;
  };
  const walk = async (a: Actor, x: number, y: number, speed = 70) => {
    const pts = findPath(a.x, a.y, x, y);
    for (const pt of pts) {
      const dx = pt.x - a.x, dy = pt.y - a.y;
      if (!dx && !dy) continue;
      a.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      a.mode = 'walk';
      await new Promise<void>(res => scene.tweens.add({ targets: a, x: pt.x, y: pt.y, duration: Math.hypot(dx, dy) / speed * 1000, onComplete: () => res() }));
    }
  };
  const hearts = (n = 12) => {
    for (let i = 0; i < n; i++) scene.time.delayedCall(i * 150, () => {
      const h = scene.add.image(TABLE.x + Phaser.Math.Between(-60, 60), TABLE.y + 10, 'heart').setDepth(60);
      scene.tweens.add({ targets: h, y: h.y - 50, alpha: 0, duration: 1400, onComplete: () => h.destroy() });
    });
  };

  function runParty() {
    const p = pam();
    const makers = [makeJoeTextures, makeAshleyTextures, makeSteveTextures, makeAriTextures, makeBrittanyTextures, makeDanielTextures, makeReeceTextures, makeMurrayTextures, makePamCelebrateTextures];
    makers.forEach(m => m(scene));
    ensureCarryTextures(scene);
    sc.joe?.sprite?.setVisible(false); if (sc.joe) sc.joe.paused = true;
    plate = scene.add.image(TABLE.x, TABLE.y - 4, 'ending-cookies').setDepth(9);
    { const f = p.feet; p.x += 330 - f.x; p.y += 112 - f.y; }
    p.facing = 'up';
    const steps: Step[] = [
      { sfx: 'itemGet' },
      { say: 'There! Fresh cookies for\neveryone! Come and get\nthem!' },
      { run: async () => {
        for (const f of FAMILY) {
          const img = scene.add.image(f.x, 200, `${f.prefix}-down-0`).setOrigin(0.5, 1);
          actors.push({ img, prefix: f.prefix, x: f.x + Phaser.Math.Between(-10, 10), y: 200, dir: 'up', mode: 'walk', t: Phaser.Math.Between(0, 400) });
        }
        playSfx('bark');
        await Promise.all(actors.map((a, i) => new Promise<void>(res => scene.time.delayedCall(i * 250, () => walk(a, FAMILY[i].x, FAMILY[i].y).then(res)))));
        actors.forEach((a, i) => { a.dir = FAMILY[i].dir; a.mode = FAMILY[i].mode; });
        pamPartyPose = true;
        playSfx('itemGet'); hearts(14);
      } },
      ...FAMILY.filter(f => f.say).flatMap((f): Step[] => [
        ...(f.id === 'murray' ? [{ sfx: 'bark' } as Step] : []),
        { say: f.say! },
      ]),
      { say: ['Mmm! Best Christmas\never. I love you all!', 'Merry Christmas from\nPAMELOT!'] },
      { run: () => { hearts(20); playSfx('itemGet'); plate?.setScale(0.9); return new Promise<void>(r => scene.time.delayedCall(2600, () => r())); } },
      { run: () => { pamPartyPose = false; return credits(); } },
    ];
    run(steps);
  }

  // --- THE END + credits, then back to the title (full reload = clean story state) ---
  function credits(): Promise<void> {
    return new Promise<void>(done => {
      const cam = scene.cameras.main;
      cam.fadeOut(1200, 0, 0, 0);
      cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        const bg = scene.add.rectangle(160, 90, 320, 180, 0x000000).setScrollFactor(0).setDepth(1000);
        cam.resetFX();
        const txt = (s: string, y: number, size = 8, color = '#f8d878') =>
          scene.add.text(160, y, s, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center' }).setOrigin(0.5).setScrollFactor(0).setDepth(1001);
        extra.push(bg);
        const end = txt('THE END', 80, 16, '#f8f8f8').setAlpha(0);
        const sub = txt('Merry Christmas, Pam!', 106, 8).setAlpha(0);
        extra.push(end, sub);
        scene.tweens.add({ targets: end, alpha: 1, duration: 1200 });
        scene.tweens.add({ targets: sub, alpha: 1, duration: 1200, delay: 900 });
        playSfx('itemGet');
        scene.time.delayedCall(4200, () => {
          end.destroy(); sub.destroy();
          const lines = ['PAMELOT', '', 'Starring', 'PAM', '', 'Joe', 'Ashley', 'Steve', 'Ari', 'Brittany', 'Daniel', 'Reece', 'and Murray', '', 'Special guests', 'Erte the statue', 'Carpenter Bee', 'One very sneaky squirrel', '', 'Made with love', 'for Pam', '', 'THANKS FOR PLAYING', '', 'Press ENTER'];
          const stack = txt(lines.join('\n\n'), 200, 8, '#f8f8f8'); // one tall text object scrolled upward
          extra.push(stack);
          let finished = false;
          const finish = () => { if (finished) return; finished = true; done(); location.href = location.pathname; };
          const total = lines.length * 18 + 180;
          scene.tweens.add({ targets: stack, y: 200 - total, duration: total * 90, ease: 'Linear', onComplete: () => scene.time.delayedCall(800, finish) });
          scene.time.delayedCall(1500, () => scene.input.keyboard?.once('keydown-ENTER', finish));
        });
      });
    });
  }

  if (new URLSearchParams(location.search).has('debug')) (window as any).__ending = { oven, serve: () => { quest.set('cookiesTaken', true); serve(); } };
}

// The statue is beaten: Pam says the cookies are saved (the oven spot takes over from here).
addTrigger({
  id: 'ending.win', where: 'house', rect: { x: 0, y: 0, w: 48, h: 44 },
  requires: { 'erte.defeated': true, cookiesTaken: false },
  steps: () => quest.has('cookiesBurnt')
    ? [{ wait: 500 }, { say: ["Phew! The statue's toast.", "My first batch burned...\nbut this one's in the oven.\nCookies are SAVED!", 'Better pull them out\nbefore I jinx it!'] }]
    : [{ wait: 500 }, { say: ["Phew! The statue's toast.", 'My cookies are SAVED!\nTime to pull them out of\nthe oven.'] }],
});
