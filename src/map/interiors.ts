import type Phaser from 'phaser';
import { SCREEN_COLS, SCREEN_ROWS } from '../config';
import { HOUSE } from './house';
import { SHE_SHED } from './sheShed';
import type { Block } from './blocks';
import { DISCO_BLOCKS, setupDiscoShed } from './discoShed';
import { paintWorkshopShed, setupWorkshopShed, WORKSHOP_BLOCKS } from '../art/workshopShed';
import { GARAGE_BLOCKS, paintGarage } from '../art/garage';
import { setupLeatherShop } from '../story/leatherShop';
import { setupGarageProps } from '../props/GarageProps';
import { setupGarageSpeakers } from '../props/GarageSpeakers';
import '../props/SpeakerGag';
import { paintGarageSpeakers } from '../art/garageSpeakers';

// Interior maps. One char per tile; a screen is 16x11 tiles like the overworld, an interior may be
// N screens wide/tall (the camera flips between screens, see scenes/InteriorScene.ts).
//   '#' wall (solid)   '.' floor   'E' exit door (walkable, leaves to the overworld door Pam came in by)
// To add a room: add an entry to INTERIORS, then a door in map/doors.ts that names its id.
export interface Interior {
  id: string;
  name: string;      // HUD label
  screensX: number;
  screensY: number;
  rows: string[];    // screensY*11 rows of screensX*16 chars
  floor?: string;    // optional floor tint (hex) so rooms are told apart
  music?: string;    // optional area id for audio/songs.ts (default: guessed from id: house, garage, shed)
  spawn: { x: number; y: number }; // tile Pam appears on when entering
  colorAt?: (tx: number, ty: number) => string | undefined; // optional per-tile floor tint
  surfaceAt?: (tx: number, ty: number) => string | undefined; // optional footstep override by tile (e.g. a rug)
  nameAt?: (tx: number, ty: number) => string | undefined;  // optional HUD label by tile
  blocks?: Block[];  // solid furniture rects (tinted + labelled placeholders), see map/blocks.ts
  plants?: { x: number; y: number }[]; // potted plants (tile coords): solid, Pam can water them with E
  barriers?: { id: string; char: string; tiles: { x: number; y: number }[] }[]; // toggleable walls, see map/Barrier.ts
  setup?: (scene: Phaser.Scene, api: { interactables: { add(i: any): any }; dialog: { open(t: string, top?: boolean): void }; pam?: any; celebrate?: any; solidAt?: any }) => void; // the single hook for room art + E-interactions (paint, talk spots, props); see map/house.ts
  exitAt?: (tx: number, ty: number) => string | undefined;  // optional: which door id an 'E' tile returns to
}

export const INTERIOR_LEGEND: Record<string, { color: string; solid: boolean }> = {
  '#': { color: '#4a3a2c', solid: true },
  '0': { color: '#000000', solid: true }, // blacked out
  '.': { color: '#9a7b54', solid: false },
  'E': { color: '#2a1d14', solid: false },
  'D': { color: '#b9bcc2', solid: true }, // closed garage door (Barrier)
};

/** Placeholder room: plain floor, wall border, an exit door of `exitW` tiles in the middle of the bottom wall. */
function box(sx: number, sy: number, exitX: number, exitW = 2): string[] {
  const w = sx * SCREEN_COLS, h = sy * SCREEN_ROWS;
  const out: string[] = [];
  for (let y = 0; y < h; y++) {
    let r = '';
    for (let x = 0; x < w; x++) {
      const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      r += y === h - 1 && x >= exitX && x < exitX + exitW ? 'E' : edge ? '#' : '.';
    }
    out.push(r);
  }
  return out;
}

function garageRows(): string[] {
  const rows = box(2, 1, 4, 2).map(r => r.replace(/E/g, '#'));
  const last = rows.length - 1;
  const put = (y: number, x: number, c: string) => { rows[y] = rows[y].slice(0, x) + c + rows[y].slice(x + 1); };
  [4, 5, 26, 27].forEach(x => put(last, x, 'E'));
  for (let y = 3; y <= 7; y++) put(y, 31, 'D');
  for (const y of [1, 2, 3, 7, 8, 9]) put(y, 16, '#'); // red sliding-door divider between the two screens (gap rows 4-6)
  return rows;
}

export const INTERIORS: Record<string, Interior> = {
  // 2 screens wide: south exits at x4-5 (left door) and x26-27 (right door); closed garage door on the east wall.
  'garage':        { id: 'garage', name: 'GARAGE', screensX: 2, screensY: 1, floor: '#7d7f84', spawn: { x: 4, y: 9 },
    rows: garageRows(), blocks: GARAGE_BLOCKS, setup: (scene, api) => { paintGarage(scene); paintGarageSpeakers(scene); setupGarageProps(scene, api); setupGarageSpeakers(scene, api); }, exitAt: tx => (tx < 16 ? 'garage-left' : 'garage-right'),
    barriers: [{ id: 'garage-door', char: 'D', tiles: [3, 4, 5, 6, 7].map(y => ({ x: 31, y })) }] },
  'shed-dungeon':  { id: 'shed-dungeon', name: 'SHED', screensX: 1, screensY: 1, rows: box(1, 1, 7), floor: '#8a6238', spawn: { x: 8, y: 8 },
    blocks: WORKSHOP_BLOCKS, setup: (scene, api) => { paintWorkshopShed(scene); setupWorkshopShed(scene, api); setupLeatherShop(scene, api); } },
  // Joe's gray shed is now a disco floor (no photos were sent): see map/discoShed.ts.
  'shed-gray':     { id: 'shed-gray', name: 'DISCO SHED', screensX: 1, screensY: 1, rows: box(1, 1, 7), floor: '#1b1230', music: 'disco', spawn: { x: 8, y: 8 },
    blocks: DISCO_BLOCKS, surfaceAt: () => 'wood', setup: setupDiscoShed },
  'she-shed': SHE_SHED,
  'house': HOUSE,
};
