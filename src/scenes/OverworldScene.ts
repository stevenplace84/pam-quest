import { consumeTestErte } from '../story/testErte';
import Phaser from 'phaser';
import { playSfx } from '../audio/sfx';
import { Controls } from '../input';
import { Interactables } from '../interact';
import { Watering, addPlant } from '../props/Plant';
import { Player, Facing } from '../Player';
import { quest, isOpenWorld, setOpenWorld } from '../story/quest';
import { TILE, SCREEN_COLS, SCREEN_ROWS, SCREEN_WIDTH, SCREEN_HEIGHT, HUD_WIDTH, PLAY_X, PLAY_Y, FONT } from '../config';
import { rows, legend, tileChars, WIDTH, HEIGHT, START, SCREENS_ACROSS, SCREENS_DOWN, nearestOpenTile, rectHitsWall } from '../map/overworld';
import { makeYardTextures, yardProps } from '../art/yard';
import { PAM_FRAMES, SPOON_UP, makePixelTexture, rotateArt } from '../art/pam';
import { HOUSE_SPAWNS } from '../map/house';
import { EnemyManager } from '../enemies/EnemyManager';
import { Hearts } from '../ui/Hearts';
import { Murray } from '../npc/Murray';
import { Joe, JOE_KEEP_AWAY } from '../npc/Joe';
import { Ashley } from '../npc/Ashley';
import { Enemy } from '../enemies/Enemy';
import { TireSwing } from '../props/TireSwing';
import { Mailbox } from '../props/Mailbox';
import { HotTub } from '../props/HotTub';
import { Mower } from '../props/Mower';
import { setupYardProps } from '../props/YardProps';
import { DialogBox } from '../ui/DialogBox';
import { cutsceneState, resetCutsceneState } from '../story/cutscene';
import { registerOutdoorEntity } from '../story/sceneHost';
import { fireTriggers } from '../story/triggers';
import { setOverworldCtx } from '../story/overworldCtx';
import '../story/squirrelChase';
import { Flamethrower } from '../items/Flamethrower';
import { playYardMusic } from '../audio/music';
import { Celebrate } from '../props/Celebrate';
import { PauseMenu } from '../ui/PauseMenu';
import { DOORS, doorAt, Door } from '../map/doors';
import { doorBlocked, LOCKED_LINE } from '../story/locks';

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
  private enemies!: EnemyManager;
  private hearts!: Hearts;
  private fainting = false;
  private murray!: Murray;
  private joe!: Joe;
  private tire?: TireSwing;
  private interactables = new Interactables();
  private interactWasDown = false;
  private watering!: Watering;
  private celebrate!: Celebrate;
  private hotTub!: HotTub;
  private mower!: Mower;
  private dialog!: DialogBox;
  private outdoorCleared = false; // story cutscene: yard emptied of enemies/Murray/Joe/Ashley
  private pauseMenu!: PauseMenu;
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
    this.interactables.add({
      center: () => this.murray.center,
      onInteract: () => {
        if (this.outdoorCleared) return;
        const pf = this.players[0].feet;
        this.murray.lookAt(pf.x, pf.y);
        this.murray.paused = true;
        playSfx('bark');
        this.dialog.open(this.murray.nextLine(), this.murray.y % (SCREEN_ROWS * TILE) > (SCREEN_ROWS * TILE) / 2);
      },
    });

    const jt = nearestOpenTile(22, 26);
    // about 1 in 4 visits Ashley wanders the yard instead of Joe
    const Who = Math.random() < 0.25 ? Ashley : Joe;
    this.joe = new Who(this, { hitsWall: rectHitsWall, bounds: { x0: 2, y0: 20, x1: 29, y1: 31 }, tx: jt.x, ty: jt.y });
    this.interactables.add({
      center: () => this.joe.center,
      onInteract: () => {
        if (this.outdoorCleared) return;
        const pf = this.players[0].feet;
        this.joe.lookAt(pf.x, pf.y);
        this.joe.paused = true;
        this.dialog.open(this.joe.nextLine(), this.joe.y % (SCREEN_ROWS * TILE) > (SCREEN_ROWS * TILE) / 2);
      },
    });

    if (yardProps.tire) this.tire = new TireSwing(this, yardProps.tire[0], yardProps.tire[1]);
    this.hotTub = new HotTub(this);
    this.interactables.add(this.hotTub);
    const mail = new Mailbox();
    for (const [mx, my] of yardProps.mailboxes) this.interactables.add({
      center: () => ({ x: mx + 8, y: my + 8 }),
      onInteract: () => this.dialog.open(mail.nextLine(), my % (SCREEN_ROWS * TILE) > (SCREEN_ROWS * TILE) / 2),
    });

    this.watering = new Watering(this, pam);
    if (new URLSearchParams(location.search).has('celebrate')) this.time.delayedCall(600, () => { pam.y += 48; pam.draw(); this.celebrate.start('nuts', { text: 'You got the nuts!' }); }); // debug
    for (const [px, py] of yardProps.planters) addPlant(this, this.interactables, this.watering, px + 8, py + 8, false);

    this.enemies = new EnemyManager(this);
    resetCutsceneState(); this.outdoorCleared = false;
    registerOutdoorEntity({
      hide: () => { this.outdoorCleared = true; this.enemies.suppressed = true; this.enemies.clear(); this.murray.setIndoors(true); this.joe.paused = true; this.joe.sprite.setVisible(false); },
      show: () => { this.outdoorCleared = false; this.enemies.suppressed = false; this.murray.setIndoors(false); this.joe.paused = false; this.joe.sprite.setVisible(true); this.enemies.enterScreen(this.screen.x, this.screen.y, this.players[0]); },
    });

    this.makeHud();
    this.dialog = new DialogBox(this);
    this.celebrate = new Celebrate(this, pam, this.dialog);
    this.pauseMenu = new PauseMenu(this);
    this.flamer = new Flamethrower(this, pam);
    this.mower = new Mower(this, pam, this.interactables, t => this.dialog.open(t), () => this.screen);
    setupYardProps(this, { interactables: this.interactables, dialog: this.dialog, feet: () => this.players[0].feet });
    this.screen = this.screenAt(pam.feet.x, pam.feet.y);
    this.cameras.main.setScroll(...this.cameraScrollFor(this.screen.x, this.screen.y));
    this.updateMinimap();
    this.enemies.enterScreen(this.screen.x, this.screen.y, pam);
    quest.applyUrl(location.search); // debug: ?quest=flag,other=2
    setOverworldCtx({ scene: this, pam, murray: this.murray, celebrate: this.celebrate, dialog: this.dialog });
    if (new URLSearchParams(location.search).has('openworld')) setOpenWorld(true);
    fireTriggers(this, this.dialog, 'overworld'); // story: enter triggers

    // Doors (map/doors.ts): dark marker, entering sleeps this scene and starts the interior.
    for (const d of DOORS) this.add.rectangle(d.x * TILE, d.y * TILE, d.w * TILE, d.h * TILE, 0x1c120a, 0.8).setOrigin(0).setDepth(1);
    const room = HOUSE_SPAWNS[new URLSearchParams(location.search).get('room') ?? '']; // debug: ?room=house-kitchen
    const gdoor = DOORS.find(d => d.id === new URLSearchParams(location.search).get('room')); // debug: ?room=<door id>, e.g. garage-left, shed-gray
    if (gdoor) this.time.delayedCall(50, () => this.enterDoor(gdoor));
    const testErte = consumeTestErte(); // TEMP: title-screen B
    if (testErte) this.time.delayedCall(50, () => this.enterDoor({ id: 'house-laundry-south', to: 'house' } as Door, testErte));
    if (room) this.time.delayedCall(50, () => this.enterDoor({ id: 'house-laundry-south', to: 'house' } as Door, room));
    this.events.on(Phaser.Scenes.Events.WAKE, (_s: unknown, data: { doorId: string; hp: number }) => this.exitDoor(data));
  }

  /** Story lockout: bounce Pam back out of a locked house door and say why. */
  private lockedDoor(d: Door) {
    const pam = this.players[0];
    pam.x = d.exit.x * TILE; pam.y = d.exit.y * TILE;
    playSfx('doorLocked');
    this.dialog.open(LOCKED_LINE, pam.y % (SCREEN_ROWS * TILE) > (SCREEN_ROWS * TILE) / 2);
  }

  private enterDoor(d: Door, spawn?: { x: number; y: number }) {
    this.scrolling = true; // freezes update until we wake
    this.murray.setIndoors(true);
    playSfx('door');
    this.enemies.clear();
    this.cameras.main.fadeOut(200, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.sleep();
      this.scene.run('interior', { interior: d.to, doorId: d.id, hp: this.players[0].hp, spawn: spawn ?? d.spawn });
    });
  }

  /** Back from an interior: stand just outside the door Pam used. */
  private exitDoor(data: { doorId: string; hp: number }) {
    const d = DOORS.find(x => x.id === data.doorId)!;
    const pam = this.players[0];
    pam.respawn(d.exit.x, d.exit.y);
    pam.hp = data.hp;
    this.hearts.update(pam.hp);
    this.murray.setIndoors(false);
    this.screen = this.screenAt(pam.feet.x, pam.feet.y);
    this.cameras.main.setScroll(...this.cameraScrollFor(this.screen.x, this.screen.y));
    this.updateMinimap();
    this.enemies.enterScreen(this.screen.x, this.screen.y, pam);
    this.cameras.main.fadeIn(200);
    this.scrolling = false;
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

    if (isOpenWorld()) text(2, SCREEN_HEIGHT - 28, 'OPEN WRLD', '#80e0a0');

    // Minimap near the top of the HUD column, like Zelda 1's top-left map.
    const mx = MINI_X, my = MINI_Y;
    hud(this.add.image(mx, my, 'minimap').setOrigin(0).setAlpha(0.85));
    this.miniFrame = hud(this.add.rectangle(mx, my, SCREEN_COLS, SCREEN_ROWS).setOrigin(0).setStrokeStyle(1, 0xfcfcfc)) as Phaser.GameObjects.Rectangle;
    this.miniDot = hud(this.add.rectangle(mx, my, 2, 2, 0xfc4040).setOrigin(0)) as Phaser.GameObjects.Rectangle;
    this.tweens.add({ targets: this.miniDot, alpha: 0.2, duration: 300, yoyo: true, repeat: -1 });

    text(4, 6, 'PAMELOT');
    text(0, 70, 'BACKYARD', '#bcbcbc');
    text(8, 92, '-LIFE-', '#d82800');
    this.hearts = new Hearts(this, 19, 104, this.players[0].maxHp);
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
    this.pauseMenu.update();
    if (this.pauseMenu.isOpen) return;
    const pam = this.players[0];
    this.status.setText(pam.controls.pad ? 'PAD' : 'KEYS');
    if (this.scrolling || this.fainting) return;

    if (this.celebrate.busy) { const i = pam.controls.read(); const p = (!!i.interact && !this.interactWasDown) || (i.attack && !this.attackWasDown); this.interactWasDown = !!i.interact; this.attackWasDown = i.attack; this.celebrate.update(dt, p); return; }
    if (this.watering.busy) { this.watering.update(dt); this.interactWasDown = !!pam.controls.read().interact; return; }
    // Interact key (E): edge-triggered. Spoon never talks. Dialog closes with interact or attack.
    const input = pam.controls.read();
    const pressed = !!input.interact && !this.interactWasDown;
    const spoonPressed = input.attack && !this.attackWasDown;
    this.interactWasDown = !!input.interact;
    this.attackWasDown = input.attack;
    if (this.dialog.isOpen) {
      if (pressed || spoonPressed) { this.dialog.close(); if (!this.outdoorCleared) { this.murray.paused = false; this.joe.paused = false; } }
      return;
    }
    if (cutsceneState.locked) return; // a cutscene owns Pam (story/cutscene.ts)
    if (pressed && !this.mower.active) {
      const target = this.interactables.find(pam.feet, pam.facing);
      if (target) { target.onInteract(); return; }
    }

    if (this.mower.update(dt, input, pressed)) { /* riding the mower */ }
    else if (!this.hotTub.busy) pam.update(dt, this.flamer.update(dt, input));
    const f = pam.feet;
    fireTriggers(this, this.dialog, 'overworld', Math.floor(f.x / TILE), Math.floor(f.y / TILE)); // story: tile triggers
    this.murray.update(dt, { x: f.x - 5, y: f.y - 4, w: 10, h: 8 }, { x: f.x, y: f.y });
    this.murray.sprite.setDepth(this.murray.y > pam.y ? 10.5 : 9.5); // whoever is lower draws in front
    this.joe.update(dt, { x: f.x - 5, y: f.y - 4, w: 10, h: 8 });
    this.joe.sprite.setDepth(this.joe.y > pam.y ? 10.5 : 9.5);
    Enemy.keepOut = { ...this.joe.center, r: JOE_KEEP_AWAY };
    this.tire?.update(dt, pam.spoonBox);
    this.enemies.update(dt, pam);
    this.hearts.update(pam.hp);
    const door = doorAt(Math.floor(f.x / TILE), Math.floor(f.y / TILE));
    if (door && !this.mower.active) {
      if (doorBlocked(door.id)) { this.lockedDoor(door); }
      else { this.enterDoor(door); return; }
    }
    if (pam.hp <= 0) { this.faint(); return; }
    this.updateMinimap();

    const next = this.screenAt(pam.feet.x, pam.feet.y);
    if (next.x !== this.screen.x || next.y !== this.screen.y) this.flipTo(next, pam.facing);
  }

  /** Zelda 1 screen scroll: freeze play, slide the camera, walk Pam in from the edge. */
  private flipTo(next: { x: number; y: number }, facing: Facing) {
    this.scrolling = true;
    this.screen = next;
    this.enemies.clear();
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
      onComplete: () => {
        this.scrolling = false;
        this.updateMinimap();
        this.enemies.enterScreen(next.x, next.y, this.players[0]);
      },
    });
  }

  /** Out of hearts: fade out, then Pam wakes up by the mailbox with full health. */
  private faint() {
    this.fainting = true;
    this.enemies.clear();
    const cam = this.cameras.main;
    cam.fadeOut(700, 0, 0, 0);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      const pam = this.players[0];
      const start = nearestOpenTile(START.x, START.y);
      pam.respawn(start.x, start.y);
      this.hearts.update(pam.hp);
      this.screen = this.screenAt(pam.feet.x, pam.feet.y);
      cam.setScroll(...this.cameraScrollFor(this.screen.x, this.screen.y));
      this.updateMinimap();
      this.enemies.enterScreen(this.screen.x, this.screen.y, pam);
      cam.fadeIn(500);
      this.fainting = false;
    });
  }
}
