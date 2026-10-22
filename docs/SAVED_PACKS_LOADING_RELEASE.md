# Saved Packs & Faster Loading — 22 October 2026 (Brisbane)

Base: deployed Journey Journal `0fd828e75ce8bcfc09fff1c29599bf8794f9a754`. No parallel Skills branch is used.

## Player features

The Sanctuary has a Pack Command Post with five named presets. A preset records one to three owned companion IDs, including individual hatchlings. Save the current team, review and confirm switching, rename, replace with the current team or delete just the preset. Replacements and deletions require confirmation. Preset deletion never deletes creatures or gear. Controls collapse by default on phones and can be expanded when needed.

Presets change party membership only. Equipment, gear locks, growth, talents, sets and all currencies remain with their creatures. They do not snapshot equipment, create stats or alter combat order. Stale confirmations are rejected using the exact reviewed preset content. Missing members prevent a partial switch. Pack management is blocked while the battle overlay is open; battle snapshots are unchanged.

The collection now renders at most 24 creature cards per page, instead of the whole 172-species roster at once. Search matches species, default names and player-named hatchlings. Added active-pack and recruitable filters, plus unlock-order/name/growth/rarity sorting. Existing diet and creature-family filters remain. Empty results and page changes are explicit. Displayed attack/health use the previous calculations.

## Performance and resilience

Ten activity modules now download on demand. The Outpost, account controls and active combat presentation remain eagerly available. Shared Outpost summaries no longer pull entire journal/contract pages into the startup download. The battle engine, tick cadence, rewards and offline caps are unchanged.

Local production build with the same dependency set: initial JavaScript decreased from 508.69 kB (162.28 kB gzip) to 429.53 kB (141.26 kB gzip), about 15.6% fewer raw startup bytes / 13.0% fewer gzip bytes. Initial CSS decreased from 158.54 to 135.95 kB. These are download-size measurements, not a measured percentage improvement in real-world loading time. Visiting every screen still downloads its required code. The previous >500 kB chunk warning is gone without raising the warning limit.

A build budget follows the complete static entry-import graph and checks that the ten activity modules remain lazy. Deployed-asset verification reads the public build manifest, matches it to the HTML entry, fetches every JS/CSS asset and checks both new and previous feature markers. This replaces the old single-bundle-only deployment check.

If an activity cannot load, the game shell remains usable. The recovery screen offers return to Outpost and export of the current in-memory save. No automatic refresh, save wipe or silent fallback to a fresh game is added. Players can export before manually refreshing after a deployment or connection interruption.

## Save compatibility

Optional `packPresets` version-1 field added to existing version-7 saves; old saves default to no presets. Presets survive save export/import and the current cloud validator accepts them. No account, credential, database schema, paid service or hosting configuration changes. All prior Skills, Workshop, Weekly Contracts, Journey Journal, equipment, DNA and breeding fields are retained. New campaigns begin with no preset records.

## Validation

266 game/domain tests passed locally: 239 prior plus 20 pack tests and seven collection tests. Seven account-core tests passed locally. The Vite production build and entry-graph size budget passed. CI additionally runs the complete server suite with the existing dependencies before release.

Chromium checks exercised all 16 activities at widths 1440, 820, 390 and 360: 64 layout/navigation checks with no runtime page errors or horizontal overflow. Pack interactions covered creation, cancellation/confirmation of switching, renaming, JSON-save reload, pagination, search and deletion. An injected activity-download failure verified preserved progress, return to Outpost and export of the current backup. Initial module execution contained only the entry; lazy screen modules executed on navigation.

Browser URL navigation is blocked by the environment's administrator policy. UI tests therefore rendered the compiled modules in an isolated document through an import map, with test-only storage/account responses, external fonts/art unavailable, and CSS preloaded. Vite preload hints were omitted in that harness; production manifests/chunk requests are checked by CI/live public HTTP verification. This was not an authenticated live cloud-save test. Screenshots show a synthetic save.

No new portraits, campaign rebalance, clans or human-character conversion are included in this release.
