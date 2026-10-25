# M36 profiles, cloud saves and recovery playtest

## Release contract

- Start from verified M35 commit `3807aac598f2f85134476a6d708af6473e1051f4`.
- The campaign remains schema 330. M36 adds a schema-360 profile catalog and per-profile checksummed save envelopes under `user://m36_profiles/`.
- M36 reads an existing campaign into a new local profile without modifying its source save. M35 display/accessibility preferences remain independent.
- Up to eight local profiles are supported. Account passwords and cloud session tokens are used in memory only and are never stored in the profile catalog.
- Cloud sync is gated in this release because the configured account service does not yet advertise M36 World-save support. The preview database is temporary and has no backups; local profiles and offline play remain available without it.
- Source and packaged Windows verification include M36 and every retained M35 and earlier World suite.

## Local profiles and migration

1. Start M36 and confirm the profile screen opens before the world. Select **Local Profile** and choose **PLAY OFFLINE**; confirm a campaign with existing progress opens.
2. Create another local profile and select it. Confirm its campaign starts independently and the first profile is still selectable.
3. Close and reopen the game in a separate process. Confirm the profile list, selected profile and each profile’s campaign save persist.
4. On an isolated test profile, migrate a valid M33 campaign. Confirm the M36 profile envelope is written and the source M33 file remains byte-for-byte unchanged.
5. Damage only a disposable M36 profile’s primary file. Confirm M36 opens the last valid backup or history copy, marks the recovery, and leaves the damaged primary available for inspection. If no valid recovery point exists, confirm it refuses to replace the file.

## Local recovery

1. Open **ACCOUNT & SAVE RECOVERY** from Escape. Export a JSON backup and validate it with **IMPORT AS NEW PROFILE** using a disposable profile.
2. Save more than once, inspect **LOCAL RECOVERY POINTS**, and restore an older revision. Confirm the previous current version remains in the history.
3. Try an invalid or oversized JSON file. Confirm no profile is created and existing profiles remain unchanged.

## Cloud availability

1. On the current service, confirm it does not advertise M36 World-save support and the profile screen explains that cloud saves are unavailable. Confirm local play still works.
2. If a future service advertises both account and World-save support, use a test account only. Do not upload a real save while the service uses temporary storage without backups.
3. With a supported test service, verify revision conflicts, matching saves, history restore into a new local profile and sign-out. Confirm neither side is silently overwritten and no password or session token is persisted.

## Automated verification

Run `python scripts/verify_m36.py --godot <Godot 4.7.2 console executable>` for source verification. After committing, export with `python scripts/package_m36.py --godot <Godot console executable> --templates <extracted templates directory>`, run `python scripts/verify_m36.py --packaged --godot build/PrimalboundWorld.exe`, then finalize with `python scripts/package_m36.py --finalize`.

Test profiles use isolated directories under ignored `build/` paths. Do not use a player profile or live account for destructive recovery checks.
