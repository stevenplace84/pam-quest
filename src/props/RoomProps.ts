import Phaser from 'phaser';
import { playSfx } from '../audio/sfx';
import '../audio/garageSfx';
import '../audio/roomSfx';
import { HATS, hatState, makeHatTextures } from '../art/hats';
import { applianceState } from './Appliance';

// E-interactions for the master bedroom, guest bedroom and dining room (global house tiles; see art/masterBed.ts,
// art/guestBed.ts, art/dining.ts for the matching furniture blocks). Called from the house setup hook.
// Lamps toggle a warm glow; the rest ding, creak, boing or clink with a dialog line (<=28 chars x 3).
interface Api { interactables: { add(i: any): any }; dialog: { open(t: string, top?: boolean): void } }
const T = 16;
const rot = (lines: string[]) => { let n = 0; return () => lines[n++ % lines.length]; };

export function setupRoomProps(scene: Phaser.Scene, api: Api) {
  const say = (t: string) => api.dialog.open(t);
  const spot = (tx: number, ty: number, tw: number, th: number, reach: number, fn: () => void) =>
    api.interactables.add({ center: () => ({ x: (tx + tw / 2) * T, y: (ty + th / 2) * T }), reach, onInteract: fn });
  const puff = (x: number, y: number, text: string, color = '#ffffff') => {
    const z = scene.add.text(x, y, text, { fontSize: '8px', color, stroke: '#000', strokeThickness: 2 }).setOrigin(0.5).setDepth(22).setResolution(3);
    scene.tweens.add({ targets: z, y: y - 14, alpha: 0, duration: 800, onComplete: () => z.destroy() });
  };
  const glow = (x: number, y: number, color: number) => {
    const g = scene.add.circle(x, y, 9, color, 0.5).setDepth(21);
    scene.tweens.add({ targets: g, alpha: 0, scale: 2, duration: 600, onComplete: () => g.destroy() });
  };
  /** A lamp or nightstand light: E toggles a warm pool of light that stays on. */
  const lamp = (tx: number, ty: number, label: string) => {
    let on: Phaser.GameObjects.Arc | undefined;
    const cx = (tx + 0.5) * T, cy = (ty + 0.2) * T;
    spot(tx, ty, 1, 1, 26, () => {
      playSfx('lampClick');
      if (on) { on.destroy(); on = undefined; say(`${label} clicks off.\nCozy and dark.`); }
      else { on = scene.add.circle(cx, cy, 28, 0xffe0a0, 0.28).setDepth(20).setBlendMode(Phaser.BlendModes.ADD); say(`${label} clicks on.\nWarm and golden.`); }
    });
    scene.events.once('shutdown', () => { on = undefined; });
  };

  /** Hat box stack: E pulls out the next of 5 hats and Pam wears it; E again puts it back (art/hats.ts). */
  const HAT_LINES = [
    'A wide straw sun hat!\nPam: "Ready for the beach."',
    'A cowboy hat. Pam tips it:\n"Howdy, grandkids!"',
    'A Derby fascinator! Pam:\n"I pick the horse named Pam."',
    'A cozy beanie with a pom.\nPam feels 12 years old.',
    'A wizard hat! Pam: "I\ncast Cookies. It is super effective."',
  ];
  const hatBoxes = (tx: number, ty: number, tw: number, th: number, reach: number) => {
    makeHatTextures(scene);
    spot(tx, ty, tw, th, reach, () => {
      if (applianceState.busy) return;
      const cx = (tx + tw / 2) * T, cy = (ty + th / 2) * T;
      playSfx('hatbox');
      if (hatState.worn !== null) {
        const n = HATS[hatState.worn].name; hatState.worn = null;
        puff(cx, cy, '✦', '#ffe8a0');
        say(`Pam puts the ${n}\nback in its box.`);
        return;
      }
      const i = hatState.next; hatState.next = (i + 1) % HATS.length;
      const pop = scene.add.image(cx, cy, `hat-${i}`).setDepth(22);
      scene.tweens.add({ targets: pop, y: cy - 18, alpha: 0, duration: 450, onComplete: () => pop.destroy() });
      hatState.worn = i;
      say(HAT_LINES[i]);
    });
  };

  // ---- master bedroom ----
  const bed = rot(['The big black lattice bed\nwith the yellow quilt.', 'Pam gives the mattress a\nlittle test bounce. Boing!', 'Not now, Pam! The kids\nare waiting on presents.']);
  spot(7, 39, 3, 4, 30, () => { playSfx('springs'); puff(8.5 * T, 40 * T, 'z'); say(bed()); });
  lamp(6, 42, 'The bedside lamp');
  lamp(10, 42, 'The other lamp');
  const dresser = rot(['The black dresser with its\ngiant mirror. Looking good!', 'Pam fixes her hair. The\nauburn curls behave. Mostly.']);
  spot(4, 34, 4, 1, 32, () => { playSfx('sparkle'); glow(6 * T, 35.2 * T, 0xffffff); say(dresser()); });
  const chest = rot(['A tall five-drawer chest.\nSweaters, mostly.', 'The top drawer holds nothing\nbut spare reading glasses.']);
  spot(10, 34, 2, 1, 28, () => { playSfx('drawer'); say(chest()); });
  hatBoxes(14, 41, 1, 2, 26);
  const ottoman = rot(['The leather ottoman at the\nfoot of the bed.', 'It holds spare blankets.\nAnd one old bowling trophy.']);
  spot(7, 38, 3, 1, 28, () => { playSfx('lid'); say(ottoman()); });

  // ---- guest bedroom (room origin tile 33,34) ----
  const gbed = rot(['The brass-and-iron guest\nbed. Fresh sheets!', 'The pillow is plump. Pam\nwonders who will visit.']);
  spot(36, 39, 3, 4, 30, () => { playSfx('springs'); puff(37.5 * T, 40 * T, 'z'); say(gbed()); });
  lamp(39, 42, 'The bookcase lamp');
  hatBoxes(46, 34, 1, 4, 30);
  const quilts = rot(['A ladder of quilts on the\nwall. Each one handmade.', 'Pam admires the stitches.\n"Sixty to the inch!"']);
  spot(33, 35, 1, 3, 28, () => { playSfx('lid'); say(quilts()); });
  const bin = rot(['A blue bin of wrapping\npaper. Gift prep station!', 'Pam wraps a present in two\nseconds flat. Pro move.']);
  spot(33, 41, 1, 2, 28, () => { playSfx('hatbox'); puff(33.5 * T, 41.5 * T, '🎁'); say(bin()); });

  // ---- dining room ----
  const table = rot(['The round dining table\nseats six. Set for guests!', 'Pam sets out the good\nplates. Clink clink clink.', 'No present on the table.\nShe checks the napkins.']);
  spot(20, 3, 3, 3, 34, () => { playSfx('plates'); say(table()); });
  const buffet = rot(['The buffet table, with\nplatters under glass domes.', 'A single deviled egg is\nleft. Pam is tempted.']);
  spot(17, 3, 1, 5, 28, () => { playSfx('cabinet'); say(buffet()); });
  const mantel = rot(['A small wooden mantel\ntable under the clock.', 'A dish of peppermints sits\nthere. Pam takes one.']);
  spot(29, 1, 2, 1, 28, () => { playSfx('tick'); say(mantel()); });
  const cabinet = rot(['The antique cabinet. The\nglass rattles when it opens.', 'Inside: fancy china no one\never uses. Seriously.']);
  spot(30, 8, 2, 3, 30, () => { playSfx('cabinet'); glow(31 * T, 9.5 * T, 0xffe8b0); say(cabinet()); });
  [25, 26].forEach(x => spot(x, 9, 1, 1, 22, () => { playSfx('squeak'); say('A bar stool at the island.\nIt spins! Wheee!'); }));
}
