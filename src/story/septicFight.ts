import type Phaser from 'phaser';
import { DialogBox } from '../ui/DialogBox';
import { setArea } from '../audio/music';
import { resetCutsceneState } from './cutscene';

/**
 * Launch Joe's side-view septic tank fight from any scene (e.g. after Joe is sucked into
 * the toilet). The parent scene pauses; after the win it resumes and Joe pops out soaked.
 */
export function startSepticFight(parent: Phaser.Scene, area = 'house') {
  const mgr = parent.scene;
  mgr.pause();
  mgr.launch('septic', {
    onDone: () => {
      mgr.stop('septic');
      mgr.resume(parent.scene.key);
      setArea(area);
      resetCutsceneState(); // never leave an input lock behind
      const box = new DialogBox(parent);
      box.open('Joe pops out of the toilet,\nsoaked. "Fixed it, Pam!"');
      const close = () => { box.close(); parent.input.keyboard?.off('keydown', close); };
      parent.time.delayedCall(400, () => parent.input.keyboard?.on('keydown', close));
    },
  });
}
