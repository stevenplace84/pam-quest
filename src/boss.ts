import Phaser from 'phaser';
import { BossTestScene } from './scenes/BossTestScene';
import { SCREEN_WIDTH, SCREEN_HEIGHT } from './config';

// Separate entry for the boss test room (boss.html), so it can be tried without
// touching the overworld or the title screen.
function start() {
  new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    backgroundColor: '#000000',
    pixelArt: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { gamepad: true },
    scene: [BossTestScene],
  });
}

Promise.race([
  document.fonts.load('8px "Press Start 2P"'),
  new Promise(r => setTimeout(r, 2000)),
]).finally(start);
