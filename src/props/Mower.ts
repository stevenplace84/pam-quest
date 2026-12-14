import Phaser from 'phaser';
import { makeMowerTextures, MOWED_GRASS } from '../art/mower';
import { playSfx } from '../audio/sfx';
import type { Interactable, Interactables } from '../interact';
import type { InputState } from '../input';
import type { Facing, Player } from '../Player';

// Easter egg: a parked sit-down mower in the lower-left corner, half hidden by a tree.
// E mounts (art: pam-mowon-*), Pam drives faster, grass she crosses gets a temporary mowed stripe
// (cleared on screen change), clippings fly out behind, E again dismounts and leaves it parked.
const PARK = { x: 84, y: 636 }; // feet-centre of the parked mower, world px (tree canopy overhangs it)
const FRAME_MS = 110, SPEED_MUL = 1.7, CELL = 8;
const LIGHT = '#5fae45';
const VEC: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
type State = 'parked' | 'mounting' | 'riding' | 'dismounting';
type Clip = { img: Phaser.GameObjects.Image; vx: number; vy: number; age: number };

export class Mower implements Interactable {
  state: State = 'parked';
  reach = 28;
  private img: Phaser.GameObjects.Image;
  private rt: Phaser.GameObjects.RenderTexture;
  private cx = PARK.x; private cy = PARK.y; // parked centre
  private t = 0; private engMs = 0; private clipMs = 0; private seen = false;
  private lastHp: number; private lastX = 0; private lastY = 0; private moving = false;
  private cells = new Set<number>();
  private clips: Clip[] = [];
  private screenKey = '';
  private dFacing: Facing = 'down';
  private onPost = () => this.render();

  constructor(private scene: Phaser.Scene, private pam: Player, interactables: Interactables,
    private say: (t: string) => void, private getScreen: () => { x: number; y: number }) {
    makeMowerTextures(scene);
    if (!scene.textures.exists('pam-mow-none')) scene.textures.createCanvas('pam-mow-none', 1, 1);
    this.rt = scene.add.renderTexture(0, 0, 1024, 704).setOrigin(0).setDepth(0.5);
    this.img = scene.add.image(0, 0, 'mow-parked-down').setOrigin(0);
    this.lastHp = pam.hp;
    if (/[?&]mower/.test(location.search)) { pam.x = PARK.x - 8; pam.y = PARK.y + 6; pam.facing = 'up'; } // debug: start beside it
    interactables.add(this);
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.onPost);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.onPost));
    this.render();
  }

  /** True while Pam is on/getting on/off the mower (doors are ignored then). */
  get active() { return this.state !== 'parked'; }
  get riding() { return this.state === 'riding'; }
  center() { return this.state === 'parked' ? { x: this.cx, y: this.cy } : { x: -999, y: -999 }; }

  onInteract() {
    if (this.state !== 'parked') return;
    const p = this.pam, nx = this.cx - 8, ny = this.cy - 12;
    if (!p.blocked(nx, ny)) { p.x = nx; p.y = ny; }
    this.dFacing = p.facing;
    this.state = 'mounting'; this.t = 0;
    p.silentSteps = true; p.pose = 'mow-none'; p.draw();
    this.lastHp = p.hp;
    playSfx('mower-start', { volume: 0.7 });
  }

  /** Runs every frame; returns true when it moved Pam this frame (the scene then skips her normal update). */
  update(dt: number, input: InputState, pressed: boolean): boolean {
    this.tickClips(dt);
    const p = this.pam;
    if (this.state === 'parked') return false;
    p.pose = 'mow-none';
    if (this.state === 'mounting') {
      this.t += dt;
      if (this.t >= 4 * FRAME_MS) {
        this.state = 'riding'; this.lastX = p.x; this.lastY = p.y; this.engMs = 0;
        if (!this.seen) { this.seen = true; this.say("Vroom vroom! Joe's going to be so jealous."); }
      }
    } else if (this.state === 'dismounting') {
      this.t += dt;
      if (this.t >= 4 * FRAME_MS) this.finishDismount();
    } else {
      if (p.hp < this.lastHp) { this.lastHp = p.hp; this.finishDismount(true); return true; } // ouch: hopped off
      if (pressed) { this.state = 'dismounting'; this.t = 0; playSfx('mower-stop', { volume: 0.7 }); return true; }
      this.drive(dt, input);
    }
    this.render();
    return true;
  }

  private drive(dt: number, input: InputState) {
    const p = this.pam;
    const key = `${this.getScreen().x},${this.getScreen().y}`;
    if (key !== this.screenKey) { this.screenKey = key; this.rt.clear(); this.cells.clear(); }
    p.update(dt * SPEED_MUL, { ...input, attack: false });
    this.dFacing = p.facing;
    this.moving = Math.abs(p.x - this.lastX) + Math.abs(p.y - this.lastY) > 0.01;
    this.lastX = p.x; this.lastY = p.y;
    this.engMs += dt;
    const every = this.moving ? 85 : 190;
    if (this.engMs >= every) { this.engMs = 0; playSfx('mower-putt', { volume: this.moving ? 0.5 : 0.25, pitchVar: 0.05 }); }
    if (!this.moving) return;
    this.stripe();
    this.clipMs += dt;
    if (this.clipMs >= 45) { this.clipMs = 0; this.spawnClip(); }
  }

  private stripe() {
    const f = this.pam.feet, horiz = this.dFacing === 'left' || this.dFacing === 'right';
    const hex = (s: string) => Phaser.Display.Color.HexStringToColor(s).color;
    for (let cx = Math.floor((f.x - 8) / CELL); cx <= Math.floor((f.x + 7) / CELL); cx++)
      for (let cy = Math.floor((f.y - 8) / CELL); cy <= Math.floor((f.y + 7) / CELL); cy++) {
        const id = cx + cy * 4096;
        if (this.cells.has(id)) continue;
        const tx = Math.floor((cx * CELL + 4) / 16), ty = Math.floor((cy * CELL + 4) / 16);
        if (this.pam.surfaceAt(tx, ty) !== 'grass') continue;
        this.cells.add(id);
        this.rt.fill(hex((horiz ? cy : cx) % 2 ? MOWED_GRASS : LIGHT), 0.85, cx * CELL, cy * CELL, CELL, CELL);
      }
  }

  private spawnClip() {
    const f = this.pam.feet, [dx, dy] = VEC[this.dFacing], r = Math.random;
    const img = this.scene.add.image(f.x - dx * 10 + (r() - 0.5) * 8, f.y - dy * 10 + (r() - 0.5) * 6 - 4, `mowclip-${Math.floor(r() * 3)}`).setDepth(10.6);
    this.clips.push({ img, vx: -dx * (40 + r() * 30) + (dy ? (r() - 0.5) * 60 : 0), vy: -dy * (40 + r() * 30) - 30 - r() * 20 + (dx ? (r() - 0.5) * 30 : 0), age: 0 });
  }

  private tickClips(dt: number) {
    for (const c of this.clips) {
      c.age += dt; c.vy += 150 * dt / 1000;
      c.img.x += c.vx * dt / 1000; c.img.y += c.vy * dt / 1000;
      c.img.setAlpha(Math.max(0, 1 - c.age / 450));
    }
    this.clips = this.clips.filter(c => c.age < 450 || (c.img.destroy(), false));
  }

  private finishDismount(instant = false) {
    const p = this.pam, f = p.feet;
    this.cx = f.x; this.cy = f.y;
    const face = this.dFacing, [fx, fy] = VEC[face];
    // step off behind the mower (or to a side if that's blocked)
    for (const [dx, dy] of [[-fx, -fy], [fy, fx], [-fy, -fx], [fx, fy]]) {
      const nx = p.x + dx * 18, ny = p.y + dy * 18;
      if (!p.blocked(nx, ny)) { p.x = nx; p.y = ny; p.facing = (dx < 0 ? 'right' : dx > 0 ? 'left' : dy < 0 ? 'down' : 'up'); break; }
    }
    p.pose = null; p.silentSteps = false; p.draw();
    this.state = 'parked'; this.moving = false;
    if (instant) playSfx('mower-stop', { volume: 0.5 });
    this.render();
  }

  private render() {
    const p = this.pam, dir = this.dFacing, side = dir === 'left' || dir === 'right', d = side ? 'side' : dir;
    const flip = dir === 'left';
    if (this.state === 'parked') {
      this.img.setTexture(`mow-parked-${d}`).setFlipX(flip).setPosition(Math.round(this.cx - 12), Math.round(this.cy - 20))
        .setDepth(p.feet.y > this.cy ? 9 : 11);
      return;
    }
    let key: string;
    if (this.state === 'mounting') key = `pam-mowon-${d}-${Math.min(3, Math.floor(this.t / FRAME_MS))}`;
    else if (this.state === 'dismounting') key = `pam-mowon-${d}-${Math.max(0, 3 - Math.floor(this.t / FRAME_MS))}`;
    else key = `pam-mow-${d}-${this.moving ? Math.floor(performance.now() / 90) % 4 : 0}`;
    this.img.setTexture(key).setFlipX(flip).setPosition(Math.round(p.x) - 4, Math.round(p.y) - 8).setDepth(10.2);
  }
}
