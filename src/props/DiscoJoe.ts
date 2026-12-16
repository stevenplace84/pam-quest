import Phaser from 'phaser';
import { makeJoeDiscoTextures, JOE_DISCO_MOVES, JOE_DISCO_FRAME_COUNT } from '../art/joeDisco';
import { TILE } from '../config';
import { startPamDance } from './JoePamDance';

/** Tile rect Joe's feet occupy on the dance floor; add as a solid Block so Pam can't walk through him. */
export const DISCO_JOE_BLOCK = { x: 7, y: 5, w: 2, h: 1 };

const BEAT_MS = 480;          // ~125 BPM, between the two disco songs
const LOOPS_PER_MOVE = 4;     // 4 loops x 4 frames at half-beat = ~3.8 s per move

/** Joe in his white disco suit, dancing in the disco shed on every visit (no hat). Cycles through all moves. */
export interface DiscoJoeHandle {
  sprite: Phaser.GameObjects.Image;
  /** Take over (true) or release (false) Joe's wandering and move cycling. */
  hold(v: boolean): void;
  /** Force one disco move (null = resume cycling). */
  setMove(m: string | null): void;
  /** Slide Joe's feet to (x, y) over ms. */
  moveTo(x: number, y: number, ms: number, done?: () => void): void;
  setDepth(d: number | null): void;
}

export function addDiscoJoe(scene: Phaser.Scene, api?: { interactables: { add(i: any): any }; dialog: { open(t: string, top?: boolean): void } }): DiscoJoeHandle {
  makeJoeDiscoTextures(scene);
  const x = (DISCO_JOE_BLOCK.x + DISCO_JOE_BLOCK.w / 2) * TILE, y = (DISCO_JOE_BLOCK.y + 1) * TILE;
  const shadow = scene.add.ellipse(x, y - 1, 16, 5, 0x000000, 0.4).setDepth(2.5);
  const sprite = scene.add.image(x, y + 1, `joe-disco-${JOE_DISCO_MOVES[0]}-0`).setOrigin(0.5, 1);
  const cx = x, cy = y;
  let tx = x, ty = y, wait = 0, held = false, forced: string | null = null, forcedDepth: number | null = null;
  const wander = (dt: number) => {
    if (held) return;
    if (wait > 0) { wait -= dt; return; }
    const dx = tx - shadow.x, dy = ty - (shadow.y + 1), d = Math.hypot(dx, dy);
    if (d < 1) { wait = 600 + Math.random() * 1200; tx = cx + (Math.random() - 0.5) * 20; ty = cy - Math.random() * 6; return; }
    const v = Math.min(d, 14 * dt / 1000);
    shadow.x += dx / d * v; shadow.y += dy / d * v;
    sprite.setPosition(shadow.x, shadow.y + 2);
  };
  scene.events.on('update', (_t: number, dt: number) => wander(dt));
  let tick = 0;
  const step = () => {
    const per = JOE_DISCO_FRAME_COUNT * LOOPS_PER_MOVE;
    const move = forced ?? JOE_DISCO_MOVES[Math.floor(tick / per) % JOE_DISCO_MOVES.length];
    sprite.setTexture(`joe-disco-${move}-${tick % JOE_DISCO_FRAME_COUNT}`);
    tick++;
  };
  step();
  const ev = scene.time.addEvent({ delay: BEAT_MS / 2, loop: true, callback: step });
  const depth = () => { if (forcedDepth !== null) { sprite.setDepth(forcedDepth); return; } const p = (scene as any).pam; sprite.setDepth(p && p.y > sprite.y - TILE ? 9.5 : 10.5); };
  const handle: DiscoJoeHandle = {
    sprite,
    hold: v => { held = v; if (!v) { tx = shadow.x; ty = shadow.y + 1; wait = 400; } },
    setMove: m => { forced = m; },
    setDepth: d => { forcedDepth = d; },
    moveTo: (mx, my, ms, done) => {
      scene.tweens.add({ targets: shadow, x: mx, y: my - 1, duration: ms, onUpdate: () => sprite.setPosition(shadow.x, shadow.y + 2), onComplete: () => done?.() });
    },
  };
  if (api) {
    api.interactables.add({
      center: () => ({ x: sprite.x, y: sprite.y - 6 }), reach: 30,
      onInteract: () => askDance(scene, api.dialog, handle),
    });
  }
  scene.events.on('update', depth);
  scene.events.once('shutdown', () => { ev.remove(); scene.events.off('update', depth); shadow.destroy(); sprite.destroy(); });
  return handle;
}

const BRUSH_OFFS = [
  "Joe: Rain check! My hips are on a union break.",
  "Joe: Maybe later. I'm saving my moves for the punch line.",
  "Joe: Not yet! I'm still warming up my knees.",
];
let brush = 0;

/** Minimal Yes/No: arrows/WASD move the cursor, E/Space/J confirm. The scene closes the box on the confirm press. */
function askDance(scene: Phaser.Scene, dialog: { open(t: string, top?: boolean): void; close?(): void; isOpen?: boolean }, joe: DiscoJoeHandle) {
  let yes = true;
  const show = () => dialog.open(`Joe: You wanna dance?\n\n${yes ? '>' : ' '} Yes     ${yes ? ' ' : '>'} No`);
  show();
  const kb = scene.input.keyboard!;
  const onKey = (e: KeyboardEvent) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a', 'd', 'w', 's'].includes(e.key)) { yes = !yes; show(); return; }
    if (['e', 'E', ' ', 'j', 'J', 'Enter'].includes(e.key)) {
      kb.off('keydown', onKey);
      scene.time.delayedCall(80, () => {
        if (yes) {
          dialog.open("Joe: Let's cut a rug!");
          startPamDance(scene, joe, dialog as any);
        } else dialog.open(BRUSH_OFFS[brush++ % BRUSH_OFFS.length]);
      });
    }
  };
  kb.on('keydown', onKey);
}
