# Primalbound World M30.1 playtest

## Herbalist research and advanced tonics

- Start with an M30 save. M30.1 creates `user://m30_1_progress.json` with schema 301 and leaves `user://m30_progress.json` byte-for-byte unchanged.
- Visit the physical Herbalist Hut in Mosswatch. Build it to the rank needed for each research tier, then review and complete Plant Research Ranks I–III.
- At Rank II and Herbalist Level II, craft Refined Tonics in batches of 1, 5 or 10. At Rank III and Level III, do the same for Prime Tonics. Review each quote before crafting and confirm stale quotes cannot spend materials.
- Refined Tonics restore 50 explorer HP and 35% of each living active companion’s maximum health. Prime Tonics restore 65 explorer HP and 50%. Neither revives downed companions. Confirm tonic stock and research persist through a separate-process reload.
- Confirm full-health use does not consume a tonic and a failed save rolls back the transaction.

## Physical facility displays

- Research plants and inspect the Herbalist Hut’s plant display; each completed rank adds its corresponding model.
- Discover Field Guide species and inspect the Fossil Archive display. Forge hybrids or research Mutant Guardians, then inspect the Genetics Wing storage racks and labels.
- Upgrade the Lodge, Nursery and Training Yard. Confirm Lodge route trophies, added nursery nests, practice dummies and the Prime ceremony display update to their levels.
- Confirm the six existing Mosswatch stations remain interactable only at their physical locations and their management screens open correctly.

## Regression and packaged Windows checks

- Run `python scripts/verify_m30_1.py --godot <Godot 4.7.2 console executable>` for the M30.1 checks and every inherited M30 and earlier suite.
- Export Windows, then run the same verifier against `PrimalboundWorld.exe` with `--packaged`.
- Confirm all M30 routes, saves, jobs and existing facility progress continue to work. M30.1 progress is stored separately; migration never edits the M30 source save.
- Test the packaged launcher and updater, verify the Windows archive and SHA-256 manifest, and confirm saves remain in the separate `PrimalboundWorldPrototype` user-data folder.
