import { interiorSurface } from '../audio/surfaces';
import { playSfx } from '../audio/sfx';
import Phaser from 'phaser';
import { Controls, InputState } from '../input';
import { Player, Facing } from '../Player';
import { Hearts } from '../ui/Hearts';
import { TILE, SCREEN_COLS, SCREEN_ROWS, SCREEN_WIDTH, SCREEN_HEIGHT, HUD_WIDTH, PLAY_X, PLAY_Y, FONT } from '../config';
import { setArea } from '../audio/music';
import { areaForInterior } from '../audio/songs';
import { Joe } from '../npc/Joe';
import { Ashley } from '../npc/Ashley';
import { arenaOn } from '../story/erteArena';
import { ErteStatue } from '../props/ErteStatue';
import { cutsceneState } from '../story/cutscene';
import { fireTriggers } from '../story/triggers';
import { ERTE_SPOT } from '../map/house';
import { DialogBox } from '../ui/DialogBox';
import { Celebrate } from '../props/Celebrate';
import { PauseMenu } from '../ui/PauseMenu';
import { Interactables } from '../interact';
import { quest } from '../story/quest';
import { applianceState } from '../props/Appliance';
import { rectHitsBlock } from '../map/blocks';
import { Watering, addPlant } from '../props/Plant';
import { INTERIORS, INTERIOR_LEGEND, Interior } from '../map/interiors';

const SCREEN_W = SCREEN_COLS * TILE;
const SCREEN_H = SCREEN_ROWS * TILE;

/** Generic interior room (key 'interior'). Started by OverworldScene with {interior, doorId, hp}. */
export class InteriorScene extends Phaser.Scene {
  private def!: Interior;
  private doorId = '';
  private pam!: Player;
  private hearts!: Hearts;
  private screen = { x: 0, y: 0 };
  private scrolling = false;
  private leaving = false;

  constructor() { super('interior'); }

  init(data: { interior: string; doorId: string; hp: number; spawn?: { x: number; y: number } }) {
    this.spawnOverride = data.spawn;
    this.def = INTERIORS[data.interior];
    this.doorId = data.doorId;
    this.hp = data.hp;
    this.scrolling = false; this.leaving = false;
  }
  private hp = 6;
  private joe?: Joe;
  private dialog!: DialogBox;
  private celebrate!: Celebrate;
  private pauseMenu!: PauseMenu;
  private interactables = new Interactables();
  private interactWasDown = false;
  private watering!: Watering;
  private attackWasDown = false;
  /** Story hook (erteFight): lets an item (flamethrower) rewrite Pam's input each frame. */
  inputFilter?: (dt: number, input: InputState) => InputState;
  private spawnOverride?: { x: number; y: number };
  private label!: Phaser.GameObjects.Text;

  private solid = (x: number, y: number, w: number, h: number) => {
    const x0 = Math.floor(x / TILE), x1 = Math.floor((x + w - 1) / TILE);
    const y0 = Math.floor(y / TILE), y1 = Math.floor((y + h - 1) / TILE);
    if (rectHitsBlock(this.def.blocks, x, y, w, h, TILE)) return true;
    for (let ty = y0; ty <= y1; ty++)
      for (let tx = x0; tx <= x1; tx++) {
        const c = this.def.rows[ty]?.[tx];
        if (c === undefined || INTERIOR_LEGEND[c]?.solid !== false) return true;
        if (this.def.plants?.some(p => p.x === tx && p.y === ty)) return true;
      }
    return false;
  };

  create() {
    const d = this.def;
    setArea(areaForInterior(d.id, d.music));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => setArea('outdoors'));
    const g = this.add.graphics();
    d.rows.forEach((row, ty) => [...row].forEach((c, tx) => {
      const col = c === '.' ? (d.colorAt?.(tx, ty) ?? d.floor) : undefined;
      g.fillStyle(Phaser.Display.Color.HexStringToColor(col ?? INTERIOR_LEGEND[c].color).color, 1);
      g.fillRect(tx * TILE, ty * TILE, TILE, TILE);
    }));

    const debugBlocks = new URLSearchParams(location.search).has('blocklabels');
    for (const b of d.blocks ?? []) {
      if (b.painted && !debugBlocks) continue;
      g.fillStyle(Phaser.Display.Color.HexStringToColor(b.color).color, 1).fillRect(b.x * TILE, b.y * TILE, b.w * TILE, b.h * TILE);
      g.lineStyle(1, 0x000000, 0.5).strokeRect(b.x * TILE + 0.5, b.y * TILE + 0.5, b.w * TILE - 1, b.h * TILE - 1);
      if (b.label) this.add.text(b.x * TILE + 1, b.y * TILE + 1, b.label, { fontFamily: FONT, fontSize: '5px', color: '#fff', wordWrap: { width: b.w * TILE - 2 } }).setDepth(2);
    }
    this.pam = new Player(this, new Controls(this), (this.spawnOverride ?? d.spawn).x, (this.spawnOverride ?? d.spawn).y, 'pam', this.solid);
    this.pam.surfaceAt = (tx, ty) => interiorSurface(d, tx, ty);
    this.pam.hp = this.hp;
    this.screen = this.screenAt();
    this.cameras.main.setScroll(this.screen.x * SCREEN_W - PLAY_X, this.screen.y * SCREEN_H - PLAY_Y);

    const hud = <T extends Phaser.GameObjects.GameObject & { setScrollFactor: (n: number) => unknown; setDepth: (n: number) => unknown }>(o: T) => {
      o.setScrollFactor(0); o.setDepth(100); return o;
    };
    hud(this.add.rectangle(0, 0, HUD_WIDTH, SCREEN_HEIGHT, 0x000000).setOrigin(0));
    hud(this.add.rectangle(0, 0, SCREEN_WIDTH, PLAY_Y, 0x000000).setOrigin(0));
    hud(this.add.rectangle(0, PLAY_Y + SCREEN_H, SCREEN_WIDTH, SCREEN_HEIGHT - PLAY_Y - SCREEN_H, 0x000000).setOrigin(0));
    hud(this.add.text(4, 6, 'PAMELOT', { fontFamily: FONT, fontSize: '8px', color: '#fcfcfc' }));
    this.label = hud(this.add.text(4, 70, d.name, { fontFamily: FONT, fontSize: '8px', color: '#bcbcbc', wordWrap: { width: HUD_WIDTH - 8 } }));
    hud(this.add.text(8, 92, '-LIFE-', { fontFamily: FONT, fontSize: '8px', color: '#d82800' }));
    this.hearts = new Hearts(this, 19, 104, this.pam.maxHp);
    this.hearts.update(this.pam.hp);
    this.dialog = new DialogBox(this);
    this.pauseMenu = new PauseMenu(this);
    this.interactables = new Interactables();
    this.spawnJoe();
    if (d.id === 'house') this.interactables.add(new ErteStatue(this, ERTE_SPOT.tx, ERTE_SPOT.ty, t => this.dialog.open(t)));
    this.celebrate = new Celebrate(this, this.pam, this.dialog);
    d.setup?.(this, { interactables: this.interactables, dialog: this.dialog, pam: this.pam, celebrate: this.celebrate, solidAt: this.solid });
    this.watering = new Watering(this, this.pam);
    for (const p of d.plants ?? []) addPlant(this, this.interactables, this.watering, p.x * TILE + 8, p.y * TILE + 8, true);
    this.cameras.main.fadeIn(200);
    fireTriggers(this, this.dialog, d.id); // story: enter triggers
  }

  /** Joe wanders every room (collision incl. exit tiles); starts on a random open tile on Pam's screen, away from her. */
  private spawnJoe() {
    const d = this.def, s = this.screen, pf = this.pam.feet;
    // story: the green workshop shed stays Joe-free until the bee fight is won (keys obtained)
    if (d.id === 'shed-dungeon' && (quest.has('nutsRecovered') || quest.has('houseLocked')) && !quest.has('hasKeys')) { this.joe = undefined; return; }
    if (d.id === 'shed-gray' || (d.id === 'house' && arenaOn())) { this.joe = undefined; return; } // the disco shed has its own dancing Joe
    // about 1 in 4 entries Ashley is here instead of Joe
    const ashley = Math.random() < 0.25;
    // garage and sheds: Joe shows up on about 1 in 5 entries
    if (!ashley && ((d.id === 'garage' || d.id.startsWith('shed')) && Math.random() >= 0.2)) { this.joe = undefined; return; }
    const open: { x: number; y: number }[] = [];
    for (let ty = s.y * SCREEN_ROWS + 1; ty < (s.y + 1) * SCREEN_ROWS - 1; ty++)
      for (let tx = s.x * SCREEN_COLS + 1; tx < (s.x + 1) * SCREEN_COLS - 1; tx++)
        if (d.rows[ty]?.[tx] === '.' && !this.solid(tx * TILE + 1, ty * TILE + 1, TILE - 2, TILE - 2) && Math.hypot(tx * TILE + 8 - pf.x, ty * TILE + 8 - pf.y) > 4 * TILE) open.push({ x: tx, y: ty });
    const t = Phaser.Utils.Array.GetRandom(open) ?? { x: Math.round(pf.x / TILE) + 3, y: Math.round(pf.y / TILE) };
    const hitsWall = (x: number, y: number, w: number, h: number) =>
      this.solid(x, y, w, h) || d.rows[Math.floor((y + h / 2) / TILE)]?.[Math.floor((x + w / 2) / TILE)] === 'E';
    this.joe = new (ashley ? Ashley : Joe)(this, { hitsWall, tx: t.x, ty: t.y });
    this.interactables.add({
      center: () => this.joe!.center,
      onInteract: () => {
        const joe = this.joe!;
        joe.lookAt(this.pam.feet.x, this.pam.feet.y);
        joe.paused = true;
        this.dialog.open(joe.nextLine(), joe.y % (SCREEN_ROWS * TILE) > (SCREEN_ROWS * TILE) / 2);
      },
    });
  }

  private screenAt() {
    const f = this.pam.feet;
    return {
      x: Phaser.Math.Clamp(Math.floor(f.x / SCREEN_W), 0, this.def.screensX - 1),
      y: Phaser.Math.Clamp(Math.floor(f.y / SCREEN_H), 0, this.def.screensY - 1),
    };
  }

  update(_t: number, delta: number) {
    this.pauseMenu.update();
    if (this.pauseMenu.isOpen) return;
    if (this.scrolling || this.leaving) return;
    const dt = Math.min(delta, 50);
    if (this.watering.busy) { this.watering.update(dt); this.interactWasDown = !!this.pam.controls.read().interact; return; }
    const input = this.pam.controls.read();
    const pressed = !!input.interact && !this.interactWasDown;
    const spoonPressed = input.attack && !this.attackWasDown;
    this.interactWasDown = !!input.interact;
    this.attackWasDown = input.attack;
    if (this.celebrate.busy) { this.celebrate.update(dt, pressed || spoonPressed); return; } // item-get moment
    if (this.dialog.isOpen) {
      if (pressed || spoonPressed) { this.dialog.close(); if (this.joe) this.joe.paused = false; }
      return;
    }
    if (cutsceneState.locked) return; // a cutscene owns Pam (story/cutscene.ts)
    if (applianceState.busy) return; // animation running; placed after the dialog block so E/spoon can still close its dialog
    if (pressed) {
      const target = this.interactables.find(this.pam.feet, this.pam.facing);
      if (target) { target.onInteract(); return; }
    }
    this.pam.update(dt, this.inputFilter ? this.inputFilter(dt, this.pam.controls.read()) : undefined);
    const pf = this.pam.feet;
    this.joe?.update(dt, { x: pf.x - 5, y: pf.y - 4, w: 10, h: 8 });
    if (this.joe) this.joe.sprite.setDepth(this.joe.y > this.pam.y ? 10.5 : 9.5);
    this.hearts.update(this.pam.hp);
    const f = this.pam.feet;
    const tx = Math.floor(f.x / TILE), ty = Math.floor(f.y / TILE);
    fireTriggers(this, this.dialog, this.def.id, tx, ty); // story: tile triggers
    const nm = this.def.nameAt?.(tx, ty);
    if (nm && this.label.text !== nm) this.label.setText(nm);
    if (this.def.rows[ty]?.[tx] === 'E') { this.leave(this.def.exitAt?.(tx, ty)); return; }
    const next = this.screenAt();
    if (next.x !== this.screen.x || next.y !== this.screen.y) this.flipTo(next, this.pam.facing);
  }

  private flipTo(next: { x: number; y: number }, facing: Facing) {
    this.scrolling = true;
    this.screen = next;
    const horizontal = facing === 'left' || facing === 'right';
    const duration = horizontal ? 700 : 500;
    let last = 0;
    this.tweens.addCounter({ from: 0, to: 1, duration, onUpdate: tw => {
      const walked = (tw.getValue() ?? 0) * 12;
      this.pam.nudge(facing, walked - last); last = walked;
    } });
    this.tweens.add({ targets: this.cameras.main, scrollX: next.x * SCREEN_W - PLAY_X, scrollY: next.y * SCREEN_H - PLAY_Y,
      duration, onComplete: () => { this.scrolling = false; } });
  }

  private leave(doorId?: string) {
    this.leaving = true;
    playSfx('door');
    const cam = this.cameras.main;
    cam.fadeOut(200, 0, 0, 0);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      const hp = this.pam.hp;
      this.scene.stop();
      this.scene.wake('overworld', { doorId: doorId ?? this.doorId, hp });
    });
  }
}
