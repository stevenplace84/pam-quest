import Phaser from 'phaser';
import { PAM_FRAMES, PAM_PALETTE } from '../art/pam';
import { EFFECTS, noiseBurst, tone } from '../audio/sfx';
import { playSfx } from '../audio/sfx';
import { playSpeakerSolo } from '../audio/speakerSolo';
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
const PAL: Record<string, string> = { ...PAM_PALETTE, n: '#fbf3f6', N: '#e6d2dc', p: '#f2a6c0', t: '#7bc8f0' };
function canvasTex(scene: Phaser.Scene, key: string, art: string[]) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, art[0].length, art.length)!;
  const ctx = tex.getContext();
  art.forEach((row, y) => [...row].forEach((c, x) => { if (PAL[c]) { ctx.fillStyle = PAL[c]; ctx.fillRect(x, y, 1, 1); } }));
  tex.refresh();
}
const shiftRows = (art: string[], from: number, to: number, dx: number) => art.map((row, y) => {
  if (y < from || y > to || !dx) return row;
  return dx > 0 ? '.'.repeat(dx) + row.slice(0, 16 - dx) : row.slice(-dx) + '.'.repeat(-dx);
});
/** Frames: pam-flutter-0..1 (skirt blown wide), pam-nightie-0..2 (shocked / hands-on-cheeks / settle), pam-dress (dress pixels only). */
function makeTextures(scene: Phaser.Scene) {
  if (scene.textures.exists('pam-dress')) return;
  const src = PAM_FRAMES['down-0'];
  const lastDress = Math.max(...src.map((r, y) => (/[RDdK]/.test(r) ? y : -1)));
  const nightieRows = src.map((row, y) => [...row].map(ch => {
    if (!DRESS.has(ch)) return ch;
    if (y >= lastDress - 1) return y === lastDress - 1 ? 'p' : 'S';              // lace hem, then bare knees
    return (y + (ch === 'd' ? 1 : 0)) % 3 === 2 ? 'N' : 'n';                    // short white nightie
  }).join(''));
  canvasTex(scene, 'pam-dress', src.map(row => [...row].map(ch => (DRESS.has(ch) ? ch : '.')).join('')));
  const skirtFrom = Math.max(0, lastDress - 5);
  canvasTex(scene, 'pam-flutter-0', shiftRows(shiftRows(src, skirtFrom, lastDress, 1), 0, 6, -1));
  canvasTex(scene, 'pam-flutter-1', shiftRows(shiftRows(src, skirtFrom, lastDress, -1), 0, 6, 1));
  canvasTex(scene, 'pam-nightie-0', shiftRows(nightieRows, 0, 6, 1));          // blast: hair swept sideways
  canvasTex(scene, 'pam-nightie-1', nightieRows.map((r, y) => (y === 3 ? r.slice(0, 2) + 't' + r.slice(3) : r))); // oh my! sweat drop
  canvasTex(scene, 'pam-nightie-2', nightieRows);
}

let running = false;
speakerHooks.onThird = (scene, api: any) => {
  const pam = api.pam;
  if (!pam || running) return false;
  running = true; applianceState.busy = true;
  makeTextures(scene);
  playSfx('speakerBoom', { volume: 1 });
  playSpeakerSolo(scene); // sick guitar solo as the dress blows off
  scene.cameras.main.shake(700, 0.012);
  const at = (ms: number, fn: () => void) => scene.time.delayedCall(ms, fn);
  const dress = scene.add.image(pam.x, pam.y - 1, 'pam-dress').setOrigin(0.5).setDepth(30).setVisible(false);
  const home = () => ({ x: pam.x + 8, y: pam.y + 7.5 });
  // 1) blast: the dress flutters wildly
  [0, 1, 0, 1, 0, 1, 0].forEach((f, i) => at(i * 80, () => { pam.pose = `flutter-${f}`; pam.draw(); }));
  // 2) dress rips off and flies up and away; Pam is left in the nightie
  at(580, () => {
    playSfx('dressWhoosh', { volume: 0.7 });
    pam.pose = 'nightie-0'; pam.draw();
    const h = home(); dress.setPosition(h.x, h.y).setVisible(true);
    scene.tweens.add({ targets: dress, x: h.x + 70, y: h.y - 90, angle: 540, scale: 0.6, duration: 900, ease: 'Quad.easeOut' });
    scene.tweens.add({ targets: dress, scaleX: { from: 1, to: -1 }, duration: 220, yoyo: true, repeat: 3 });
  });
  // 3) "Oh my!"
  at(1300, () => {
    pam.pose = 'nightie-1'; pam.draw();
    api.dialog.open('Oh my!', true);
    const wait = scene.time.addEvent({ delay: 80, loop: true, callback: () => {
      if (api.dialog.isOpen) return;
      wait.remove();
      // 4) the dress flies back on
      pam.pose = 'nightie-2'; pam.draw();
      playSfx('dressWhoosh', { volume: 0.7 });
      scene.tweens.killTweensOf(dress);
      const h = home();
      scene.tweens.add({ targets: dress, x: h.x, y: h.y, angle: 720, scaleX: 1, scaleY: 1, scale: 1, duration: 650, ease: 'Quad.easeIn', onComplete: () => {
        dress.destroy(); playSfx('poof', { volume: 0.5 });
        [0, 1, 0].forEach((f, i) => at(i * 80, () => { pam.pose = `flutter-${f}`; pam.draw(); }));
        at(260, () => { pam.pose = null; pam.draw(); applianceState.busy = false; running = false; });
      } });
    } });
  });
  return true;
};
