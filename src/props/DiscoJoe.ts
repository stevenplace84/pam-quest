import Phaser from 'phaser';
import { makeJoeDiscoTextures, JOE_DISCO_MOVES, JOE_DISCO_FRAME_COUNT } from '../art/joeDisco';
import { TILE } from '../config';

/** Tile rect Joe's feet occupy on the dance floor; add as a solid Block so Pam can't walk through him. */
export const DISCO_JOE_BLOCK = { x: 7, y: 5, w: 2, h: 1 };

const BEAT_MS = 480;          // ~125 BPM, between the two disco songs
const LOOPS_PER_MOVE = 4;     // 4 loops x 4 frames at half-beat = ~3.8 s per move

/** Joe in his white disco suit, dancing in the disco shed on every visit (no hat). Cycles through all moves. */
export function addDiscoJoe(scene: Phaser.Scene) {
  makeJoeDiscoTextures(scene);
  const x = (DISCO_JOE_BLOCK.x + DISCO_JOE_BLOCK.w / 2) * TILE, y = (DISCO_JOE_BLOCK.y + 1) * TILE;
  const shadow = scene.add.ellipse(x, y - 1, 16, 5, 0x000000, 0.4).setDepth(2.5);
  const sprite = scene.add.image(x, y + 1, `joe-disco-${JOE_DISCO_MOVES[0]}-0`).setOrigin(0.5, 1);
  let tick = 0;
  const step = () => {
    const per = JOE_DISCO_FRAME_COUNT * LOOPS_PER_MOVE;
    const move = JOE_DISCO_MOVES[Math.floor(tick / per) % JOE_DISCO_MOVES.length];
    sprite.setTexture(`joe-disco-${move}-${tick % JOE_DISCO_FRAME_COUNT}`);
    tick++;
  };
  step();
  const ev = scene.time.addEvent({ delay: BEAT_MS / 2, loop: true, callback: step });
  const depth = () => { const p = (scene as any).pam; sprite.setDepth(p && p.y > y - TILE ? 9.5 : 10.5); };
  scene.events.on('update', depth);
  scene.events.once('shutdown', () => { ev.remove(); scene.events.off('update', depth); shadow.destroy(); sprite.destroy(); });
}
