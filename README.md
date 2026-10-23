# Primalbound World — M13 / Frontier Exchange

Standalone offline Godot 4.7.2 3D dinosaur-companion RPG for Windows.
Developed only on `ai/primalbound-world-m13`; no browser-game branch or backend is modified.

M13 keeps all 200 independent M12 homesteads and adds recurring caravan routes, map-local
reputation, three specialist professions with Trade Crate production, regional settlement
identity and three levels of defence groundwork. Caravans physically remove cargo from the
source and deliver after active-play travel time; full destinations retain in-transit cargo.

Existing systems remain: 10 tiers / 10,000 encounters, random kill loot, visible equipment,
sword/shield and spear combat, companion skills, saddles/mounts, camera-relative WASD, local
routes, dungeons, crafting, village upgrades and global player/town-bank materials.

M13 uses `user://m13_progress.json`. Esc > Import M12 progress safely copies the complete M12
homestead network and derives starting reputation from existing settlement investment.

Open `project.godot` in Godot 4.7.2 or run `python scripts/verify_m13.py --godot <path>`.
See `docs/PLAYTEST_M13.md` for caravan, specialist and defence rules.
