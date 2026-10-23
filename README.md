# Primalbound World — M12 / Frontier Homesteads

Standalone offline Godot 4.7.2 3D dinosaur-companion RPG for Windows.
Developed only on `ai/primalbound-world-m12`; no browser-game branch or backend is modified.

M12 gives every one of the 200 outdoor maps an independent homestead: ten local plots,
levelled housing/workplaces/storage, local residents and a local stockpile. The Homestead
Network page tracks developed maps and lets you travel between them. Workers continue
producing into their own map's stock during active play while you adventure elsewhere.
Later tiers add more local gathering nodes and stronger worker output.

Existing systems remain: 10 tiers / 10,000 encounters, random kill loot, visible equipment,
sword/shield and spear combat, companion skills, saddles/mounts, camera-relative WASD,
local routes, dungeons, crafting and global player/town-bank materials.

M12 uses `user://m12_progress.json`. Esc > Import M11 progress safely copies the M11
Mosswatch village into Tier 1 Mosswatch and preserves the original M11 file.

Open `project.godot` in Godot 4.7.2 or run `python scripts/verify_m12.py --godot <path>`.
See `docs/PLAYTEST_M12.md` for controls, resource scaling and verification scope.
