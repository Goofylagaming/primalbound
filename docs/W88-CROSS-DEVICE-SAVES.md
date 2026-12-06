# W88 candidate — Cross-device saves

Release status: private draft. This document is the player guide, patch-notes draft and verification contract. It does not deploy the game, run a database migration, or change a production account.

## What already happened

A signed-in game did not merge saves by itself. After sign-in it asked whether to load the cloud save or upload this device. The server already refused a write whose revision did not match, so two uploads of the same revision could not both land.

The gap was what happened next. Refreshing the account adopted the new revision. A later "replace" then wrote over the cloud save with only a short confirmation. The displaced save was copied to history on the six-hour checkpoint or a format upgrade, not because the player chose to keep both. There was no comparison of stage, last played time, creatures, gear or device name, and no list of devices that had synced. A guest campaign could be uploaded, but that was the same replace action.

Primalbound World saves were already a separate game. Nothing in this account read them. W88 states that in the account panel and keeps it that way.

## Player guide

Sign in, then name this device. The name is the label other sign-ins show. It is not a password, and the account panel does not show session tokens or device ids.

**Link this device's save** is offered when the account has no cloud save yet. The campaign on this browser becomes the account save. It is not merged with anything else.

When this device and the cloud save differ, the panel shows the choice. A stored revision from an earlier sign-in does not allow this browser's other campaign to replace the cloud save. Signing out forgets that remembered revision for this account only. The comparison shows:

- stage
- last played, in AEST
- creatures and gear
- the device name

Last played for the cloud save is the last confirmed cloud write. Last played for this device is updated every time this browser saves the campaign. Choose one:

| Choice | What you continue | What is kept in recovery history |
|---|---|---|
| Keep this device | This browser's campaign replaces the cloud save | The previous cloud save |
| Keep cloud | This browser loads the cloud save | This browser's campaign |
| Keep both | This browser stays on its own campaign and does not overwrite the cloud save | Both copies: the cloud snapshot and this device's campaign. Another device's copy at the same revision stays as well |

Nothing is merged. Recorded discoveries, season claims and the save format still have to pass the existing checks before **Keep this device** can replace the cloud save. If those checks fail, neither save changes. **Keep cloud** and **Keep both** do not replace the live cloud save. Restoring a device copy from recovery history has to pass those same checks. Restoring an earlier cloud checkpoint can still return to that cloud save.

After **Keep both**, recovery history stays available while this device is not connected. The archived copies can be reviewed and downloaded. Restoring one waits until this device is connected to the cloud save. A recovery copy that the existing checks refuse does not mark the confirmed cloud save as unconfirmed.

The synced-devices list shows the name you chose, when it last synced, whether that device is kept separately, and which row is this browser. It does not show tokens or device ids.

Primalbound World saves stay in that game. This account never reads or merges them.

## Patch notes draft

These notes are the candidate copy for this draft. They are not a published announcement.

- When this device and your cloud save both change, you choose what to keep. They are not merged.
- Keep this device, keep the cloud save, or keep both. The save you set aside stays in recovery history.
- Link a guest campaign to your account and see which devices last synced, by the name you give them.
- Primalbound World saves stay in that game. This account never reads or merges them.
- A newer cloud save cannot be replaced by an older game, and recorded discoveries cannot be removed.

## Save compatibility

Save format stays **37**, so retained acceptance scripts keep the format 37 packed-gear decode. The W71 route preview hashes the crew only after `decodeSave`. W88 does not add a format 38 reader. Conflict handling does not add a field to the campaign. Device names, the base revision and the device list live beside the save, so an older campaign still opens and a format 37 save is not rewritten just to sync.

The measured dense 947-item bag remains **239,760 bytes**. Headroom under the unchanged 250,000-byte cloud limit remains **10,240 bytes**. The 260 KB request limit is unchanged.

Boot applies `schema.sql`, then `server/migrations/w88-cross-device-saves.sql`. The migration adds `last_device_label`, history columns for the archive kind and device, and `pb_save_devices` when those objects are missing. Every statement is safe to run again, and it does not rewrite a stored campaign. A fresh database already has the objects from `schema.sql`, so the upgrade changes nothing there. A database created by an older boot receives the W88 columns on the next start.

An older client that sends the current revision can still upload that revision. This build does not treat a freshly fetched revision as permission to overwrite. This device remembers the revision it last loaded or uploaded, and a mismatch opens the chooser instead of writing.

## Implementation contract

- Uploads send the base revision. A mismatch returns a conflict and does not write.
- The chooser is the only way to replace a divergent cloud save. There is no silent merge.
- Keep this device archives the cloud save, then writes this device if the existing anti-cheat and version checks pass.
- Keep cloud leaves the cloud save in place and archives this device's campaign.
- Keep both archives both copies and leaves the live cloud save unchanged. This device is marked kept separately and is not auto-uploaded.
- Recovery history keeps ten revisions, not ten rows. A device copy shares the revision it was compared with, and both copies at that revision stay in the list.
- Restoring a device copy runs the version, difficulty, progression and exploration checks. `alwaysArchiveHistory` does not skip those checks for a device copy. A cloud checkpoint can still be restored on purpose.
- This browser records a new last-played time whenever it saves the campaign.
- Keep both leaves recovery history visible for review and download while the device is disconnected.
- A cloud-save read sends this browser's device id in `x-primalbound-device` so the list can mark this device. The reply does not include device ids.
- Device rows store a random local id and a 1–40 character label. The player view returns the label, the time and whether it is this device. It does not return the id.
- At most eight device rows are kept per account.
- World saves are not read, written or merged.

## Verification and release gates

Unit tests cover the choice rules, the AEST summary, creature and gear counts, and the 239,760-byte measurement. Server tests cover a stale upload, each chooser choice, history archiving, a lost discovery, a format downgrade, a future record, and the device list omitting its id.

The W88 browser script uses two browser contexts as two devices. It registers a disposable account on a mounted server with a disposable PostgreSQL schema, links a guest save, opens the chooser on the second device, keeps both, rejects a stale choice, then keeps this device and keeps the cloud save. Narrow viewports check that the chooser does not overflow. The workflow does not repeat the older W61–W85 browser suites; those stay on their own workflows. No case uses a production database, production account, secret or Render service.

Before any release, run the normal full Web build and regression, the server suite, and the exact-commit browser gate. Reviewed patch notes must be bound to the built assets. The W88 column upgrade is applied by boot, so it does not need a separate SQL session. After an authorised merge, verify the deployment and HerbyBot's visible notes before calling the update live. This draft does not perform those steps.
