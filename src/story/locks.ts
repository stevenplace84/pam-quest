// Door lockout (story chapter 3). Pure flag logic, no Phaser.
// locked = (nutsRecovered || houseLocked) && !hasKeys, bypassed by the openWorld flag.
import { quest, isOpenWorld } from './quest';

export const LOCKED_LINE = 'Oh, Joe must have locked the doors. Let me go check the green shed.';

export function houseLocked(): boolean {
  if (isOpenWorld() || quest.has('hasKeys')) return false;
  return quest.has('nutsRecovered') || quest.has('houseLocked');
}

/** True for every door that enters the house (garage and sheds stay open). */
export function isHouseDoor(doorId: string): boolean {
  return doorId.startsWith('house-');
}

export function doorBlocked(doorId: string): boolean {
  return isHouseDoor(doorId) && houseLocked();
}
