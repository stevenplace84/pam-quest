import Phaser from 'phaser';
import { makePamDanceTextures, PAM_DANCE_FRAME_COUNT } from '../art/pamDance';
import { applianceState } from './Appliance';
import type { DiscoJoeHandle } from './DiscoJoe';

const STEP_MS = 240; // one frame; 4 frames = 2 beats at ~125 BPM, matching Joe's disco loop

interface Seg { pam: string; joe: string; loops: number; line?: string }
// Pam and Joe moves paired in sync; ~19 s of routine ending in a twirl and a dip.
const ROUTINE: Seg[] = [
  { pam: 'hustle', joe: 'hustle', loops: 4, line: 'Pam: Left foot, right foot,\nthen the hustle!' },
  { pam: 'clap', joe: 'pump', loops: 2 },
  { pam: 'shimmy', joe: 'shimmy', loops: 3, line: 'Joe: Careful, Pam!\nMy hips are not insured.' },
  { pam: 'pointup', joe: 'point', loops: 2 },
  { pam: 'clap', joe: 'sprinkler', loops: 2, line: 'Pam: Joe, that is a\nlawn move.' },
  { pam: 'hustle', joe: 'kick', loops: 2 },
  { pam: 'twirl', joe: 'spin', loops: 3, line: 'Joe: Spin me right round!' },
  { pam: 'dip', joe: 'fever', loops: 2 },
];

type Dlg = { open(t: string, top?: boolean): void; close(): void; isOpen: boolean };

/** Joe + Pam dance cutscene: input lock, walk to floor centre, choreographed routine, then control returns. */
export function startPamDance(scene: Phaser.Scene, joe: DiscoJoeHandle, dialog: Dlg) {
  const pam = (scene as any).pam;
  if (!pam || applianceState.busy) return;
  makePamDanceTextures(scene);
  applianceState.busy = true;
  joe.hold(true);
  joe.setDepth(10);
  const dancer = scene.add.image(0, 0, 'pam-dance-hustle-0').setOrigin(0.5, 1).setDepth(10.2).setVisible(false);
  const timers: Phaser.Time.TimerEvent[] = [];
  let done = false;

  const finish = () => {
    if (done) return;
    done = true;
    timers.forEach(t => t.remove());
    dancer.destroy();
    pam.pose = null;
    pam.facing = 'down';
    pam.draw();
    joe.setMove(null);
    joe.setDepth(null);
    joe.hold(false);
    if (dialog.isOpen) dialog.close();
    applianceState.busy = false; // always release the input lock
  };
  scene.events.once('shutdown', finish);

  const say = (t: string) => { if (dialog.isOpen) dialog.close(); dialog.open(t, true); scene.time.delayedCall(2200, () => { if (!done && dialog.isOpen) dialog.close(); }); };

  // Dance spot: Pam left of floor centre, Joe right of it, both on row 7.
  const px = 108, py = 100, jx = 140, jy = 112;
  const dx = px - pam.x, dy = py - pam.y, dist = Math.hypot(dx, dy);
  const walkMs = Math.max(300, dist / 45 * 1000);
  if (Math.abs(dx) > Math.abs(dy)) pam.facing = dx > 0 ? 'right' : 'left'; else pam.facing = dy > 0 ? 'down' : 'up';
  const side = pam.facing === 'left' || pam.facing === 'right' ? 'side' : pam.facing;
  const x0 = pam.x, y0 = pam.y;
  let wt = 0;
  joe.moveTo(jx, jy, walkMs + 200);
  const walk = scene.time.addEvent({ delay: 16, loop: true, callback: () => {
    wt += 16;
    const k = Math.min(1, wt / walkMs);
    pam.x = x0 + dx * k; pam.y = y0 + dy * k;
    pam.pose = `${side}-${Math.floor(wt / 130) % 4}`;
    pam.draw();
    if (k >= 1) { walk.remove(); beginDance(); }
  } });
  timers.push(walk);

  function beginDance() {
    pam.pose = 'down-1'; pam.draw();
    pam.setVisible(false);
    const cx = pam.x + 8, cy = pam.y + 16;
    dancer.setPosition(cx, cy).setVisible(true);
    let segI = 0, loop = 0, frame = 0;
    const apply = () => {
      const s = ROUTINE[segI];
      dancer.setTexture(`pam-dance-${s.pam}-${frame}`);
      joe.setMove(s.joe);
      joe.sprite.setTexture(`joe-disco-${s.joe}-${frame}`);
    };
    say('Joe: Cue the music!');
    const tk = scene.time.addEvent({ delay: STEP_MS, loop: true, callback: () => {
      const s = ROUTINE[segI];
      const last = segI === ROUTINE.length - 1 && loop === s.loops - 1;
      frame++;
      if (frame >= PAM_DANCE_FRAME_COUNT) {
        frame = 0; loop++;
        if (loop >= s.loops) {
          if (segI === ROUTINE.length - 1) { tk.remove(); scene.time.delayedCall(600, () => say('Pam: Whew! Joe, you\'ve\ngot moves!')); scene.time.delayedCall(2800, finish); return; }
          segI++; loop = 0;
          const n = ROUTINE[segI]; if (n.line) say(n.line);
        }
      }
      if (last && frame === PAM_DANCE_FRAME_COUNT - 1) { /* hold dip pose */ }
      apply();
    } });
    timers.push(tk);
    apply();
  }
}
