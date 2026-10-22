# Primalbound World M2 — The Amber Trail

## Play the Windows build
Extract the entire ZIP into a new folder. Double-click PrimalboundWorld.exe.
No Godot, Java, server or account is required. This is an unsigned development
build, not a signed commercial release. The HUD identifies M2 / THE AMBER TRAIL.

Left-click ground to walk; click an object to approach and interact. Right-drag
rotates the camera; the wheel zooms. I opens the satchel, J the quest journal,
H uses a Field Dressing, F5 saves, F9 loads and Escape opens the pause menu.

## Playtest route
1. Speak to Keeper Mara beside the outpost. Read the Field Journal.
2. Collect three Mosswood Fibre from ferns, two Mosswood from fallen logs and
   two Flint from deposits. A harvest takes 1.2 seconds. Nodes regrow after
   three seconds. Click away to cancel. Your satchel holds 40 material units.
3. Return to the physical Workbench. Craft the Flint Spear; it auto-equips.
   A Field Dressing costs two fibre and one wood and restores 40 HP with H.
   Rest at the Campfire to restore all health without consuming an item.
4. Follow the amber trail. Click each of the two Scrub Stalkers to attack.
   Ember follows and automatically attacks your chosen target. Both enemies
   must be defeated, then speak to Mara again to unlock the Alpha encounter.
5. Challenge the Ridgeback Alpha among the standing stones at the end of the
   trail. An orange circle warns of its stomp. Click outside it before impact,
   then click the Alpha again to resume attacking. Healing is available with H.
6. Return to Mara for an Amber Seal and companion bond XP. A repeated turn-in
   must not grant another reward. The journal now says EXPEDITION COMPLETE.
7. Save with F5, close the game, reopen it, and verify your progress. New
   expedition in the pause menu asks for confirmation before resetting.

## Local saves
Only this offline prototype writes to this folder on Windows:
%APPDATA%\PrimalboundWorldPrototype\m2_progress.json
The companion .bak file is the previous valid save. A temporary file is written
and verified before replacement. A corrupt primary can fall back to .bak.
If neither save is readable, autosave is blocked until a new expedition is
explicitly confirmed. Missing saves simply start a fresh adventure.

Inventory, equipped spear, skills, quest progress, defeated-enemy identities,
companion bond XP, player position/health and resource regrowth timers persist.
Active combat and partially completed harvests are cancelled on load. Living
enemies reset health and position. Defeated enemies stay defeated for this
expedition; use New expedition to repeat the adventure.

These editable local saves are NOT secure multiplayer characters. They do not
connect to, read or overwrite Primalbound web-game saves, accounts or currency.

## Scope and known limits
This is a small offline gameplay slice, not an MMO. Art and animations use
primitive placeholders. There is no sound, login, character selection, trading,
networked world or full Sanctuary collection management. Ember cannot be killed
in this slice. Skill XP/levels are foundational counters, not a full unlock tree.
The Sanctuary marker reports Ember's bond. Enemy kills and the quest improve
bond level and its combat damage.

Navigation uses a flat prototype mesh. Decorative trees/crates are non-blocking;
this is not yet obstacle-aware navigation across uneven terrain. The outpost
floor is now flush with the ground so you can leave AND return. The M1.1 raised
floor movement regression remains in the automated tests. World boundaries
have collision; click targets are clamped inside them.

The test suite uses actual mouse press/release picking for travel and a harvest,
plus direct controller calls for other scenarios. Some tests reposition actors
to exercise interactions efficiently; this is not a claim of a fully automated
human-style playthrough or testing every screen resolution and graphics card.
