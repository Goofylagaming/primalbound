# Primalbound World — M4 / The Wildlands Atlas

Standalone offline Godot 4.7.2 3D RPG for Windows. A human explorer and Ember,
an animated raptor, explore three regions with towns, merchants, bigger packs,
shared storage, a 150-encounter campaign, dungeons and landmarks.

This is NOT the live browser game or its account/save backend. It is developed
only on ai/primalbound-world-m4. No paid services or assets are required.

## Play / controls
Extract the Windows ZIP into a new folder and run PrimalboundWorld.exe.
Left click: move/interact/attack; right drag: camera; wheel: zoom.
Tab: world atlas; R: local routes; H: healing; I/J: pack/journal; M: mute;
F5/F9: local save/load; Esc: pause. See docs/PLAYTEST_M4.md.

## Scope
Three 180 x 180 m outdoor regions; five encounter sites per region; fifty
sequential generated encounters per region. Towns are open for exploration;
combat progression is sequential. Three enterable themed dungeons currently
share a first-pass layout. Region travel is a scene transition, not a seamless
continent. The other seventeen regions and nine tiers are clearly marked as
planned. Model archetypes are reused; not every enemy has a species-specific mesh.

## Build and test
Open project.godot with Godot 4.7.2. Existing M3 scenes remain for regressions.
Install matching export templates, then run scripts/build_windows.ps1 on Windows.
Run scripts/run_tests.ps1, or import first and execute:
```
godot --headless --path . --editor --quit
godot --headless --path . --fixed-fps 60 -- --self-test
godot --headless --path . -- --verify-persistence
godot --headless --path . --fixed-fps 60 -- --presentation-test
godot --headless --path . --fixed-fps 60 -- --frontier-test
godot --headless --path . -- --frontier-reload
```
81 original gameplay + 42 presentation + 141 frontier assertions. Both persistence
checks run in a separate process. Tests write isolated checkpoints only.
CI repeats these checks in the exported Windows executable.

## Architecture
scripts/frontier/ holds the new campaign catalog, offline transactions, validated
save schema, original world/local atlas, town services, region assembly and
encounters. M3 movement, animation, resource, sound and enemy systems are reused.
See docs/WEB_CAMPAIGN_MAPPING.md and docs/ASSET_CREDITS.md.

M4 saves only user://m4_progress.json and its backup. No automatic M3/web migration.
Editable offline saves are not authoritative multiplayer characters.
