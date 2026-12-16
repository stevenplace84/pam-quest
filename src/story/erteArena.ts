/** Chapter 6 (first half): the kitchen Erté statue wakes when the cookies go in the oven, a burn timer starts,
 *  and the NORTH living room turns into the boss arena. The fight itself lives in story/erteFight.ts (startErteFight).
 *  Flags: erte.awake, erte.fightStarted, erte.defeated (set by winErteFight), cookiesBurnt; quest num 'erte.timeLeft' (ms).
 *  Timer only runs while Pam is in the house scene (it pauses in cutscenes, dialogs and appliance animations). */
import type Phaser from 'phaser';
import type { Block } from '../map/blocks';
import { quest } from './quest';
import { addTrigger } from './triggers';
import { runCutscene, cutsceneState, Step } from './cutscene';
import { makeSceneHost } from './sceneHost';
import { applianceState } from '../props/Appliance';
import { playSfx } from '../audio/sfx';
import { FONT } from '../config';
import { startErteFight as runErteFight, fightState } from './erteFight';
import { setupEnding } from './ending';

export const COOKIE_SECONDS = 240;
export const WARN_SECONDS = 30;
const T = 16;
/** North living room screen origin (house tiles) and the boss spawn spot (pixel centre, north-centre of the room). */
export const LIVING_TOP_ORIGIN = { x: 32, y: 0 };
export const ERTE_BOSS_SPOT = { x: (32 + 8) * T, y: 3 * T + 8 };
const COOKIE_STEPS = ['eggs', 'flour', 'bowl', 'mix', 'oven'];

export const erteAwake = () => quest.has('erte.awake');
/** True while the living room is the boss arena. */
export const arenaOn = () => erteAwake() && !quest.has('erte.defeated');

export function formatTimer(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Burnt cookies: back to the start of the baking sub-game (statue returns to the island, timer cleared). */
export function resetBaking() {
  for (const id of COOKIE_STEPS) quest.clear(`cookie.${id}`);
  for (const f of ['cookiesInOven', 'cookieTimer', 'erte.awake', 'erte.fightStarted', 'erte.timeLeft', 'done.erte.wake']) quest.clear(f);
  quest.set('cookiesBurnt', true);
}

/** Call when the boss fight is won: restores the normal living room (and stops the timer). */
export function winErteFight() { quest.set('erte.defeated', true); }

// --- kitchen statue ---
let kitchenStatue: Phaser.GameObjects.Image | undefined;
export function registerKitchenStatue(s: Phaser.GameObjects.Image) { kitchenStatue = s; s.setVisible(!erteAwake()); }

// --- living room arena view: swap art and un-solid the loose furniture ---
export function bindLivingArena(scene: Phaser.Scene, normal: Phaser.GameObjects.Image, arena: Phaser.GameObjects.Image, furniture: Block[]) {
  const sync = () => {
    const on = arenaOn();
    normal.setVisible(!on); arena.setVisible(on);
    for (const b of furniture) b.solid = !on;
  };
  sync();
  const off = quest.onChange(sync);
  scene.events.once('shutdown', () => { off(); for (const b of furniture) b.solid = true; });
}

// --- the statue wakes (first move after the cookies go in) ---
addTrigger({
  id: 'erte.wake', where: 'house', rect: { x: 0, y: 0, w: 48, h: 44 },
  requires: { cookiesInOven: true, 'erte.awake': false },
  steps: () => {
    const s = kitchenStatue;
    const steps: Step[] = [
      { wait: 400 },
      { sfx: 'hiss' },
      { run: () => new Promise<void>(res => {
        if (!s || !s.scene) { res(); return; }
        s.setTint(0xff5050);
        s.scene.tweens.add({ targets: s, x: s.x + 2, duration: 40, yoyo: true, repeat: 10, onComplete: () => res() });
      }) },
      { say: ['Mwahaha! At last!\nThis house is MINE now.', `Your cookies are in\nthe oven, Pam. They'll\nburn in ${formatTimer(COOKIE_SECONDS * 1000)}.`, 'Face me in the living\nroom... if you dare!'] },
      { flag: 'erte.awake' },
      { flag: 'erte.timeLeft', value: COOKIE_SECONDS * 1000 },
      { say: 'Oh no. Not my cookies!' },
    ];
    return steps;
  },
});

/** House Interior.setup hook: statue visibility, cookie timer HUD, burn failure, arena entry. */
export function setupErteArena(scene: Phaser.Scene, api: { dialog: any; interactables: { add(i: any): any }; pam?: any; celebrate?: any }) {
  const hud = scene.add.text(4, 122, '', { fontFamily: FONT, fontSize: '8px', color: '#f8d878' }).setScrollFactor(0).setDepth(200).setVisible(false);
  const statueSync = () => { kitchenStatue?.setVisible(!erteAwake()); if (!erteAwake()) kitchenStatue?.clearTint(); };
  const refresh = () => {
    statueSync();
    const active = arenaOn();
    hud.setVisible(active);
    if (active) hud.setText(`COOKIES\n${formatTimer(quest.num('erte.timeLeft'))}`);
  };
  const off = quest.onChange(refresh);
  refresh();
  setupEnding(scene, api);
  let burning = false;
  const tick = (_t: number, dt: number) => {
    if (!arenaOn()) return;
    const sc = scene as any;
    const paused = cutsceneState.locked || api.dialog.isOpen || applianceState.busy || sc.scrolling || sc.leaving || burning || !!sc.pauseMenu?.isOpen;
    if (!paused) {
      quest.set('erte.timeLeft', Math.max(0, quest.num('erte.timeLeft') - Math.min(dt, 50)));
      const f = sc.pam?.feet;
      if (f && !fightState.active) {
        const tx = Math.floor(f.x / T), ty = Math.floor(f.y / T);
        if (tx >= 33 && tx <= 46 && ty >= 2 && ty <= 9) { quest.set('erte.fightStarted', true); runErteFight(scene, api, winErteFight); return; }
      }
    }
    const left = quest.num('erte.timeLeft');
    hud.setText(`COOKIES\n${formatTimer(left)}`);
    hud.setColor(left <= WARN_SECONDS * 1000 && Math.floor(left / 250) % 2 === 0 ? '#ff3030' : left <= WARN_SECONDS * 1000 ? '#f8f8f8' : '#f8d878');
    if (left <= 0 && !paused) {
      burning = true;
      playSfx('hiss');
      const h = runCutscene(makeSceneHost(scene, api.dialog), [
        { say: ['My cookies are burning!', 'Smoke everywhere! Time\nto start a fresh batch.'] },
        { run: () => resetBaking() },
      ]);
      h.done.catch(e => console.error('burn failed', e)).finally(() => { burning = false; });
    }
  };
  scene.events.on('update', tick);
  scene.events.once('shutdown', () => { off(); scene.events.off('update', tick); hud.destroy(); kitchenStatue = undefined; });
}
