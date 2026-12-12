import { SCREEN_COLS, SCREEN_ROWS } from '../config';
import { HOUSE } from './house';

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
  nameAt?: (tx: number, ty: number) => string | undefined;  // optional HUD label by tile
  exitAt?: (tx: number, ty: number) => string | undefined;  // optional: which door id an 'E' tile returns to
}

export const INTERIOR_LEGEND: Record<string, { color: string; solid: boolean }> = {
  '#': { color: '#4a3a2c', solid: true },
  '0': { color: '#000000', solid: true }, // blacked out
  '.': { color: '#9a7b54', solid: false },
  'E': { color: '#2a1d14', solid: false },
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

export const INTERIORS: Record<string, Interior> = {
  'test-room':     { id: 'test-room', name: 'TEST ROOM', screensX: 1, screensY: 1, rows: box(1, 1, 7), spawn: { x: 8, y: 8 } },
  'garage':        { id: 'garage', name: 'GARAGE', screensX: 2, screensY: 1, rows: box(2, 1, 6, 4), floor: '#7d7f84', spawn: { x: 7, y: 8 } },
  'shed-dungeon':  { id: 'shed-dungeon', name: 'SHED', screensX: 1, screensY: 1, rows: box(1, 1, 7), floor: '#8fa38c', spawn: { x: 8, y: 8 } },
  'shed-gray':     { id: 'shed-gray', name: 'GRAY SHED', screensX: 1, screensY: 1, rows: box(1, 1, 7), floor: '#6f7a8c', spawn: { x: 8, y: 8 } },
  'house': HOUSE,
};
