import Phaser from 'phaser';

const SHAPE = [
  '.XX.XX.',
  'XXXXXXX',
  'XXXXXXX',
  '.XXXXX.',
  '..XXX..',
  '...X...',
];
const FULL = '#d82800', EMPTY = '#4a2a24';

/** The -LIFE- hearts in the HUD: full, half and empty, like Zelda 1. */
export class Hearts {
  private icons: Phaser.GameObjects.Image[] = [];

  constructor(private scene: Phaser.Scene, private x: number, private y: number, max: number) {
    this.texture('hud-heart-full', () => FULL);
    this.texture('hud-heart-half', x => (x < 4 ? FULL : EMPTY));
    this.texture('hud-heart-empty', () => EMPTY);
    this.setMax(max);
  }

  private texture(key: string, color: (x: number) => string) {
    if (this.scene.textures.exists(key)) return;
    const tex = this.scene.textures.createCanvas(key, 7, 6)!;
    const ctx = tex.getContext();
    SHAPE.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === 'X') { ctx.fillStyle = color(x); ctx.fillRect(x, y, 1, 1); }
    }));
    tex.refresh();
  }

  /** maxHp in half hearts. */
  setMax(maxHp: number) {
    this.icons.forEach(i => i.destroy());
    this.icons = Array.from({ length: Math.ceil(maxHp / 2) }, (_, i) =>
      this.scene.add.image(this.x + (i % 4) * 9, this.y + Math.floor(i / 4) * 8, 'hud-heart-full')
        .setOrigin(0).setScrollFactor(0).setDepth(101));
  }

  /** hp in half hearts. */
  update(hp: number) {
    this.icons.forEach((icon, i) => {
      const left = hp - i * 2;
      icon.setTexture(left >= 2 ? 'hud-heart-full' : left === 1 ? 'hud-heart-half' : 'hud-heart-empty');
    });
  }
}
