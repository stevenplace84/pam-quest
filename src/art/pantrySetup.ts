import Phaser from 'phaser';
import { addAppliance } from '../props/Appliance';
import { drawPantry, PANTRY_W, PANTRY_H, PANTRY_FRAMES } from './pantry';
import { playSfx } from '../audio/sfx';
import { pantryStory } from '../story/intro';

const LINES = [
  'Forty cans of beans.\nJoe swears he needs\nevery one.',
  'Snacks hidden at the\nback. Pam pretends\nshe did not see them.',
  'A lone box of crackers\nstares back. Expired\nin 2019. Still brave.',
  'The cookie jar is\nempty. Suspicious.\nJoe whistles.',
];

/** Kitchen pantry (tile x9-10,y9): E from the north opens the white door. px,py = pantry top-left in world px. */
export function setupPantry(scene: Phaser.Scene, api: { interactables: { add(i: any): any }; dialog: any }, px: number, py: number) {
  addAppliance(scene, api, {
    x: px, y: py, w: PANTRY_W, h: PANTRY_H, key: 'pantry-anim', frames: PANTRY_FRAMES, draw: drawPantry,
    center: { x: px + 16, y: py + 10 }, reach: 26, /* below Pam feet when she faces down */ lines: LINES, frameMs: 90,
    onHold: finish => pantryStory(scene, api.dialog, px, py, finish),
    sfxOpen: () => playSfx('pantryCreak'), sfxClose: () => playSfx('pantryShut'),
  });
}
