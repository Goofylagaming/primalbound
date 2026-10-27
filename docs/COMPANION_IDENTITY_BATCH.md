# W37 candidate — Companion Records and Talent Builds

Private development batch based on verified W36 merge eaceb4689e372b7078c9124219aeb3e152998897. Not released. Follow the workspace daily/six-hour release cadence; do not merge into the automatic deployment branch while developing.

## Intended complete batch

- Personal names for every owned companion, including original recruits, with stable IDs and preserved lineage. Existing offspring names remain valid.
- A Sanctuary profile for each individual, showing its species, natural/Prime growth, family link, existing favourite-breeder flag, chosen earned title and field records. Profiles use original individual IDs, including when names or species match.
- Eleven cosmetic accolades: first campaign victory; 50 campaign victories; 10 fought Guardians; 100 sweep victories; five collected missions; five fully extracted routes; five collected complete dungeons; first collected Ancient victory; first Prime Trial, Frontier and Titan victory. No stats, currency, breeding odds or mandatory min-max choices change.
- Track only actions credited after this update. Never infer individual past participation from campaign frontier, global wins, species ownership or old trophies. Existing global achievements remain intact.
- Attribute victories to the actual battle/dispatch crew, including downed participants. Frozen operations, missions, dungeons and Ancient crews take precedence over the currently selected pack. Failed, interrupted, recalled, partial or practice runs do not earn completion accolades. Held victories credit only when their original collection succeeds.
- Store capped counters per owned individual and a shared journal of the latest 40 credited deeds. Recent history is bounded, uses stable receipt keys and insertion order, and does not add a second economy or change transaction eligibility. Atomic source transactions remain responsible for permanent duplicate prevention.
- Show relevant recent history, use earned titles only, and preserve settings/records through local export/import, cloud validation and reload. Schema migration must not change economic values, timers or active snapshots.
- Load the campaign screen and the profile interface on demand; keep existing startup and cloud-save limits unchanged.

## Talent build contracts

- Reallocate or reset existing talents freely. Natural Growth still earns one point per 10%, at most ten, with five ranks per branch; Prime Growth grants no additional talent points.
- Three named saved builds per individual preserve exact allocations. Saving and removing presets changes metadata only. Striker, Bulwark and Balanced templates distribute only earned points; custom allocations may leave points unspent.
- Review before applying. Canonical review tokens bind the individual, current ranks, earned-point budget, proposed allocation and saved-preset revision. Clock ticks and unrelated wallet changes do not expire a valid review. Changed relevant terms require a fresh review.
- Reallocation waits for battles, battle preparation and this individual’s frozen Mission, Operation, Dungeon or Ancient crew assignment to close, including ready returns. The action bridge reads the latest save after loading and rechecks inside the state update. Existing one-point talent investment remains unchanged.
- Keep plans bounded and strictly normalized through schema 17, deeds, restore and device backup/import. A maximum roster with three 24-character Unicode build names each must fit the existing 250 KB cloud cap.
- Sanctuary cards and profiles include existing talent multipliers before equipment bonuses. Combat power formulas, Growth, inventory, resources and earned-point caps stay unchanged.

## Required verification before this can ship

Domain and controller tests must prove exact original-crew attribution, successful-claim boundaries, duplicate/stale rejection, absence of fabricated legacy history, separate individuals, bounded storage, valid names/titles, no stat/reward changes and save round trips. Browser verification must exercise profiles, keyboard focus, naming, title selection, family/favourite links, history and campaign loading. Complete all inherited web/cloud suites and the normal release fingerprint flow. Public deployment and HerbyBot evidence are release gates, not claims for this candidate.

## Private candidate verification

- Schema 17 retains individual names, eleven cosmetic accolades, bounded counters, 40 recent deeds and three exact talent builds per owned individual. Original source-crew and claim-gate tests cover all supported deed types. Old global achievements never invent individual history.
- All 689 gameplay tests pass, including 13 Chronicle tests, twelve talent-build tests and the individual Journal destination test. All 33 cloud-save tests pass. Maximum roster/offspring records with three 24-character Unicode build names each fit the unchanged 250 KB cloud cap.
- Browser checks retain the earlier naming, family/favourite, earned title and actual campaign-victory proof. In the expanded build, the same local campaign earned normal sweep rewards, bought ten natural Growth levels (6,050 Bones), and gained exactly one talent point at 11% Growth. Striker review showed +6% Attack, applied one Ferocity rank, saved the current build, refunded the point on free reset and restored the exact saved allocation. Bones stayed at 548 during reallocation. Reload retained both saved plans and active ranks. A custom unearned point was rejected. Review focus and keyboard cancellation worked. The profile-to-talents link selected the same individual and current browser console errors were empty.
- Startup remains below unchanged guards: 441,716 raw / 145,614 gzip JavaScript bytes, 122,414 CSS bytes and 50 lazy activity chunks. The campaign screen stays on demand. Reviewed fifteen-bullet candidate notes describe the combined private batch and are bound to these assets.
- The original records candidate commit 02b8858f0ac3df23c7bf495cd5db2fe45e0df157 passed source CI on draft PR 88. The expanded talent-build changes require fresh CI before review. This remains an unmerged private candidate, with no W37 deployment or announcement. Follow the daily release target and six-hour minimum.

## Same-batch Trophy Hall extension

The private candidate now also includes the Trophy Hall defined in [TROPHY_HALL_BATCH.md](TROPHY_HALL_BATCH.md): 91 existing-record exhibits in eight categories, a saved six-exhibit cosmetic showcase, earned-first sorting, search/filtering and twelve entries per page. Thirteen new tests bring gameplay coverage to 702 tests; cloud tests remain 33. No extra power, rewards or public release. Combined nineteen-bullet player notes replace the earlier fifteen-bullet candidate notes for this expanded source. Fresh exact-head CI is required for the extension.
