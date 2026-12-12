// Screen size in game pixels: 320x180, a true 16:9 frame that scales to 1080p at exactly 6x.
// The play area stays one Zelda 1 screen of 16x11 tiles (256x176), so the map's screen
// lines don't change. The HUD sits in a 64px column on the left; 2px black bars above
// and below the play area fill out the height. Phaser scales whole pixels with pixelArt on.
export const TILE = 16;
export const SCREEN_COLS = 16;
export const SCREEN_ROWS = 11;
export const HUD_WIDTH = 64;
export const SCREEN_WIDTH = HUD_WIDTH + SCREEN_COLS * TILE; // 320
export const SCREEN_HEIGHT = 180;
/** Top-left corner of the play area on screen. */
export const PLAY_X = HUD_WIDTH; // 64
export const PLAY_Y = (SCREEN_HEIGHT - SCREEN_ROWS * TILE) / 2; // 2
export const FONT = '"Press Start 2P", monospace';
