import Phaser from 'phaser';
import { addAppliance } from '../props/Appliance';
import { drawFridge, FRIDGE_W, FRIDGE_H, FRIDGE_FRAMES } from './fridge';
import { playSfx } from '../audio/sfx';

const LINES = [
  'Leftovers from three\nSundays ago. Ancient,\nbut brave.',
  'A single lonely pickle.\nPam salutes it and\nshuts the door.',
  'So much food, and\nnothing to eat. Classic.',
  'Joe hid the good ice\ncream behind the peas.\nSneaky.',
];

/** Kitchen fridge (tile x13-14,y0-1): E from the south opens the chrome doors. fx,fy = fridge top-left in world px. */
export function setupFridge(scene: Phaser.Scene, api: { interactables: { add(i: any): any }; dialog: any }, fx: number, fy: number) {
  addAppliance(scene, api, {
    x: fx - 8, y: fy, w: FRIDGE_W, h: FRIDGE_H, key: 'fridge-anim', frames: FRIDGE_FRAMES, draw: drawFridge,
    center: { x: fx + 16, y: fy + 34 }, reach: 22, lines: LINES, frameMs: 80,
    sfxOpen: () => playSfx('fridgeOpen'), sfxHold: () => playSfx('fridgeHum'), sfxClose: () => playSfx('fridgeClose'),
  });
}
