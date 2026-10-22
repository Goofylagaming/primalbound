# Primalbound World — M2 / The Amber Trail

A standalone Godot 4.7.2 offline 3D RPG prototype: human explorer, raptor companion,
click-to-move, gathering, crafting, a short original quest and a boss encounter.
This is NOT the Primalbound browser game or its save/account backend.

Open project.godot in the pinned Godot editor and press F5, or use the Windows
ZIP produced by CI. See docs/PLAYTEST_M2.md for controls, the adventure route,
save paths, scope and known limitations.

## Automated checks
```
godot --headless --path . --editor --quit
godot --headless --path . --fixed-fps 60 -- --self-test
godot --headless --path . -- --verify-persistence
```
The second command tests gameplay and writes an isolated test checkpoint. The
third loads it in a separate process and removes it. Neither touches the normal
local save. Source and exported Windows builds run the same entry points.
On Windows, scripts/run_tests.ps1 wraps these commands and validates the logs.

## Build Windows
Install Godot 4.7.2 export templates, then run scripts/build_windows.ps1 or:
```
godot --headless --path . --export-release "Windows Desktop" build/PrimalboundWorld.exe
```
CI imports and tests source, exports a Windows executable with embedded project,
then runs the gameplay and separate-process persistence checks on Windows.
The source archive includes the build workflow and all scripts; no asset
purchases, paid servers or external runtime dependencies are needed to play.

## Architecture
- AdventureState: inventory, recipes, XP, bond and quest transitions.
- SaveStore: schema validation, numeric normalization, verified temporary writes
  and previous-valid-save recovery.
- PlayerController / CompanionController / WildEnemy: movement and combat.
- ResourceNode / OutpostInteractable: timed gathering and physical stations.
- AdventureHUD: journal, satchel, skills, crafting, dialogue and pause menu.
- world.gd: original outpost/wilderness assembly and system integration.

Primalbound code/assets remain the owner's project. Godot and its dependencies
retain their respective licences; the distribution includes engine notices.
