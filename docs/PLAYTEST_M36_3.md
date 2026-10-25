# M36.3 combat audio playtest

1. Start a Melee loadout and land a sword or spear hit. Confirm its impact cue is distinct from an enemy hit.
2. Equip a shield, raise guard with Space and block an attack. Confirm the guard cue plays once when the stance starts.
3. Switch to Ranged and fire at an enemy. Confirm a shot cue plays on release and a separate impact cue plays only when the projectile hits.
4. Switch to Magic and cast a projectile or area spell. Confirm a cast cue and a separate impact cue; healing, ward and movement spells should have a cast cue without an impact cue.
5. Enable sound captions and repeat the actions. Confirm each cue has a matching caption. Mute Effects and repeat; captions should still appear while audio stays silent.
6. Change Effects volume and mute settings. Confirm the new cues follow the existing controls and save settings separately from campaign progress.
7. Load an existing profile and confirm schema-330 progress, local profile selection, recovery history and offline play remain intact.

The automated M36.3 audio suite checks every registered cue and caption. The inherited Melee, Ranged, Magic, M34, M35 and M36 tests check routing, mute behavior and save compatibility. The full release verification runs all source suites, exports Windows, and repeats the suite against the packaged executable.
