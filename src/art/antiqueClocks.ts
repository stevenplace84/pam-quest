import Phaser from 'phaser';
import { playSfx } from '../audio/sfx';
import type { Block } from '../map/blocks';

// Antique clocks for the house hallway (global tile coords). Painted with graphics (no textures),
// each ticks once a second with its own phase, louder when Pam is near. Pendulums swing on the tick.
const T = 16;
interface AClock {
  id: string; kind: 'grandfather' | 'cuckoo' | 'banjo' | 'regulator' | 'schoolhouse' | 'mantel';
  tx: number; ty: number; phase: number; wood: string; dark: string; brass: string; lines?: string[];
}
export const ANTIQUE_CLOCKS: AClock[] = [
  { id: 'gf', kind: 'grandfather', tx: 26, ty: 30, phase: 0.0, wood: '#6b3a1e', dark: '#43230f', brass: '#d4a73c',
    lines: ['A grandfather clock.\nTick... tock... it\nhas opinions.', 'It chimes only when\nyou are trying to\nthink.'] },
  { id: 'cu', kind: 'cuckoo', tx: 25, ty: 31, phase: 0.23, wood: '#7a4a24', dark: '#4a2c14', brass: '#c9a24a',
    lines: ['The cuckoo clock\nsquawks: "Cuckoo!"\nRude, but punctual.'] },
  { id: 'bj', kind: 'banjo', tx: 25, ty: 37, phase: 0.41, wood: '#a8742f', dark: '#6b4416', brass: '#e0bb55' },
  { id: 'rg', kind: 'regulator', tx: 27.5, ty: 43, phase: 0.58, wood: '#8a5a34', dark: '#5a3820', brass: '#c8a45a' },
  { id: 'sh', kind: 'schoolhouse', tx: 25, ty: 41, phase: 0.77, wood: '#4e2c17', dark: '#2e1809', brass: '#b88a3a' },
  { id: 'mt', kind: 'mantel', tx: 29, ty: 37, phase: 0.92, wood: '#2a2420', dark: '#161210', brass: '#d9b04a',
    lines: ['A mantel clock on a\nlittle table. It is\nlistening to you.', 'Tick. Tock. It says\nit is ten past\nwhenever.'] },
];
/** Solid furniture: the grandfather clock (1x2) and the mantel clock's table. */
export const ANTIQUE_BLOCKS: Block[] = [
  { x: 26, y: 30, w: 1, h: 2, color: '#6b3a1e', painted: true },
  { x: 29, y: 37, w: 1, h: 1, color: '#2a2420', painted: true },
];

const hex = (c: string) => parseInt(c.slice(1), 16);

function paint(scene: Phaser.Scene, c: AClock): { pivot: { x: number; y: number }; len: number } {
  const g = scene.add.graphics().setDepth(6);
  const X = c.tx * T, Y = c.ty * T;
  const r = (x: number, y: number, w: number, h: number, col: string) => { g.fillStyle(hex(col), 1); g.fillRect(X + x, Y + y, w, h); };
  const disc = (cx: number, cy: number, rad: number, col: string) => { g.fillStyle(hex(col), 1); g.fillCircle(X + cx, Y + cy, rad); };
  const face = (cx: number, cy: number, rad: number) => {
    disc(cx, cy, rad + 1, c.brass); disc(cx, cy, rad, '#f1e8cf');
    r(cx, cy - rad + 1, 1, 1, '#555'); r(cx, cy + rad - 2, 1, 1, '#555'); r(cx - rad + 1, cy, 1, 1, '#555'); r(cx + rad - 2, cy, 1, 1, '#555');
    r(cx, cy - rad + 2, 1, rad - 1, '#222'); r(cx, cy, rad - 2, 1, '#222');
  };
  let pivot = { x: X + 8, y: Y + 10 }, len = 6;
  switch (c.kind) {
    case 'grandfather':                      // 16x32 tall case: hood, dial, trunk window with pendulum, plinth
      r(2, 0, 12, 4, c.dark); r(3, 1, 10, 2, c.wood); r(1, 4, 14, 1, c.dark);
      r(3, 5, 10, 9, c.wood); face(8, 9, 4);
      r(4, 15, 8, 13, c.dark); r(5, 16, 6, 11, '#2a1a10'); r(5, 16, 1, 11, '#4a3322');
      r(2, 28, 12, 4, c.dark); r(3, 28, 10, 2, c.wood);
      pivot = { x: X + 8, y: Y + 17 }; len = 8; break;
    case 'cuckoo':                           // chalet roof, little door, hanging weights
      r(1, 1, 14, 2, c.dark); r(3, 0, 10, 2, c.wood); r(2, 3, 12, 8, c.wood); r(3, 3, 10, 1, c.dark);
      face(8, 8, 3); r(7, 3, 2, 2, '#e8d9a0');
      r(4, 11, 1, 3, c.brass); r(4, 13, 2, 3, c.dark); r(11, 11, 1, 3, c.brass); r(10, 13, 3, 3, c.dark);
      pivot = { x: X + 8, y: Y + 11 }; len = 4; break;
    case 'banjo':                            // round head, narrow neck, flared base
      disc(8, 5, 5, c.dark); disc(8, 5, 4, c.brass); disc(8, 5, 3, '#f1e8cf');
      r(8, 5, 1, 2, '#222'); r(8, 5, 2, 1, '#222');
      r(7, 9, 3, 3, c.wood); r(6, 12, 5, 3, c.dark); r(7, 12, 3, 2, c.wood);
      pivot = { x: X + 8, y: Y + 10 }; len = 3; break;
    case 'regulator':                        // long thin case with round dial, glass pendulum window
      r(4, 1, 9, 14, c.dark); r(5, 2, 7, 12, c.wood); face(8, 6, 3);
      r(6, 10, 5, 4, '#2a1a10'); r(6, 10, 5, 1, c.brass);
      pivot = { x: X + 8, y: Y + 10 }; len = 3; break;
    case 'schoolhouse':                      // octagonal-ish dial with square drop
      disc(8, 6, 6, c.dark); disc(8, 6, 5, c.wood); face(8, 6, 4);
      r(5, 12, 6, 3, c.dark); r(6, 12, 4, 2, c.wood);
      pivot = { x: X + 8, y: Y + 12 }; len = 2; break;
    case 'mantel':                           // little console table + domed mantel clock
      r(1, 8, 14, 2, c.dark); r(2, 10, 2, 6, c.dark); r(12, 10, 2, 6, c.dark); r(4, 10, 8, 1, c.wood);
      r(4, 1, 8, 7, c.wood); r(5, 0, 6, 2, c.dark); face(8, 5, 2);
      pivot = { x: X + 8, y: Y + 8 }; len = 0; break;
  }
  return { pivot, len };
}

/** Paint all hallway clocks and start their ticking while Pam is near. Cleans itself up on scene shutdown. */
export function setupAntiqueClocks(scene: Phaser.Scene, getPam: () => { x: number; y: number } | undefined): void {
  const state = ANTIQUE_CLOCKS.map(c => {
    const { pivot, len } = paint(scene, c);
    let rod: Phaser.GameObjects.Graphics | undefined;
    if (len > 0) {
      rod = scene.add.graphics({ x: pivot.x, y: pivot.y }).setDepth(7);
      rod.fillStyle(hex(c.brass), 1); rod.fillRect(0, 0, 1, len); rod.fillCircle(0.5, len, 1.5);
    }
    return { c, rod, next: -1, n: 0, cx: (c.tx + 0.5) * T, cy: (c.ty + 0.5) * T };
  });
  const REACH = 150;
  const onUpdate = (time: number) => {
    const p = getPam();
    for (const s of state) {
      if (s.next < 0) s.next = time + s.c.phase * 1000;
      while (time >= s.next + 1000) s.next += 1000;      // never burst to catch up after a pause
      if (time < s.next) continue;
      s.next += 1000 + (Math.random() * 2 - 1) * 12;      // tiny drift so clocks never lock together
      s.n++;
      const dir = s.n % 2 ? 1 : -1;
      if (s.rod) scene.tweens.add({ targets: s.rod, angle: dir * 14, duration: 900, ease: 'Sine.easeInOut' });
      if (!p) continue;
      const d = Math.hypot(p.x - s.cx, p.y - s.cy);
      if (d > REACH) continue;
      const vol = Math.pow(1 - d / REACH, 1.6);
      playSfx(dir > 0 ? 'clockTick' : 'clockTock', { volume: vol, pitchVar: 0.08 + (s.c.phase * 0.1) });
    }
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, onUpdate);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, onUpdate));
}
