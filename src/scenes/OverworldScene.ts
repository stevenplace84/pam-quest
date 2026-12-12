import Phaser from 'phaser';
import { Controls } from '../input';
import { Player, Facing } from '../Player';
import { TILE, SCREEN_COLS, SCREEN_ROWS, SCREEN_WIDTH, SCREEN_HEIGHT, HUD_WIDTH, PLAY_X, PLAY_Y, FONT } from '../config';
import { rows, legend, tileChars, WIDTH, HEIGHT, START, SCREENS_ACROSS, SCREENS_DOWN, nearestOpenTile } from '../map/overworld';
import { makeYardTextures } from '../art/yard';
import { PAM_FRAMES, SPOON_UP, makePixelTexture, rotateArt } from '../art/pam';
import { Murray } from '../npc/Murray';
import { DialogBox } from '../ui/DialogBox';
import { Flamethrower } from '../items/Flamethrower';
import { playYardMusic } from '../audio/music';

const SCREEN_W = SCREEN_COLS * TILE; // 256
const SCREEN_H = SCREEN_ROWS * TILE; // 176
const MINI_X = 0, MINI_Y = 20; // minimap is 1px per tile: 64x44 for the 4x4-screen yard
const SCROLL_MS = { horizontal: 700, vertical: 500 };

const HEART = [
  '.RR.RR.',
  'RRRRRRR',
  'RRRRRRR',
  '.RRRRR.',
  '..RRR..',
  '...R...',
];

// The backyard overworld: a 4x4 grid of 16x11-tile screens. Like Zelda 1 the camera
// holds still on one screen and flips to the next when Pam walks off an edge.
export class OverworldScene extends Phaser.Scene {
  private players: Player[] = [];
  private screen = { x: 0, y: 0 };
  private scrolling = false;
  private status!: Phaser.GameObjects.Text;
  private miniDot!: Phaser.GameObjects.Rectangle;
  private miniFrame!: Phaser.GameObjects.Rectangle;
  private murray!: Murray;
  private dialog!: DialogBox;
  private attackWasDown = false;
  private flamer!: Flamethrower; // hidden bonus B item

  constructor() { super('overworld'); }

  create() {
    playYardMusic(this);
    this.makeTextures();

    // The yard is painted as one picture (art/yard.ts); the tile grid only handles collision.
    // Canopies, the gate trellis and string lights sit above Pam; the light glow pulses.
    this.add.image(0, 0, 'yard').setOrigin(0);
    this.add.image(0, 0, 'yard-over').setOrigin(0).setDepth(20);
    const glow = this.add.image(0, 0, 'yard-lights').setOrigin(0).setDepth(21).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.55, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    const start = nearestOpenTile(START.x, START.y);
    const pam = new Player(this, new Controls(this), start.x, start.y);
    this.players.push(pam);
    this.murray = new Murray(this);

    this.makeHud();
    this.dialog = new DialogBox(this);
    this.flamer = new Flamethrower(this, pam);
    this.screen = this.screenAt(pam.feet.x, pam.feet.y);
    this.cameras.main.setScroll(...this.cameraScrollFor(this.screen.x, this.screen.y));
    this.updateMinimap();
  }

  private makeTextures() {
    makeYardTextures(this);
    for (const [name, art] of Object.entries(PAM_FRAMES)) makePixelTexture(this, `pam-${name}`, art);
    makePixelTexture(this, 'spoon-up', SPOON_UP);
    makePixelTexture(this, 'spoon-right', rotateArt(SPOON_UP));
    makePixelTexture(this, 'heart', HEART.map(r => r.replace(/R/g, 'D')));

    // 1 pixel per tile overview of the whole yard, for the HUD map: the painted yard shrunk down.
    const mini = this.textures.createCanvas('minimap', WIDTH, HEIGHT)!;
    const ctx = mini.getContext();
    ctx.imageSmoothingEnabled = true;
    for (const key of ['yard', 'yard-over'])
      ctx.drawImage(this.textures.get(key).getSourceImage() as HTMLCanvasElement, 0, 0, WIDTH * TILE, HEIGHT * TILE, 0, 0, WIDTH, HEIGHT);
    mini.refresh();
  }

  private makeHud() {
    const hud = (o: Phaser.GameObjects.GameObject & { setScrollFactor: (n: number) => unknown; setDepth: (n: number) => unknown }) => {
      o.setScrollFactor(0); o.setDepth(100); return o;
    };
    // Black HUD column on the left, plus the thin bars above and below the play area.
    hud(this.add.rectangle(0, 0, HUD_WIDTH, SCREEN_HEIGHT, 0x000000).setOrigin(0));
    hud(this.add.rectangle(0, 0, SCREEN_WIDTH, PLAY_Y, 0x000000).setOrigin(0));
    hud(this.add.rectangle(0, PLAY_Y + SCREEN_H, SCREEN_WIDTH, SCREEN_HEIGHT - PLAY_Y - SCREEN_H, 0x000000).setOrigin(0));
    const text = (x: number, y: number, s: string, color = '#fcfcfc') =>
      hud(this.add.text(x, y, s, { fontFamily: FONT, fontSize: '8px', color })) as Phaser.GameObjects.Text;

    // Minimap near the top of the HUD column, like Zelda 1's top-left map.
    const mx = MINI_X, my = MINI_Y;
    hud(this.add.image(mx, my, 'minimap').setOrigin(0).setAlpha(0.85));
    this.miniFrame = hud(this.add.rectangle(mx, my, SCREEN_COLS, SCREEN_ROWS).setOrigin(0).setStrokeStyle(1, 0xfcfcfc)) as Phaser.GameObjects.Rectangle;
    this.miniDot = hud(this.add.rectangle(mx, my, 2, 2, 0xfc4040).setOrigin(0)) as Phaser.GameObjects.Rectangle;
    this.tweens.add({ targets: this.miniDot, alpha: 0.2, duration: 300, yoyo: true, repeat: -1 });

    text(4, 6, 'PAMELOT');
    text(0, 70, 'BACKYARD', '#bcbcbc');
    text(8, 92, '-LIFE-', '#d82800');
    for (let i = 0; i < 3; i++) hud(this.add.image(19 + i * 9, 104, 'heart').setOrigin(0));
    this.status = text(4, 166, '', '#7c7c7c');
  }

  private screenAt(px: number, py: number) {
    return {
      x: Phaser.Math.Clamp(Math.floor(px / SCREEN_W), 0, SCREENS_ACROSS - 1),
      y: Phaser.Math.Clamp(Math.floor(py / SCREEN_H), 0, SCREENS_DOWN - 1),
    };
  }

  /** Camera scroll so the given screen fills the play area right of the HUD. */
  private cameraScrollFor(sx: number, sy: number): [number, number] {
    return [sx * SCREEN_W - PLAY_X, sy * SCREEN_H - PLAY_Y];
  }

  private updateMinimap() {
    this.miniFrame.setPosition(MINI_X + this.screen.x * SCREEN_COLS, MINI_Y + this.screen.y * SCREEN_ROWS);
    const p = this.players[0];
    this.miniDot.setPosition(MINI_X + Math.floor(p.feet.x / TILE) - 1, MINI_Y + Math.floor(p.feet.y / TILE) - 1);
  }

  update(_time: number, delta: number) {
    const dt = Math.min(delta, 50);
    const pam = this.players[0];
    this.status.setText(pam.controls.pad ? 'PAD' : 'KEYS');
    if (this.scrolling) return;

    // Talking to Murray: press attack next to him while facing him. Presses are edge-triggered.
    const input = pam.controls.read();
    const pressed = input.attack && !this.attackWasDown;
    this.attackWasDown = input.attack;
    if (this.dialog.isOpen) {
      if (pressed) { this.dialog.close(); this.murray.paused = false; }
      return;
    }
    if (pressed && this.facingMurray()) {
      this.murray.lookAt(pam.feet.x, pam.feet.y);
      this.murray.paused = true;
      this.dialog.open(this.murray.nextLine(), this.murray.y % (SCREEN_ROWS * TILE) > (SCREEN_ROWS * TILE) / 2);
      return;
    }

    pam.update(dt, this.flamer.update(dt, input));
    const f = pam.feet;
    this.murray.update(dt, { x: f.x - 5, y: f.y - 4, w: 10, h: 8 });
    this.murray.sprite.setDepth(this.murray.y > pam.y ? 10.5 : 9.5); // whoever is lower draws in front
    this.updateMinimap();

    const next = this.screenAt(pam.feet.x, pam.feet.y);
    if (next.x !== this.screen.x || next.y !== this.screen.y) this.flipTo(next, pam.facing);
  }

  /** Pam is right next to Murray and turned toward him. */
  private facingMurray() {
    const pam = this.players[0];
    const dx = this.murray.center.x - pam.feet.x, dy = this.murray.center.y - pam.feet.y;
    if (Math.hypot(dx, dy) > 22) return false;
    const [fx, fy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[pam.facing];
    return fx * dx + fy * dy > 0;
  }

  /** Zelda 1 screen scroll: freeze play, slide the camera, walk Pam in from the edge. */
  private flipTo(next: { x: number; y: number }, facing: Facing) {
    this.scrolling = true;
    this.screen = next;
    const [toX, toY] = this.cameraScrollFor(next.x, next.y);
    const cam = this.cameras.main;
    const horizontal = facing === 'left' || facing === 'right';
    const duration = horizontal ? SCROLL_MS.horizontal : SCROLL_MS.vertical;
    let last = 0;
    this.tweens.addCounter({
      from: 0, to: 1, duration,
      onUpdate: tw => {
        const t = tw.getValue() ?? 0;
        // Pam steps 12px into the new screen while it scrolls in, like Link does.
        const walked = t * 12;
        this.players[0].nudge(facing, walked - last);
        last = walked;
      },
    });
    this.tweens.add({
      targets: cam, scrollX: toX, scrollY: toY, duration,
      onComplete: () => { this.scrolling = false; this.updateMinimap(); },
    });
  }
}
