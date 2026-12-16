// Minimal quest-flag store (session-only). Compatible shape for the story PRs: get/set/has + openWorld helper.
const flags: Record<string, boolean | number | string> = {};
export const quest = {
  get: (k: string) => flags[k],
  has: (k: string) => !!flags[k],
  set: (k: string, v: boolean | number | string = true) => { flags[k] = v; },
  clear: () => { for (const k of Object.keys(flags)) delete flags[k]; },
};
/** Playtest mode: no cutscenes/triggers, doors unlocked, all items available. */
export const isOpenWorld = () => quest.has('openWorld');
export function setOpenWorld(on: boolean) { quest.set('openWorld', on); }
// ?openworld URL param enables it from boot (also works when skipping the title via debug params).
if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('openworld')) setOpenWorld(true);
