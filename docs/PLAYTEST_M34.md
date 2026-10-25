# M34 audio and ambience playtest

## Audio settings

- Open **Music & Sound Settings** from the pause menu.
- Confirm Master, Music, Ambience, Effects and Interface each have their own volume slider and mute toggle.
- Change settings, close the game, reopen, and confirm the values persist.
- Confirm existing `music_volume`, `music_muted`, `sfx_volume` and `sfx_muted` values in the M24 audio preferences migrate to their matching categories.
- Confirm audio settings remain in `user://audio_preferences.ini`, separate from the schema-330 campaign save.

## Region audio

- In Mosswatch outside a dungeon, listen for settlement ambience. Enter a dungeon and confirm the regional biome ambience replaces it.
- Visit a marsh, coast, lava, ice/crystal, bones/ruins, rift and forest region. Each has a mapped loop with a short crossfade.
- Return to the same region and confirm the current loop does not restart.
- Check that Sanctuary, exploration and combat music continue to switch as before.

## Event cues and accessibility

- Complete and collect a Workshop work order, hatch an egg at the Nursery, collect a returned Expedition Lodge mission and awaken a Prime companion. Listen for their feedback cues.
- Engage a Mutant Guardian and confirm telegraph, special attack and phase-change cues accompany, rather than replace, its visible warning indicators.
- Mute Effects or Master and verify sounds mute while visual Guardian warnings still appear.
- Confirm Interface mute is independent of Effects mute and pauses/menus remain usable.

## Verification

- Run `python scripts/verify_m34.py --godot <Godot 4.7.2 console executable>` for source import, M34 tests, separate-process audio preference migration/reload, M33 and every inherited suite.
- Export with `python scripts/package_m34.py --godot <Godot 4.7.2 console executable> --templates <export templates>`; run the same verifier with `--packaged --godot build/PrimalboundWorld.exe`; then finalize with `python scripts/package_m34.py --finalize`.
- Confirm the package retains the existing updater, local saves and verified M33 gameplay content.
