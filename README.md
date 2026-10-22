# Primalbound World — M8 / The Bonded Hunt

Standalone, offline Godot 4.7.2 Windows prototype. Built only on
`ai/primalbound-world-m8`; the browser-game branches and backend are not changed.

Select an enemy, then **Q** for your active companion skill: Ember rallies the pack,
Cinder interrupts with Breaker Bite, and Tide slows with Hamstring. **F** switches
Assist/Passive; **X** recalls. A combat action bar and target stomp countdown expose
readiness and danger. Skill cooldowns survive map changes and saved checkpoints.

**E**: visible gear, automatic best-owned sword/shield or spear setups, favourite
item protection, and a rotatable preview. **K**: the Bond journal and recent events.
All 200 map variants, ten expedition tiers, existing gear/crafting/loot and the
three-companion Sanctuary remain. Maps and models are still simple placeholders.

M8 saves independently as `user://m8_progress.json`. The pause menu provides an
explicit, confirmed M7 import with backup; it never overwrites the M7 source.

## Verification and build

`python scripts/verify_m8.py --godot <path-to-godot>` runs 1,595 assertions plus six
separate-process reload suites. Install matching export templates and use
`python scripts/package_m8.py` after verification, or the PowerShell wrappers.
GitHub Actions runs the same suites on the packaged Windows executable.

See `docs/PLAYTEST_M8.md` for exact controls, import behaviour, tests and limitations.
