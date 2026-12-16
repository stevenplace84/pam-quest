import { describe, it, expect, beforeEach } from 'vitest';
import { quest, meets } from '../src/story/quest';
import { runCutscene, cutsceneState, resetCutsceneState, CutsceneHost, Actor } from '../src/story/cutscene';
import { addTrigger, clearTriggers, findTrigger } from '../src/story/triggers';

const host = (over: Partial<CutsceneHost> = {}): CutsceneHost & { log: string[] } => {
  const log: string[] = [];
  return { log, say: async t => { log.push('say:' + t); }, wait: async () => { log.push('wait'); },
    moveTo: async (a, x, y) => { a.x = x; a.y = y; log.push('move'); }, sfx: n => { log.push('sfx:' + n); },
    clearOutdoor: on => { log.push('clear:' + on); }, ...over };
};

beforeEach(() => { quest.reset(); resetCutsceneState(); clearTriggers(); });

describe('quest flags', () => {
  it('get/set/onChange/reset', () => {
    const seen: string[] = []; quest.onChange((n, v) => seen.push(`${n}=${v}`));
    quest.set('hasWhip'); quest.set('keys', 2); quest.add('keys'); quest.set('hasWhip');
    expect(seen).toEqual(['hasWhip=true', 'keys=2', 'keys=3']);
    expect(quest.num('keys')).toBe(3);
    quest.reset(); expect(quest.has('hasWhip')).toBe(false);
  });
  it('parses ?quest= strings', () => {
    quest.applyUrl('?quest=intro.started,houseLocked=1,keys=3,!x');
    expect(quest.has('intro.started') && quest.has('houseLocked') && quest.num('keys') === 3 && !quest.has('x')).toBe(true);
  });
  it('meets', () => { quest.set('a'); expect(meets({ a: true, b: false })).toBe(true); expect(meets({ b: true })).toBe(false); });
});

describe('cutscene runner', () => {
  it('runs steps in order and releases the lock', async () => {
    const h = host(); const a: Actor = { x: 0, y: 0 };
    const c = runCutscene(h, [{ say: ['hi', 'yo'] }, { move: a, to: { tx: 2, ty: 3 } }, { sfx: 'blip' }, { flag: 'seen' }]);
    expect(cutsceneState.locked).toBe(true);
    await c.done;
    expect(h.log).toEqual(['say:hi', 'say:yo', 'move', 'sfx:blip']);
    expect([a.x, a.y]).toEqual([32, 48]); expect(quest.has('seen')).toBe(true);
    expect(cutsceneState.locked).toBe(false);
  });
  it('releases the lock and restores outdoors when a step throws', async () => {
    const h = host({ say: async () => { throw new Error('boom'); } });
    const c = runCutscene(h, [{ clearOutdoor: true }, { say: 'x' }]);
    await expect(c.done).rejects.toThrow('boom');
    expect(cutsceneState.locked).toBe(false); expect(h.log).toContain('clear:false');
  });
  it('releases the lock when aborted mid-dialog (scene left)', async () => {
    const h = host({ say: () => new Promise<void>(() => {}) }); // dialog never closes
    const c = runCutscene(h, [{ clearOutdoor: true }, { say: 'stuck' }, { sfx: 'never' }]);
    await Promise.resolve(); c.abort(); await c.done;
    expect(cutsceneState.locked).toBe(false); expect(h.log).not.toContain('sfx:never'); expect(h.log).toContain('clear:false');
  });
});

describe('triggers', () => {
  it('fire once, gated by flags and tile', () => {
    addTrigger({ id: 'mail', where: 'overworld', steps: [] });
    addTrigger({ id: 'kitchen', where: 'house', rect: { x: 1, y: 1, w: 2, h: 2 }, requires: { 'intro.started': true }, steps: [] });
    expect(findTrigger('overworld')?.id).toBe('mail');
    expect(findTrigger('house', 1, 1)).toBeUndefined();
    quest.set('intro.started');
    expect(findTrigger('house', 2, 2)?.id).toBe('kitchen');
    expect(findTrigger('house', 3, 2)).toBeUndefined();
    quest.set('done.kitchen'); expect(findTrigger('house', 1, 1)).toBeUndefined();
  });
});
