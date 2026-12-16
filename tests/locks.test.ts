import { describe, it, expect, beforeEach } from 'vitest';
import { quest } from '../src/story/quest';
import { houseLocked, doorBlocked } from '../src/story/locks';
import { DOORS } from '../src/map/doors';

describe('door lockout', () => {
  beforeEach(() => quest.reset());
  it('open by default', () => { expect(houseLocked()).toBe(false); });
  it('locks after nutsRecovered until hasKeys', () => {
    quest.set('nutsRecovered');
    expect(houseLocked()).toBe(true);
    quest.set('hasKeys');
    expect(houseLocked()).toBe(false);
  });
  it('houseLocked flag also locks; openWorld bypasses', () => {
    quest.set('houseLocked'); expect(houseLocked()).toBe(true);
    quest.set('openWorld'); expect(houseLocked()).toBe(false);
  });
  it('?quest=nutsRecovered debug param locks house doors only', () => {
    quest.applyUrl('?quest=nutsRecovered');
    for (const d of DOORS) expect(doorBlocked(d.id)).toBe(d.id.startsWith('house-'));
    expect(DOORS.filter(d => doorBlocked(d.id)).length).toBe(4);
    expect(doorBlocked('garage-left')).toBe(false);
  });
});
