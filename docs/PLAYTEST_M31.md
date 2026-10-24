# Primalbound World M31 playtest

## Explorer profile and combat presets

- Start M31 with a valid M30.1 save. M31 creates `user://m31_progress.json` using schema 310 and leaves the M30.1 source save byte-for-byte unchanged.
- Open the pause menu and choose **Explorer Profile & Class Loadouts**. Change the explorer name, body/head shape, hair style and colors. Confirm the visible explorer model updates and the profile survives a separate-process reload.
- Save a Melee, Ranged or Magic preset only while that class is equipped. Apply a preset only when every referenced item is already owned. Remove one required item and confirm the preset reports it missing without creating or borrowing gear.
- Change equipment after opening a preset review and confirm the stale review cannot replace the current gear. Try to edit identity during combat, riding and an active interaction; each should be blocked with a clear reason.

## Keyboard controls

- Open **Keyboard Controls** from the pause menu. Remap movement, interaction, gear, journal, companion skill, stance, recall, summon and shield guard.
- Confirm labels and gameplay actions update together, including mounted movement and service prompts. Escape remains the pause key; reserved menu, save, healing and spell-slot keys cannot be assigned.
- Attempt a duplicate key, restart in a separate process and confirm the accepted mapping persists while the conflict is rejected. Restore defaults before running inherited regression checks.

## Companion roster and regression

- Open the Sanctuary companion roster. Search by companion name or species; filter Active, Reserve and Away/Ready. Confirm each entry summarizes growth, health and equipment, and saved packs warn about missing members.
- Apply saved packs only through the existing explicit action. Confirm no roster filter or preview moves companions between active, reserve or away states.
- Save and quit from the pause menu, then close the window after a successful save. Confirm both paths stop soundtrack playback and release the player streams before exit.
- Run `python scripts/verify_m31.py --godot <Godot 4.7.2 console executable>` for M31 and every inherited source suite. Export Windows, then run the same verifier against `PrimalboundWorld.exe` with `--packaged`.
- Verify the packaged launcher, self-updater, SHA-256 manifest and separate `PrimalboundWorldPrototype` save directory. Confirm M30.1 and earlier saves remain available and unchanged by migration.
