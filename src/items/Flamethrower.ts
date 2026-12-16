import Phaser from 'phaser';
import { playSfx } from '../audio/sfx';
import { InputState } from '../input';
import { Player, Facing } from '../Player';
import { TILE, SCREEN_COLS, SCREEN_ROWS, SCREEN_WIDTH, SCREEN_HEIGHT, FONT } from '../config';
import { makeFlameArt } from '../art/flamethrower';
import { quest } from '../story/quest';

// Hidden bonus weapon: Joe's flamethrower backpack, Pam's B item.
//
// Where it hides: inside Joe's gray tool shed (the regular shed, not the dungeon shed).
// Its door faces the narrow alley between the two sheds. Poke the door with the spoon
// and it swings open and the backpack tumbles out onto the lawn. Nothing hints at it,
// like a Zelda 1 secret.
//
// Using it: hold B to spray a stream of fire about three tiles long. Pam plants her feet
// while she sprays but can turn. It burns fuel (about 4 seconds from full); the meter
// refills on its own once she lets go. Run it dry and it sputters until a third refills.

const SHED_DOOR = [{ x: 7, y: 13 }, { x: 7, y: 14 }]; // tiles of the gray shed's door
const LANDING = { x: 8, y: 16 };                     // where the backpack lands

const FUEL_MAX = 100;
const BURN_PER_S = 26;     // ~3.8 s of fire from full
const REFILL_PER_S = 14;   // ~7 s to refill from empty
const REFILL_DELAY_MS = 700;
const RESTART_AT = 30;     // after running dry, fuel needed before it lights again
const REACH = 44;          // px of the flame stream, for hit tests

// Works with either screen layout: HUD strip on top (256x240) or HUD column on the left (16:9).
const PLAY_W = SCREEN_COLS * TILE, PLAY_H = SCREEN_ROWS * TILE;
const SIDE_HUD = SCREEN_WIDTH > PLAY_W;
const PLAY_X = SIDE_HUD ? SCREEN_WIDTH - PLAY_W : 0;
const PLAY_Y = SIDE_HUD ? Math.floor((SCREEN_HEIGHT - PLAY_H) / 2) : SCREEN_HEIGHT - PLAY_H;
// Under the hearts. The top strip is tight, so there the gauge is shorter and unlabeled.
const HUD_SPOT = SIDE_HUD ? { x: 0, y: 120 } : { x: 204, y: 33 };
const BAR_W = SIDE_HUD ? 31 : 22;

const DIRS: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const NO_INPUT: InputState = { up: false, down: false, left: false, right: false, attack: false, item: false };

interface Puff { img: Phaser.GameObjects.Image; vx: number; vy: number; age: number; life: number; smoke: boolean }
type Box = { x: number; y: number; w: number; h: number };

export class Flamethrower {
  owned = false;
  fuel = FUEL_MAX;
  firing = false;

  private dry = false;
  private restMs = 0;
  private attackWasDown = false;
  private doorOpen = false;
  private puffs: Puff[] = [];
  private emitCarry = 0;

  private item?: Phaser.GameObjects.Image;  // the pickup lying on the lawn
  private itemReady = false;
  private holdMs = 0;                       // item-get pose countdown
  private banner?: Phaser.GameObjects.Container;

  private pack: Phaser.GameObjects.Image;
  private wand: Phaser.GameObjects.Image;
  private glow: Phaser.GameObjects.Image;
  private hud: Phaser.GameObjects.Container;
  private fuelFill: Phaser.GameObjects.Rectangle;

  constructor(private scene: Phaser.Scene, private pam: Player) {
    makeFlameArt(scene);
    this.pack = scene.add.image(0, 0, 'flamer-back').setOrigin(0).setVisible(false);
    this.wand = scene.add.image(0, 0, 'flamer-wand-right').setOrigin(0).setDepth(11).setVisible(false);
    this.glow = scene.add.image(0, 0, 'flame-glow').setDepth(9).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);

    // HUD: a B item box with the backpack and a fuel gauge, under the hearts. Hidden until found.
    const box = scene.add.rectangle(4, 0, 20, 20).setOrigin(0).setStrokeStyle(1, 0x4c8cf0);
    const b = scene.add.text(1, -1, 'B', { fontFamily: FONT, fontSize: '8px', color: '#4c8cf0' });
    const icon = scene.add.image(6, 2, 'flamer-item').setOrigin(0);
    const label = scene.add.text(27, 1, 'FUEL', { fontFamily: FONT, fontSize: '8px', color: '#bcbcbc' }).setVisible(SIDE_HUD);
    const frame = scene.add.rectangle(27, 12, BAR_W + 2, 6, 0x202020).setOrigin(0).setStrokeStyle(1, 0x7c7c7c);
    this.fuelFill = scene.add.rectangle(28, 13, BAR_W, 4, 0xff9a1a).setOrigin(0);
    this.hud = scene.add.container(HUD_SPOT.x, HUD_SPOT.y, [box, b, icon, label, frame, this.fuelFill])
      .setScrollFactor(0).setDepth(100).setVisible(false);

    if (new URLSearchParams(location.search).has('flamer') || quest.has('hasFlamethrower')) this.give(); // test shortcut: ?flamer

    // Draw the backpack after Pam has moved each frame, so it never lags a frame behind her.
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.lateUpdate, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.lateUpdate, this));
  }

  /** Call once per frame before Pam updates; returns the input Pam should act on. */
  update(dtMs: number, input: InputState): InputState {
    const poked = input.attack && !this.attackWasDown;
    this.attackWasDown = input.attack;

    if (this.holdMs > 0) {
      this.pam.pose = null;
      this.holdMs -= dtMs;
      if (this.holdMs <= 0) this.banner?.destroy();
      return NO_INPUT;
    }

    if (!this.owned) {
      if (poked) this.checkSecretDoor();
      this.checkPickup();
      // No B item yet, so B swings the spoon too.
      return { ...input, attack: input.attack || input.item, item: false };
    }

    const wantFire = input.item && !this.dry && this.fuel > 0;
    this.firing = wantFire;
    if (wantFire) {
      this.restMs = 0;
      this.fuel = Math.max(0, this.fuel - (BURN_PER_S * dtMs) / 1000);
      if (this.fuel === 0) { this.dry = true; this.sputter(); }
      // Feet planted, but she can turn the stream.
      const turn: Facing | null = input.left ? 'left' : input.right ? 'right' : input.up ? 'up' : input.down ? 'down' : null;
      if (turn) this.pam.facing = turn;
      // Braced stance; the body rocks back a pixel every ~80 ms like the nozzle is kicking.
      const side = this.pam.facing === 'left' || this.pam.facing === 'right';
      this.pam.pose = `fire-${side ? 'side' : this.pam.facing}-${Math.floor(this.scene.time.now / 80) % 2}`;
      this.fireSfxMs -= dtMs;
      if (this.fireSfxMs <= 0) { this.fireSfxMs = 130; playSfx('fire', { volume: 0.8 }); }
      this.emit(dtMs);
      return NO_INPUT;
    }

    this.pam.pose = null;
    this.restMs += dtMs;
    if (this.restMs > REFILL_DELAY_MS) this.fuel = Math.min(FUEL_MAX, this.fuel + (REFILL_PER_S * dtMs) / 1000);
    if (this.dry && this.fuel >= RESTART_AT) this.dry = false;
    return { ...input, item: false };
  }

  /** The flame stream's hit box in world pixels while firing, for enemies and burnables. */
  get flameBox(): Box | null {
    if (!this.firing) return null;
    const tip = this.tip();
    const [dx, dy] = DIRS[this.pam.facing];
    const half = 6;
    if (dx) return { x: dx > 0 ? tip.x : tip.x - REACH, y: tip.y - half, w: REACH, h: half * 2 };
    return { x: tip.x - half, y: dy > 0 ? tip.y : tip.y - REACH, w: half * 2, h: REACH };
  }

  /** True if the flame stream touches the given box this frame. */
  burns(b: Box) {
    const f = this.flameBox;
    return !!f && f.x < b.x + b.w && b.x < f.x + f.w && f.y < b.y + b.h && b.y < f.y + f.h;
  }

  give() {
    this.owned = true; quest.set('hasFlamethrower', true);
    this.fuel = FUEL_MAX;
    this.hud.setVisible(true);
  }

  /** Take the item away again (Erte fight is over): hides HUD + backpack and clears the flag. */
  retire() {
    this.owned = false; this.firing = false; quest.set('hasFlamethrower', false);
    this.hud.setVisible(false); this.pack.setVisible(false); this.wand.setVisible(false); this.glow.setVisible(false);
    this.pam.pose = null;
  }

  // ---- finding it ----

  private checkSecretDoor() {
    if (this.doorOpen) return;
    const [dx, dy] = DIRS[this.pam.facing];
    const f = this.pam.feet;
    const tx = Math.floor((f.x + dx * 12) / TILE), ty = Math.floor((f.y + dy * 12) / TILE);
    if (!SHED_DOOR.some(d => d.x === tx && d.y === ty)) return;
    this.doorOpen = true;
    const s = this.scene;

    // The door swings open onto a dark doorway.
    const top = Math.min(...SHED_DOOR.map(d => d.y)) * TILE, left = SHED_DOOR[0].x * TILE;
    s.add.rectangle(left + 2, top + 2, TILE - 3, SHED_DOOR.length * TILE - 2, 0x141210).setOrigin(0).setDepth(1);
    s.add.rectangle(left + TILE - 1, top + 1, 3, SHED_DOOR.length * TILE - 1, 0xf2f0e8).setOrigin(0).setDepth(1); // door edge, swung out
    for (let i = 0; i < 4; i++) this.addSmoke(left + TILE, top + 8 + i * 6, 20 + i * 8, -10 - i * 4);
    s.cameras.main.shake(120, 0.004);

    // Out tumbles the backpack, in a little arc onto the lawn.
    const from = { x: left + TILE / 2, y: top + TILE };
    const to = { x: LANDING.x * TILE + TILE / 2, y: LANDING.y * TILE + TILE / 2 };
    const item = s.add.image(from.x, from.y, 'flamer-item').setDepth(8);
    this.item = item;
    s.tweens.addCounter({
      from: 0, to: 1, duration: 650, ease: 'Linear',
      onUpdate: tw => {
        const t = tw.getValue() ?? 0;
        item.setPosition(Math.round(from.x + (to.x - from.x) * t), Math.round(from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 18));
        item.setAngle(Math.round(t * 360 / 90) * 90);
      },
      onComplete: () => {
        item.setAngle(0);
        this.itemReady = true;
        s.tweens.add({ targets: item, y: item.y - 2, duration: 400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      },
    });
  }

  private checkPickup() {
    if (!this.item || !this.itemReady) return;
    const f = this.pam.feet;
    if (Math.abs(f.x - this.item.x) > 10 || Math.abs(f.y - this.item.y) > 10) return;

    // Zelda item-get: Pam faces front and holds it up over her head.
    this.give();
    this.scene.tweens.killTweensOf(this.item);
    this.pam.facing = 'down';
    this.pam.draw();
    this.item.setPosition(Math.round(this.pam.x) + 8, Math.round(this.pam.y) - 7).setDepth(12);
    const item = this.item;
    this.item = undefined;
    this.holdMs = 2600;
    this.showBanner(["YOU FOUND JOE'S", 'FLAMETHROWER BACKPACK!', '', 'HOLD B (X KEY) TO FIRE']);
    this.scene.time.delayedCall(2600, () => item.destroy());
  }

  private showBanner(lines: string[]) {
    const s = this.scene;
    const w = SCREEN_COLS * TILE - 32, h = lines.length * 10 + 12;
    const x = PLAY_X + 16, y = PLAY_Y + SCREEN_ROWS * TILE - h - 10;
    const bg = s.add.rectangle(0, 0, w, h, 0x000000, 0.92).setOrigin(0).setStrokeStyle(1, 0xfcfcfc);
    const text = s.add.text(w / 2, 7, lines.join('\n'), {
      fontFamily: FONT, fontSize: '8px', color: '#fcfcfc', align: 'center', lineSpacing: 2,
    }).setOrigin(0.5, 0);
    this.banner = s.add.container(x, y, [bg, text]).setScrollFactor(0).setDepth(150);
  }

  // ---- fire ----

  /** Nozzle tip in world pixels for Pam's facing. */
  private tip() {
    const px = Math.round(this.pam.x), py = Math.round(this.pam.y);
    switch (this.pam.facing) {
      case 'right': return { x: px + 17, y: py + 9 };
      case 'left': return { x: px - 1, y: py + 9 };
      case 'up': return { x: px + 11, y: py - 1 };
      case 'down': return { x: px + 11, y: py + 17 };
    }
  }

  private emit(dtMs: number) {
    const [dx, dy] = DIRS[this.pam.facing];
    const tip = this.tip();
    this.emitCarry += dtMs / 9; // ~110 puffs a second
    while (this.emitCarry >= 1) {
      this.emitCarry--;
      const speed = 150 + Math.random() * 60;
      const spread = (Math.random() - 0.5) * 85;
      const img = this.take();
      img.setTexture('flame-0').setPosition(tip.x, tip.y).setDepth(12).setAlpha(1).setVisible(true);
      this.puffs.push({
        img, smoke: false, age: Math.random() * 15, life: 230 + Math.random() * 110,
        vx: dx * speed + (dy ? spread : 0), vy: dy * speed + (dx ? spread : 0),
      });
    }
  }

  private fireSfxMs = 0;
  private sputter() {
    const t = this.tip();
    for (let i = 0; i < 5; i++) this.addSmoke(t.x, t.y, (Math.random() - 0.5) * 30, -20 - Math.random() * 20);
  }

  private addSmoke(x: number, y: number, vx: number, vy: number) {
    const img = this.take();
    img.setTexture('smoke').setPosition(x, y).setDepth(12).setAlpha(0.8).setVisible(true);
    this.puffs.push({ img, smoke: true, age: 0, life: 500 + Math.random() * 300, vx, vy });
  }

  private pool: Phaser.GameObjects.Image[] = [];
  private take() { return this.pool.pop() ?? this.scene.add.image(0, 0, 'flame-0'); }

  private lateUpdate(_t: number, delta: number) {
    const dt = Math.min(delta, 50) / 1000;

    // Flame puffs fly out, swell and cool from white-hot to red, then some curl off as smoke.
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.age += dt * 1000;
      const k = p.age / p.life;
      if (k >= 1) {
        if (!p.smoke && Math.random() < 0.25) {
          p.smoke = true; p.age = 0; p.life = 400 + Math.random() * 250;
          p.vx *= 0.15; p.vy = p.vy * 0.15 - 25;
          p.img.setTexture('smoke').setAlpha(0.7).setDepth(11.5);
          continue;
        }
        p.img.setVisible(false);
        this.pool.push(p.img);
        this.puffs.splice(i, 1);
        continue;
      }
      if (p.smoke) {
        p.vy -= 10 * dt;
        p.img.setAlpha(0.7 * (1 - k));
      } else {
        p.vx *= 1 - 2.2 * dt; p.vy *= 1 - 2.2 * dt; // drag
        p.vy -= 60 * dt;                              // heat rises
        p.img.setTexture(k < 0.12 ? 'flame-0' : k < 0.3 ? 'flame-1' : k < 0.55 ? 'flame-2' : k < 0.8 ? 'flame-3' : 'flame-4');
      }
      p.img.x += p.vx * dt; p.img.y += p.vy * dt;
      p.img.setPosition(p.img.x, p.img.y);
    }
    for (const p of this.puffs) p.img.setPosition(Math.round(p.img.x), Math.round(p.img.y));

    this.drawGear();
    this.drawHud();
  }

  private drawGear() {
    const pam = this.pam;
    const px = Math.round(pam.x), py = Math.round(pam.y);
    this.pack.setVisible(this.owned && this.holdMs <= 0);
    if (this.owned) {
      switch (pam.facing) {
        case 'up': this.pack.setTexture('flamer-back').setFlipX(false).setPosition(px + 3, py + 6).setDepth(10.5); break;
        case 'down': this.pack.setTexture('flamer-back').setFlipX(false).setPosition(px + 3, py + 4).setDepth(9.5); break;
        case 'right': this.pack.setTexture('flamer-side').setFlipX(false).setPosition(px + 1, py + 6).setDepth(9.5); break;
        case 'left': this.pack.setTexture('flamer-side').setFlipX(true).setPosition(px + 11, py + 6).setDepth(9.5); break;
      }
    }

    this.wand.setVisible(this.firing);
    this.glow.setVisible(this.firing);
    if (!this.firing) return;
    switch (pam.facing) {
      case 'right': this.wand.setTexture('flamer-wand-right').setFlip(false, false).setPosition(px + 8, py + 8); break;
      case 'left': this.wand.setTexture('flamer-wand-right').setFlip(true, false).setPosition(px - 1, py + 8); break;
      case 'up': this.wand.setTexture('flamer-wand-up').setFlip(false, false).setPosition(px + 9, py - 1).setDepth(9.5); break;
      case 'down': this.wand.setTexture('flamer-wand-up').setFlip(false, true).setPosition(px + 9, py + 8).setDepth(11); break;
    }
    if (pam.facing !== 'up') this.wand.setDepth(11);
    const [dx, dy] = DIRS[pam.facing];
    const t = this.tip();
    this.glow.setPosition(t.x + dx * 18, t.y + dy * 18).setScale(1.2 + Math.random() * 0.25).setAlpha(0.75 + Math.random() * 0.25);
  }

  private drawHud() {
    if (!this.owned) return;
    const k = this.fuel / FUEL_MAX;
    const blink = this.dry && Math.floor(this.scene.time.now / 200) % 2 === 0;
    const color = this.dry ? 0x7c7c7c : k > 0.5 ? 0xff9a1a : k > 0.25 ? 0xf06414 : 0xd8301c;
    this.fuelFill.setSize(Math.max(0, Math.round(BAR_W * k)), 4).setFillStyle(color).setVisible(!blink);
  }
}
