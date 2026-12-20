import Phaser from 'phaser';
import { SCREEN_WIDTH as W, SCREEN_HEIGHT as H, FONT } from '../config';
import { playTitleMusic } from '../audio/music';
import { setOpenWorld } from '../story/quest';
import { setTestErte } from '../story/testErte';
import { PAM_FRAMES, makePixelTexture } from '../art/pam';

// 5x7 block letters for the big title, drawn 4 game pixels per cell.
const LETTERS: Record<string, string[]> = {
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
};
const CELL = 4;
// Gold bands top to bottom, like the shaded Zelda 1 logo.
const GOLD = ['#fff4c0', '#fce080', '#fcc840', '#fcb020', '#f09010', '#d87010', '#b85808'];
const OUTLINE = '#3c1000';

// Story text that scrolls up after sitting on the title, like Zelda 1's intro.
const STORY = [
  'IT IS CHRISTMAS IN',
  'THE LAND OF PAMELOT.',
  'PAM WANTS TO BAKE COOKIES',
  'FOR THE WHOLE FAMILY.',
  '',
  'BUT A SNEAKY SQUIRREL',
  'HAS STOLEN HER NUTS!',
  'MURRAY THE DOG HELPS',
  'WITH THE CHASE.',
  '',
  'THEN JOE LOCKED THE HOUSE.',
  'THE KEYS ARE IN THE',
  'GREEN LEATHER SHOP,',
  'GUARDED BY A VERY RUDE',
  'CARPENTER BEE.',
  '',
  'IN THE YARD LURK',
  'RACCOONS AND SNAKES.',
  'IN THE HOUSE, THE ERTE',
  'STATUE IS WAKING UP.',
  '',
  'THE COOKIES ARE BAKING.',
  'THE CLOCK IS TICKING.',
  'DO NOT LET THEM BURN!',
  '',
  'JOE HAS SOMETHING HOT',
  'FOR EMERGENCIES.',
  'GOOD LUCK, PAM!',
];
const IDLE_BEFORE_STORY_MS = 6000;

// Title screen: big pixel "PAMELOT" over the front of Pam's house, "PRESS START"
// blinking below. Enter/Space or any controller button starts the game.
export class TitleScene extends Phaser.Scene {
  private started = false;
  private story?: Phaser.GameObjects.Container;
  private idleTimer?: Phaser.Time.TimerEvent;
  private titleLayer!: Phaser.GameObjects.Container;
  private kickSwing: () => void = () => {};

  constructor() { super('title'); }

  create() {
    this.started = false;
    this.story = undefined;
    this.drawHouseFront();
    playTitleMusic(this);

    this.titleLayer = this.add.container(0, 0);
    this.makeTitleTexture();
    const title = this.add.image(W / 2, 26, 'title-logo');
    this.makeSpoonTexture();
    const spoon = this.add.image(W / 2, 51, 'title-spoon');
    const sub = this.add.text(W / 2, 59, "A GRANDMA'S QUEST", {
      fontFamily: FONT, fontSize: '8px', color: '#fcfcfc', stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5, 0);

    // Logo drops in from above, NES style.
    title.y = -40; spoon.setAlpha(0); sub.setAlpha(0);
    this.tweens.add({ targets: title, y: 26, duration: 900, ease: 'Bounce.easeOut' });
    this.tweens.add({ targets: [spoon, sub], alpha: 1, delay: 900, duration: 400 });

    const press = this.add.text(W / 2, 156, 'ENTER: START  O: OPEN WORLD  B: TEST ERTE', {
      fontFamily: FONT, fontSize: '8px', color: '#fcfcfc', stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5, 0).setShadow(1, 1, '#000000', 0, false, true);
    this.time.addEvent({ delay: 500, loop: true, callback: () => press.setVisible(!press.visible) });

    const foot = this.add.text(W / 2, 168, '©2026 FOR PAM', {
      fontFamily: FONT, fontSize: '8px', color: '#fce4a0', stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5, 0);
    this.titleLayer.add([title, spoon, sub, press, foot]);

    // Start inputs. Browsers only reveal a controller after a button press,
    // so any pad button both connects it and starts the game.
    const kb = this.input.keyboard!;
    kb.on('keydown-ENTER', () => this.start());
    kb.on('keydown-O', () => this.start(true));
    kb.on('keydown-B', () => this.start(false, true)); // TEMP test: Erté fight
    kb.on('keydown-SPACE', () => this.start());
    kb.on('keydown', (e: KeyboardEvent) => { if (e.key !== 'Enter' && e.key !== ' ' && e.key.toLowerCase() !== 'o' && e.key.toLowerCase() !== 'b') this.poke(); });
    kb.on('keydown-J', () => this.kickSwing());
    kb.on('keydown-X', () => this.kickSwing());
    kb.on('keydown-K', () => this.kickSwing());
    // Clicking only unlocks audio (music.ts listens for pointerdown) and may push the tire swing.
    // The game starts on Enter/Space/pad button, never on a click.
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (Math.abs(p.x - 68) < 14 && p.y > 55 && p.y < 150) this.kickSwing();
      this.poke();
    });
    this.input.gamepad?.on('down', (_p: unknown, b: Phaser.Input.Gamepad.Button) => this.start(b.index === 3)); // pad Y = open world

    this.resetIdle();
  }

  private poke() {
    if (this.story) this.hideStory();
    this.resetIdle();
  }

  private resetIdle() {
    this.idleTimer?.remove();
    this.idleTimer = this.time.delayedCall(IDLE_BEFORE_STORY_MS, () => this.showStory());
  }

  private start(openWorld = false, testErte = false) {
    if (this.started) return;
    if (this.story) { this.hideStory(); this.resetIdle(); return; } // first press skips the story
    this.started = true;
    setTestErte(testErte);
    setOpenWorld(openWorld || new URLSearchParams(location.search).has('openworld'));
    this.idleTimer?.remove();
    if (!this.sound.locked) this.beep();
    this.cameras.main.flash(120, 252, 252, 252);
    this.time.delayedCall(150, () => {
      this.cameras.main.fadeOut(600, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('overworld'));
    });
  }

  // Small square-wave chime (Web Audio), no audio files needed.
  private beep() {
    const ctx = (this.sound as Phaser.Sound.WebAudioSoundManager).context;
    if (!ctx) return;
    [784, 1047, 1319].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square'; o.frequency.value = f;
      const t = ctx.currentTime + i * 0.08;
      g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.13);
    });
  }

  private showStory() {
    this.tweens.add({ targets: this.titleLayer, alpha: 0, duration: 400 });
    const bg = this.add.rectangle(0, 0, W, H, 0x000000, 0.8).setOrigin(0);
    const lines = this.add.text(W / 2, H + 8, STORY.join('\n'), {
      fontFamily: FONT, fontSize: '8px', color: '#fcfcfc', align: 'center', lineSpacing: 6,
    }).setOrigin(0.5, 0);
    this.story = this.add.container(0, 0, [bg, lines]);
    this.tweens.add({
      targets: lines, y: -lines.height - 8, duration: STORY.length * 1450,
      onComplete: () => { this.hideStory(); this.resetIdle(); },
    });
  }

  private hideStory() {
    this.story?.destroy(); this.story = undefined;
    this.tweens.killTweensOf(this.titleLayer);
    this.titleLayer.setAlpha(1);
  }

  // Front of Pam's house, drawn from the street-view photo: a sage ranch house with a
  // covered porch on the left, a maroon front gable with a round window, a brick
  // chimney, tall pines and oaks all around, and the tire swing on the left.
  private drawHouseFront() {
    const g = this.add.graphics();
    const rng = new Phaser.Math.RandomDataGenerator(['pamelot']);
    const C = {
      sky: 0xc4d8e4, farTree: 0x4c6a44, farTree2: 0x5e7c4c,
      roof: 0x5e5b50, roofDark: 0x45433a, roofLine: 0x6e6a5e,
      siding: 0xb0aa70, sidingDark: 0x8a8550, trim: 0xe8e2c8,
      gable: 0x6a2c1e, gableDark: 0x52200f, brick: 0x7a3e2c, brickDark: 0x5c2c1e,
      glass: 0x2a3038, glassHi: 0x5a6878, shutter: 0x1c1c1c,
      hedge: 0x3e5a4c, hedgeHi: 0x58786a,
      grass: 0x6f7b44, grassSun: 0x8f9c58, grassDark: 0x55602f,
      trunk: 0x4a4238, trunkHi: 0x635a4c,
      leaf1: 0x2c4228, leaf2: 0x3c5a32, leaf3: 0x547a40,
    };
    const GROUND = 140;

    // Sky and the woods behind the house
    g.fillStyle(C.sky); g.fillRect(0, 0, W, GROUND);
    for (let x = -8; x < W + 8; x += 10) {
      g.fillStyle(rng.pick([C.farTree, C.farTree2])); g.fillCircle(x, rng.between(62, 80), rng.between(10, 16));
    }
    g.fillStyle(C.farTree); g.fillRect(0, 76, W, GROUND - 76);

    // Their yellow garage on the right, with its big two-car door
    g.fillStyle(0x5e5b50); g.fillTriangle(262, 108, 330, 108, 296, 92);
    g.fillStyle(0xe8e2c8); g.fillRect(262, 107, 68, 2);
    g.fillStyle(0xd8c884); g.fillRect(266, 109, 64, 31);
    g.fillStyle(0xbcac68); for (let y = 112; y < 140; y += 3) g.fillRect(266, y, 64, 1);
    g.fillStyle(0xe8e2c8); g.fillRect(270, 114, 48, 26); // door trim
    g.fillStyle(0xdcd8cc); g.fillRect(272, 116, 44, 24); // door
    g.fillStyle(0xb4b0a4);
    for (let y = 121; y < 140; y += 6) g.fillRect(272, y, 44, 1); // sections
    for (let x = 283; x < 316; x += 11) g.fillRect(x, 116, 1, 24); // panels
    g.fillStyle(0x8a8478); g.fillRect(272, 116, 44, 1);

    // Lawn with sunny dapples (the photo is in shade; these are the sunlit greens)
    g.fillStyle(C.grass); g.fillRect(0, GROUND, W, H - GROUND);
    g.fillStyle(0xb4aea0); g.fillPoints([{ x: 270, y: GROUND }, { x: 318, y: GROUND }, { x: 330, y: H }, { x: 240, y: H }], true); // driveway
    for (let i = 0; i < 26; i++) {
      g.fillStyle(rng.pick([C.grassSun, C.grassDark]));
      g.fillEllipse(rng.between(0, 236), rng.between(GROUND + 4, H), rng.between(8, 22), rng.between(3, 6));
    }

    // House body
    const L = 70, GL = 182, GR = 252; // left end, gable left/right edges
    g.fillStyle(C.sidingDark); g.fillRect(L, 114, GL - L, GROUND - 114); // porch wall, in shadow
    g.fillStyle(C.siding); g.fillRect(GL, 114, GR - GL, GROUND - 114);
    g.fillStyle(C.sidingDark); for (let y = 117; y < GROUND; y += 3) g.fillRect(GL, y, GR - GL, 1); // lap siding

    // Chimney (behind the gable's right side)
    g.fillStyle(C.brick); g.fillRect(244, 82, 9, 32);
    g.fillStyle(C.brickDark); for (let y = 85; y < 114; y += 4) g.fillRect(244, y, 9, 1);
    g.fillRect(243, 81, 11, 2);

    // Main roof over the porch (low hip)
    g.fillStyle(C.roof); g.fillPoints([{ x: L - 6, y: 112 }, { x: L + 14, y: 96 }, { x: GL + 4, y: 96 }, { x: GL + 4, y: 112 }], true);
    g.fillStyle(C.roofLine); for (let y = 99; y < 112; y += 4) g.fillRect(L + 12 - (y - 96), y, GL - L - 6 + (y - 96), 1);
    g.fillStyle(C.trim); g.fillRect(L - 6, 112, GL - L + 10, 2); // porch fascia

    // Front gable: maroon board siding, cream trim, round window
    const peakX = (GL + GR) / 2, peakY = 86;
    g.fillStyle(C.roofDark); g.fillTriangle(GL - 5, 116, GR + 5, 116, peakX, peakY - 4);
    g.fillStyle(C.trim); g.fillTriangle(GL - 2, 115, GR + 2, 115, peakX, peakY - 1);
    g.fillStyle(C.gable); g.fillTriangle(GL + 1, 114, GR - 1, 114, peakX, peakY + 2);
    g.fillStyle(C.gableDark); for (let x = GL + 6; x < GR - 4; x += 4) g.fillRect(x, 100, 1, 14);
    g.fillStyle(C.trim); g.fillRect(GL - 2, 114, GR - GL + 4, 2);
    g.fillCircle(peakX, 100, 5);
    g.fillStyle(C.glass); g.fillCircle(peakX, 100, 3);
    g.fillStyle(C.trim); g.fillRect(peakX, 97, 1, 7); g.fillRect(peakX - 3, 100, 7, 1);

    // Windows with black shutters on the gable wall
    for (const wx of [192, 228]) {
      g.fillStyle(C.shutter); g.fillRect(wx - 4, 120, 3, 14); g.fillRect(wx + 13, 120, 3, 14);
      g.fillStyle(C.trim); g.fillRect(wx - 1, 119, 14, 16);
      g.fillStyle(C.glass); g.fillRect(wx, 120, 12, 14);
      g.fillStyle(C.glassHi); g.fillRect(wx + 1, 121, 4, 3);
      g.fillStyle(C.trim); g.fillRect(wx + 6, 120, 1, 14); g.fillRect(wx, 126, 12, 1);
    }

    // Porch: windows, screen door, posts and railing
    g.fillStyle(C.glass); g.fillRect(80, 120, 14, 12); g.fillRect(108, 120, 14, 12);
    g.fillStyle(C.trim); g.fillRect(150, 118, 14, 22); // door frame
    g.fillStyle(0x3a3c38); g.fillRect(152, 120, 10, 20);
    g.fillStyle(C.trim); g.fillRect(152, 128, 10, 1);
    g.fillStyle(C.trim);
    for (const px of [L, 104, 140, 168, GL - 2]) g.fillRect(px, 114, 3, GROUND - 114);
    g.fillRect(L, 130, 80, 2); g.fillRect(166, 130, GL - 166, 2); // rails
    for (let x = L + 3; x < 150; x += 3) g.fillRect(x, 132, 1, 8);
    for (let x = 169; x < GL - 2; x += 3) g.fillRect(x, 132, 1, 8);
    // Flag by the door
    g.fillStyle(0x8a8a8a); g.fillRect(168, 104, 1, 12);
    g.fillStyle(0xb02020); g.fillRect(169, 104, 6, 8);
    g.fillStyle(0xe8e8e8); g.fillRect(169, 106, 6, 1); g.fillRect(169, 109, 6, 1);
    g.fillStyle(0x2a3a7a); g.fillRect(169, 104, 3, 3);

    // Hedge of shrubs along the front
    for (let x = L - 8; x < GR + 10; x += 7) {
      g.fillStyle(C.hedge); g.fillCircle(x, GROUND + 1, rng.between(4, 6));
      g.fillStyle(C.hedgeHi); g.fillRect(x - 2, GROUND - 3, 2, 1);
    }

    // Tall trunks in front, like the photo: big oak on the left (tire swing), pines by
    // the porch and right of the house
    const trunk = (x: number, w: number, bottom: number) => {
      g.fillStyle(C.trunk); g.fillRect(x, 0, w, bottom);
      g.fillStyle(C.trunkHi); g.fillRect(x + 1, 0, 1, bottom);
      g.fillStyle(C.grassDark); g.fillEllipse(x + w / 2, bottom, w + 8, 4);
    };
    trunk(24, 9, 152);
    trunk(116, 6, 148);
    trunk(258, 7, 150);
    trunk(6, 4, 144);

    // Leaf canopy across the top, with sky showing through
    for (let i = 0; i < 70; i++) {
      const x = rng.between(-10, W + 10), y = rng.between(-6, 44 + (i % 3) * 8);
      g.fillStyle(rng.pick([C.leaf1, C.leaf1, C.leaf2, C.leaf3]));
      g.fillCircle(x, y, rng.between(7, 15));
    }
    // Hanging leaf clumps around the swing branch
    g.fillStyle(C.leaf2); g.fillCircle(46, 56, 9); g.fillCircle(76, 54, 7);
    g.fillStyle(C.leaf3); g.fillCircle(56, 54, 6);

    // The swing branch off the left oak, in front of the leaves
    g.fillStyle(C.trunk); g.fillRect(32, 64, 34, 4); g.fillRect(64, 62, 8, 3);
    g.fillStyle(C.trunkHi); g.fillRect(32, 64, 34, 1);

    // Mailbox by the street
    g.fillStyle(0xeeeeee); g.fillRect(311, 146, 3, 28); g.fillRect(307, 150, 11, 2);
    g.fillStyle(0x1c1c1c); g.fillRect(304, 140, 16, 7); g.fillRect(305, 139, 14, 1);

    // Tire swing: rope from the branch, tire at the end; sways gently from the branch.
    this.makeSwingTexture();
    const swing = this.add.image(68, 65, 'title-swing').setOrigin(0.5, 0);
    const shadow = this.add.ellipse(68, 144, 16, 3, 0x3c4424, 0.7);
    // Gentle idle sway; a hit swings it wide, then it settles back into the sway.
    const sway = (from: number) => {
      swing.setAngle(from);
      this.tweens.add({ targets: swing, angle: { from, to: -from }, duration: 1500, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
    };
    const shadowX = () => 68 + 20 * Math.sin(Phaser.Math.DegToRad(swing.angle));
    sway(-7);
    this.events.on('update', () => { shadow.x = shadowX(); });
    this.kickSwing = () => {
      this.tweens.killTweensOf(swing);
      const a0 = swing.angle >= 0 ? -1 : 1; // push away from where it is heading
      this.tweens.addCounter({
        from: 0, to: 1, duration: 3200,
        onUpdate: t => { const v = t.getValue() ?? 0; swing.setAngle(a0 * 32 * Math.cos(v * Math.PI * 5) * (1 - v) ** 1.5); },
        onComplete: () => sway(Math.abs(swing.angle) < 1 ? -7 : Math.sign(swing.angle || 1) * 7),
      });
    };

    // Pam on the lawn with a present
    makePixelTexture(this, 'title-pam', PAM_FRAMES['down-0']);
    this.add.image(230, 146, 'title-pam');
    g.fillStyle(0xd82800); g.fillRect(239, 148, 8, 7);
    g.fillStyle(0xfcd860); g.fillRect(242, 148, 2, 7); g.fillRect(239, 150, 8, 1);
    g.fillRect(240, 146, 2, 2); g.fillRect(244, 146, 2, 2);
  }

  private makeSwingTexture() {
    if (this.textures.exists('title-swing')) return;
    const rope = 60, w = 18, h = rope + 16;
    const tex = this.textures.createCanvas('title-swing', w, h)!;
    const ctx = tex.getContext();
    ctx.fillStyle = '#c8b48a'; ctx.fillRect(8, 0, 2, rope + 2); // rope
    ctx.fillStyle = '#9a8660'; ctx.fillRect(9, 0, 1, rope + 2);
    // Tire hanging upright: a dark ring with a hole
    const cx = 9, cy = rope + 8, rx = 8, ry = 8;
    for (let y = -ry; y < ry; y++) for (let x = -rx; x < rx; x++) {
      const d = ((x + 0.5) / rx) ** 2 + ((y + 0.5) / ry) ** 2;
      if (d > 1 || d < 0.3) continue;
      ctx.fillStyle = d > 0.85 ? '#0e0e0e' : (x < -2 && y < 0) ? '#3a3a3a' : '#1e1e1e';
      ctx.fillRect(cx + x, cy + y, 1, 1);
    }
    tex.refresh();
  }

  private makeTitleTexture() {
    if (this.textures.exists('title-logo')) return;
    const word = 'PAMELOT';
    const pad = 4, gap = 1; // gap in cells
    const lw = 5 * CELL, lh = 7 * CELL;
    const w = word.length * lw + (word.length - 1) * gap * CELL + pad * 2;
    const h = lh + pad * 2;
    const tex = this.textures.createCanvas('title-logo', w, h)!;
    const ctx = tex.getContext();
    const each = (fn: (x: number, y: number, row: number) => void) => {
      [...word].forEach((ch, i) => LETTERS[ch].forEach((r, ry) => [...r].forEach((b, rx) => {
        if (b === '1') fn(pad + i * (lw + gap * CELL) + rx * CELL, pad + ry * CELL, ry);
      })));
    };
    ctx.fillStyle = OUTLINE;
    each((x, y) => ctx.fillRect(x - 2, y - 2, CELL + 4, CELL + 4)); // outline
    each((x, y) => ctx.fillRect(x + 1, y + 2, CELL + 2, CELL + 2)); // drop shadow
    each((x, y, row) => { ctx.fillStyle = GOLD[row]; ctx.fillRect(x, y, CELL, CELL); });
    // Highlight glint on each cell's top-left
    ctx.fillStyle = '#ffffff';
    each((x, y, row) => { if (row < 2) ctx.fillRect(x, y, 1, 1); });
    tex.refresh();
  }

  // A long wooden spoon lying under the title, the way the sword sits on Zelda 1's logo.
  private makeSpoonTexture() {
    if (this.textures.exists('title-spoon')) return;
    const w = 132, h = 12;
    const tex = this.textures.createCanvas('title-spoon', w, h)!;
    const ctx = tex.getContext();
    const px = (c: string, x: number, y: number, ww = 1, hh = 1) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
    // Handle
    px('#3c1c04', 0, 3, 108, 6);
    px('#c08848', 1, 4, 106, 4);
    px('#e0b070', 1, 4, 106, 1);
    px('#8a5a28', 1, 7, 106, 1);
    px('#3c1c04', 0, 4, 1, 4);
    // Bowl (oval)
    const bx = 120, by = 6, rx = 11, ry = 6;
    for (let y = -ry; y < ry; y++) for (let x = -rx; x < rx; x++) {
      const d = (x + 0.5) ** 2 / rx ** 2 + (y + 0.5) ** 2 / ry ** 2;
      if (d > 1) continue;
      const c = d > 0.72 ? '#3c1c04' : y < -2 ? '#e0b070' : y > 1 ? '#8a5a28' : '#c08848';
      px(c, bx + x, by + y);
    }
    tex.refresh();
  }
}
