# Primalbound World M29 playtest

## Weekly Field Contracts

- Start from a valid M28 save and confirm M29 writes schema 290 to `user://m29_progress.json`. Compare the M28 source before and after migration; it must remain unchanged.
- Visit the physical Mosswatch Field Contract Board in Tier 1 / Mosswatch. Confirm Campaign, Gathering, Crafting, Sanctuary, Exploration and Mutant Hunts are separate categories.
- Complete each event type through normal play. Confirm personal gathering and Workshop output count, homestead workers do not count as gathering, and a completed Workshop order from a previous week does not satisfy a new week when the game starts.
- Claim one completed contract, then use Claim All for the remaining ready cards. Check wallet caps, shared-stock capacity and pack overflow. A full wallet or full storage/pack must reject the whole reward without changing Coins, Bones, materials, mastery or claim status.
- Change progress after a quote and confirm its review token becomes stale. Repeat a successful claim and confirm the reward is not granted twice.
- Move away from the physical board and confirm weekly claims are unavailable. Journey review and pinning should remain available.

## Protected weekly clock

- Save after the weekly clock advances, then reload in a separate process. Confirm the week identifier, events and claims persist.
- Move the system clock backward by several weeks. Confirm the saved clock stays at its floor and the previous week cannot reopen or lose its claims.
- Advance into the next week. Confirm the weekly event and claim ledgers reset once, then stay on the new week if the clock goes backward again.

## Journey Journal

- Trigger progress in the five chapters and verify it is read from campaign state. An earned milestone remains earned after its source statistic changes or a new expedition begins.
- Pin an incomplete, unclaimed goal; confirm it appears in the Field Guide tab and the pin clears after claiming that goal.
- Claim a reward and confirm Coins, Bones, materials, titles and Outpost decorations use their existing catalogs and do not add stat bonuses.

## Regression and package checks

- Run M29 contract state/save tests, separate-process reload and clock tests, physical Board/Journal UI checks, then all inherited M28–M20.3 suites.
- Export Windows, run the same suite against the packaged executable, and verify the optional updater, launcher, save separation and archive contents.
