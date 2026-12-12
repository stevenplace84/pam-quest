import Phaser from 'phaser';
import { playSfx } from '../audio/sfx';
import { SCREEN_WIDTH, SCREEN_HEIGHT, SCREEN_COLS, SCREEN_ROWS, TILE, FONT } from '../config';

// The play area is the bottom-right 256x176 of the screen (the HUD sits above or to the left).
const PLAY_W = SCREEN_COLS * TILE, PLAY_H = SCREEN_ROWS * TILE;
const X = SCREEN_WIDTH - PLAY_W + 8, W = PLAY_W - 16, H = 44;
const Y_BOTTOM = SCREEN_HEIGHT - H - 8, Y_TOP = SCREEN_HEIGHT - PLAY_H + 8;

/** Zelda-style text box at the bottom (or top) of the play area. Shown with open(), closed with close(). */
export class DialogBox {
  private box: Phaser.GameObjects.Rectangle;
  private text: Phaser.GameObjects.Text;
  isOpen = false;

  constructor(scene: Phaser.Scene) {
    this.box = scene.add.rectangle(X, Y_BOTTOM, W, H, 0x000000, 0.92).setOrigin(0)
      .setStrokeStyle(2, 0xfcfcfc).setScrollFactor(0).setDepth(200).setVisible(false);
    this.text = scene.add.text(X + 8, Y_BOTTOM + 8, '', {
      fontFamily: FONT, fontSize: '8px', color: '#fcfcfc', lineSpacing: 4, wordWrap: { width: W - 16 },
    }).setScrollFactor(0).setDepth(201).setVisible(false);
  }

  /** top: put the box at the top of the play area so it doesn't cover whoever is talking. */
  open(s: string, top = false) {
    const y = top ? Y_TOP : Y_BOTTOM;
    this.box.setY(y); this.text.setY(y + 8);
    this.text.setText(s);
    this.box.setVisible(true); this.text.setVisible(true);
    this.isOpen = true;
    playSfx('blip');
  }

  close() {
    this.box.setVisible(false); this.text.setVisible(false);
    this.isOpen = false;
  }
}
