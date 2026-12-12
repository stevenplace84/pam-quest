// Which footstep sound plays where. Change the tables here.
import { charAt, legend } from '../map/overworld';
import type { Interior } from '../map/interiors';

export type Surface = 'grass' | 'gravel' | 'wood' | 'tile' | 'carpet';

/** Overworld tile name -> surface (anything not listed is grass). */
const OUTDOOR: Record<string, Surface> = {
  'deck boards': 'wood', 'deck seam': 'wood',
  'patio paver': 'gravel', 'patio paver alt': 'gravel', 'sidewalk': 'gravel', 'wooden gate': 'wood', 'driveway': 'gravel', 'street': 'gravel', 'dark opening / door': 'gravel',
};
export function overworldSurface(tx: number, ty: number): Surface {
  const c = charAt(tx, ty);
  return (c && OUTDOOR[legend[c]?.name]) || 'grass';
}

/** Room name (Interior.nameAt / Interior.name, uppercase) -> surface. Default is gravel (garage, sheds). */
const INDOOR: [RegExp, Surface][] = [
  [/KITCHEN|LAUNDRY|BATH|FOYER/, 'tile'],
  [/BEDROOM|LIVING|OFFICE/, 'carpet'],
  [/HALL|DINING/, 'wood'],
];
export function interiorSurface(def: Interior, tx: number, ty: number): Surface {
  const o = def.surfaceAt?.(tx, ty) as Surface | undefined;
  if (o) return o;
  const n = (def.nameAt?.(tx, ty) ?? def.name).toUpperCase();
  return INDOOR.find(([re]) => re.test(n))?.[1] ?? 'gravel';
}
