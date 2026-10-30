# Primalbound World M36.7 — models, Mosswatch and pause screens

This Windows playtest reuses the existing authored World creature profiles. It adds no extracted third-party dinosaur assets, progression reset or campaign-format migration. Saves remain schema330.

## Playtest

1. Export a backup from an existing M36.6 profile, then open it through the M36.7 launcher/profile gate. Check stage, Coins/Bones, inventory, companions, growth, equipment, facilities, pending jobs, preferences and recovery history. A fresh profile must start at Stage1, with no test-profile progress.
2. Inspect named campaign guardians: Alpha Carnotaurus at10, Ancient Triceratops30, Elder Allosaurus40, Infernal Allosaurus60, Ember Tyrant Rex100, Ancient Deinosuchus130 and Abyssal Deinosuchus150. Repeat in later tiers. Match the authored silhouette to the name; retain stage HP, damage, collision, rewards and defeat IDs.
3. Check original companions and normal/Prime growth. Model selection follows species; viewing or rendering does not change stored records. Stage5 remains Mini Rex and the19-species ordinary rotation is unchanged.
4. Walk between the Lodge, Nursery, Lab, Armoury, Training Grounds, Archive and Herbalist in the connected Mosswatch courtyards. Check all specialist upgrade entrances, routes around houses and separation from combat camps/hills. Inspect an existing Homestead: all ten player plots and the village board must remain clear of service roofs and courtyard floors. The Growth/Prime platform must clear the house and remain reachable through normal navigation. Growth/Prime transactions still require the physical service and existing resources/gates.
5. Press Escape during gameplay. Open Music and Sound, Mutant Set Collection and Quick Gear Guide from pause. Only the selected screen should appear. Each has one Close action. Test Close and Escape, then Resume; no modal or hidden paused state should remain.
6. At1280x720 and1600x900, scroll the pause menu to its final Account and Save Recovery action. Confirm every control remains reachable. Check narrow UI/high accessibility scaling and audio mute/volume persistence.
7. Use Save and Quit from the pause menu and require a clean process exit. Reopen the profile. Check normal checksums and earlier recovery files, backup/history export/import, backwards-clock handling and offline state. User profiles must remain separate from build/test fixtures.
8. Run PrimalboundLauncher.exe from the full extracted ZIP. Verify current-version/offline play and optional SHA-256-verified updater behavior. No source, test profiles or save data belongs in the public ZIP.

## Coverage and limits

- --m36-7-exit invokes the production Save and Quit callback, verifies the persisted profile and rejects feedback starting after shutdown. The external harness must also require a clean process exit.
- --m36-7-models covers live companion construction, normal/Prime growth, original companions, valid campaign-envelope JSON roundtrip, named guardians across Tiers1/10, unchanged boss stats/collision and scene teardown.
- --m36-7-ui covers platform obstruction/navigation/service access, actual Escape dispatch, all three pause-screen callbacks, single Close actions, return-to-pause and Resume without resource spending.
- --m36-7-visual captures real rendered guardian, settlement and menu frames in a disposable profile. Fixtures do not prove a naturally earned acquisition path.
- verify_m36_7.py includes every M36.6 and earlier source/packaged suite, including separate-process save/reload/clock and updater coverage. package_m36_7.py requires matching exact-commit source and Windows reports before finalization.
- Generic guardians and named species without an authored profile retain their previous appearance. Seven exact named slots are mapped; this does not claim complete models for every named genus. The19 ordinary silhouettes remain procedural; grounded Pteranodon behavior and existing licensed Mini Rex animations are unchanged.
- Known headless Godot class-cache shutdown diagnostics are accepted only at their exact inherited signature after passing checks. New runtime/script errors and leaked scene nodes are not permitted.
