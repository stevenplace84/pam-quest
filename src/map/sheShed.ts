import Phaser from 'phaser';
import type { Interior } from './interiors';
import type { Block } from './blocks';
import { playSfx } from '../audio/sfx';
import { applianceState } from '../props/Appliance';

// She-shed interior (photo: reference/she-shed-interior.png). Half-size room: 10x9 tiles inside one screen
// (x3..12, y2..10), the rest of the screen is blacked out. Back wall rows y2-4 are painted wall; floor y5..9.
// The purple daybed hangs on ropes and sways (tween). Original art only.
const RX = 3, RY = 2, RW = 10, RH = 9;
const BED = { x: 6, y: 5, w: 4, h: 2 }; // solid tile rect under the swaying bed

function rows(): string[] {
  const out: string[] = [];
  for (let y = 0; y < 11; y++) {
    let r = '';
    for (let x = 0; x < 16; x++) {
      const inside = x >= RX && x < RX + RW && y >= RY && y < RY + RH;
      const edge = x === RX || x === RX + RW - 1 || y === RY || y === RY + RH - 1;
      r += !inside ? '0' : y === RY + RH - 1 && (x === 7 || x === 8) ? 'E' : edge || y < 5 ? '#' : '.';
    }
    out.push(r);
  }
  return out;
}

const blk = (x: number, y: number, w: number, h: number, label: string): Block =>
  ({ x, y, w, h, color: '#8a6a4a', label, solid: true, painted: true } as Block);


type C2 = CanvasRenderingContext2D;
const R = (c: C2, col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(x, y, w, h); };

function paintRoom(c: C2) {
  // back wall: cream, soft shade toward the floor
  R(c, '#efe6d0', 0, 0, 160, 48); R(c, '#e2d8bf', 0, 40, 160, 8); R(c, '#cbbf9f', 0, 47, 160, 1);
  R(c, '#3b2a22', 0, 0, 160, 4); // ceiling beam
  // side walls (wood trim) + bottom wall
  for (const x of [0, 144]) { R(c, '#a88a5e', x, 0, 16, 144); R(c, '#6e5236', x + (x ? 0 : 15), 0, 1, 144); R(c, '#d8c9a2', x + (x ? 4 : 0), 0, 12, 4); }
  R(c, '#7a5c3a', 0, 128, 160, 16); R(c, '#5a432b', 0, 128, 160, 2);
  R(c, '#9bc486', 64, 128, 32, 16); R(c, '#cfe6b8', 64, 128, 32, 3); // doorway out to the green yard
  // floor: light wood planks
  for (let y = 48; y < 128; y += 8) {
    R(c, y % 16 ? '#caa874' : '#d3b27e', 16, y, 128, 8); R(c, '#a98a58', 16, y, 128, 1);
    for (let x = 16 + ((y / 8) * 29) % 40; x < 144; x += 40) R(c, '#a98a58', x, y, 1, 8);
  }
  R(c, '#00000022', 16, 48, 128, 3);
  // two dark wall shelves
  for (const [sy, x0, w] of [[19, 52, 56], [35, 52, 56]]) { R(c, '#3a2c26', x0, sy, w, 3); R(c, '#241a16', x0, sy + 3, w, 1); }
  // top shelf: black cat statue, bronze figurine, lantern
  R(c, '#1c1a1e', 58, 11, 6, 8); R(c, '#1c1a1e', 58, 8, 2, 3); R(c, '#1c1a1e', 62, 8, 2, 3); R(c, '#c8a24a', 59, 11, 1, 1); R(c, '#c8a24a', 62, 11, 1, 1);
  R(c, '#8a5a2a', 72, 9, 3, 10); R(c, '#b87c3c', 72, 9, 3, 2); R(c, '#8a5a2a', 70, 12, 7, 2);
  R(c, '#c9a45a', 86, 12, 8, 7); R(c, '#4a3a22', 87, 9, 6, 3); R(c, '#e8d08a', 88, 14, 4, 3); R(c, '#4a3a22', 89, 7, 2, 2);
  R(c, '#3a2c26', 98, 15, 8, 4); R(c, '#3a2c26', 96, 13, 3, 3); // reclining jackal statue
  // lower shelf: books + small vase
  for (const [x, col, h] of [[90, '#2f5d62', 10], [93, '#8a3a3a', 12], [96, '#d8b050', 9], [99, '#3a4a7a', 11]] as const) R(c, col, x, 35 - h, 3, h);
  R(c, '#7a8a8a', 58, 27, 6, 8); R(c, '#9ab0a8', 59, 25, 4, 3);
  // chandelier crystal at the top
  R(c, '#555', 70, 4, 1, 3); R(c, '#bfe0f0', 68, 7, 5, 1);
  for (const x of [67, 69, 71, 73]) { R(c, '#e8f6ff', x, 8, 1, 5); R(c, '#9acbe0', x, 13, 1, 1); }
  // framed night city street painting (right wall)
  R(c, '#2a1c14', 112, 10, 28, 26); R(c, '#14214a', 114, 12, 24, 22); R(c, '#223a6e', 114, 26, 24, 8);
  for (const [x, y] of [[116, 18], [120, 16], [124, 20], [128, 15], [132, 19], [135, 17], [118, 24], [126, 25], [133, 24]]) R(c, '#ffd060', x, y, 2, 2);
  R(c, '#ffe9a0', 121, 28, 2, 6); R(c, '#10142a', 114, 30, 24, 2);
  // dried red-flower vases on both sides of the bed (tiles 5 and 10 on row 5) + oscillating fan
  for (const vx of [34, 114]) {
    R(c, '#5a3a2a', vx + 3, 62, 6, 2); R(c, '#4a2f22', vx + 2, 56, 8, 7); R(c, '#7a5238', vx + 3, 57, 2, 5);
    for (const [dx, dy, col] of [[2, 40, '#9a3a2a'], [5, 36, '#b04a34'], [8, 42, '#8a2a24'], [10, 38, '#a83c2c'], [4, 46, '#7a2a26'], [7, 34, '#b8503a']] as const) {
      R(c, '#5a4a2a', vx + dx + 1, 50, 1, 6); R(c, col, vx + dx, 38 + (dy % 9), 3, 3);
    }
  }
  R(c, '#2a2a2e', 132, 60, 8, 4); R(c, '#3a3a40', 134, 52, 4, 8); R(c, '#2a2a2e', 129, 50, 10, 8); R(c, '#aab0b8', 131, 52, 6, 4);
  // papyrus in stone pots by the entrance
  for (const px of [18, 130]) {
    R(c, '#8a8a7c', px, 118, 12, 10); R(c, '#a7a798', px, 118, 12, 2); R(c, '#6c6c60', px, 126, 12, 2);
    for (let i = 0; i < 9; i++) {
      const dx = (i - 4) * 2.2, top = 100 - ((i * 7) % 12);
      c.strokeStyle = i % 2 ? '#5f9a3a' : '#3f7a2a'; c.lineWidth = 1; c.beginPath(); c.moveTo(px + 6, 118); c.lineTo(px + 6 + dx, top); c.stroke();
      R(c, '#7fb84a', px + 6 + dx - 1, top - 1, 3, 1);
    }
  }
}

/** 64x76 bed texture: pivot at top center; two ropes, lavender frame, purple cushion, teal patterned pillows. */
function paintBed(c: C2) {
  R(c, '#b9a07a', 5, 0, 2, 48); R(c, '#d8c29a', 5, 0, 1, 48); R(c, '#b9a07a', 57, 0, 2, 48); R(c, '#d8c29a', 57, 0, 1, 48);
  R(c, '#4a3a26', 3, 44, 6, 3); R(c, '#4a3a26', 55, 44, 6, 3);
  R(c, '#00000033', 2, 70, 60, 6);
  R(c, '#b9a4dc', 1, 56, 62, 16); R(c, '#cdbbea', 1, 56, 62, 2); R(c, '#8f7ab8', 1, 68, 62, 4); // lavender frame
  R(c, '#6d3fb0', 2, 47, 60, 11); R(c, '#8a5fd0', 2, 47, 60, 2); R(c, '#5a3296', 2, 56, 60, 2); // purple cushion
  for (const px of [4, 18]) { // teal patterned pillows
    R(c, '#2f8590', px, 40, 15, 12); R(c, '#4aa6b0', px, 40, 15, 2);
    for (let y = 43; y < 51; y += 3) for (let x = px + 2; x < px + 14; x += 4) { R(c, '#164a6a', x, y, 2, 2); R(c, '#9ad8d8', x + 1, y + 1, 1, 1); }
  }
  R(c, '#d8cdb8', 36, 48, 20, 2); // open book
}

export const SHE_SHED: Interior = {
  id: 'she-shed', name: 'SHE-SHED', screensX: 1, screensY: 1, rows: rows(), floor: '#caa874', spawn: { x: 7, y: 9 },
  blocks: [blk(BED.x, BED.y, BED.w, BED.h, 'bed'), blk(5, 5, 1, 1, 'vase'), blk(10, 5, 1, 1, 'vase'), blk(11, 5, 1, 1, 'fan'),
    blk(4, 9, 1, 1, 'papyrus'), blk(11, 9, 1, 1, 'papyrus')],
  setup(scene, api) {
    for (const k of ['sheshed-room', 'sheshed-bed']) if (scene.textures.exists(k)) scene.textures.remove(k);
    const room = scene.textures.createCanvas('sheshed-room', RW * 16, RH * 16)!; paintRoom(room.getContext()); room.refresh();
    const bed = scene.textures.createCanvas('sheshed-bed', 64, 76)!; paintBed(bed.getContext()); bed.refresh();
    scene.add.image(RX * 16, RY * 16, 'sheshed-room').setOrigin(0).setDepth(1);
    // pivot at the ceiling hook; sway x + a little rotation, looping forever
    const px = (BED.x + BED.w / 2) * 16, py = RY * 16 + 4;
    const sprite = scene.add.image(px, py, 'sheshed-bed').setOrigin(0.5, 0).setDepth(2);
    scene.tweens.add({ targets: sprite, angle: { from: -3.5, to: 3.5 }, duration: 1900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // E on the bed: Pam hops on and rides the sway; any button hops her off in front of the bed.
    let riding = false, armed = false;
    const pam = (scene as any).pam as { x: number; y: number; facing: string; pose: string | null; draw(): void; controls: { read(): any } };
    const seat = () => {
      const a = Phaser.Math.DegToRad(sprite.angle), d = 50;
      pam.x = px - Math.sin(a) * d - 8; pam.y = py + Math.cos(a) * d - 14; pam.draw();
    };
    const hopOff = () => {
      riding = false; applianceState.busy = false;
      pam.x = 7 * 16 + 4; pam.y = 7 * 16 + 2; pam.facing = 'down'; pam.draw(); playSfx('blip');
    };
    const onUpdate = () => {
      if (!riding) return;
      seat();
      const i = pam.controls.read(), any = i.up || i.down || i.left || i.right || i.attack || i.interact || i.item;
      if (!any) armed = true; else if (armed) hopOff();
    };
    scene.events.on(Phaser.Scenes.Events.UPDATE, onUpdate);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { scene.events.off(Phaser.Scenes.Events.UPDATE, onUpdate); riding = false; applianceState.busy = false; });
    api.interactables.add({
      center: () => ({ x: px, y: (BED.y + BED.h) * 16 }), reach: 30,
      onInteract: () => { riding = true; armed = false; applianceState.busy = true; pam.facing = 'down'; pam.pose = null; playSfx('blip'); seat(); },
    });
  },
};
