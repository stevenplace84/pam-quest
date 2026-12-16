// Song registry and per-area defaults. To add a song: import it and add it to SONGS.
// Areas: 'outdoors', 'house', 'garage', 'shed' (more later, e.g. 'house-living').
import type { Song } from './yardSong';
import { YARD_SONG } from './yardSong';
import { HOUSE_SONG } from './houseSong';
import { GARAGE_SONG } from './garageSong';
import { DISCO_SONG, DISCO_SONG_B } from './discoSong';
import { SQUIRREL_CHASE_SONG } from './squirrelChaseSong';
import { ANIME_FIGHT_SONG } from './animeFightSong';
import { BEE_FIGHT_SONG } from './beeFightSong';
import { ERTE_FIGHT_SONG, ERTE_GIANT_SONG } from './erteFightSong';

export const SONGS: Record<string, Song> = {
  yard: YARD_SONG,
  house: HOUSE_SONG,
  garage: GARAGE_SONG,
  disco: DISCO_SONG_B, // Punch Bowl Stomp plays first
  disco2: DISCO_SONG,   // Boogie Shed Fever (jukebox)
  squirrelChase: SQUIRREL_CHASE_SONG, // cartoon chase cutscene
  animeFight: ANIME_FIGHT_SONG, // Joe vs septic tank side-view fight
  beeFight: BEE_FIGHT_SONG, // carpenter bee boss, workshop shed
  erteFight: ERTE_FIGHT_SONG, // Erté statue boss, north living room
  erteGiant: ERTE_GIANT_SONG, // Erté giant/laser phase
};

export const AREA_SONG: Record<string, string> = {
  outdoors: 'yard',
  house: 'house',
  garage: 'garage',
  shed: 'house',
  disco: 'disco',
  squirrelChase: 'squirrelChase',
  animeFight: 'animeFight',
  beeFight: 'beeFight',
  erteFight: 'erteFight',
  erteGiant: 'erteGiant',
};

/** Area id for an interior: its own `music` field, else guessed from its id. */
export function areaForInterior(id: string, music?: string): string {
  if (music) return music;
  if (id === 'garage') return 'garage';
  if (id.startsWith('shed')) return 'shed';
  return 'house';
}
