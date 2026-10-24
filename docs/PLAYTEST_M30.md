# Primalbound World M30 playtest

## Specialist Outpost

- Start with a valid M29 save. M30 should create `user://m30_progress.json` with schema 300 and leave the M29 file unchanged. Existing Lodge, Training Yard, Genetics Wing and Nursery levels should carry forward.
- In Tier 1 / Mosswatch, visit the six marked stations: Expedition Lodge, Nursery Shelter, Training Yard, Fossil Archive, Herbalist Hut and Genetics Research Wing. Each station should open only when the explorer is standing beside it.
- Use the Lodge screen for quick Bones routes: Fernwood Foraging pays 40 Bones after 15 minutes from frontier 1; Fossil Recovery pays 120 after 30 minutes from frontier 51. Dispatch missions at the Lodge board and collect them when ready. Fossil Excavation rewards Ancient Fragments, not Bones.
- Upgrade stations with the displayed Expedition Coins and shared materials. Confirm a stale review quote spends nothing, and verify each level marker updates in the Mosswatch world.

## Nursery, Archive, Herbalist and Training Yard

- Upgrade the Nursery to Level II, breed three eggs, save and restart. All three egg identities and their original hatch times should persist. Level III provides a fourth slot; later upgrades shorten only future incubation plans.
- Build the Fossil Archive, complete up to three research ranks and excavate fossils. Research adds up to 15% Fossil Excavation yield with fractional carry. Existing skill XP and research progress should survive reload.
- Build the Herbalist Hut. Craft 1, 5 and 10 tonic batches from the displayed materials. Using a tonic heals the explorer and living active companions but does not revive a downed companion; full-health use is rejected without consuming stock.
- Run a paid Growth Drill with the current active party. It awards Growth XP to each party member. A stale drill review or failed save must not leave partial costs or XP.
- Confirm Journal/Field Guide status remains readable away from Mosswatch while facility management actions require their physical station.

## Timing, migration and regression

- Dispatch a mission and begin an egg before upgrading a facility. Confirm both keep the exact saved finish time after the upgrade and after a separate-process reload.
- Move the system clock backward and confirm it cannot roll back mission, egg, recovery or facility progress.
- Start a new expedition. Confirm M29 Journey records and M30 facility levels remain saved.
- Run `python scripts/verify_m30.py --godot <Godot 4.7.2 console executable>` for the complete source suite. Export Windows, then run the same verifier against `PrimalboundWorld.exe` with `--packaged`.
- Test the packaged launcher and updater, verify the Windows archive and SHA-256 manifest, and confirm saves remain in the separate `PrimalboundWorldPrototype` user-data folder.
