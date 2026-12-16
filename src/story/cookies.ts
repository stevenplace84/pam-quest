// Chapter 5: cookie baking mini-game in the house kitchen (Interior.setup hook: setupCookies).
// Steps run in order: eggs (fridge) -> flour (pantry) -> bowl (cabinet) -> mix (island) -> tray in the oven (stove).
// Starts when flag 'hasKeys' is set (or openWorld). Ends with flags 'cookiesInOven' + quest num 'cookieTimer' (Date.now() ms).
// No burning/boss here: later tasks read 'cookieTimer'.
import Phaser from 'phaser';
import { quest, isOpenWorld } from './quest';
import { applianceState } from '../props/Appliance';
import { makeItemIcon } from '../art/itemIcons';
import { playSfx } from '../audio/sfx';
import { FONT, HUD_WIDTH } from '../config';

interface Api { interactables: { add(i: any): any }; dialog: any }
interface Step { id: string; label: string; icon: string; sfx: string; line: string }

const STEPS: Step[] = [
  { id: 'eggs', label: 'Eggs fridge', icon: 'egg', sfx: 'eggCrack', line: 'Got the eggs! Not one\ncracked. Now flour,\nfrom the pantry!' },
  { id: 'flour', label: 'Flour pantry', icon: 'flour', sfx: 'flourPoof', line: 'Flour! Pam is already\ndusty. Now a bowl: cabinet\nright of the stove.' },
  { id: 'bowl', label: 'Bowl by stove', icon: 'bowl', sfx: 'blip', line: 'Found the big bowl!\nNow to the island.\nPress A to mix it up!' },
  { id: 'mix', label: 'Mix island', icon: 'dough', sfx: 'whisk', line: 'Perfect dough! Now\nput the tray in the\noven, by the stove.' },
  { id: 'oven', label: 'Tray oven', icon: 'tray', sfx: 'ovenDing', line: "In the oven! Now\nwe wait. Don't let\nthem burn!" },
];

const flag = (id: string) => `cookie.${id}`;
const currentStep = (): number => STEPS.findIndex(s => !quest.has(flag(s.id)));
export const cookiesActive = () => (quest.has('hasKeys') || isOpenWorld()) && !quest.has('cookiesInOven');

/** Pure helpers for tests. */
export function cookieProgress(): { done: number; total: number; next?: Step } {
  const i = currentStep();
  return { done: i < 0 ? STEPS.length : i, total: STEPS.length, next: i < 0 ? undefined : STEPS[i] };
}

export function setupCookies(scene: Phaser.Scene, api: Api, kx: number, ky: number) {
  const pam: any = (scene as any).pam;
  let mixing = false;
  const objs: Phaser.GameObjects.GameObject[] = [];
  const hud = scene.add.text(4, 122, '', { fontFamily: FONT, fontSize: '8px', color: '#f8d878', wordWrap: { width: HUD_WIDTH - 8 } })
    .setScrollFactor(0).setDepth(200).setVisible(false);
  objs.push(hud);
  const refresh = () => {
    const p = cookieProgress();
    hud.setVisible(cookiesActive());
    if (p.next) hud.setText(`BAKE ${p.done}/${p.total}\n${p.next.label}`);
  };
  const off = quest.onChange(refresh);
  scene.events.once('shutdown', () => { off(); applianceState.busy = false; objs.forEach(o => o.destroy()); });
  refresh();

  // One-time intro line the first time Pam is in the kitchen with the keys.
  if (cookiesActive() && !isOpenWorld() && !quest.has('cookie.intro')) {
    quest.set('cookie.intro', true);
    scene.time.delayedCall(500, () => api.dialog.open('Cookie time! Eggs from\nthe fridge, flour from\nthe pantry, bowl from\nthe cabinet by stove.'));
  }

  const finish = (i: number) => {
    const st = STEPS[i];
    quest.set(flag(st.id), true);
    playSfx(st.sfx, { volume: 0.9 });
    // Item icon floats up above Pam.
    const img = scene.add.image(Math.round(pam.x + 8), Math.round(pam.y - 6), makeItemIcon(scene, st.icon)).setDepth(150);
    scene.tweens.add({ targets: img, y: img.y - 14, duration: 650, ease: 'Sine.easeOut', onComplete: () => {
      scene.time.delayedCall(250, () => {
        img.destroy();
        if (i === STEPS.length - 1) { quest.set('cookiesInOven', true); quest.set('cookieTimer', Date.now()); }
        applianceState.busy = false;
        api.dialog.open(st.line);
        refresh();
      });
    } });
  };

  const startMix = (i: number) => {
    mixing = true; applianceState.busy = true;
    const bar = scene.add.graphics().setScrollFactor(0).setDepth(210);
    const txt = scene.add.text(160, 150, 'MASH A!', { fontFamily: FONT, fontSize: '8px', color: '#fff' }).setOrigin(0.5).setScrollFactor(0).setDepth(211);
    objs.push(bar, txt);
    let v = 0, was = false, spin = 0;
    const tick = (_t: number, dt: number) => {
      const s = pam.controls.read();
      const down = !!(s.attack || s.item || s.interact);
      if (down && !was) { v += 9; spin += 1; playSfx('whisk', { pitchVar: 0.15 }); }
      was = down;
      v = Math.max(0, v - 12 * dt / 1000);
      bar.clear().fillStyle(0x000000, 0.7).fillRect(110, 158, 100, 8)
        .fillStyle(v > 70 ? 0xf8d878 : 0xd8a040, 1).fillRect(111, 159, Math.min(98, v * 0.98), 6);
      txt.setText(spin % 2 ? 'MASH A!' : 'MASH A! ');
      if (v >= 100) {
        scene.events.off('update', tick);
        bar.destroy(); txt.destroy(); mixing = false;
        finish(i);
      }
    };
    scene.events.on('update', tick);
    scene.events.once('shutdown', () => scene.events.off('update', tick));
  };

  // Spots: [step id, world-px center, reach]. Added before the appliances' own spots in house.ts so ties go to the story step.
  const T = 16;
  const spots: Array<[string, number, number, number]> = [
    ['eggs', (kx + 13) * T + 16, ky * T + 34, 22],
    ['flour', (kx + 9) * T + 16, (ky + 9) * T - 8, 22],
    ['bowl', (kx + 8) * T + 8, (ky + 9) * T - 6, 24],
    ['mix', (kx + 10) * T, (ky + 2) * T - 6, 30],
    ['oven', (kx + 5) * T + 24, (ky + 9) * T - 8, 26],
  ];
  spots.forEach(([id, x, y, reach]) => {
    const i = STEPS.findIndex(s => s.id === id);
    api.interactables.add({
      center: () => ({ x, y }), reach,
      enabled: () => cookiesActive() && currentStep() === i && !mixing,
      onInteract: () => {
        if (applianceState.busy) return;
        if (id === 'mix') { startMix(i); return; }
        applianceState.busy = true;
        playSfx(id === 'eggs' ? 'fridgeOpen' : id === 'flour' ? 'pantryCreak' : 'blip');
        scene.time.delayedCall(350, () => finish(i));
      },
    });
  });
}
