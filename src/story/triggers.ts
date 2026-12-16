import { isOpenWorld } from './quest';
/** Story triggers/cutscenes should call this; it returns false (skip) in open world mode. */
export function triggersEnabled(): boolean { return !isOpenWorld(); }
/** Doors are locked by story flags only outside open world mode. */
export function doorsLocked(lockedByStory: boolean): boolean { return lockedByStory && !isOpenWorld(); }
