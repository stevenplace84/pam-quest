import Phaser from 'phaser';
import { addAppliance } from '../props/Appliance';
import { drawStove, STOVE_W, STOVE_H, STOVE_FRAMES } from './stove';
import { playSfx } from '../audio/sfx';

const LINES = [
  'Pam fires up the range.\nSomething smells like\nJoe\'s famous chili.',
  'The kettle whistles a\ntune. It is slightly\noff key. Charming.',
  'Click-click-WHOOSH!\nFive burners and Pam\nuses exactly one.',
  'The pot filler drips.\nEven the faucet is\nwaiting for dinner.',
  'Lid rattling... the\npan says it is ready\nfor its close-up.',
];

/** Kitchen stove (tile x5-7,y9 + hood row 10): E from the north lights the burners. sx,sy = stove top-left in world px. */
export function setupStove(scene: Phaser.Scene, api: { interactables: { add(i: any): any }; dialog: any }, sx: number, sy: number) {
  addAppliance(scene, api, {
    x: sx, y: sy, w: STOVE_W, h: STOVE_H, key: 'stove-anim', frames: STOVE_FRAMES, draw: drawStove,
    center: { x: sx + 24, y: sy - 8 }, reach: 26, lines: LINES, frameMs: 130,
    sfxOpen: () => playSfx('stoveClick'), sfxHold: () => playSfx('stoveSizzle'), sfxClose: () => playSfx('stoveClick'),
  });
}
