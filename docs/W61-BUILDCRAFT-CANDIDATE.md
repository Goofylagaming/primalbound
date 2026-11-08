# W61.1 — Buildcraft: reviewed gear + battle-party activation

Status: DEVELOPMENT CANDIDATE, NOT LIVE. First slice of W61, not the complete W61 feature set.
Base: W60 commit `73db44a88f5473c5914a1ed305f383e982cdfdc9` on `ai/primalbound-independent-web`.

## Implemented in this candidate

The existing five equipment-build slots can now be activated as a battle build. This reuses the W60 record's exact item identities and recorded crew order; it does not add a second preset store. One reviewed state transition changes equipment, active party and formation. Gear-only applying remains separate and keeps the current party unchanged.

Activation validates incoming and outgoing companions against battles/preparation, Sanctuary Missions and frozen operation/dungeon/Ancient Hunt assignments. Missing or retired incoming companions, missing items and gear held outside the recorded crew block activation without a partial party or gear change. Confirmation recalculates the canonical review from current state, including outgoing party and formation. A stale or altered review is rejected. Wallet ticks do not invalidate it or overwrite earned currency.

The UI shows Frontline / Centre / Rear before and after, individual gear/stat/set-effect comparisons, separate confirmations and an Escape-to-cancel review. It uses the existing wrapping/mobile equipment layout and adds a synchronous duplicate-confirm guard.

## Player guide draft — do not publish as live documentation yet

Open Equipment & Inventory → Saved equipment builds → Manage equipment loadouts.

Choose a displayed pack, name a slot and review saving its gear. The displayed companion order is recorded as Frontline, Centre, then Rear. Saving does not change your party or move equipment.

“Review applying loadout” applies only saved equipment. “Review gear + battle party” also restores the recorded crew and order. Check both the gear differences and the before/after formation, then confirm the combined switch. An empty saved gear slot unequips that slot; it does not delete its item.

Old equipment presets work without being recreated. Their recorded crew order becomes the formation shown in the new review. Talents, ability behaviour and Auto Journey rules are NOT stored or switched by this first slice. Lock gear separately to protect it from breakdown.

## Save and deployment boundaries

No save-version increment, migration, database changes, currency adjustments, new gear generation, combat rebalance, automatic publishing, Render configuration change, or deployment is included. Existing `equipmentBuilds` version 1, `active`, `formation` and `inventory.equipped` fields are reused. Web and World saves stay separate.

W60 is the verified base, not an assertion that all future candidates are compatible. Production remains unchanged until the exact final candidate passes the complete release process.

## Verification

Locally executed: 35 dependency-free activation/lock tests; JavaScript syntax checks; TypeScript JSX syntax transpilation. These do not substitute for full game or browser testing.

Added for the real repository: integration tests using `newSave`, `restore`, the live equipment calculator and the existing action controller. They cover atomic application, original gear-only semantics, old preset reuse, item identities, JSON/restore round trips, stale and forged reviews, mission/retirement locks, wallet preservation and a concurrent battle/formation change inside the updater. Their execution status must be recorded from CI; their presence is not a pass claim.

The existing action-controller interface revalidates inside React's state updater, but returns its preliminary result before that update is scheduled. This candidate preserves that W60 interface. Browser acceptance must specifically check success/error feedback when a save or battle changes during confirmation; a commit-result callback may be needed before release.

### Release gate checklist

- Run `cd web && npm test` against the entire candidate, including existing equipment-build, formation, cloud/import and W60 regression cases.
- Build Vite assets and pass `node scripts/bundle-budget.mjs`.
- Review actual player notes, then run `node scripts/release-info.mjs --stamp` against those built assets; commit the resulting fingerprint. Do not bypass the freshness check. Candidate notes deliberately remain unstamped.
- Run the normal unmodified `npm run build` on the final commit; run server/account regression tests.
- Test a fresh guest, a W60 save and an older migrated save using non-production copies. Check export/import, account save restoration and save conflicts.
- Browser checks at desktop and narrow mobile widths: existing loadout controls, gear-only action, combined activation, stale review, assignment locks, cancellation, focus, and feedback during a racing state update.
- Review pending Offline Journey / live Auto Journey / Ancient Rift session interactions before allowing combined activation in a release. No automation integration is claimed here.
- Add the verified player-guide section to the live wiki source and check its published route as part of the approved batch.
- Only after the batch is verified, merge via the existing release path; confirm deployment and the single HerbyBot opt-in-role announcement. Never auto-merge this draft.

## W61 work still planned

Ability/behaviour and automation-rule integration; resisted damage/status specification and balanced implementation; status combinations; encounter modifiers; transparent build metrics; combat/run summaries. None of these are claimed as delivered by W61.1.
