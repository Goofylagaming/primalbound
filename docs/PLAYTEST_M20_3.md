# Primalbound World M20.3 — Launcher & Auto-Updater playtest

M20.3 adds the Windows launcher/update path on top of verified M20.2. Gameplay save schema remains 202; M20.2 saves are used directly and are not migrated or rewritten merely because the launcher exists.

## First install

1. Extract the entire M20.3 ZIP into a normal writable folder.
2. Run PrimalboundLauncher.exe.
3. The launcher should open PrimalboundWorld.exe in launcher mode and automatically check the Stable channel. Checking is automatic; installing is always opt-in.
4. If the installed commit is already Latest, it should show Primalbound is up to date and enable PLAY.
5. PLAY starts the actual game and closes the launcher.

Double-clicking PrimalboundWorld.exe also opens the launcher by default. The internal --play argument bypasses the launcher and is used by the launcher itself.

## Offline/failure behaviour

Disconnect the PC from the internet or block GitHub temporarily, then start the launcher.

- The launcher must not delete or alter the installed build.
- It should show Update check unavailable.
- PLAY must remain available so the current build works offline.
- CHECK AGAIN retries the stable-channel check.

## Verified update behaviour

When a newer verified Stable build is published:

1. Launch M20.3.
2. The launcher automatically detects the newer verified Stable build and offers UPDATE & PLAY; PLAY CURRENT VERSION remains available.
3. Click UPDATE & PLAY. Download progress should be visible.
4. The downloaded file size, SHA-256 and exact package contents are verified before staging.
5. Staging occurs under the Primalbound user-data updater folder, not over the running installation.
6. A post-exit Windows helper waits for Primalbound to close, backs up the current install files, copies the verified staged files, checks the installed BUILD_COMMIT.txt, and starts the updated game directly.
7. After UPDATE & PLAY succeeds, the updated game should start directly. On the next launcher start it should show the new milestone/commit and report Up to date. If you choose PLAY CURRENT VERSION instead, no update files are installed.

The updater only replaces the twelve packaged application/documentation files. It never touches user:// gameplay saves.

## Rollback

To test safely on a disposable copy, make the installation folder temporarily unwritable during the post-exit copy.

- The helper should log the install failure.
- Files already replaced during the failed attempt should be restored from the backup.
- Files that did not exist in the old build should be removed during rollback.
- The previous PrimalboundWorld.exe should reopen with --update-failed.
- The launcher should explain that the previous working build was restored.

## Security checks

The launcher must reject a manifest from another channel, malformed version/build/commit/SHA fields, a download URL outside Goofylagaming/primalbound-downloads, path traversal, a ZIP with the wrong SHA-256, unexpected/missing files, invalid Windows executables, and any downgrade. A same-version new verified commit is considered a hotfix and should update.

## Existing M20.2 regression

All M20.2 resource gathering, Ash Ore/River Reed placement, 200-map lifecycle tests, Magic/Ranged HUD work, companion polish and every earlier World suite remain part of M20.3 verification.
