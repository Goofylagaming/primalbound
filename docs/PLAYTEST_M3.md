# Primalbound World M3 — Mosswatch Reborn

Extract the complete Windows ZIP into a NEW folder. Close M1/M2 and run
PrimalboundWorld.exe. No Godot, Java, server or account installation is needed.
The HUD identifies M3 / MOSSWATCH REBORN. This is an unsigned development build.

## What changed
- Imported skinned KayKit explorer and keeper, and Quaternius velociraptors and
  T-Rex boss model. These are licensed CC0 starting assets, not bespoke final art.
- Real skeletal idle/run/attack/death animations. Gathering uses a general
  pickup animation; it is not yet a complete tool-specific animation library.
- Crafted spear attached to the right-hand bone; model demonstration weapons
  are hidden. Original hunter texture palette uses forest/moss colours.
- Attack damage occurs after wind-up. Moving away cancels a pending player hit.
- Original timber outpost structures, pitched shelter, lanterns, fire animation,
  dirt path, ground shader, low-poly vegetation and improved resource silhouettes.
- Baked navigation around solid buildings, tree trunks and boulders. Explorer,
  Ember and enemies use navigation paths. Roof clicks resolve to walkable ground.
- Foreground tree canopies and lodge roofs cut away when obscuring the explorer,
  Ember or selected enemy. This is a simple cutaway, not a full camera-collision system.
- Hover highlight, combat-target ring, damage numbers and original synthesized
  footstep, harvest, crafting, impact, healing and victory sounds. M toggles sound.

## Controls
Left click: move/interact/attack. Right-drag: rotate camera. Wheel: zoom.
H: use Field Dressing. I: satchel. J: quest journal. M: sound on/off.
F5: save. F9: load. Esc: pause/menu. Sound is also switchable in the pause menu.

## First test route
1. Talk to Keeper Mara. Gather 3 Mosswood Fibre, 2 Mosswood and 2 Flint.
2. Visit the Workbench. Craft the spear and check it appears in the explorer's
   hand. It should move with the arm during travel and attacking.
3. Follow the amber trail. Defeat the two Scrub Stalkers with Ember assisting.
   Click empty ground to disengage; unfinished strikes must not hit remotely.
4. Return to Mara. Fight the Ridgeback Alpha. Move out of its orange stomp circle,
   then reselect the boss. Return to Mara for the Amber Seal.
5. Walk around the stores and forest: characters must route around solid scenery.
   Roofs/canopies may disappear to preserve the view, but collision remains.
6. Try M on/off, gathering cancellation, and moving the camera during combat.
7. Press F5, close and reopen. Quest, spear, inventory and Ember's bond should persist.

A Field Dressing costs 2 fibre + 1 wood, heals 40 HP, and is used with H. Resting
at the campfire heals to full. Rescue after defeat keeps your earned inventory.

## Saves and isolation
Windows save: %APPDATA%\PrimalboundWorldPrototype\m3_progress.json
The .bak file is the previous valid save. M3 intentionally starts a separate
save: it does NOT read, migrate or replace m2_progress.json, browser-game saves,
accounts, currency, or server state. Back up the whole folder before manual edits.
Autosave runs every 15 seconds; F5 saves explicitly. Invalid primary saves can
recover the known-good backup; unreadable saves block overwrite until a new
expedition is explicitly confirmed. Local saves are editable, NOT trusted online characters.

## Scope / known limitations
Same small Amber Trail adventure; this milestone improves its presentation and
navigation, rather than claiming a new full game. World remains flat. Lodge
interiors are not playable. Small decorations, workbench and standing stones
are not all physical obstacles; terrain, main buildings, trunks and boulders are.
Models are low-poly shared starter assets, not custom Primalbound characters.
Ember is invulnerable in this slice; no full Sanctuary collection management.
No online login, character creation/selection, multiplayer, shared economy or
trading. No music or recorded ambience yet; sound effects are simple synthesis.
Foot placement, animation blending, camera cutaways and creature balancing need
hands-on feedback. Graphical Windows playtesting is still required on your PC.

## Rebuild / automated checks
Use Godot 4.7.2 Standard and the matching export templates. Open project.godot.
Run scripts/run_tests.ps1, or run:
  godot --headless --path . --editor --quit
  godot --headless --path . --fixed-fps 60 -- --self-test
  godot --headless --path . --fixed-fps 60 -- --verify-persistence
  godot --headless --path . --fixed-fps 60 -- --presentation-test
Build with scripts/build_windows.ps1 or:
  godot --headless --path . --export-release "Windows Desktop" build/PrimalboundWorld.exe
The tests use isolated test saves and remove them after persistence verification.
They include input picking and controller-driven checks; this is not exhaustive
human playtesting of every camera angle, resolution, route or Windows GPU.
