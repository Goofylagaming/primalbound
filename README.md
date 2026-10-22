# Primalbound World — M10 / Hearth & Harvest

Standalone offline Godot 4.7.2 3D dinosaur-companion RPG for Windows.
Built on isolated `ai/primalbound-world-m10`; the live browser game is untouched.

WASD or click to move. F companion/mount, V stance, Q skill, E gear.
B opens your village; L shows random enemy loot and waiting rewards.
Build a Hearth House at the Village Board south of Tier 1 Mosswatch, create
gathering sites, then recruit and assign villagers. Production uses active play
time across maps, not offline time. Ten fixed plots and six residents form the
first settlement slice, not a modular wall/floor building editor.

M10 adds weighted enemy drops, retained overflow, saved loot randomness, an
enterable personal home, cottages, logging/foraging/quarry sites and storehouses.
All 200 maps and earlier campaign/companion/gear/mount systems remain available.

Read `docs/PLAYTEST_M10.md` for costs, drop odds, controls, limitations and safe
explicit M9/M9.1 import. Saves use `m10_progress.json`; M9 is never overwritten.

Run `python scripts/verify_m10.py --godot <godot>` before exporting. Then run
`python scripts/package_m10.py --godot <godot>` with matching Windows templates.
The M10 CI also tests the packaged Windows executable in a separate job.
