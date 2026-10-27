# W40.1 — Saved equipment loadouts

Private parent: verified W40 ec2a17c83c279948e72dd8f7d44d4394620c22c9 (PR #92). This implements the equipment-loadout idea in the Future Feature Design Backlog, with no additional combat power or Growth cap. It does not claim Pack Bonds, behaviour traits or the broader Companion Identity arc are complete.

## Player contract

- Five globally named equipment slots, each remembering one to three individual IDs in displayed Armoury pack order and their exact Fang / Hide / Relic UIDs. Keep this separate from Sanctuary party presets. Applying gear never changes active membership or formation.
- All save/replace/apply/remove actions require a review and explicit confirmation. Saving/replacing records metadata only. Removing forgets only the preset. Empty equipment slots intentionally remove worn gear into the existing inventory, with no item destruction or creation.
- Every recorded companion must be owned when saving or applying. Missing members, missing items, invalid slot types and external owners block the entire application. Transferring items between the explicitly reviewed crew is allowed, without intermediate duplicate ownership. No gear may be taken from anyone outside that crew.
- A preset points to the same UID through upgrades. It does not create another copy or restore an earlier upgrade level. Locks retain their existing meaning: breakdown protection, not an equip restriction. Presets do not silently protect un-locked items from salvage; missing items remain visible as blocked presets rather than being replaced with substitutes.
- Review every affected companion, exact before/after item and level, equipment Attack/Health and active set effects. Relevant item, name, equipment, preset or assignment changes require a fresh review. Wallet/clock ticks and breakdown locks do not invalidate unrelated equipment choices.
- Close battles/preparation and collect/recall the recorded crew's Sanctuary Mission, operation, dungeon or Ancient Hunt before applying. Metadata may be saved/forgotten without changing those assignments. Frozen snapshots are never repriced.
- Lazy controller loading and React state commits both reread the current save and battle guards. Never apply caller-provided item lists or partially apply a rejected review.

## Save and regression contract

Schema 21 adds a bounded `equipmentBuilds` version-1 state: at most five slots, names 2–24 characters, one to three unique bounded companion IDs, three known slot keys and bounded unique UIDs. Reject malformed records as a whole. Normalize purely and clone all nested arrays/rows; retain legitimate missing references for clear failure/removal, not silent substitutions. Older saves default empty and retain worn items, wallets, assignments, research and opportunity progress. Forgetting a record must remain possible even when its gear or crew is missing.

Preserve original combat, stats, gear-drop gates and source quantities. No new currency, stamina fee, shop, RNG, item copies, stat multiplier or automatic gear theft. Keep startup limits at 450000 raw / 148000 gzip and cloud saves below the existing 250000-byte cap. Combined W39/W40/W40.1 notes must be reconciled to the actual public parent before release.

## Verification

Fourteen focused tests cover bounded pure normalization, exact identities/empty slots, immutable metadata, whole-crew transfers, outside-owner/missing/invalid rejection, assignment/battle guards, forged/stale review content, upgrades/locks, slot replacement/removal, missing-reference removal, pure schema-20 migration with a real held job, backup/import and separate-process year-forward/backward clocks, actual set/stat calculations and lazy-load/React-update races. The maximum Unicode individual-ledger/cloud test now includes all five full equipment loadouts with 100-character Unicode UIDs.

All 776 gameplay tests and 33 cloud tests currently pass locally. Production assets pass unchanged bundle limits (446578 raw / 147226 gzip after browser polish). Final reviewed/stamped notes, exact-commit build/CI and browser proof remain required before readiness. This is a private candidate, not a release claim.

Browser verification (localhost:4184, original three companions at 1% Growth, three starter items, no fixture import): saved Starting field gear, removed Ragnar’s Fang and restored it through an explicit 0 → 8 Attack review. Reduced the active party to Ragnar and saved a separate solo loadout. After equipping its Fang on reserve Thorne, the solo preset refused to take an outside-owned item. The full saved crew then reviewed and performed the transfer back (Ragnar 0 → 8 Attack, Thorne 8 → 0), retaining Thorne’s Hide and Swift’s Relic and leaving the one-member active party unchanged. Reload retained named loadouts, exact items and worn gear. Forgetting the solo preset removed only its record; three inventory items and all worn gear remained, with Bones still 450. Browser errors were empty.
