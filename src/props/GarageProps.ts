import Phaser from 'phaser';
import { playSfx } from '../audio/sfx';
import '../audio/garageSfx';
import { addAppliance } from './Appliance';
import { drawMiniFridge, MINI_W, MINI_H, MINI_FRAMES } from '../art/garage';

// E-interactions for the garage (map/interiors.ts 'garage' setup hook; furniture positions are in art/garage.ts GARAGE_BLOCKS).
// Gas pumps ding, machine tools whir with sparks, drawers slide, stools squeak, the bar clinks. Lines are <=28 chars x 3.
interface Api { interactables: { add(i: any): any }; dialog: { open(t: string, top?: boolean): void } }
const T = 16;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const rot = (lines: string[]) => { let n = 0; return () => lines[n++ % lines.length]; };

export function setupGarageProps(scene: Phaser.Scene, api: Api) {
  const sparks = (x: number, y: number, n = 10, color = 0xffd060) => {
    for (let i = 0; i < n; i++) {
      const s = scene.add.rectangle(x, y, 1, 1, color).setDepth(22);
      scene.tweens.add({ targets: s, x: x + rnd(-14, 14), y: y + rnd(-14, 4), alpha: 0, duration: 300 + rnd(0, 250), delay: i * 30, ease: 'Quad.easeOut', onComplete: () => s.destroy() });
    }
  };
  const shake = (x: number, y: number, w: number, h: number) => { // a quick rumble of a glow over the machine
    const g = scene.add.rectangle(x, y, w, h, 0xffffff, 0.18).setDepth(21);
    scene.tweens.add({ targets: g, alpha: 0, x: x + 1, duration: 600, yoyo: false, onComplete: () => g.destroy() });
  };
  const glow = (x: number, y: number, color: number) => {
    const g = scene.add.circle(x, y, 9, color, 0.5).setDepth(21);
    scene.tweens.add({ targets: g, alpha: 0, scale: 2, duration: 600, onComplete: () => g.destroy() });
  };
  const spot = (tx: number, ty: number, tw: number, th: number, reach: number, fn: () => void) =>
    api.interactables.add({ center: () => ({ x: (tx + tw / 2) * T, y: (ty + th / 2) * T }), reach, onInteract: fn });
  const say = (text: string) => api.dialog.open(text);

  // gas pumps
  const texaco = rot(['A dime a gallon! Wait,\nthe dial only goes to 49¢.', 'Texaco Ethyl. Joe says it\nstill smells like 1955.', 'Pam pretends to fill up.\nShe is very convincing.']);
  spot(9, 1, 1, 2, 28, () => { playSfx('pumpDing'); glow(9.5 * T, 2.4 * T, 0xffffff); say(texaco()); });
  const mobil = rot(['Mobilgas! The red horse\nrearing up. Pegasus!', 'The price wheels spin to\n$0.00. Free gas!', 'Joe keeps this pump "for\nthe look". Mostly.']);
  spot(17, 1, 1, 2, 28, () => { playSfx('pumpDing'); glow(17.5 * T, 2.4 * T, 0xffe060); say(mobil()); });

  // machine tools
  const mill = rot(['The Bridgeport mill.\nJoe says "don\'t touch".', 'It hums happily. Pam is\nnot cleared to operate it.']);
  spot(12, 1, 2, 2, 28, () => { playSfx('motorWhir'); shake(13 * T, 2 * T, 28, 22); sparks(13 * T, 2.6 * T, 6, 0xc8ccd0); say(mill()); });
  const lathe = rot(['The lathe spins round\nand round. Shiny curls!', 'Metal shavings fly!\nSafety glasses, Pam!']);
  spot(1, 4, 2, 2, 28, () => { playSfx('motorWhir'); playSfx('sparkFizz'); sparks(2.2 * T, 5.2 * T, 14); say(lathe()); });
  const saw = rot(['The antique band saw.\nOlder than Joe. Almost.', 'Drill press, band saw, oil\ncan. A tidy corner!']);
  spot(1, 7, 2, 3, 28, () => { playSfx('sawBuzz'); sparks(2 * T, 9 * T, 8, 0xe8c070); say(saw()); });

  // drawers and chests
  const chest = rot(['Joe\'s wooden machinist\nchest. Tiny perfect drawers.', 'Inside: calipers, and a\nsandwich from 1998. Yikes.']);
  spot(14, 1, 2, 2, 28, () => { playSfx('drawer'); say(chest()); });
  const red = rot(['The red Craftsman chest.\nEvery drawer is labeled.', 'One drawer is just\nsockets. Hundreds of them.']);
  spot(29, 1, 2, 2, 28, () => { playSfx('drawer'); say(red()); });
  const cab = rot(['Black cabinets full of\ngadgets and old consoles.', 'A retro console blinks.\nPam wants to play it.']);
  spot(1, 1, 4, 2, 30, () => { playSfx('drawer'); say(cab()); });
  const files = rot(['A gray metal file cabinet.\nIt is labeled "Taxes. Ugh."']);
  spot(6, 8, 1, 2, 26, () => { playSfx('drawer'); say(files()); });

  // workbench, table, fan
  const bench = rot(['The butcher-block bench.\nJoe\'s keyboard, and crumbs.', 'Something is half built.\nIt will stay half built.']);
  spot(5, 1, 4, 1, 34, () => { playSfx('tick'); say(bench()); });
  const table = rot(['Round table, four tan\nstools. The think tank.', 'Pam spins a stool. It\nsqueaks in a friendly way.']);
  spot(7, 5, 3, 3, 34, () => { playSfx('squeak'); say(table()); });
  const fan = rot(['A black box fan. It blows\nher hair back. Whoosh!']);
  spot(7, 9, 1, 1, 26, () => {
    playSfx('fanWhir');
    for (let i = 0; i < 5; i++) { const l = scene.add.rectangle(7.9 * T, 9.3 * T + i * 2, 6, 1, 0xffffff, 0.5).setDepth(22); scene.tweens.add({ targets: l, x: l.x + 20, alpha: 0, duration: 450, delay: i * 70, onComplete: () => l.destroy() }); }
    say(fan());
  });

  // mini fridge behind the bar (tile 27,1): face it from the west (x26,y1)
  addAppliance(scene, api, {
    x: 27 * T, y: 14, w: MINI_W, h: MINI_H, key: 'garage-minifridge', frames: MINI_FRAMES, draw: (c, i) => drawMiniFridge(c, i),
    center: { x: 27.5 * T, y: 1.6 * T }, reach: 26, frameMs: 110,
    lines: ['A single Coors Light.\nIce cold.', 'Pam: "It\'s 5 o\'clock\nsomewhere."', 'Another Coors Light!\nJoe restocks fast.', 'Pam: "Just one."\nPam: "Okay, two."', 'Empty! Joe restocks at\nnoon. Probably.'],
    sfxOpen: () => playSfx('fridgeOpen'), sfxHold: () => playSfx('canPop'), sfxClose: () => playSfx('fridgeClose'),
  });

  // right screen: barrel, bar, stools
  const barrel = rot(['A Texaco barrel. Knock\nknock. Nobody home.', 'Empty! Pam checks twice.']);
  spot(19, 3, 1, 1, 26, () => { playSfx('barrel'); say(barrel()); });
  const bar = rot(['The wood bar! Joe pours\nPam a tall root beer.', 'Cheers! Clink! The sign\nsays "Joe\'s Place".', 'No tab, no tips, no\nproblems. Best bar ever.']);
  spot(21, 2, 8, 2, 36, () => { playSfx('clink'); glow(25 * T, 3.2 * T, 0xffe0a0); say(bar()); });
  [22, 24, 26].forEach(x => spot(x, 4, 1, 1, 24, () => { playSfx('squeak'); say('The barstool spins!\nWeeeee!'); }));
}
