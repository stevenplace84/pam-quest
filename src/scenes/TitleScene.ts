import Phaser from 'phaser';
import { SCREEN_WIDTH as W, SCREEN_HEIGHT as H, FONT } from '../config';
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
  'MANY PRESENTS AGO,',
  'IN THE LAND OF PAMELOT,',
  'A GRANDMA NAMED PAM',
  'WRAPPED GIFTS FOR HER',
  'GRANDKIDS, ARI AND REECE.',
  '',
  'BUT THE YARD IS OVERRUN!',
  'SQUIRRELS, BANANA SPIDERS',
  'AND SNEAKY SPRINKLERS',
  'STAND IN HER WAY.',
  '',
  'ARMED WITH HER TRUSTY',
  'WOODEN SPOON, PAM SETS',
  'OUT TO DELIVER THE',
  'PRESENTS. GOOD LUCK!',
];
const IDLE_BEFORE_STORY_MS = 12000;

// Title screen: big pixel "PAMELOT" over a night sky and castle, "PRESS START"
// blinking below. Enter/Space/click or any controller button starts the game.
export class TitleScene extends Phaser.Scene {
  private started = false;
  private story?: Phaser.GameObjects.Container;
  private idleTimer?: Phaser.Time.TimerEvent;
  private titleLayer!: Phaser.GameObjects.Container;

  constructor() { super('title'); }

  create() {
    this.started = false;
    this.story = undefined;
    this.drawSky();
    this.drawCastle();

    this.titleLayer = this.add.container(0, 0);
    this.makeTitleTexture();
    const title = this.add.image(W / 2, 26, 'title-logo');
    this.makeSpoonTexture();
    const spoon = this.add.image(W / 2, 51, 'title-spoon');
    const sub = this.add.text(W / 2, 59, "A GRANDMA'S QUEST", {
      fontFamily: FONT, fontSize: '8px', color: '#fcfcfc',
    }).setOrigin(0.5, 0);

    // Logo drops in from above, NES style.
    title.y = -40; spoon.setAlpha(0); sub.setAlpha(0);
    this.tweens.add({ targets: title, y: 26, duration: 900, ease: 'Bounce.easeOut' });
    this.tweens.add({ targets: [spoon, sub], alpha: 1, delay: 900, duration: 400 });

    const press = this.add.text(W / 2, 156, 'PRESS START', {
      fontFamily: FONT, fontSize: '8px', color: '#fcfcfc',
    }).setOrigin(0.5, 0).setShadow(1, 1, '#000000', 0, false, true);
    this.time.addEvent({ delay: 500, loop: true, callback: () => press.setVisible(!press.visible) });

    const foot = this.add.text(W / 2, 168, '©2026 FOR PAM', {
      fontFamily: FONT, fontSize: '8px', color: '#9cb4fc',
    }).setOrigin(0.5, 0);
    this.titleLayer.add([title, spoon, sub, press, foot]);

    // Start inputs. Browsers only reveal a controller after a button press,
    // so any pad button both connects it and starts the game.
    const kb = this.input.keyboard!;
    kb.on('keydown-ENTER', () => this.start());
    kb.on('keydown-SPACE', () => this.start());
    kb.on('keydown', (e: KeyboardEvent) => { if (e.key !== 'Enter' && e.key !== ' ') this.poke(); });
    this.input.on('pointerdown', () => this.start());
    this.input.gamepad?.on('down', () => this.start());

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

  private start() {
    if (this.started) return;
    if (this.story) { this.hideStory(); this.resetIdle(); return; } // first press skips the story
    this.started = true;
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
      targets: lines, y: -lines.height - 8, duration: 22000,
      onComplete: () => { this.hideStory(); this.resetIdle(); },
    });
  }

  private hideStory() {
    this.story?.destroy(); this.story = undefined;
    this.tweens.killTweensOf(this.titleLayer);
    this.titleLayer.setAlpha(1);
  }

  // Night sky in NES-like bands, with twinkling stars and a moon.
  private drawSky() {
    const g = this.add.graphics();
    const bands = [0x080828, 0x0c1040, 0x141c58, 0x1c2870, 0x283888, 0x3448a0];
    const bandH = 18;
    bands.forEach((c, i) => { g.fillStyle(c); g.fillRect(0, i * bandH, W, bandH); });
    g.fillStyle(bands[bands.length - 1]); g.fillRect(0, bands.length * bandH, W, H);
    // Moon
    g.fillStyle(0xfcf0c0); g.fillCircle(284, 22, 10);
    g.fillStyle(0x080828); g.fillCircle(289, 19, 9);

    const rng = new Phaser.Math.RandomDataGenerator(['pamelot']);
    for (let i = 0; i < 50; i++) {
      const s = this.add.rectangle(rng.between(2, W - 3), rng.between(2, 110), 1, 1, 0xfcfcfc);
      if (i % 3 === 0) {
        this.tweens.add({ targets: s, alpha: 0.15, duration: rng.between(400, 1200), yoyo: true, repeat: -1, delay: rng.between(0, 1500) });
      }
    }
  }

  // Pamelot castle on a green hill, with Pam at the gate holding a present.
  private drawCastle() {
    // Drawn in the original 240px-tall layout, then raised to fit the 180px screen.
    const DY = -52;
    const g = this.add.graphics().setY(DY);
    const stone = 0x8c8c9c, shade = 0x5c5c70, dark = 0x24243c;
    const cx = W / 2;

    // Hill
    g.fillStyle(0x0c5c1c); g.fillEllipse(cx, 236, 360, 90);
    g.fillStyle(0x187c28); g.fillEllipse(cx, 240, 300, 70);
    // Pine trees on the wider 16:9 hillsides
    for (const [tx, ty] of [[28, 200], [52, 206], [268, 204], [294, 198]] as const) {
      g.fillStyle(0x4c2c0c); g.fillRect(tx - 1, ty, 3, 6);
      g.fillStyle(0x0c4c1c); g.fillTriangle(tx - 9, ty + 1, tx + 9, ty + 1, tx, ty - 22);
      g.fillStyle(0x146c24); g.fillTriangle(tx - 6, ty - 8, tx + 6, ty - 8, tx, ty - 24);
    }

    const crenels = (x: number, y: number, w: number) => {
      for (let i = 0; i < w; i += 6) g.fillRect(x + i, y - 4, 4, 4);
    };
    // Back wall
    g.fillStyle(shade); g.fillRect(cx - 60, 160, 120, 44); crenels(cx - 60, 160, 120);
    // Towers
    for (const tx of [cx - 72, cx + 52]) {
      g.fillStyle(stone); g.fillRect(tx, 136, 20, 68); crenels(tx, 136, 20);
      g.fillStyle(dark); g.fillRect(tx + 8, 148, 4, 8); // window
      g.fillStyle(0xfcd860); g.fillRect(tx + 9, 150, 2, 4); // lit
    }
    // Keep
    g.fillStyle(stone); g.fillRect(cx - 18, 140, 36, 64); crenels(cx - 18, 140, 36);
    g.fillStyle(0xfcd860); g.fillRect(cx - 10, 150, 4, 6); g.fillRect(cx + 6, 150, 4, 6);
    // Gate
    g.fillStyle(dark); g.fillRect(cx - 9, 180, 18, 24); g.fillCircle(cx, 180, 9);
    // Flags
    for (const [fx, fy] of [[cx - 62, 122], [cx + 62, 122], [cx, 124]] as const) {
      g.fillStyle(0xdcdcdc); g.fillRect(fx, fy, 1, 14);
      g.fillStyle(0xd82800); g.fillTriangle(fx + 1, fy, fx + 10, fy + 3, fx + 1, fy + 6);
    }
    // Stone detail lines
    g.fillStyle(shade);
    for (let y = 168; y < 204; y += 8) { g.fillRect(cx - 18, y, 9, 1); g.fillRect(cx + 9, y, 9, 1); }

    // Pam beside the gate
    makePixelTexture(this, 'title-pam', PAM_FRAMES['down-0']);
    this.add.image(cx + 26, 196 + DY, 'title-pam');
    // Present (red box, gold ribbon) in front of her
    g.fillStyle(0xd82800); g.fillRect(cx + 36, 198, 8, 7);
    g.fillStyle(0xfcd860); g.fillRect(cx + 39, 198, 2, 7); g.fillRect(cx + 36, 200, 8, 1);
    g.fillRect(cx + 37, 196, 2, 2); g.fillRect(cx + 41, 196, 2, 2);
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
