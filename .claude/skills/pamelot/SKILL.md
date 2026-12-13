---
name: pamelot
description: Shortcuts for working on the Pamelot Phaser game: add sprites, NPCs/enemies, scenes or test pages, and run a headless screenshot check. Use before any code change in this repo.
---

Start by reading `CLAUDE.md` (layout, grid, pending PRs). Then use the recipe below and read only the files it names.

## Screenshot check (always do this before a PR)
`npm run smoke -- index.html /tmp/check.png --keys=Enter,ArrowRight:800` then Read the PNG. Exit code 1 = console error. For a standalone page pass its html name (e.g. `boss.html`). Copy the final PNG to `/mnt/project-files/screenshots/`.
Door/interior data check: `npm test` (fast, no browser); run it after changing doors, interiors or house layout.

## Add a sprite or animation
1. Make a new `src/art/<name>.ts` exporting frames as string-art (`Record<string, string[]>`, one char per pixel, `.` transparent, a palette map of char to color) like `src/art/pam.ts`. Rich palette is fine.
2. In the scene's `create()` call `makePixelTexture(this, '<name>-<frame>', art)`. Prefix texture keys with the feature name.
3. Animate by swapping the image texture from elapsed time (see `Player.draw`) or `this.anims.create` if frames are many.
For photo-based larger art, generate PNGs with a Python/PIL script in `/mnt/project-files/assets/<thing>/` and load via `this.load.image` from `public/`.

## Add an NPC or enemy
1. New file `src/npc/<Name>.ts` (or `src/enemies/`): a class taking `(scene, tileX, tileY)`, creating its image at `tile*16`, an `update(dt)`, and `get rect()` for collisions. Use `rectHitsWall` from `src/map/overworld.ts` for walking.
2. Spawn it from `OverworldScene.create()` with one line, and call `update` from the scene `update()`. Keep these additions to a few lines (merge hotspot).
3. Talking: use `ui/DialogBox.ts` (`open(text, top?)`/`close()`); see `npc/Murray.ts` for an NPC that talks when Pam pokes it. Don't write a second dialogue box.
4. Damage/attacks: the spoon hitbox is in front of `Player.facing` during the 250ms swing.

## Add a scene or standalone test page
- Scene: `src/scenes/<Name>Scene.ts` extends `Phaser.Scene` with a unique key; register it in the scene list in `src/main.ts`; switch with `this.scene.start('key')`.
- Test page (for boss/enemy tuning, see PR 5 `boss.html`): new `<name>.html` + `src/<name>.ts` creating its own `Phaser.Game`, and add it to `build.rollupOptions.input` in `vite.config.ts`. Test it with `npm run smoke -- <name>.html`.

## Change the map
Edit `/mnt/project-files/assets/overworld-draft.py`, run it, `tools/sync-map.sh`, smoke test. Only change what Steve points at.

## Open a PR
Branch from latest `origin/main`, small diff, `npm run typecheck`, smoke screenshot, PR body from `.github/pull_request_template.md`.

## After your PR merges
Report new/renamed files, changed constants/keys, new scripts in your final reply (the docs thread updates `CLAUDE.md` and this skill only if needed). If your PR makes a line in `CLAUDE.md` wrong, fix it in the same PR.
