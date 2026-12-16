import Phaser from 'phaser';
import { SCREEN_WIDTH, SCREEN_HEIGHT, FONT } from '../config';
import { isOpenWorld } from '../story/quest';
import { toggleMute, isMuted } from '../audio/music';

/** Pause overlay: Esc / pad Start opens it; Esc or Start again resumes. Up/Down + Space/Enter/A pick. Call update() every frame. */
export class PauseMenu {
  isOpen = false;
  private items: Phaser.GameObjects.Text[] = [];
  private objs: (Phaser.GameObjects.Rectangle | Phaser.GameObjects.Text)[] = [];
  private sel = 0;
  private keys: Record<string, Phaser.Input.Keyboard.Key>;
  private down: Record<string, boolean> = {};

  constructor(private scene: Phaser.Scene) {
    this.keys = scene.input.keyboard!.addKeys('ESC,ENTER,SPACE,UP,DOWN,W,S') as Record<string, Phaser.Input.Keyboard.Key>;
    const cx = SCREEN_WIDTH / 2, cy = SCREEN_HEIGHT / 2;
    const dim = scene.add.rectangle(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT, 0x000000, 0.6).setOrigin(0);
    const box = scene.add.rectangle(cx, cy, 128, 76, 0x101018, 0.95).setStrokeStyle(2, 0xfcfcfc);
    const title = scene.add.text(cx, cy - 26, 'PAUSED', { fontFamily: FONT, fontSize: '8px', color: '#f8d878' }).setOrigin(0.5);
    for (let i = 0; i < 2; i++) {
      this.items.push(scene.add.text(cx, cy - 4 + i * 16, '', { fontFamily: FONT, fontSize: '8px', color: '#fcfcfc' }).setOrigin(0.5));
    }
    this.objs = [dim, box, title, ...this.items];
    if (isOpenWorld()) this.objs.push(scene.add.text(cx, cy + 28, 'OPEN WORLD', { fontFamily: FONT, fontSize: '8px', color: '#80e0a0' }).setOrigin(0.5));
    this.objs.forEach(o => o.setScrollFactor(0).setDepth(300).setVisible(false));
  }

  private edge(name: string, isDown: boolean) {
    const was = this.down[name]; this.down[name] = isDown;
    return isDown && !was;
  }

  private refresh() {
    const labels = ['RESUME', `MUSIC: ${isMuted() ? 'OFF' : 'ON'}`];
    this.items.forEach((t, i) => t.setText((i === this.sel ? '> ' : '  ') + labels[i]).setColor(i === this.sel ? '#f8d878' : '#fcfcfc'));
  }

  private setOpen(open: boolean) {
    this.isOpen = open;
    this.sel = 0;
    this.objs.forEach(o => o.setVisible(open));
    if (open) this.refresh();
  }

  update() {
    const k = this.keys;
    const pad = this.scene.input.gamepad?.pad1;
    const start = this.edge('start', !!pad?.buttons[9]?.pressed);
    const esc = this.edge('esc', k.ESC.isDown);
    if (esc || start) { this.setOpen(!this.isOpen); return; }
    if (!this.isOpen) return;
    const up = this.edge('up', k.UP.isDown || k.W.isDown || !!pad?.up);
    const dn = this.edge('dn', k.DOWN.isDown || k.S.isDown || !!pad?.down);
    const ok = this.edge('ok', k.ENTER.isDown || k.SPACE.isDown || !!pad?.A);
    if (up || dn) { this.sel = 1 - this.sel; this.refresh(); }
    if (ok) {
      if (this.sel === 0) this.setOpen(false);
      else { toggleMute(); this.refresh(); }
    }
  }
}
