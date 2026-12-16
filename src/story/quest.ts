/** Tiny in-memory quest-state store: named flags (boolean | number) for the story, kept for the session only.
 *  Debug: `?quest=intro.started,houseLocked=1,keys=3` presets flags (bare name = true; `!name` = false). */
export type FlagValue = boolean | number;
type Listener = (name: string, value: FlagValue | undefined, prev: FlagValue | undefined) => void;

const flags = new Map<string, FlagValue>();
const listeners = new Set<Listener>();

export const quest = {
  get(name: string): FlagValue | undefined { return flags.get(name); },
  /** Truthy test: undefined/false/0 are all "not set". */
  has(name: string): boolean { return !!flags.get(name); },
  num(name: string): number { const v = flags.get(name); return typeof v === 'number' ? v : v ? 1 : 0; },
  set(name: string, value: FlagValue = true) {
    const prev = flags.get(name);
    if (prev === value) return;
    flags.set(name, value);
    listeners.forEach(l => l(name, value, prev));
  },
  add(name: string, n = 1) { quest.set(name, quest.num(name) + n); },
  clear(name: string) {
    if (!flags.has(name)) return;
    const prev = flags.get(name); flags.delete(name);
    listeners.forEach(l => l(name, undefined, prev));
  },
  /** Returns an unsubscribe function. */
  onChange(l: Listener) { listeners.add(l); return () => { listeners.delete(l); }; },
  /** Forget every flag and listener (new game / tests). */
  reset() { flags.clear(); listeners.clear(); },
  all(): Record<string, FlagValue> { return Object.fromEntries(flags); },
  /** Apply a `?quest=` style string. */
  applyString(s: string) {
    for (const part of s.split(',').map(p => p.trim()).filter(Boolean)) {
      if (part.startsWith('!')) { quest.set(part.slice(1), false); continue; }
      const [k, v] = part.split('=');
      if (v === undefined) quest.set(k, true);
      else if (v === 'true' || v === 'false') quest.set(k, v === 'true');
      else if (v !== '' && !Number.isNaN(Number(v))) quest.set(k, Number(v));
      else quest.set(k, true);
    }
  },
  applyUrl(search: string) {
    const q = new URLSearchParams(search).get('quest');
    if (q) quest.applyString(q);
  },
};

/** A flag condition: every entry must match (`true` = set, `false` = not set, number = exact). */
export type Requires = Record<string, FlagValue>;
export function meets(req: Requires | undefined): boolean {
  if (!req) return true;
  return Object.entries(req).every(([k, v]) => typeof v === 'number' && typeof v !== 'boolean' ? quest.num(k) === v : quest.has(k) === !!v);
}

/** Playtest mode (title menu "O" or `?openworld`): triggers/cutscenes skipped, doors unlocked, all items available. */
export const isOpenWorld = () => quest.has('openWorld');
export function setOpenWorld(on: boolean) { if (on) quest.set('openWorld', true); else quest.clear('openWorld'); }
/** Story triggers/cutscenes run only when this is true. */
export const triggersEnabled = () => !isOpenWorld();
/** Pass a story door lock's state; open world ignores it. */
export const doorsLocked = (lockedByStory: boolean) => lockedByStory && !isOpenWorld();
