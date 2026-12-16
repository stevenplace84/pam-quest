// Door lockout (story chapter 3). Pure flag logic, no Phaser.
// locked = (nutsRecovered || houseLocked) && !hasKeys, bypassed by the openWorld flag.
// TODO: once PR 123 lands, swap quest.has('openWorld') for its isOpenWorld()/doorsLocked().
import { quest } from './quest';

export const LOCKED_LINE = 'Oh, Joe must have locked the doors. Let me go check the green shed.';

export function houseLocked(): boolean {
  if (quest.has('openWorld') || quest.has('hasKeys')) return false;
  return quest.has('nutsRecovered') || quest.has('houseLocked');
}

/** True for every door that enters the house (garage and sheds stay open). */
export function isHouseDoor(doorId: string): boolean {
  return doorId.startsWith('house-');
}

export function doorBlocked(doorId: string): boolean {
  return isHouseDoor(doorId) && houseLocked();
}
