import type Phaser from 'phaser';
import { playSfx } from '../audio/sfx';
import { SPEAKER_TILES } from '../art/garageSpeakers';
import { addTrigger } from '../story/triggers';

// E-interactions for Joe's estate-sale speakers (right garage screen). Lines are <=28 chars x 3.
interface Api { interactables: { add(i: any): any }; dialog: { open(t: string, top?: boolean): void } }
const T = 16;

/** Interaction count so far (0 before the first). Extend via onThird. */
let count = 0;
/** Hook for the 3rd interaction; set by the dress-blowing gag later. Return true if it handled the dialog. */
export const speakerHooks: { onThird?: (scene: Phaser.Scene, api: Api) => boolean | void } = {};

const LINES = [
  'These speakers are so loud\nthe floor is humming. Joe\nsays that means they work.',
  'The label says "Rock Radio\n1973". Joe left it on\nvolume 11. Of 10.',
];
const THIRD = 'The speakers hum.\nSomething is about to\nhappen...';

export function setupGarageSpeakers(scene: Phaser.Scene, api: Api) {
  if (new URLSearchParams(location.search).has('gagdemo')) scene.time.delayedCall(600, () => speakerHooks.onThird?.(scene, api)); // debug: ?gagdemo fires the 3rd-press gag
  for (const s of SPEAKER_TILES) {
    api.interactables.add({
      center: () => ({ x: (s.x + 1) * T, y: (s.y + 1.5) * T }), reach: 34,
      onInteract: () => {
        const n = count++;
        playSfx('motorWhir', { volume: 0.5 });
        if (n < LINES.length) api.dialog.open(LINES[n]);
        else if (!speakerHooks.onThird?.(scene, api)) api.dialog.open(THIRD);
      },
    });
  }
}

addTrigger({
  id: 'garage.speakers.first', where: 'garage', rect: { x: 17, y: 1, w: 14, h: 9 },
  steps: [{ wait: 300 }, { say: 'Oh my gosh, those speakers\nare huge. I can\'t believe\nhe brought those home.' }],
});
