import type Phaser from 'phaser';
import type { Player } from '../Player';
import type { Murray } from '../npc/Murray';
import type { Celebrate } from '../props/Celebrate';
import type { DialogBox } from '../ui/DialogBox';

/** What the overworld scene hands to story modules (set once in OverworldScene.create). */
export interface OverworldCtx { scene: Phaser.Scene; pam: Player; murray: Murray; celebrate: Celebrate; dialog: DialogBox }
let ctx: OverworldCtx | null = null;
export function setOverworldCtx(c: OverworldCtx | null) { ctx = c; }
export function getOverworldCtx(): OverworldCtx | null { return ctx; }
