import { interiorSurface } from '../audio/surfaces';
import { playSfx } from '../audio/sfx';
import Phaser from 'phaser';
import { Controls } from '../input';
import { Player, Facing } from '../Player';
import { Hearts } from '../ui/Hearts';
import { TILE, SCREEN_COLS, SCREEN_ROWS, SCREEN_WIDTH, SCREEN_HEIGHT, HUD_WIDTH, PLAY_X, PLAY_Y, FONT } from '../config';
import { setArea } from '../audio/music';
import { areaForInterior } from '../audio/songs';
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
  private spawnOverride?: { x: number; y: number };
  private label!: Phaser.GameObjects.Text;

  private solid = (x: number, y: number, w: number, h: number) => {
    const x0 = Math.floor(x / TILE), x1 = Math.floor((x + w - 1) / TILE);
    const y0 = Math.floor(y / TILE), y1 = Math.floor((y + h - 1) / TILE);
    for (let ty = y0; ty <= y1; ty++)
      for (let tx = x0; tx <= x1; tx++) {
        const c = this.def.rows[ty]?.[tx];
        if (c === undefined || INTERIOR_LEGEND[c]?.solid !== false) return true;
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
    this.cameras.main.fadeIn(200);
  }

  private screenAt() {
    const f = this.pam.feet;
    return {
      x: Phaser.Math.Clamp(Math.floor(f.x / SCREEN_W), 0, this.def.screensX - 1),
      y: Phaser.Math.Clamp(Math.floor(f.y / SCREEN_H), 0, this.def.screensY - 1),
    };
  }

  update(_t: number, delta: number) {
    if (this.scrolling || this.leaving) return;
    this.pam.update(Math.min(delta, 50));
    this.hearts.update(this.pam.hp);
    const f = this.pam.feet;
    const tx = Math.floor(f.x / TILE), ty = Math.floor(f.y / TILE);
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
