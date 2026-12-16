import Phaser from 'phaser';
import { Joe } from './Joe';
import type { JoeOpts } from './Joe';
import { makeAshleyTextures } from '../art/ashley';

/** Absurd shouted "the world is ending!" parody rants (silly, no real-world anything). */
const RANTS = [
  'THEY\'RE ORGANIZING!\nThe squirrels have a\nSPREADSHEET!',
  'WAKE UP, SHEEPLE!\nThe sprinklers know\nwhen you\'re watching!',
  'The thermostat is\nLYING! It says 72.\nIt is clearly 71.9!',
  'That Erté statue\nBLINKED! I saw it!\nDon\'t look at it!',
  'The hot tub is a\nPORTAL! To what?\nTO WARMER WATER!',
  'Raccoons are tiny\nlawyers in fur coats!\nOPEN YOUR EYES!',
  'WHO MOVED THE SPOON?!\nThis goes ALL the\nway to the drawer!',
  'Big Snake invented\nthe garden hose!\nLOOK IT UP!',
  'The mailbox says\n"No mail." That\'s\nWHAT THEY WANT!',
  'Every ceiling fan is\nSPYING! Spinning!\nSPINNING ON US!',
];

/** Sweet whimsical lines. */
const SWEET = [
  'Oh look, a butterfly!\nI love nature, and I\nlove rescuing turtles.',
  'I named every turtle\nI\'ve rescued. Gary is\nmy favorite.',
  'The grass is so soft.\nIt\'s like a big green\nhug for your feet.',
  'Did you hear the\nbirds? They\'re singing\njust for us.',
  'Flowers need friends.\nI talk to them. They\nare very good listeners.',
  'A ladybug landed on\nme! That means good\nluck and a snack.',
  'Murray is the best boy.\nI told him. He wagged\nso hard he spun.',
  'I\'d like to be a\ncloud. Just floating\naround, being fluffy.',
  'Frogs are just\nlittle green poets.\nBe nice to frogs!',
  'Every sunset is a\nfree show. No tickets,\njust snacks.',
];

/** Ashley: same wandering/talking NPC as Joe, with her own art. Talks alternate rant, sweet, rant... */
export class Ashley extends Joe {
  private rant = Math.random() < 0.5;
  private ri = Math.floor(Math.random() * RANTS.length);
  private si = Math.floor(Math.random() * SWEET.length);

  constructor(scene: Phaser.Scene, o: JoeOpts) {
    super(scene, { ...o, prefix: 'ashley', make: makeAshleyTextures });
  }

  override nextLine() {
    this.rant = !this.rant;
    if (this.rant) return RANTS[this.ri++ % RANTS.length];
    return SWEET[this.si++ % SWEET.length];
  }
}
