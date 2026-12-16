// TEMPORARY TEST SHORTCUT (remove when no longer needed): title screen "B" jumps straight to the
// Erté fight in the north living room with the cookie timer running, skipping the story.
import { quest } from './quest';
import { COOKIE_SECONDS } from './erteArena';

let pending = false;
export const setTestErte = (v: boolean) => { pending = v || new URLSearchParams(location.search).has('testerte'); };

/** Returns the interior spawn (living room, just south of the arena) when the test shortcut is active, else null. */
export function consumeTestErte(): { x: number; y: number } | null {
  if (!pending) return null;
  pending = false;
  for (const f of ['intro.started', 'squirrelStolen', 'nutsRecovered', 'hasKeys', 'cookie.intro', 'cookiesInOven', 'cookieTimer', 'erte.awake', 'erte.intro']) quest.set(f, true);
  for (const id of ['eggs', 'flour', 'bowl', 'mix', 'oven']) quest.set(`cookie.${id}`, true);
  quest.set('erte.timeLeft', COOKIE_SECONDS * 1000);
  return { x: 40, y: 10 };
}
