# W37 candidate — Individual Companion Records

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

## Required verification before this can ship

Domain and controller tests must prove exact original-crew attribution, successful-claim boundaries, duplicate/stale rejection, absence of fabricated legacy history, separate individuals, bounded storage, valid names/titles, no stat/reward changes and save round trips. Browser verification must exercise profiles, keyboard focus, naming, title selection, family/favourite links, history and campaign loading. Complete all inherited web/cloud suites and the normal release fingerprint flow. Public deployment and HerbyBot evidence are release gates, not claims for this candidate.

## Private candidate verification

- Implemented schema 17, all eleven cosmetic accolades, bounded individual counters and a shared 40-entry journal. Domain hooks cover campaign, sweeps, missions, full routes, dungeons, Ancients, Prime Trials, Frontier and Titans. Profile naming, earned title choice, existing favourite breeders, family links and individual Journal destinations are connected.
- 677 gameplay tests pass, including 13 focused Chronicle tests and the new individual-destination test; all 33 cloud tests pass. Tests cover original crews, downed participants, claim gates, stale collection, no legacy invention, bounded history, backwards clocks, names/titles, full roster/offspring storage and device backup/import.
- Current local browser build: fresh records are empty; renamed original companion and favourite persist; one actual campaign battle credits all participants; Trail Companion is selectable; Attack/Health remain 31/160; an invalid name is rejected; family and Journal links select the same identity; reload retains the title and the Wild Compys history entry. Current-build console errors are empty.
- Expedition markup was moved unchanged to an on-demand screen. Initial extraction saved 12,948 startup JavaScript bytes. With the new systems included, startup is 440,375 bytes / 145,029 gzip, below the unchanged 450,000/148,000 guards; startup CSS stays 122,414 bytes. There are 49 lazy activity chunks.
- Reviewed ten-bullet candidate notes are bound to the built assets. Source CI and review are next. This is not a published release; W36 remains live. Preserve the daily release target and six-hour minimum.
