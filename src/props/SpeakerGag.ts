import Phaser from 'phaser';
import { PAM_FRAMES, makePixelTexture } from '../art/pam';
import { EFFECTS, noiseBurst, tone } from '../audio/sfx';
import { playSfx } from '../audio/sfx';
import { applianceState } from './Appliance';
import { speakerHooks } from './GarageSpeakers';

// 3rd E on the garage speakers: a huge boom blows Pam's dress off (cartoon-modest white slip), "Oh my!",
// then the dress flies back on. Hooked in via speakerHooks.onThird.
Object.assign(EFFECTS, {
  speakerBoom: (c: BaseAudioContext, d: AudioNode, t: number, r: number) => {
    tone(c, d, t, { type: 'sine', from: 90 * r, to: 28, dur: 0.9, gain: 0.7 });
    tone(c, d, t, { type: 'square', from: 55 * r, to: 30, dur: 0.5, gain: 0.25 });
    noiseBurst(c, d, t, { type: 'lowpass', freq: 600 * r, dur: 0.6, gain: 0.7, attack: 0.002 });
    noiseBurst(c, d, t + 0.02, { type: 'highpass', freq: 2500 * r, dur: 0.12, gain: 0.3, attack: 0.001 });
  },
  dressWhoosh: (c: BaseAudioContext, d: AudioNode, t: number, r: number) => {
    noiseBurst(c, d, t, { type: 'bandpass', freq: 1200 * r, q: 0.8, dur: 0.4, gain: 0.3, attack: 0.1 });
  },
} as any);

const DRESS = new Set(['R', 'D', 'd', 'K']);
let made = false;
function makeTextures(scene: Phaser.Scene) {
  if (made && scene.textures.exists('pam-slip')) return;
  made = true;
  const src = PAM_FRAMES['down-0'];
  const slip = src.map(row => [...row].map(ch => (DRESS.has(ch) ? 'z' : ch)).join(''));
  const dress = src.map(row => [...row].map(ch => (DRESS.has(ch) ? ch : '.')).join(''));
  // 'z' = pale slip colour; handled by overriding the palette via a tiny canvas pass below
  makePixelTexture(scene, 'pam-slip', slip.map(r => r.replace(/z/g, 'S'))); // placeholder base, recoloured next
  makePixelTexture(scene, 'pam-dress', dress);
  const tex = scene.textures.get('pam-slip');
  const cv = scene.textures.createCanvas('pam-slip-tmp', 16, 17);
  if (cv) {
    const ctx = cv.getContext();
    makePixelTexture(scene, 'pam-slip-base', slip.map(r => r.replace(/z/g, '.')));
    ctx.drawImage(scene.textures.get('pam-slip-base').getSourceImage() as CanvasImageSource, 0, 0);
    slip.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch !== 'z') return;
      const body = y >= 11; // lower rows = skirt/underskirt area
      ctx.fillStyle = y % 4 === 3 ? '#e8d8e0' : '#fbf6f8'; ctx.fillRect(x, y, 1, 1);
      if (body && y === 15) { ctx.fillStyle = '#f2b6c8'; ctx.fillRect(x, y, 1, 1); } // pink lace hem
    }));
    cv.refresh();
    scene.textures.remove('pam-slip');
    scene.textures.addCanvas('pam-slip', cv.getSourceImage() as HTMLCanvasElement);
  }
  void tex;
}

let running = false;
/** TODO(wire after both PRs merge): the guitar-solo thread adds src/audio/speakerSolo.ts `playSpeakerSolo(scene)`;
 *  set `gagHooks.onBlowOff = playSpeakerSolo` (or call it directly at the marked line in the gag below). */
export const gagHooks: { onBlowOff?: (scene: Phaser.Scene) => void } = {};

speakerHooks.onThird = (scene, api: any) => {
  const pam = api.pam;
  if (!pam || running) return false;
  running = true; applianceState.busy = true;
  makeTextures(scene);
  playSfx('speakerBoom', { volume: 1 });
  scene.cameras.main.shake(500, 0.012);
  gagHooks.onBlowOff?.(scene); // <-- GUITAR SOLO CALL SITE (see TODO above)
  const dress = scene.add.image(pam.x, pam.y - 1, 'pam-dress').setOrigin(0).setDepth(30);
  pam.pose = 'slip'; pam.draw();
  scene.time.delayedCall(60, () => playSfx('dressWhoosh', { volume: 0.6 }));
  const fx = pam.x + 8, fy = pam.y + 8;
  scene.tweens.add({ targets: dress, x: fx + 50, y: fy - 60, angle: 400, alpha: 0.9, duration: 700, ease: 'Quad.easeOut' });
  scene.time.delayedCall(800, () => {
    api.dialog.open('Oh my!');
    const wait = scene.time.addEvent({ delay: 80, loop: true, callback: () => {
      if (api.dialog.isOpen) return;
      wait.remove();
      playSfx('dressWhoosh', { volume: 0.6 });
      scene.tweens.add({ targets: dress, x: pam.x, y: pam.y - 1, angle: 720, duration: 600, ease: 'Quad.easeIn', onComplete: () => {
        dress.destroy(); pam.pose = null; pam.draw(); playSfx('poof', { volume: 0.5 });
        applianceState.busy = false; running = false;
      } });
    } });
  });
  return true;
};
