import Phaser from 'phaser';
import type { Interactables } from '../interact';
import type { DialogBox } from '../ui/DialogBox';
import { playSfx } from '../audio/sfx';
import '../audio/yardSfx';
import { yardProps } from '../art/yard';
import { makeYardPropTextures } from './yardArt';
import { FONT, TILE, SCREEN_ROWS } from '../config';

// Outdoor E-interactions beyond the old ones (hot tub, mailbox, tire swing, planters, mower, Joe, Murray):
// fire table, wall fountain, flower beds, deck sofas, patio chairs, the gate, the egret, shakeable trees.
// One call from OverworldScene.create(): setupYardProps(this, { interactables, dialog, feet }).
// Dialog lines are at most 28 characters per line, 3 lines.

export interface YardDeps {
  interactables: Interactables;
  dialog: DialogBox;
  /** Pam's feet in world pixels (used for sound distance and the gate creak). */
  feet: () => { x: number; y: number };
}

const rot = (lines: string[]) => { let n = 0; return () => lines[n++ % lines.length]; };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export function setupYardProps(scene: Phaser.Scene, deps: YardDeps) {
  makeYardPropTextures(scene);
  const { interactables, dialog } = deps;
  const say = (text: string, y: number) => dialog.open(text, y % (SCREEN_ROWS * TILE) > (SCREEN_ROWS * TILE) / 2);
  const spots = (pts: [number, number][], reach: number, fn: () => void) =>
    pts.forEach(([x, y]) => interactables.add({ center: () => ({ x, y }), reach, onInteract: fn }));
  const tileCenters = (tiles: [number, number][]) => tiles.map(([tx, ty]) => [tx * TILE + 8, ty * TILE + 8] as [number, number]);
  /** Sound volume by distance from Pam, so a fire across the yard is quiet. */
  const near = (x: number, y: number, range = 240) => {
    const f = deps.feet(); return Math.max(0, 1 - Math.hypot(f.x - x, f.y - y) / range) ** 1.5;
  };
  const sfxAt = (name: string, x: number, y: number, volume = 1) => { const v = near(x, y) * volume; if (v > 0.02) playSfx(name, { volume: v }); };
  const puff = (x: number, y: number, n = 4, key = 'yp-puff', rise = 14) => {
    for (let i = 0; i < n; i++) {
      const p = scene.add.image(x + rnd(-4, 4), y + rnd(-2, 2), key).setDepth(22).setAlpha(0.8);
      scene.tweens.add({ targets: p, y: p.y - rise - rnd(0, 6), x: p.x + rnd(-5, 5), alpha: 0, scale: 1.5, duration: 700 + rnd(0, 300), delay: i * 60, onComplete: () => p.destroy() });
    }
  };

  // ------------------------------------------------------------------ fire table (the bistro-style fire pit on the patio)
  const table = { x: 21 * TILE, y: 16 * TILE, w: 4 * TILE }; // 'j' tiles (21..24, 16); the shell dish is at the centre
  const fx = table.x + table.w / 2, fy = table.y + 6;
  const flame = scene.add.image(fx, fy + 3, 'yp-flame-0').setOrigin(0.5, 1).setDepth(12).setVisible(false);
  const fireGlow = scene.add.image(fx, fy - 2, 'yp-fire-glow').setDepth(21).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
  let fireOn = false, stick: Phaser.GameObjects.Graphics | undefined, marsh: Phaser.GameObjects.Rectangle | undefined;
  scene.time.addEvent({ delay: 110, loop: true, callback: () => {
    if (!fireOn) return;
    flame.setTexture(`yp-flame-${Math.floor(scene.time.now / 110) % 4}`);
    fireGlow.setAlpha(0.55 + Math.random() * 0.2).setScale(1 + Math.random() * 0.06);
    if (Math.random() < 0.5) {
      const s = scene.add.image(fx + rnd(-3, 3), fy - 8, 'yp-spark').setDepth(22);
      scene.tweens.add({ targets: s, y: s.y - rnd(14, 28), x: s.x + rnd(-7, 7), alpha: 0, duration: rnd(500, 900), onComplete: () => s.destroy() });
    }
  } });
  scene.time.addEvent({ delay: 650, loop: true, callback: () => { if (fireOn && Math.random() < 0.8) sfxAt('fireCrackle', fx, fy, 0.5); } });
  const setFire = (on: boolean) => {
    fireOn = on;
    scene.tweens.killTweensOf([flame, fireGlow]);
    if (on) {
      sfxAt('fireWhoomp', fx, fy, 1);
      flame.setVisible(true).setScale(0.3).setAlpha(1);
      scene.tweens.add({ targets: flame, scale: 1, duration: 280, ease: 'Back.out' });
      scene.tweens.add({ targets: fireGlow, alpha: 0.6, duration: 400 });
    } else {
      sfxAt('hiss', fx, fy, 0.7);
      scene.tweens.add({ targets: flame, scale: 0.2, alpha: 0, duration: 250, onComplete: () => flame.setVisible(false) });
      scene.tweens.add({ targets: fireGlow, alpha: 0, duration: 500 });
      puff(fx, fy - 6, 5);
    }
  };
  const roast = () => {
    stick?.destroy(); marsh?.destroy();
    stick = scene.add.graphics().setDepth(13);
    stick.lineStyle(1, 0x6a4a2a, 1).lineBetween(fx - 15, fy + 10, fx - 6, fy - 1);
    marsh = scene.add.rectangle(fx - 5, fy - 2, 5, 4, 0xffffff).setStrokeStyle(1, 0x7a5a38).setDepth(13);
    const cols = [0xffffff, 0xf4e6c0, 0xe8c070, 0xc08a38, 0x6a4020, 0x2a2018];
    scene.tweens.addCounter({ from: 0, to: cols.length - 1, duration: 1900, onUpdate: t => marsh?.setFillStyle(cols[Math.round(t.getValue() ?? 0)]) });
    scene.tweens.add({ targets: flame, scaleY: 1.3, scaleX: 1.15, duration: 900, yoyo: true, delay: 1000 });
    scene.time.delayedCall(2300, () => { stick?.destroy(); marsh?.destroy(); stick = marsh = undefined; });
  };
  let firePress = 0;
  const fireLines = ['WHOOMP! The fire table\nis lit. Cozy!', 'Pam roasts a marshmallow.\nGolden... golden... oh.\nCharcoal. Delicious.', 'Pam turns the knob off.\nSafety first!'];
  spots(tileCenters([[21, 16], [22, 16], [23, 16], [24, 16]]), 24, () => {
    const step = firePress++ % 3;
    if (step === 0) setFire(true); else if (step === 1) roast(); else setFire(false);
    say(fireLines[step], fy);
  });

  // ------------------------------------------------------------------ wall fountain: starts off, E turns the water on and off
  const fo = yardProps.fountain;
  if (fo) {
    const [gx, gy] = fo;
    const water = scene.add.image(gx, gy, 'yp-fountain-0').setOrigin(0).setDepth(1).setVisible(false);
    const glow = scene.add.image(gx + 8, gy + 8, 'yp-water-glow').setDepth(21).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
    let on = false;
    scene.time.addEvent({ delay: 130, loop: true, callback: () => { if (on) water.setTexture(`yp-fountain-${Math.floor(scene.time.now / 130) % 4}`); } });
    scene.time.addEvent({ delay: 420, loop: true, callback: () => { if (on) sfxAt('trickle', gx + 8, gy + 8, 0.8); } });
    scene.tweens.add({ targets: glow, scale: 1.12, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const lines = ['The sea god coughs, sputters\nand spouts water. Splendid!', 'The water stops. The sea\ngod goes back to sulking.'];
    let n = 0;
    spots([[gx + 8, gy + 8]], 26, () => {
      on = !on;
      water.setVisible(on);
      scene.tweens.killTweensOf(glow); glow.setScale(1);
      scene.tweens.add({ targets: glow, alpha: on ? 0.45 : 0, duration: 500, onComplete: () => { if (on) scene.tweens.add({ targets: glow, scale: 1.12, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); } });
      if (on) { sfxAt('fountainOn', gx + 8, gy + 8); puff(gx + 8, gy + 4, 5, 'yp-petal', 8); } else sfxAt('splash', gx + 8, gy + 8, 0.5);
      say(lines[n++ % 2], gy);
    });
  }

  // ------------------------------------------------------------------ flower beds beside the fountain
  const flowerLines = rot(['Pink impatiens and ferns.\nThey smell like fresh mulch.', 'Bzzz! A bee inspects the\nflowers. Pam keeps calm.', 'Pam sniffs a flower. Achoo!\nPollen everywhere.']);
  spots(tileCenters(flowerTiles()), 22, () => {
    const [x, y] = nearestTo(flowerTiles(), deps.feet());
    puff(x * TILE + 8, y * TILE + 6, 6, 'yp-petal', 16);
    sfxAt('plantPerk', x * TILE + 8, y * TILE + 8, 0.6);
    say(flowerLines(), y * TILE);
  });

  // ------------------------------------------------------------------ deck sofas and patio chairs
  const sofaTiles: [number, number][] = [[22, 21], [23, 21], [11, 24], [11, 25], [11, 26], [11, 27], [12, 27], [13, 27], [14, 27], [15, 27], [16, 27], [17, 27]];
  const sofaLines = rot(['Pam flops onto the sofa.\nPlop! Very comfy.', 'The teal cushions hug back.\nShe could nap here.', 'Zzz... Pam wakes up. Was\nit a minute or an hour?', 'A lime pillow falls off.\nPam puts it back. Mostly.']);
  spots(tileCenters(sofaTiles), 22, () => {
    const f = deps.feet(); const [tx, ty] = nearestTo(sofaTiles, f);
    sfxAt('cushion', tx * TILE + 8, ty * TILE + 8, 0.9);
    puff(tx * TILE + 8, ty * TILE + 4, 3);
    const z = scene.add.text(tx * TILE + 6, ty * TILE - 4, 'z', { fontFamily: FONT, fontSize: '8px', color: '#ffffff' }).setDepth(23);
    scene.tweens.add({ targets: z, y: z.y - 14, x: z.x + 5, alpha: 0, duration: 1100, onComplete: () => z.destroy() });
    say(sofaLines(), ty * TILE);
  });
  const chairLines = rot(['A black iron chair with a\nlime cushion. Warm from\nthe sun.', 'Pam drags the chair out.\nScreeeech. Then back in.', 'The chair wobbles a bit.\nPam sits anyway.']);
  spots(tileCenters([[20, 16], [25, 16]]), 22, () => { sfxAt('chairScrape', 20 * TILE, 16 * TILE, 0.8); say(chairLines(), 16 * TILE); });

  // ------------------------------------------------------------------ the wooden gate: creaks when Pam walks through, E to fiddle
  const gateTiles: [number, number][] = [[30, 16], [30, 17]];
  const gateX = 30 * TILE + 8, gateY = 17 * TILE;
  const gateLines = rot(['The walnut gate. It creaks\nlike it has opinions.', 'Pam opens the gate, then\ncloses it. It is a good\ngate.', 'Carved flowers and a vine\ntrellis on top. Fancy!']);
  spots(tileCenters(gateTiles), 22, () => { sfxAt('gateCreak', gateX, gateY, 1); say(gateLines(), gateY); });
  let inGate = false;
  const onUpdate = () => {
    const f = deps.feet(), here = Math.floor(f.x / TILE) === 30 && (Math.floor(f.y / TILE) === 16 || Math.floor(f.y / TILE) === 17);
    if (here && !inGate) playSfx('gateCreak', { volume: 0.7 });
    inGate = here;
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, onUpdate);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, onUpdate));

  // ------------------------------------------------------------------ the white metal egret by the gate (driveway side)
  const eg = { x: 501, y: 314 };
  const egretLines = rot(['A white metal egret.\nIt stands guard. It is\njudging your parking.', 'Pam gives the egret a pat.\nTink! It does not flinch.', 'The egret has not moved\nin years. Impressive\ndiscipline.']);
  spots([[eg.x, eg.y]], 22, () => { sfxAt('tink', eg.x, eg.y, 1); puff(eg.x, eg.y - 10, 3, 'yp-spark', 6); say(egretLines(), eg.y); });

  // ------------------------------------------------------------------ trees: shake for leaves and the odd acorn or pine cone
  const oakLines = rot(['A live oak. It has seen a\nhundred summers and\nstill looks smug.', 'Pam shakes the oak. Leaves\nrain down and one lands\non her head.', 'Acorns for the squirrels.\nPam is not a squirrel.']);
  const pineLines = rot(['A tall pine. It smells\nlike Christmas and chores.', 'Pam shakes the pine.\nNeedles everywhere!', 'A pine cone drops.\nBonk! Right on the toe.']);
  for (const t of yardProps.trees) {
    const cx = (t.x0 + t.x1 + 1) * 8, cy = (t.y1 + 1) * TILE - 6;
    const lines = t.kind === 'oak' ? oakLines : pineLines;
    let shakes = 0;
    spots([[cx, cy]], 26, () => {
      shakes++;
      sfxAt('rustle', cx, cy, 1);
      const top = t.y0 * TILE, left = t.x0 * TILE, wide = (t.x1 - t.x0 + 1) * TILE;
      for (let i = 0; i < 12; i++) {
        const key = t.kind === 'oak' ? `yp-leaf-${i % 3 === 0 ? 1 : 0}` : 'yp-needle';
        const l = scene.add.image(left + rnd(2, wide - 2), top + rnd(0, 14), key).setDepth(21).setRotation(rnd(0, 3));
        scene.tweens.add({ targets: l, y: l.y + rnd(18, 36), x: l.x + rnd(-8, 8), rotation: l.rotation + rnd(-2, 2), alpha: 0, duration: rnd(700, 1200), delay: i * 45, onComplete: () => l.destroy() });
      }
      if (shakes % 2 === 0) dropNut(t.kind, left + rnd(4, wide - 4), top + 8, (t.y1 + 1) * TILE + 4);
      say(lines(), cy);
    });
  }
  function dropNut(kind: 'oak' | 'pine', x: number, y: number, groundY: number) {
    const nut = scene.add.image(x, y, kind === 'oak' ? 'yp-acorn' : 'yp-cone').setDepth(12);
    scene.tweens.add({ targets: nut, y: groundY, duration: 420, ease: 'Quad.in', delay: 250, onComplete: () => {
      sfxAt('acorn', x, groundY, 1);
      scene.tweens.add({ targets: nut, y: groundY - 5, duration: 120, yoyo: true, ease: 'Quad.out', onComplete: () => {
        scene.tweens.add({ targets: nut, alpha: 0, duration: 600, delay: 3500, onComplete: () => nut.destroy() });
      } });
    } });
  }

  function flowerTiles(): [number, number][] { return [[30, 24], [30, 26]]; }
  function nearestTo(tiles: [number, number][], p: { x: number; y: number }): [number, number] {
    let best = tiles[0], bd = Infinity;
    for (const t of tiles) { const d = Math.hypot(t[0] * TILE + 8 - p.x, t[1] * TILE + 8 - p.y); if (d < bd) { bd = d; best = t; } }
    return best;
  }
}
