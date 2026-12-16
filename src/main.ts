import Phaser from 'phaser';
import { TitleScene } from './scenes/TitleScene';
import { OverworldScene } from './scenes/OverworldScene';
import { InteriorScene } from './scenes/InteriorScene';
import { SepticFightScene } from './scenes/SepticFightScene';
import './story/intro';
import './story/erteArena';
import { installTouchControls } from './ui/TouchControls';
import { SCREEN_WIDTH, SCREEN_HEIGHT } from './config';

// Pixel-art screen (size set in config.ts), scaled up with crisp pixels.
function start() {
  installTouchControls();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    backgroundColor: '#000000',
    pixelArt: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { gamepad: true },
    // ?room=house-kitchen (see map/house.ts) skips the title and starts inside the house.
    // ?septic opens Joe's side-view septic tank fight directly.
    scene: new URLSearchParams(location.search).has('septic') ? [SepticFightScene, TitleScene, OverworldScene, InteriorScene] : new URLSearchParams(location.search).has('room') ? [OverworldScene, InteriorScene, TitleScene, SepticFightScene] : [TitleScene, OverworldScene, InteriorScene, SepticFightScene],
  });
  if (new URLSearchParams(location.search).has('debug')) (window as any).__game = game; // headless playtests
}

// Wait (briefly) for the pixel font so HUD text doesn't render in a fallback font.
Promise.race([
  document.fonts.load('8px "Press Start 2P"'),
  new Promise(r => setTimeout(r, 2000)),
]).finally(start);
