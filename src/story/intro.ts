/** Chapter 1: Pam at the mailbox -> kitchen -> pantry squirrel steals the nuts and escapes west.
 *  Flags: intro.started, intro.kitchen, squirrelStolen, intro.done. Debug `?room=` / `?quest=` starts skip the opening. */
import type Phaser from 'phaser';
import type { DialogBox } from '../ui/DialogBox';
import { addTrigger } from './triggers';
import { runCutscene, Step } from './cutscene';
import { makeSceneHost } from './sceneHost';
import { quest } from './quest';
import { playSfx } from '../audio/sfx';

const KX = 16, KY = 11; // kitchen screen origin (tiles) in the house interior

// 1. New game: half a second after Pam spawns at the mailbox.
addTrigger({
  id: 'intro.start', where: 'overworld',
  steps: () => new URLSearchParams(location.search).has('room') ? [] : [
    { flag: 'intro.started' },
    { wait: 500 },
    { say: ["Oh, it's time to get ready\nfor Christmas.", "Maybe I'll go make some\ncookies. Let me go to\nthe kitchen."] },
  ],
});

// 2. First time in the kitchen.
addTrigger({
  id: 'intro.kitchen', where: 'house', rect: { x: KX + 1, y: KY + 1, w: 14, h: 9 },
  requires: { 'intro.started': true, squirrelStolen: false },
  steps: [{ wait: 300 }, { say: 'Maybe I need to get some\nnuts out of the pantry.' }],
});

/** 3. Called by the pantry at fully open. Returns true when the squirrel scene took over (call finish to close the door). */
export function pantryStory(scene: Phaser.Scene, dialog: DialogBox, px: number, py: number, finish: () => void): boolean {
  if (!quest.has('intro.started') || quest.has('squirrelStolen')) return false;
  const sq = scene.add.image(px + 16, py + 6, 'squirrel-down-0').setOrigin(0.5, 1).setDepth(9);
  let frame = 0, run = false;
  const anim = scene.time.addEvent({ delay: 70, loop: true, callback: () => {
    frame++;
    if (run) sq.setTexture(`squirrel-run-side-${frame % 4}`);
  } });
  const cleanup = () => { anim.remove(); sq.destroy(); };
  scene.events.once('shutdown', cleanup);
  const centerX = (KX + 8) * 16 + 8, centerY = (KY + 5) * 16 + 14;
  const steps: Step[] = [
    { flag: 'squirrelStolen' },
    { sfx: 'poof' },
    // hop out of the pantry
    { run: () => new Promise<void>(res => scene.tweens.add({ targets: sq, x: px + 16, y: py + 34, duration: 260, ease: 'Quad.out', onComplete: () => res() })) },
    { run: () => { run = true; } },
    { move: sq, to: { x: centerX, y: centerY }, speed: 95 },
    { run: () => { run = false; sq.setTexture('squirrel-down-0'); } },
    { wait: 250 },
    { say: "Ha ha, I've stolen\nyour nuts!" },
    { run: () => { run = true; sq.setTexture('squirrel-run-side-0').setFlipX(true); } },
    { move: sq, to: { x: (KX - 1) * 16, y: centerY }, speed: 120 },
    { run: () => cleanup() },
    { wait: 400 },
    { say: 'That squirrel took my nuts,\ndamn it!' },
    { say: 'I better go outside and\nfind him.' },
    { flag: 'intro.done' },
  ];
  const h = runCutscene(makeSceneHost(scene, dialog), steps);
  // Always close the pantry and clean up, whether the scene ended normally or was aborted.
  h.done.catch(e => console.error('pantry cutscene failed', e)).finally(() => { cleanup(); finish(); });
  return true;
}
