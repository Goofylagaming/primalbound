# Primalbound World — M7 / The Field Armoury

Standalone offline Godot 4.7.2 3D RPG for Windows. Work is isolated to
`ai/primalbound-world-m7`; the live browser branch and backend are untouched.

**E opens visible equipment. Hold Space to guard with sword + shield.**
24 original equipment items across Trail Scout, Boneguard and Iron Warden sets:
swords, two-handed spears, shields, helmets, chest armour, bracers, greaves and boots.
The character and rotatable preview show what is actually worn. Different weapon
range/timing, directional guard with a resource meter, crafting, first-clear loot,
merchant sales, confirmed salvage and protected overflow rewards are implemented.

All 200 maps and 10,000 campaign encounter definitions from M6 remain available.
Tab selects tier/biome; R opens walking routes. Campaign combat unlocks sequentially.
M7 saves separately. Esc > Import M6 progress copies old progress with confirmation
and backup; paid M6 ranks become matching visible equipment. Nothing writes to M6.

Extract the Windows ZIP into a new folder; run PrimalboundWorld.exe.
No Godot installation is required for the packaged game. Source developers use
Godot 4.7.2 and matching export templates. Run `python scripts/verify_m7.py --godot
<godot-path>` then `python scripts/package_m7.py --godot <godot-path>` from a Git
checkout. Windows wrappers are scripts/run_tests.ps1 and scripts/build_windows.ps1.

Source regression coverage: 1,457 assertions and five separate-process persistence
suites. The CI pipeline also runs the full set from the packaged EXE on Windows.
Art remains simple segmented placeholders; headless checks do not establish visual
quality, audio hardware output or full-campaign balance. See docs/PLAYTEST_M7.md.
