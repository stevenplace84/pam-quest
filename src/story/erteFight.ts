/** The real Erté boss fight, played in the north living room arena (story/erteArena.ts calls startErteFight).
 *  Ported from the PR 5 test room (scenes/BossTestScene.ts), but runs inside InteriorScene with Pam's whip:
 *  Phase 1: Comedy + Tragedy masks (2 hits each) -> gown opens -> hit it (3 hits, then curtain call + flame ring).
 *  Phase 2 (boss HP <= 4): she glides along the back wall and gold dancers hop at Pam.
 *  Final phase (HP <= 2): statue grows into a giant with laser eyes. When Pam is nearly beaten Joe runs in and hands her
 *  the FLAMETHROWER; she burns the statue, it shrinks into the fireplace and puffs into smoke -> winErteFight().
 *  Tuning knobs are the constants below. Debug: ?quest=erte.awake&room=house-living (fight starts when Pam walks in). */
import Phaser from 'phaser';
import { quest } from './quest';
import { runCutscene, cutsceneState, Step } from './cutscene';
import { makeSceneHost } from './sceneHost';
import { applianceState } from '../props/Appliance';
import { makeErteTexture } from '../art/erte';
import { makeJoeTextures } from '../art/joe';
import { makeAriTextures } from '../art/ari';
import { Flamethrower } from '../items/Flamethrower';
import { playSfx } from '../audio/sfx';
import { startErteFightMusic, startErteGiantMusic, endErteFightMusic } from '../audio/music';
import { FONT } from '../config';

const AX = 512; // arena (north living room screen) origin in world px
const FLOOR = { x0: AX + 8, y0: 32, x1: AX + 232, y1: 168 };
const BOSS_W = 48, BOSS_H = 64, CX = AX + 128;
const BOSS_MAX_HP = 8, PHASE2_HP = 4, GIANT_HP = 2;
const MASK_HP = 2, OPEN_MS = 6000, HITS_PER_OPEN = 3;
const GIANT_SCALE = 2.2;          // the room is only 176px tall, so "triple" is 2.2x
const GIANT_MAX_MS = 24000;       // Joe arrives after this long at the latest
const BURN_NEEDED_MS = 2600;      // flamethrower contact needed to finish her
const FIREPLACE = { x: AX + 124, y: 14 };

type Rect = { x: number; y: number; w: number; h: number };
const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
interface Flame { img: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number }
interface Mask { img: Phaser.GameObjects.Image; side: -1 | 1; x: number; y: number; hp: number; state: 'docked' | 'loose' | 'dead'; hurtMs: number; kx: number; ky: number; t: number }
interface Dancer { img: Phaser.GameObjects.Image; x: number; y: number; hp: number; hop: number; hopMs: number; rest: number; fx: number; fy: number; tx: number; ty: number; frame: number; ang: number }

const SPARK = ['..W..', '.W.W.', 'W...W', '.W.W.', '..W..'];
const PUFF = ['.WW.W', 'W..WW', 'W.W..', '.W..W', 'WW.W.'];
function px(scene: Phaser.Scene, key: string, art: string[], col: string) {
  if (scene.textures.exists(key)) return;
  const t = scene.textures.createCanvas(key, art[0].length, art.length)!, c = t.getContext();
  c.fillStyle = col; art.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') c.fillRect(x, y, 1, 1); }));
  t.refresh();
}

const LASER_WARN_MS = 1900, LASER_LOCK_MS = 750;
export const fightState = { active: false };

interface Api { dialog: any; pam?: any; celebrate?: any }

export function startErteFight(scene: Phaser.Scene, api: Api, onWin: () => void) {
  if (fightState.active) return;
  fightState.active = true;
  const purgeNpcs = () => { const j = (scene as any).joe; if (j) { j.paused = true; j.x = j.y = -999; j.sprite.setVisible(false).setPosition(-999, -999); } };
  purgeNpcs(); // no NPCs in the arena
  const sc = scene as any;
  const pam = sc.pam, dialog = api.dialog, celebrate = api.celebrate ?? sc.celebrate;
  for (const k of ['erte-full-0', 'erte-full-1', 'erte-nomasks-0', 'erte-nomasks-1', 'erte-nodancers-0', 'erte-nodancers-1', 'erte-bare-0', 'erte-bare-1',
    'erte-curtain-0', 'erte-curtain-1', 'erte-open-0', 'erte-open-1', 'erte-open-nodancers-0', 'erte-open-nodancers-1', 'mask-comedy', 'mask-tragedy', 'dancer-0', 'dancer-1', 'flame']) makeErteTexture(scene, k);
  px(scene, 'ef-spark', SPARK, '#fcfcfc'); px(scene, 'ef-puff', PUFF, '#fcfcfc');
  makeJoeTextures(scene);
  makeAriTextures(scene);

  // --- state ---
  let bx = CX - BOSS_W / 2, by = 16, s = 1;
  let hp = BOSS_MAX_HP, hurtMs = 0, hitsSinceCurtain = 0, openMs = 0, launchMs = 900, curtainMs = 0, chargeMs = 0, cooldown = 2000, dancerCooldown = 0;
  let glideDir = 1, animMs = 0, giant = false, giantMs = 0, burnMs = 0, handoff: 'no' | 'running' | 'done' = 'no', busy = false, over = false, laserMs = 0;
  let laserLocked = false, laserCool = 2200, laserAim: { x: number; y: number } | null = null, laserPhase: 'idle' | 'warn' | 'fire' = 'idle';
  let flamer: Flamethrower | undefined, joeImg: Phaser.GameObjects.Image | undefined;
  let flames: Flame[] = [], dancers: Dancer[] = [];
  const masks: Mask[] = [];

  const boss = scene.add.image(bx, by, 'erte-full-0').setOrigin(0).setDepth(5);
  for (const side of [-1, 1] as const) {
    masks.push({ img: scene.add.image(0, 0, side < 0 ? 'mask-comedy' : 'mask-tragedy').setOrigin(0).setDepth(15).setVisible(false), side, x: 0, y: 0, hp: MASK_HP, state: 'docked', hurtMs: 0, kx: 0, ky: 0, t: 0 });
  }
  const beams = scene.add.graphics().setDepth(18);
  const hudScroll = <T extends { setScrollFactor(n: number): unknown; setDepth(n: number): unknown }>(o: T) => { o.setScrollFactor(0); o.setDepth(200); return o; };
  const hudBits = [
    hudScroll(scene.add.text(4, 137, 'ERTE', { fontFamily: FONT, fontSize: '8px', color: '#c8a050' })),
    hudScroll(scene.add.rectangle(4, 147, 54, 5, 0x202020).setOrigin(0).setStrokeStyle(1, 0x7c7c7c)),
  ];
  const bar = hudScroll(scene.add.rectangle(5, 148, 52, 3, 0xc8a050).setOrigin(0)) as Phaser.GameObjects.Rectangle;
  hudBits.push(bar);

  // statue collision: a Block the interior's solid() already checks (tile units, fractional ok)
  const def = sc.def;
  const block = { x: 0, y: 0, w: 3, h: 3, color: '#000', solid: true, painted: true };
  (def.blocks ??= []).push(block);
  const syncBlock = () => { block.x = (bx + 2 * s) / 16; block.y = (by + 16 * s) / 16; block.w = (BOSS_W - 4) * s / 16; block.h = (BOSS_H - 16) * s / 16; };
  const body = (): Rect => ({ x: bx, y: by, w: BOSS_W * s, h: BOSS_H * s });
  const weak = (): Rect => ({ x: bx + 18, y: by + 8, w: 12, h: BOSS_H - 8 });
  const panel = (side: -1 | 1) => ({ x: bx + (side < 0 ? 8 : 28), y: by + 29 });
  const head = () => ({ x: bx + (BOSS_W * s) / 2 - 4, y: by + 2 * s });
  syncBlock();

  const fx = (key: string, x: number, y: number, ms = 150) => { const i = scene.add.image(Math.round(x), Math.round(y), key).setOrigin(0).setDepth(30); scene.time.delayedCall(ms, () => i.destroy()); };
  const phase2 = () => hp <= PHASE2_HP;
  const host = () => makeSceneHost(scene, dialog);
  const sleep = (ms: number) => new Promise<void>(r => scene.time.delayedCall(ms, () => r()));
  const tween = (cfg: Phaser.Types.Tweens.TweenBuilderConfig) => new Promise<void>(r => scene.tweens.add({ ...cfg, onComplete: () => r() }));
  const cel = () => new Promise<void>(r => { const ev = scene.time.addEvent({ delay: 60, loop: true, callback: () => { if (!celebrate.busy) { ev.remove(); r(); } } }); });

  // ---- attacks ----
  const shoot = (angle: number, speed = 40) => {
    const h = head();
    flames.push({ img: scene.add.image(h.x, h.y, 'flame').setOrigin(0).setDepth(16), x: h.x, y: h.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed });
  };
  const flameFan = () => {
    const h = head(), aim = Math.atan2(pam.y + 8 - h.y, pam.x + 8 - h.x);
    for (const a of phase2() ? [-0.95, -0.6, -0.28, 0.28, 0.6, 0.95] : [-0.75, -0.28, 0.28, 0.75]) shoot(aim + a);
    playSfx('erteFlame', { volume: 0.6 });
  };
  const flameRing = () => { for (let i = 0; i < 8; i++) shoot((i / 8) * Math.PI * 2 + Math.PI / 8, 36); };
  const launchMasks = () => {
    for (const m of masks) { const p = panel(m.side); Object.assign(m, { state: 'loose', hp: MASK_HP, x: p.x, y: p.y, hurtMs: 0, kx: 0, ky: 0, t: Math.random() * 6 }); m.img.setVisible(true).clearTint(); }
  };
  const curtainCall = () => { playSfx('erteCurtainClose'); openMs = 0; curtainMs = 2200; chargeMs = 0; for (const m of masks) { m.state = 'docked'; m.img.setVisible(false); } };
  const releaseDancers = () => {
    for (const side of [-1, 1] as const) {
      const p = { x: bx + (side < 0 ? 10 : 28), y: by + 42 };
      dancers.push({ img: scene.add.image(p.x, p.y, 'dancer-0').setOrigin(0).setDepth(14), x: p.x, y: p.y, hp: 1, hop: 0, hopMs: 0, rest: 200 + Math.random() * 300, fx: p.x, fy: p.y, tx: p.x, ty: p.y, frame: 0, ang: side < 0 ? Math.PI * 0.75 : Math.PI * 0.25 });
    }
  };
  const hitMask = (m: Mask) => {
    m.hp--; playSfx('thwack', { volume: 0.7 });
    const dx = m.x + 6 - (pam.x + 8), dy = m.y + 5 - (pam.y + 8), d = Math.hypot(dx, dy) || 1;
    m.kx = dx / d * 180; m.ky = dy / d * 180; m.hurtMs = 400; fx('ef-spark', m.x + 3, m.y + 3);
    if (m.hp > 0) return;
    m.state = 'dead'; m.img.setVisible(false); fx('ef-puff', m.x + 3, m.y + 3); playSfx('poof');
    if (masks.every(k => k.state === 'dead')) { openMs = OPEN_MS; hitsSinceCurtain = 0; playSfx('erteCurtain'); setTimeout(() => playSfx('erteVulnerable', { volume: 0.9 }), 450); scene.cameras.main.flash(150, 255, 240, 160); }
  };

  // ---- giant phase: lasers ----
  const eyes = () => [{ x: bx + 19 * s, y: by + 13 * s }, { x: bx + 29 * s, y: by + 13 * s }];
  const laserHits = (e: { x: number; y: number }, t: { x: number; y: number }) => {
    const b = pam.hitBox, dx = t.x - e.x, dy = t.y - e.y, len = Math.hypot(dx, dy) || 1;
    for (let d = 0; d < 400; d += 6) {
      const p = { x: e.x + dx / len * d, y: e.y + dy / len * d };
      if (p.x > b.x - 2 && p.x < b.x + b.w + 2 && p.y > b.y - 2 && p.y < b.y + b.h + 2) return true;
    }
    return false;
  };
  const updateLasers = (dt: number) => {
    beams.clear();
    if (laserPhase === 'idle') { laserCool -= dt; if (laserCool <= 0) { laserPhase = 'warn'; laserMs = LASER_WARN_MS; laserAim = null; laserLocked = false; playSfx('erteLaserCharge', { volume: 0.7 }); } return; }
    laserMs -= dt;
    const es = eyes();
    if (laserPhase === 'warn') {
      const k = 1 - laserMs / LASER_WARN_MS;
      // Telegraph: aim line tracks Pam, then locks (blinking) for LASER_LOCK_MS so she can step out of the line.
      const locked = laserMs <= LASER_LOCK_MS;
      if (locked && !laserLocked) { laserLocked = true; playSfx('erteLaserLock'); }
      if (!locked || !laserAim) laserAim = { x: pam.x + 8, y: pam.y + 8 };
      for (const e of es) {
        beams.fillStyle(0xff3030, 1).fillCircle(e.x, e.y, 1 + k * 3); beams.fillStyle(0xffffff, 1).fillCircle(e.x, e.y, 1 + k);
        const dx = laserAim.x - e.x, dy = laserAim.y - e.y, len = Math.hypot(dx, dy) || 1;
        if (!locked || Math.floor(laserMs / 90) % 2 === 0) beams.lineStyle(1, locked ? 0xff2020 : 0xff9090, locked ? 0.9 : 0.4).lineBetween(e.x, e.y, e.x + dx / len * 400, e.y + dy / len * 400);
      }
      if (laserMs <= 0) { laserPhase = 'fire'; laserMs = 450; playSfx('erteLaserFire', { volume: 0.9 }); scene.cameras.main.shake(120, 0.006); }
    } else if (laserAim) {
      for (const e of es) {
        const dx = laserAim.x - e.x, dy = laserAim.y - e.y, len = Math.hypot(dx, dy) || 1, end = { x: e.x + dx / len * 400, y: e.y + dy / len * 400 };
        beams.lineStyle(5, 0xff2020, 0.8).lineBetween(e.x, e.y, end.x, end.y);
        beams.lineStyle(2, 0xffffff, 1).lineBetween(e.x, e.y, end.x, end.y);
        if (laserHits(e, laserAim)) pam.hurt(1, e.x, e.y);
      }
      if (laserMs <= 0) { laserPhase = 'idle'; laserAim = null; laserCool = handoff === 'done' ? 3600 : 2800; beams.clear(); }
    }
  };

  // ---- phase changes / cutscenes ----
  const run = (steps: Step[]) => runCutscene(host(), steps).done.catch(e => console.error('erte fight cutscene', e));

  const goGiant = () => {
    startErteGiantMusic();
    giant = true; busy = true; giantMs = 0; openMs = 0; curtainMs = 0; chargeMs = 0; laserPhase = 'idle'; laserCool = 2400;
    for (const f of flames) f.img.destroy(); flames = [];
    for (const d of dancers) d.img.destroy(); dancers = [];
    for (const m of masks) { m.state = 'dead'; m.img.setVisible(false); }
    run([
      { say: ['You DARE strike me?!', 'Behold my TRUE FORM!\nThe grandest curtain call!'] },
      { run: async () => {
        playSfx('hiss');
        const g = { v: 1 }; scene.cameras.main.shake(1500, 0.004);
        await tween({ targets: g, v: GIANT_SCALE, duration: 1600, onUpdate: () => { s = g.v; bx = CX - (BOSS_W * s) / 2; by = 16 - (s - 1) * 10; syncBlock(); } });
      } },
      { say: 'Hee hee hee... Now try\nand reach me, little Pam!' },
      { run: () => { busy = false; } },
    ]);
  };

  const startHandoff = () => {
    handoff = 'running'; busy = true; laserPhase = 'idle'; beams.clear();
    if (pam.hp < 3) pam.heal(3 - pam.hp);
    const joeSpot = { x: Phaser.Math.Clamp(pam.x + (pam.x > CX ? -22 : 22), FLOOR.x0, FLOOR.x1 - 16), y: Math.min(pam.y + 10, FLOOR.y1 - 20) };
    joeImg = scene.add.image(joeSpot.x, 184, 'joe-up-0').setOrigin(0).setDepth(10.5);
    run([
      { say: "Oh no... I'm not sure I\ncan handle this!" },
      { run: async () => {
        playSfx('bark', { volume: 0.4 });
        const o = { y: 184 };
        await tween({ targets: o, y: joeSpot.y + 4, duration: 1100, onUpdate: () => { joeImg!.setY(Math.round(o.y)).setTexture(`joe-up-${Math.floor(o.y / 6) % 4}`); } });
        joeImg!.setTexture('joe-idle-0');
      } },
      { say: ["Pam! Hang on, honey!", 'Here, take this!'] },
      { run: async () => {
        flamer = new Flamethrower(scene, pam);
        (flamer as any).hud.setPosition(4, 155);
        flamer.give();
        celebrate.start('flamer-item', { text: 'You got the FLAMETHROWER!\nHold B to burn!' });
        await cel();
        joeImg?.setTexture('joe-down-0');
      } },
      { say: 'Burn that thing, Pam!\nI\'ll hold your hat.' },
      { run: () => { handoff = 'done'; busy = false; laserCool = 2000; sc.inputFilter = (dt: number, i: any) => (flamer ? flamer.update(dt, i) : i); } },
    ]);
  };

  const burnDown = () => {
    busy = true; over = true; laserPhase = 'idle'; beams.clear(); sc.inputFilter = undefined; flamer && ((flamer as any).firing = false);
    const flicker = scene.time.addEvent({ delay: 70, loop: true, callback: () => {
      boss.setTint(Math.random() < 0.5 ? 0xff8030 : 0xffd060);
      fx('flame', bx + Math.random() * BOSS_W * s, by + Math.random() * BOSS_H * s, 220);
    } });
    run([
      { run: () => playSfx('fire') },
      { say: 'NOOO! My gown! My\nCURTAIN CALL! Aaargh!' },
      { run: async () => {
        playSfx('hiss'); scene.cameras.main.shake(1800, 0.005);
        const g = { v: s, x: bx + (BOSS_W * s) / 2, y: by };
        await tween({ targets: g, v: 0.1, x: FIREPLACE.x, y: FIREPLACE.y, duration: 2200, ease: 'Sine.easeIn', onUpdate: () => {
          s = g.v; bx = g.x - (BOSS_W * s) / 2; by = g.y; syncBlock();
          if (Math.random() < 0.6) fx('ef-puff', bx + Math.random() * BOSS_W * s, by + Math.random() * BOSS_H * s, 280);
        } });
        flicker.remove();
        boss.setVisible(false); block.solid = false;
        for (let i = 0; i < 10; i++) fx('ef-puff', FIREPLACE.x - 12 + Math.random() * 24, FIREPLACE.y - 6 + Math.random() * 12, 500);
        playSfx('poof'); playSfx('poof', { pitchVar: 0.3 });
        await sleep(900);
      } },
      { say: ["That's one way to light\nthe fireplace!", 'Now... where are my\ncookies?'] },
      { run: async () => {
        await tween({ targets: joeImg, alpha: 0, duration: 500 });
        cleanup(true);
      } },
    ]);
  };

  const failReset = () => {
    // Pam was beaten before the finale: she shakes it off and the fight restarts.
    busy = true;
    run([
      { say: 'Ow... Not giving up!\nRound two!' },
      { run: () => {
        pam.heal(99); pam.x = CX - 8; pam.y = FLOOR.y1 - 20;
        hp = BOSS_MAX_HP; hitsSinceCurtain = 0; openMs = 0; curtainMs = 0; chargeMs = 0; launchMs = 900; cooldown = 2000; bx = CX - BOSS_W / 2;
        for (const f of flames) f.img.destroy(); flames = [];
        for (const d of dancers) d.img.destroy(); dancers = [];
        for (const m of masks) { m.state = 'docked'; m.img.setVisible(false); }
        busy = false;
      } },
    ]);
  };

  // ---- per frame ----
  const drawBoss = () => {
    if (over && !boss.visible) return;
    syncBlock();
    const frame = Math.floor(animMs / (chargeMs > 0 ? 80 : 250)) % 2;
    const masksHome = masks.every(m => m.state === 'docked'), dancersHome = dancers.length === 0;
    const variant = giant ? 'full' : curtainMs > 0 ? 'curtain' : openMs > 0 ? (dancersHome ? 'open' : 'open-nodancers')
      : masksHome && dancersHome ? 'full' : masksHome ? 'nodancers' : dancersHome ? 'nomasks' : 'bare';
    boss.setTexture(`erte-${variant}-${frame}`).setPosition(Math.round(bx), Math.round(by)).setScale(s);
    if (over) return;
    if (giant) boss.setTint(0xe0b8ff); else if (hurtMs > 0 && Math.floor(hurtMs / 60) % 2 === 0) boss.setTintFill(0xfcfcfc); else boss.clearTint();
  };
  const update = (_t: number, delta: number) => {
    purgeNpcs(); // keep any wandering NPC out of the arena every frame
    { // locked in: nobody leaves the arena screen (dining room, south room, doors) until the fight is over
      const f = pam.feet;
      if (f.x < AX + 4) pam.x += AX + 4 - f.x; else if (f.x > AX + 252) pam.x -= f.x - (AX + 252);
      if (f.y < 4) pam.y += 4 - f.y; else if (f.y > 172) pam.y -= f.y - 172;
    }
    drawBoss();
    if (over && busy && !boss.visible) return;
    const sc2 = scene as any;
    if (cutsceneState.locked || dialog.isOpen || celebrate?.busy || applianceState.busy || sc2.scrolling || sc2.leaving || sc2.pauseMenu?.isOpen) return;
    const dt = Math.min(delta, 50);
    // Pam can't be beaten in the final phase: Joe arrives first.
    if (giant && !over && handoff === 'no' && !busy && (pam.hp <= 2 || giantMs >= GIANT_MAX_MS)) { startHandoff(); return; }
    if (busy) return;
    if (!giant && pam.hp <= 0) { failReset(); return; }
    if (giant && pam.hp <= 0) pam.heal(1);

    animMs += dt; if (hurtMs > 0) hurtMs -= dt;

    if (giant) {
      giantMs += dt;
      updateLasers(dt);
      if (flamer && handoff === 'done' && flamer.burns(body())) {
        burnMs += dt; boss.setTint(0xff8030);
        if (Math.random() < 0.5) fx('flame', bx + Math.random() * BOSS_W * s, by + (0.4 + Math.random() * 0.6) * BOSS_H * s, 200);
        if (burnMs >= BURN_NEEDED_MS) { burnDown(); return; }
      }
      bar.width = 52 * Math.max(0, 1 - burnMs / BURN_NEEDED_MS) * (handoff === 'done' ? 1 : 1);
      if (flamer) bar.width = 52 * Math.max(0, 1 - burnMs / BURN_NEEDED_MS);
      else bar.width = 52 * (hp / BOSS_MAX_HP);
    } else {
      bar.width = 52 * (hp / BOSS_MAX_HP);
      // phase 2: glide along the back wall
      if (phase2() && curtainMs <= 0) {
        const nx = bx + glideDir * 28 * dt / 1000, solid = { x: nx + 2, y: by + 16, w: BOSS_W - 4, h: BOSS_H - 16 };
        if (nx < FLOOR.x0 + 20 || nx + BOSS_W > FLOOR.x1 - 20 || overlap(solid, { x: pam.x + 3, y: pam.y + 8, w: 10, h: 8 })) glideDir *= -1; else bx = nx;
      }
      if (curtainMs > 0) { curtainMs -= dt; if (curtainMs <= 0) { flameRing(); launchMs = 900; } }
      else {
        if (openMs > 0) { openMs -= dt; if (openMs <= 0) curtainCall(); }
        else if (masks.every(m => m.state === "docked")) { launchMs -= dt; if (launchMs <= 0) launchMasks(); }
        if (chargeMs > 0) { chargeMs -= dt; if (chargeMs <= 0) flameFan(); }
        else {
          cooldown -= dt; if (dancerCooldown > 0) dancerCooldown -= dt;
          if (cooldown <= 0) {
            const opts = ['fan']; if (phase2() && dancers.length === 0 && dancerCooldown <= 0) opts.push('dancers', 'dancers');
            const pick = Phaser.Utils.Array.GetRandom(opts);
            if (pick === 'fan') chargeMs = 500; else releaseDancers();
            cooldown = phase2() ? 1300 : 1900;
          }
        }
      }
    }

    // flames
    for (const f of flames) { f.x += f.vx * dt / 1000; f.y += f.vy * dt / 1000; f.img.setPosition(Math.round(f.x), Math.round(f.y)).setFlipX(Math.floor(scene.time.now / 80) % 2 === 0); }
    flames = flames.filter(f => { const gone = f.x < AX - 8 || f.y < -8 || f.x > AX + 256 || f.y > 176; if (gone) f.img.destroy(); return !gone; });
    // masks
    const speed = phase2() ? 28 : 20;
    for (const m of masks) {
      if (m.state !== 'loose') continue;
      m.t += dt / 1000;
      if (m.hurtMs > 0) { m.hurtMs -= dt; m.x += m.kx * dt / 1000; m.y += m.ky * dt / 1000; m.kx *= 0.85; m.ky *= 0.85; m.img.setAlpha(Math.floor(m.hurtMs / 60) % 2 ? 0.4 : 1); }
      else {
        m.img.setAlpha(1);
        const dx = pam.x + 2 + m.side * 12 - m.x, dy = pam.y + 2 - m.y, d = Math.hypot(dx, dy) || 1;
        m.x += (dx / d * speed + Math.cos(m.t * 2.2 + m.side) * 14) * dt / 1000; m.y += (dy / d * speed + Math.sin(m.t * 3.1) * 10) * dt / 1000;
      }
      m.x = Phaser.Math.Clamp(m.x, FLOOR.x0, FLOOR.x1 - 12); m.y = Phaser.Math.Clamp(m.y, FLOOR.y0, FLOOR.y1 - 11);
      m.img.setPosition(Math.round(m.x), Math.round(m.y));
    }
    // dancers
    // dancers: slowly orbit the outer edge of the arena (faces chase Pam; these don't)
    for (const d of dancers) {
      d.ang += 0.45 * dt / 1000; d.frame = Math.floor(animMs / 300) % 2;
      const cx = (FLOOR.x0 + FLOOR.x1) / 2, cy = (FLOOR.y0 + FLOOR.y1) / 2;
      d.x = cx + Math.cos(d.ang) * ((FLOOR.x1 - FLOOR.x0) / 2 - 10) - 7;
      d.y = Math.max(by + BOSS_H + 2, cy + Math.sin(d.ang) * ((FLOOR.y1 - FLOOR.y0) / 2 - 10) - 7);
      d.img.setTexture(`dancer-${d.frame}`).setPosition(Math.round(d.x), Math.round(d.y));
    }

    // Pam's weapon (whip or spoon) hits
    const hit = pam.spoonBox as Rect | null;
    if (hit && !giant) {
      for (const m of masks) if (m.state === 'loose' && m.hurtMs <= 0 && overlap(hit, { x: m.x, y: m.y, w: 12, h: 11 })) hitMask(m);
      for (const d of dancers) if (d.hp > 0 && overlap(hit, { x: d.x, y: d.y, w: 14, h: 14 })) { d.hp = 0; fx('ef-puff', d.x + 4, d.y + 4); playSfx('poof'); }
      const before = dancers.length;
      dancers = dancers.filter(d => { if (d.hp <= 0) d.img.destroy(); return d.hp > 0; });
      if (before > 0 && dancers.length === 0) dancerCooldown = 4000;
      if (overlap(hit, weak()) && openMs > 0) {
        if (hurtMs <= 0) {
          hp--; hurtMs = 600; hitsSinceCurtain++; scene.cameras.main.shake(80, 0.01); playSfx('thwack', { volume: 1 });
          if (hp <= GIANT_HP) { goGiant(); return; }
          if (hitsSinceCurtain >= HITS_PER_OPEN) curtainCall();
        }
      } else if (overlap(hit, body()) && Math.floor(scene.time.now / 120) % 2 === 0) fx('ef-spark', hit.x + hit.w / 2 - 2, hit.y + hit.h / 2 - 2);
    }
    // Pam gets hurt
    const pb = pam.hitBox as Rect;
    for (const f of flames) if (overlap(pb, { x: f.x + 1, y: f.y + 1, w: 6, h: 6 })) { if (pam.hurt(1, f.x + 4, f.y + 4)) f.x = -999; break; }
    if (!giant) {
      for (const m of masks) if (m.state === 'loose' && overlap(pb, { x: m.x + 1, y: m.y + 1, w: 10, h: 9 })) pam.hurt(1, m.x + 6, m.y + 6);
      for (const d of dancers) if (overlap(pb, { x: d.x + 2, y: d.y + 2, w: 10, h: 10 })) pam.hurt(1, d.x + 7, d.y + 7);
    }
  };

  function cleanup(won: boolean) {
    scene.events.off('update', update);
    sc.inputFilter = undefined;
    for (const f of flames) f.img.destroy();
    for (const d of dancers) d.img.destroy();
    for (const m of masks) m.img.destroy();
    boss.destroy(); beams.destroy(); joeImg?.destroy();
    for (const h of hudBits) h.destroy();
    flamer?.retire();
    const i = def.blocks?.indexOf(block); if (i >= 0) def.blocks.splice(i, 1);
    fightState.active = false;
    endErteFightMusic();
    if (won) onWin();
  }

  if (new URLSearchParams(location.search).has('debug')) (window as any).__erteFight = { giant: goGiant, handoff: startHandoff, hp: (n: number) => { hp = n; } };
  scene.events.on('update', update);
  scene.events.once('shutdown', () => { if (fightState.active) { scene.events.off('update', update); sc.inputFilter = undefined; const i = def.blocks?.indexOf(block); if (i >= 0) def.blocks.splice(i, 1); fightState.active = false; } });

  // ---- intro ----
  busy = true;
  pam.heal(99);
  startErteFightMusic();
  // Ari runs in and kisses Pam on the cheek: 3 hearts -> 7 (once; stays through retries)
  let ariImg: Phaser.GameObjects.Image | undefined;
  const tweenTo = (t: object, props: object, duration: number) => new Promise<void>(res => scene.tweens.add({ targets: t, ...props, duration, onComplete: () => res() }));
  const ariKiss: Step[] = quest.has('erte.ariKiss') ? [] : [
    { run: () => { ariImg = scene.add.image(Phaser.Math.Clamp(pam.x + 18, FLOOR.x0, FLOOR.x1 - 16), 184, 'ari-up-0').setOrigin(0).setDepth(10.5); } },
    { say: 'ARI: Grandma, wait!' },
    { run: async () => {
      const a = ariImg!; let f = 0;
      const ev = scene.time.addEvent({ delay: 110, loop: true, callback: () => a.setTexture(`ari-up-${f++ % 4}`) });
      await tweenTo(a, { y: pam.y + 2 }, 900); ev.remove();
      a.setTexture('ari-side-0').setFlipX(true);
    } },
    { say: ['ARI: For luck!', '*smooch*'] },
    { run: async () => {
      playSfx('heart');
      pam.maxHp = 14; sc.hearts?.setMax(14);
      for (let i = 0; i < 4; i++) { pam.heal(2); sc.hearts?.update(pam.hp); await new Promise<void>(r => scene.time.delayedCall(260, () => { playSfx('heart', { volume: 0.7 }); r(); })); }
      pam.heal(99); sc.hearts?.update(pam.hp);
      const h = scene.add.image(pam.x + 8, pam.y - 6, 'heart').setDepth(60);
      await tweenTo(h, { y: h.y - 14, alpha: 0 }, 700); h.destroy();
    } },
    { say: 'ARI: Go get him, Grandma!' },
    { run: async () => {
      const a = ariImg!; let f = 0;
      const ev = scene.time.addEvent({ delay: 110, loop: true, callback: () => a.setTexture(`ari-down-${f++ % 4}`) });
      await tweenTo(a, { y: 190 }, 800); ev.remove(); a.destroy(); ariImg = undefined;
    } },
    { flag: 'erte.ariKiss' },
  ];
  run(quest.has('erte.intro') ? [...ariKiss, { run: () => { busy = false; } }] : [
    ...ariKiss,
    { run: () => playSfx('erteWake', { volume: 0.9 }) },
    { say: ['...Who dares wake the\ngreat ERTE?', 'I am marble. I am gold.\nI am the CURTAIN CALL.', "No one leaves until I've\ntaken my bow!"] },
    { flag: 'erte.intro' },
    { run: () => { busy = false; } },
  ]);
}
