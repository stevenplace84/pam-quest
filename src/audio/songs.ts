// Song registry and per-area defaults. To add a song: import it and add it to SONGS.
// Areas: 'outdoors', 'house', 'garage', 'shed' (more later, e.g. 'house-living').
import type { Song } from './yardSong';
import { YARD_SONG } from './yardSong';
import { HOUSE_SONG } from './houseSong';
import { GARAGE_SONG } from './garageSong';
import { DISCO_SONG, DISCO_SONG_B } from './discoSong';

export const SONGS: Record<string, Song> = {
  yard: YARD_SONG,
  house: HOUSE_SONG,
  garage: GARAGE_SONG,
  disco: DISCO_SONG_B, // Punch Bowl Stomp plays first
  disco2: DISCO_SONG,   // Boogie Shed Fever (jukebox)
};

export const AREA_SONG: Record<string, string> = {
  outdoors: 'yard',
  house: 'house',
  garage: 'garage',
  shed: 'house',
  disco: 'disco',
};

/** Area id for an interior: its own `music` field, else guessed from its id. */
export function areaForInterior(id: string, music?: string): string {
  if (music) return music;
  if (id === 'garage') return 'garage';
  if (id.startsWith('shed')) return 'shed';
  return 'house';
}
