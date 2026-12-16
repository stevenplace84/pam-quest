/** Chapter 2: the squirrel chase on the deck (see /channel_private/plot.md).
 *  Starts when flag `squirrelStolen` is set (not yet `nutsRecovered`) and Pam steps on the deck screen.
 *  Test: `?quest=squirrelStolen`, walk onto the deck (right half, south of the house's west wall). */
import Phaser from 'phaser';
import { TILE } from '../config';
import { rectHitsWall } from '../map/overworld';
import { addTrigger } from './triggers';
import { quest } from './quest';
import { runCutscene, cutsceneState } from './cutscene';
import { makeSceneHost } from './sceneHost';
import { getOverworldCtx, OverworldCtx } from './overworldCtx';
import { setArea, startSquirrelChaseMusic, stopMusic } from '../audio/music';
import { playSfx } from '../audio/sfx';
import { makeItemIcon } from '../art/itemIcons';

/** Deck tiles the squirrel may use (the east half, one screen: x16-25, y22-28), in pixels. */
const DECK = { x0: 16 * TILE, y0: 22 * TILE, x1: 26 * TILE, y1: 29 * TILE };
const FLEE = 112, DASH = 230, MURRAY_SPEED = 118, PAM_RANGE = 26, SQ_BOX = { x: 3, y: 8, w: 10, h: 7 };
const FAST = new URLSearchParams(location.search).has('chasefast'); // debug: auto catch attempts, auto pickup
const EXIT_X = 33 * TILE;

type Dir = 'up' | 'down' | 'left' | 'right';
const sleep = (ctx: OverworldCtx, ms: number) => new Promise<void>(r => ctx.scene.time.delayedCall(ms, () => r()));

class Critter {
  x = 0; y = 0; facing: Dir = 'down'; run = true; t = 0;
  constructor(public sprite: Phaser.GameObjects.Image, private prefix: 'squirrel' | 'murray') {}
  draw() {
    const side = this.facing === 'left' || this.facing === 'right', v = side ? 'side' : this.facing;
    const key = this.prefix === 'squirrel' ? `squirrel-${this.run ? 'run-' : ''}${v}-${Math.floor(this.t / 70) % 4}` : `murray-${v}-${this.run ? Math.floor(this.t / 90) % 4 : 'idle'}`;
    this.sprite.setTexture(key).setFlipX(this.facing === 'left').setPosition(Math.round(this.x), Math.round(this.y)).setDepth(this.y > 0 ? 9.5 + this.y / 100000 : 9.5);
  }
}

function startChase(ctx: OverworldCtx) {
  const { scene, pam, dialog } = ctx;
  const host = makeSceneHost(scene, dialog);
  const objs: Phaser.GameObjects.GameObject[] = [];
  let alive = true, onFrame: ((dt: number) => void) | null = null, waitDone: (() => void) | null = null;
  const track = <T extends Phaser.GameObjects.GameObject>(o: T) => { objs.push(o); return o; };
  const seg = (steps: Parameters<typeof runCutscene>[1]) => runCutscene(host, steps).done;

  const sq = new Critter(track(scene.add.image(0, 0, 'squirrel-down-0').setOrigin(0)), 'squirrel');
  const dog = new Critter(track(scene.add.image(0, 0, 'murray-down-idle').setOrigin(0)), 'murray');
  sq.x = 21 * TILE; sq.y = 23 * TILE; sq.draw();
  dog.sprite.setVisible(false);

  const frame = (dt: number) => { if (alive) onFrame?.(dt); };
  const upd = (_t: number, d: number) => frame(d);
  scene.events.on(Phaser.Scenes.Events.UPDATE, upd);
  const cleanup = (abort: boolean) => {
    if (!alive) return; alive = false; onFrame = null;
    scene.events.off(Phaser.Scenes.Events.UPDATE, upd);
    objs.forEach(o => o.destroy());
    if (abort) { quest.clear('done.squirrelChase'); host.clearOutdoor(false); setArea('outdoors'); cutsceneState.locked = false; cutsceneState.running = 0; }
    waitDone?.();
  };
  scene.events.once('shutdown', () => cleanup(true)); scene.events.once('sleep', () => cleanup(true));

  const free = (c: Critter, nx: number, ny: number) =>
    nx >= DECK.x0 && ny >= DECK.y0 && nx + 16 <= DECK.x1 && ny + 16 <= DECK.y1 && !rectHitsWall(nx + SQ_BOX.x, ny + SQ_BOX.y, SQ_BOX.w, SQ_BOX.h);
  /** Step a critter away from (fx,fy), sliding along the deck edges; returns true if it moved. */
  const flee = (c: Critter, fx: number, fy: number, speed: number, dt: number, bounded = true) => {
    const ax = c.x + 8 - fx, ay = c.y + 8 - fy, len = Math.hypot(ax, ay) || 1;
    const base = Math.atan2(ay / len, ax / len), step = speed * dt / 1000;
    for (const off of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.2, -2.2, Math.PI]) {
      const a = base + off, nx = c.x + Math.cos(a) * step, ny = c.y + Math.sin(a) * step;
      if (!bounded || free(c, nx, ny)) {
        const dx = nx - c.x, dy = ny - c.y;
        c.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
        c.x = nx; c.y = ny; c.t += dt; c.draw(); return true;
      }
    }
    return false;
  };
  const poof = (x: number, y: number) => { playSfx('poof', { volume: 0.5 }); const p = track(scene.add.circle(x, y, 6, 0xffffff, 0.8).setDepth(30)); scene.tweens.add({ targets: p, scale: 2.4, alpha: 0, duration: 260, onComplete: () => p.destroy() }); };

  (async () => {
    // Intro: empty the yard, switch the music.
    await seg([{ clearOutdoor: true, keep: true }, { run: () => startSquirrelChaseMusic() }, { say: 'There he is! Get him!' }]);

    // Chase: 3 near-catches.
    let attempts = 0, cooldown = 0, dash = 0;
    await new Promise<void>(res => {
      waitDone = res;
      onFrame = dt => {
        cooldown -= dt; dash -= dt;
        if (cutsceneState.locked) return;
        if (FAST && cooldown <= 0 && dash <= -1000) { cooldown = 0; dash = 0; pam.x = sq.x - 14; pam.y = sq.y - 8; }
        const f = pam.feet, c = { x: sq.x + 8, y: sq.y + 12 }, dist = Math.hypot(f.x - c.x, f.y - c.y);
        if (dist < PAM_RANGE && cooldown <= 0) {
          attempts++; cooldown = 900; dash = 450; playSfx('swipe', { volume: 0.5 });
          if (attempts >= 3) { onFrame = null; res(); return; }
        }
        flee(sq, f.x, f.y, dash > 0 ? DASH : dist < 80 ? FLEE : FLEE * 0.35, dt);
      };
    });
    if (!alive) return;

    // Third escape: it hops to a spot and laughs like the Duck Hunt dog.
    pam.pose = null; pam.draw();
    await seg([{ run: () => new Promise<void>(res => {
      sq.facing = 'down'; sq.run = false; sq.draw();
      const baseY = sq.y;
      const bubble = track(scene.add.text(Math.round(sq.x + 8), Math.round(sq.y - 8), 'Hee hee!', { fontFamily: 'monospace', fontSize: '8px', color: '#ffffff', stroke: '#000000', strokeThickness: 2 }).setOrigin(0.5).setDepth(40).setResolution(4));
      let n = 0;
      const ev = scene.time.addEvent({ delay: 200, repeat: 9, callback: () => {
        n++; playSfx('blip', { pitchVar: 0.25, volume: 0.5 });
        sq.y = baseY - (n % 2 ? 4 : 0); sq.draw(); bubble.setPosition(Math.round(sq.x + 8), Math.round(sq.y - 8));
        if (n >= 10) { ev.remove(); bubble.destroy(); sq.y = baseY; sq.run = true; sq.draw(); res(); }
      } });
    }) }, { wait: 250 }, { say: "I'm never gonna get my nuts back." }, { run: () => stopMusic() }, { wait: 900 }, { sfx: 'bark' }, { wait: 800 }, { sfx: 'bark' }, { wait: 700 }]);
    if (!alive) return;

    // Murray bursts in from the west edge of the screen and chases the squirrel.
    const cam = scene.cameras.main;
    dog.x = cam.scrollX - 24; dog.y = 25 * TILE; dog.facing = 'right'; dog.sprite.setVisible(true); dog.draw();
    startSquirrelChaseMusic();
    const sayDone = seg([{ say: 'Oh, good news, here is Murray!', top: true }]);
    let chaseMs = 0, pile: Phaser.GameObjects.Image[] = [];
    await new Promise<void>(res => {
      waitDone = res;
      onFrame = dt => {
        if (cutsceneState.locked) { /* Pam is talking: the dog keeps running */ }
        chaseMs += dt;
        const dc = { x: dog.x + 8, y: dog.y + 10 };
        // Murray runs at the squirrel; the squirrel flees Murray around the deck.
        const tx = sq.x + 8, ty = sq.y + 10, d = Math.hypot(tx - dc.x, ty - dc.y) || 1;
        const dx = (tx - dc.x) / d, dy = (ty - dc.y) / d, step = MURRAY_SPEED * dt / 1000;
        dog.x += dx * step; dog.y += dy * step; dog.t += dt;
        dog.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); dog.draw();
        if (dog.x + 8 > DECK.x0 - 4) flee(sq, dc.x, dc.y, d < 70 ? DASH * 0.7 : FLEE, dt);
        if (chaseMs > 6500 && !cutsceneState.locked) { onFrame = null; res(); }
      };
    });
    await sayDone;
    if (!alive) return;

    // The squirrel drops the nuts and bolts east, Murray after it.
    const nx = Math.round(sq.x + 4), ny = Math.round(sq.y + 4);
    poof(nx + 4, ny + 4);
    const nutKey = makeItemIcon(scene, 'nuts');
    pile = [track(scene.add.image(nx, ny, nutKey).setOrigin(0).setDepth(6))];
    scene.tweens.add({ targets: pile[0], y: ny - 6, duration: 160, yoyo: true });
    playSfx('thwack', { volume: 0.6 });
    sq.facing = 'right';
    await new Promise<void>(res => {
      waitDone = res;
      onFrame = dt => {
        for (const c of [sq, dog]) { c.x += (c === sq ? 190 : 140) * dt / 1000; c.t += dt; c.facing = 'right'; c.draw(); }
        if (dog.x > EXIT_X + 2 * TILE) res();
      };
    });
    if (!alive) return;
    sq.sprite.setVisible(false); dog.sprite.setVisible(false); onFrame = null;
    stopMusic();

    // Pam walks to the nuts to pick them up.
    await seg([{ say: 'My nuts! Let me grab them.', top: true }]);
    await new Promise<void>(res => {
      waitDone = res;
      onFrame = () => { if (FAST) { pam.x = nx - 4; pam.y = ny - 8; } const f = pam.feet; if (Math.hypot(f.x - (nx + 8), f.y - (ny + 8)) < 14) res(); };
    });
    if (!alive) return;
    pile[0].destroy();
    onFrame = null;
    const cel = ctx.celebrate;
    cel.start('nuts', { ms: 2000 });
    await new Promise<void>(res => { const ev = scene.time.addEvent({ delay: 50, loop: true, callback: () => { if (!cel.busy) { ev.remove(); res(); } } }); });
    await seg([{ say: 'I got my nuts back! Thank you, Murray!' }]);
    quest.set('nutsRecovered', true);
    setArea('outdoors');
    cleanup(false);
    host.clearOutdoor(false);
  })().catch(e => { console.error('squirrelChase failed', e); cleanup(true); });
}

addTrigger({
  id: 'squirrelChase',
  where: 'overworld',
  rect: { x: 16, y: 22, w: 10, h: 7 },
  requires: { squirrelStolen: true, nutsRecovered: false },
  steps: [{ run: () => { const c = getOverworldCtx(); if (c) startChase(c); } }],
});
