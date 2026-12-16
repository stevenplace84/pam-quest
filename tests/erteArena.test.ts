import { describe, it, expect, beforeEach } from 'vitest';
import './phaserStub';
import { quest } from '../src/story/quest';
import { formatTimer, COOKIE_SECONDS, resetBaking, arenaOn, winErteFight } from '../src/story/erteArena';

describe('erte arena', () => {
  beforeEach(() => quest.reset());
  it('formats the timer', () => { expect(formatTimer(150000)).toBe('2:30'); expect(COOKIE_SECONDS).toBe(240); expect(formatTimer(0)).toBe('0:00'); expect(formatTimer(29001)).toBe('0:30'); });
  it('burning resets the baking flags', () => {
    quest.applyString('cookie.eggs,cookie.oven,cookiesInOven,erte.awake,erte.timeLeft=5');
    expect(arenaOn()).toBe(true);
    resetBaking();
    expect(quest.has('cookie.eggs')).toBe(false); expect(quest.has('cookiesInOven')).toBe(false);
    expect(quest.has('erte.awake')).toBe(false); expect(quest.has('cookiesBurnt')).toBe(true); expect(arenaOn()).toBe(false);
  });
  it('winning restores the room', () => { quest.set('erte.awake'); winErteFight(); expect(arenaOn()).toBe(false); });
});
