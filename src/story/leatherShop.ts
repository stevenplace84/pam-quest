// Story chapter 4: the leather shop (the sage-green workshop shed, interior 'shed-dungeon').
// Whip display (south wall) gives Pam the whip; the key rack (west wall) starts the carpenter bee fight.
// Called from the interior's setup hook (map/interiors.ts). Flags: nutsRecovered (in), hasWhip, hasKeys (out).
import Phaser from 'phaser';
import { quest, isOpenWorld } from './quest';
import { addTrigger } from './triggers';
import { runCutscene, cutsceneState } from './cutscene';
import { makeSceneHost } from './sceneHost';
import { CarpenterBee } from '../enemies/CarpenterBee';
import { makeItemIcon } from '../art/itemIcons';
import { playSfx } from '../audio/sfx';
import { startBeeFightMusic, setArea } from '../audio/music';
import { TILE, FONT } from '../config';

const WHIP_SPOT = { x: 56, y: 164 };
const RACK = { x: 8, y: 64 };       // key rack on the west wall
const KEYS_FLOOR = { x: 30, y: 70 };
const BOUNDS = { x: 20, y: 40, w: 216, h: 112 };

/** The story is on once the nuts are back (or the house is locked); open-world playtests always allow it. */
const storyOn = () => quest.has('nutsRecovered') || quest.has('houseLocked') || isOpenWorld();
const hasWhip = () => quest.has('hasWhip') || isOpenWorld();

addTrigger({
  id: 'leatherShop.enter', where: 'shed-dungeon', requires: { nutsRecovered: true, hasKeys: false },
  steps: [
    { say: ['Joe is not in here. Just his leather shop.', 'A ring of keys hangs on that rack! Joe must have left them.'] },
  ],
});

type Api = { interactables: { add(i: any): any }; dialog: { open(t: string, top?: boolean): void }; pam?: any; celebrate?: any; solidAt?: any };

export function setupLeatherShop(scene: Phaser.Scene, api: Api) {
  const { pam, celebrate, dialog } = api as any;
  if (!pam || !celebrate) return;
  const col = (c: string) => parseInt(c.slice(1), 16);
  const g = scene.add.graphics().setDepth(3);

  // ----- whip on hooks (south wall) -----
  const whipG = scene.add.graphics().setDepth(3);
  whipG.fillStyle(col('#4a3018'), 1).fillRect(WHIP_SPOT.x - 14, 161, 28, 3);
  whipG.fillStyle(col('#8a4b1f'), 1).fillRect(WHIP_SPOT.x - 9, 163, 18, 3).fillRect(WHIP_SPOT.x - 11, 165, 4, 4).fillRect(WHIP_SPOT.x + 7, 165, 4, 4);
  whipG.fillStyle(col('#c98a4a'), 1).fillRect(WHIP_SPOT.x - 9, 163, 18, 1);
  whipG.fillStyle(col('#2b1712'), 1).fillRect(WHIP_SPOT.x + 11, 163, 7, 3);
  whipG.setVisible(!hasWhip());

  // ----- key rack (west wall) -----
  g.fillStyle(col('#3b2512'), 1).fillRect(RACK.x - 6, RACK.y - 12, 14, 26);
  g.fillStyle(col('#6e4a26'), 1).fillRect(RACK.x - 5, RACK.y - 11, 12, 24);
  g.fillStyle(col('#b8b0a0'), 1); for (const dy of [-6, 0, 6]) g.fillRect(RACK.x + 1, RACK.y + dy, 5, 1);
  const keysImg = scene.add.image(RACK.x + 3, RACK.y - 3, makeItemIcon(scene, 'keys')).setDepth(4).setScale(0.9);
  keysImg.setVisible(!quest.has('hasKeys') && storyOn());
  let floorKeys: Phaser.GameObjects.Image | undefined;

  // ----- boss HUD pips (left column) -----
  const hud = scene.add.container(0, 0).setScrollFactor(0).setDepth(100).setVisible(false);
  const label = scene.add.text(6, 128, 'BEE', { fontFamily: FONT, fontSize: '8px', color: '#f0cc3a' });
  const pips = [0, 1, 2].map(i => scene.add.rectangle(8 + i * 14, 142, 10, 6, 0xf0cc3a).setOrigin(0).setStrokeStyle(1, 0x000000));
  hud.add([label, ...pips]);

  let bee: CarpenterBee | undefined;
  let fighting = false;
  let fainting = false;

  const startFight = () => {
    if (fighting) return;
    fighting = true;
    pips.forEach(p => p.setFillStyle(0xf0cc3a));
    hud.setVisible(true);
    startBeeFightMusic();
    bee = new CarpenterBee(scene, pam, {
      bounds: BOUNDS,
      solidAt: api.solidAt ?? (() => false),
      slamTarget: RACK,
      onHp: hp => pips.forEach((p, i) => p.setFillStyle(i < hp ? 0xf0cc3a : 0x402010)),
      onSlam: () => {
        keysImg.setVisible(false);
        floorKeys = scene.add.image(RACK.x + 3, RACK.y - 3, makeItemIcon(scene, 'keys')).setDepth(4).setScale(0.9);
        playSfx('hiss', { volume: 0.3 });
        scene.tweens.add({ targets: floorKeys, x: KEYS_FLOOR.x, y: KEYS_FLOOR.y, duration: 450, ease: 'Bounce.easeOut' });
      },
      onDefeated: () => { bee = undefined; fighting = false; hud.setVisible(false); setArea('shed'); playSfx('poof'); },
    });
  };

  const resetFight = () => {
    fainting = true;
    const cam = scene.cameras.main;
    cam.fadeOut(300, 0, 0, 0);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      bee?.destroy(); bee = undefined; fighting = false; hud.setVisible(false); setArea('shed');
      floorKeys?.destroy(); floorKeys = undefined;
      keysImg.setVisible(!quest.has('hasKeys') && storyOn());
      pam.respawn(8, 8);
      cam.fadeIn(300);
      fainting = false;
    });
  };

  // ----- interactions -----
  api.interactables.add({
    center: () => WHIP_SPOT, reach: 26,
    onInteract: () => {
      if (hasWhip() && !quest.has('hasWhip')) { dialog.open('Pam: My leather whip is already ready. Crack!'); return; }
      if (quest.has('hasWhip')) { dialog.open('The empty hooks. Pam has the whip now.'); return; }
      if (!storyOn()) { dialog.open('A braided leather whip hangs on a hook. Joe makes the strangest things.'); return; }
      quest.set('hasWhip', true); whipG.setVisible(false);
      celebrate.start('whip', { text: 'A leather whip! Very Indiana... okay, Castlevania.' });
    },
  });
  api.interactables.add({
    center: () => RACK, reach: 26,
    onInteract: () => {
      if (quest.has('hasKeys')) { dialog.open('Just empty hooks. Joe really loves hooks.'); return; }
      if (!storyOn()) { dialog.open('A rack of hooks with some keys. Not mine to take... yet.'); return; }
      if (fighting || (cutsceneState.locked)) return;
      if (floorKeys) return;
      if (!hasWhip()) { dialog.open('Pam: Too high to reach. I need something long to grab those with. Maybe that whip?'); return; }
      runCutscene(makeSceneHost(scene, dialog), [
        { say: ['Pam: Got them!', 'BZZZZZZ... Something big crawls out of the wall. A carpenter bee!', 'Pam: Joe said he had a bee problem...'] },
        { run: startFight },
      ]).done.catch(e => console.error('bee intro failed', e));
    },
  });

  // ----- per-frame -----
  const busy = () => !!((scene as any).pauseMenu?.isOpen || dialog.isOpen || cutsceneState.locked || celebrate.busy || (scene as any).scrolling);
  const tick = (_t: number, delta: number) => {
    if (busy()) return;
    const dt = Math.min(delta, 50);
    if (bee && !fainting) {
      bee.update(dt);
      if (pam.hp <= 0) resetFight();
    }
    if (floorKeys && !celebrate.busy && !quest.has('hasKeys')) {
      const f = pam.feet;
      if (Math.hypot(f.x - floorKeys.x, f.y - floorKeys.y) < 14) {
        quest.set('hasKeys', true);
        floorKeys.destroy(); floorKeys = undefined;
        celebrate.start('keys', { text: 'Finally, I can go make my cookies in the kitchen.' });
      }
    }
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, tick);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off(Phaser.Scenes.Events.UPDATE, tick);
    bee?.destroy(); bee = undefined; fighting = false;
  });
  void TILE;
}
